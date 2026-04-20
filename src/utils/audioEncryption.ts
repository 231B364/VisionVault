/**
 * Audio Encryption Pipeline
 *
 * Full pipeline: Image → Compress → Encrypt → Audio encode → WAV
 * Reverse:       WAV → Audio decode → Decrypt → Decompress → Image
 *
 * Uses Web Crypto API:
 * - PBKDF2 (100k iterations, SHA-256) for key derivation
 * - AES-GCM (256-bit) for authenticated encryption
 * - CompressionStream (DEFLATE/gzip) for lossless compression
 *
 * Binary format: [SIVA magic 4B][salt 16B][iv 12B][origLen 4B][ciphertext...]
 */

import {
    binaryToAudio,
    audioToBinary,
    generateWavFile,
    parseWavFile,
} from './audioCodec';

// ─── Constants ──────────────────────────────────────────────────────
const MAGIC = new Uint8Array([0x53, 0x49, 0x56, 0x41]); // "SIVA"
const SALT_LENGTH = 16;
const IV_LENGTH = 12;
const HEADER_LENGTH = MAGIC.length + SALT_LENGTH + IV_LENGTH + 4; // 36 bytes
const PBKDF2_ITERATIONS = 100_000;

// ─── Key derivation ─────────────────────────────────────────────────
async function deriveKey(
    passphrase: string,
    salt: Uint8Array
): Promise<CryptoKey> {
    const encoder = new TextEncoder();
    const encoded = encoder.encode(passphrase);
    const keyMaterial = await crypto.subtle.importKey(
        'raw',
        encoded.buffer as ArrayBuffer,
        'PBKDF2',
        false,
        ['deriveKey']
    );

    return crypto.subtle.deriveKey(
        {
            name: 'PBKDF2',
            salt: salt.buffer as ArrayBuffer,
            iterations: PBKDF2_ITERATIONS,
            hash: 'SHA-256',
        },
        keyMaterial,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
    );
}

// ─── Compression ────────────────────────────────────────────────────
async function compressData(data: Uint8Array): Promise<Uint8Array> {
    // Use CompressionStream API if available, fallback to raw
    if (typeof CompressionStream !== 'undefined') {
        const cs = new CompressionStream('gzip');
        const writer = cs.writable.getWriter();
        const reader = cs.readable.getReader();

        const chunks: Uint8Array[] = [];
        const readAll = (async () => {
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                chunks.push(value);
            }
        })();

        writer.write(new Uint8Array(data) as unknown as BufferSource);
        writer.close();
        await readAll;

        const totalLength = chunks.reduce((sum, c) => sum + c.length, 0);
        const result = new Uint8Array(totalLength);
        let offset = 0;
        for (const chunk of chunks) {
            result.set(chunk, offset);
            offset += chunk.length;
        }
        return result;
    }

    // Fallback: no compression
    return data;
}

async function decompressData(data: Uint8Array): Promise<Uint8Array> {
    if (typeof DecompressionStream !== 'undefined') {
        const ds = new DecompressionStream('gzip');
        const writer = ds.writable.getWriter();
        const reader = ds.readable.getReader();

        const chunks: Uint8Array[] = [];
        const readAll = (async () => {
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                chunks.push(value);
            }
        })();

        writer.write(new Uint8Array(data) as unknown as BufferSource);
        writer.close();
        await readAll;

        const totalLength = chunks.reduce((sum, c) => sum + c.length, 0);
        const result = new Uint8Array(totalLength);
        let offset = 0;
        for (const chunk of chunks) {
            result.set(chunk, offset);
            offset += chunk.length;
        }
        return result;
    }

    return data;
}

// ─── Encryption ─────────────────────────────────────────────────────
async function encryptData(
    data: Uint8Array,
    passphrase: string
): Promise<Uint8Array> {
    const salt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
    const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
    const key = await deriveKey(passphrase, salt);

    const ciphertext = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer },
        key,
        data.buffer as ArrayBuffer
    );

    // Build header + ciphertext
    const cipherArray = new Uint8Array(ciphertext);
    const result = new Uint8Array(HEADER_LENGTH + cipherArray.length);
    let offset = 0;

    // Magic
    result.set(MAGIC, offset);
    offset += MAGIC.length;

    // Salt
    result.set(salt, offset);
    offset += SALT_LENGTH;

    // IV
    result.set(iv, offset);
    offset += IV_LENGTH;

    // Original data length (for validation)
    const lenView = new DataView(result.buffer, offset, 4);
    lenView.setUint32(0, data.length, true);
    offset += 4;

    // Ciphertext
    result.set(cipherArray, offset);

    return result;
}

async function decryptData(
    encryptedData: Uint8Array,
    passphrase: string
): Promise<Uint8Array> {
    if (encryptedData.length < HEADER_LENGTH) {
        throw new Error('Invalid encrypted data: too short');
    }

    let offset = 0;

    // Verify magic
    for (let i = 0; i < MAGIC.length; i++) {
        if (encryptedData[offset + i] !== MAGIC[i]) {
            throw new Error('Invalid data format: missing SIVA header');
        }
    }
    offset += MAGIC.length;

    // Extract salt
    const salt = encryptedData.slice(offset, offset + SALT_LENGTH);
    offset += SALT_LENGTH;

    // Extract IV
    const iv = encryptedData.slice(offset, offset + IV_LENGTH);
    offset += IV_LENGTH;

    // Extract original length
    const lenView = new DataView(
        encryptedData.buffer,
        encryptedData.byteOffset + offset,
        4
    );
    const originalLength = lenView.getUint32(0, true);
    offset += 4;

    // Extract ciphertext
    const ciphertext = encryptedData.slice(offset);

    // Derive key and decrypt
    const key = await deriveKey(passphrase, salt);

    try {
        const decrypted = await crypto.subtle.decrypt(
            { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer },
            key,
            ciphertext.buffer as ArrayBuffer
        );

        const result = new Uint8Array(decrypted);

        // Verify length
        if (result.length !== originalLength) {
            throw new Error(
                'Decryption integrity check failed: length mismatch'
            );
        }

        return result;
    } catch (error) {
        if (error instanceof DOMException) {
            throw new Error(
                'Decryption failed: wrong passphrase or corrupted data'
            );
        }
        throw error;
    }
}

// ─── Progress tracking ─────────────────────────────────────────────
export interface PipelineProgress {
    stage: 'reading' | 'compressing' | 'encrypting' | 'encoding' | 'decoding' | 'decrypting' | 'decompressing' | 'reconstructing';
    stageProgress: number; // 0–100
    overallProgress: number; // 0–100
}

// ─── FULL PIPELINE: Image → Audio ──────────────────────────────────
export async function encodeImageToAudio(
    imageFile: File,
    passphrase: string,
    onProgress?: (progress: PipelineProgress) => void
): Promise<{
    wavBlob: Blob;
    originalSize: number;
    compressedSize: number;
    audioSize: number;
    duration: number;
}> {
    // Stage 1: Read image file
    onProgress?.({
        stage: 'reading',
        stageProgress: 0,
        overallProgress: 0,
    });

    const imageData = new Uint8Array(await imageFile.arrayBuffer());
    const originalSize = imageData.length;

    // We need to store original filename + type for perfect reconstruction
    const encoder = new TextEncoder();
    const metaJson = JSON.stringify({
        name: imageFile.name,
        type: imageFile.type,
        size: imageFile.size,
    });
    const metaBytes = encoder.encode(metaJson);

    // Combine: [2-byte meta length][meta][image data]
    const combined = new Uint8Array(2 + metaBytes.length + imageData.length);
    new DataView(combined.buffer).setUint16(0, metaBytes.length, true);
    combined.set(metaBytes, 2);
    combined.set(imageData, 2 + metaBytes.length);

    onProgress?.({
        stage: 'reading',
        stageProgress: 100,
        overallProgress: 10,
    });

    // Stage 2: Compress
    onProgress?.({
        stage: 'compressing',
        stageProgress: 0,
        overallProgress: 10,
    });

    const compressed = await compressData(combined);
    const compressedSize = compressed.length;

    onProgress?.({
        stage: 'compressing',
        stageProgress: 100,
        overallProgress: 30,
    });

    // Stage 3: Encrypt
    onProgress?.({
        stage: 'encrypting',
        stageProgress: 0,
        overallProgress: 30,
    });

    const encrypted = await encryptData(compressed, passphrase);

    onProgress?.({
        stage: 'encrypting',
        stageProgress: 100,
        overallProgress: 50,
    });

    // Stage 4: Encode to audio
    onProgress?.({
        stage: 'encoding',
        stageProgress: 0,
        overallProgress: 50,
    });

    const { samplesL, samplesR, sampleRate } = binaryToAudio(
        encrypted,
        (p) => {
            onProgress?.({
                stage: 'encoding',
                stageProgress: p,
                overallProgress: 50 + (p / 100) * 45,
            });
        }
    );

    // Stage 5: Generate WAV
    const wavBlob = generateWavFile(samplesL, samplesR, sampleRate);
    const audioSize = wavBlob.size;
    const duration = samplesL.length / sampleRate;

    onProgress?.({
        stage: 'encoding',
        stageProgress: 100,
        overallProgress: 100,
    });

    return { wavBlob, originalSize, compressedSize, audioSize, duration };
}

// ─── FULL PIPELINE: Audio → Image ──────────────────────────────────
export async function decodeAudioToImage(
    audioFile: File,
    passphrase: string,
    onProgress?: (progress: PipelineProgress) => void
): Promise<{
    imageBlob: Blob;
    fileName: string;
    mimeType: string;
    imageUrl: string;
}> {
    // Stage 1: Read WAV file
    onProgress?.({
        stage: 'reading',
        stageProgress: 0,
        overallProgress: 0,
    });

    const arrayBuffer = await audioFile.arrayBuffer();
    const { samplesL, sampleRate } = parseWavFile(arrayBuffer);

    onProgress?.({
        stage: 'reading',
        stageProgress: 100,
        overallProgress: 10,
    });

    // Stage 2: Decode audio to binary
    onProgress?.({
        stage: 'decoding',
        stageProgress: 0,
        overallProgress: 10,
    });

    const binaryData = audioToBinary(samplesL, sampleRate, (p) => {
        onProgress?.({
            stage: 'decoding',
            stageProgress: p,
            overallProgress: 10 + (p / 100) * 40,
        });
    });

    if (binaryData.length === 0) {
        throw new Error(
            'Unable to recover a valid encrypted payload from this WAV file.'
        );
    }

    onProgress?.({
        stage: 'decoding',
        stageProgress: 100,
        overallProgress: 50,
    });

    // Stage 3: Decrypt
    onProgress?.({
        stage: 'decrypting',
        stageProgress: 0,
        overallProgress: 50,
    });

    const decrypted = await decryptData(binaryData, passphrase);

    onProgress?.({
        stage: 'decrypting',
        stageProgress: 100,
        overallProgress: 70,
    });

    // Stage 4: Decompress
    onProgress?.({
        stage: 'decompressing',
        stageProgress: 0,
        overallProgress: 70,
    });

    const decompressed = await decompressData(decrypted);

    onProgress?.({
        stage: 'decompressing',
        stageProgress: 100,
        overallProgress: 85,
    });

    // Stage 5: Reconstruct image
    onProgress?.({
        stage: 'reconstructing',
        stageProgress: 0,
        overallProgress: 85,
    });

    // Parse metadata
    const metaLength = new DataView(
        decompressed.buffer,
        decompressed.byteOffset,
        2
    ).getUint16(0, true);
    const decoder = new TextDecoder();
    const metaJson = decoder.decode(
        decompressed.slice(2, 2 + metaLength)
    );
    const meta = JSON.parse(metaJson);

    // Extract image data
    const imageBytes = decompressed.slice(2 + metaLength);
    const imageBlob = new Blob([imageBytes], { type: meta.type || 'image/png' });
    const imageUrl = URL.createObjectURL(imageBlob);

    onProgress?.({
        stage: 'reconstructing',
        stageProgress: 100,
        overallProgress: 100,
    });

    return {
        imageBlob,
        fileName: meta.name || 'recovered-image.png',
        mimeType: meta.type || 'image/png',
        imageUrl,
    };
}

// ─── Utility: Format file size ─────────────────────────────────────
export function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// ─── Utility: Format duration ──────────────────────────────────────
export function formatDuration(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
}
