/**
 * Audio Codec — Robust OFDM with Cyclic Prefix
 * 
 * Strategy:
 * - Frame size (N) = 256 samples
 * - Cyclic Prefix (CP) = 64 samples (Tolerates ±32 sample sync error)
 * - Total Symbol Length = 320 samples
 * - 8 bytes per frame (64 bits)
 * - Frequency Bins (32 to 95) => 2.7kHz to 8.2kHz (Stable audio spectrum)
 * - Sync: Dual-tone Barker frame with plateau-midpoint detection
 */

const SAMPLE_RATE = 22050;
const FRAME_SIZE = 256;
const CYCLIC_PREFIX = 64;
const SYMBOL_LENGTH = FRAME_SIZE + CYCLIC_PREFIX;
const DATA_BIN_START = 32;
const DATA_BIN_COUNT = 64;
const SYNC_BINS = [12, 18] as const;
const MAX_PAYLOAD_BYTES = 10 * 1024 * 1024;
const SYNC_CANDIDATE_LIMIT = 12;
const SYNC_SEARCH_SECONDS = 5;
const MIN_SYNC_CORRELATION = 0.9;

/**
 * Goertzel Algorithm
 * Magnitude squared of bin k in an N-sample window
 */
function goertzel(samples: Float32Array, start: number, k: number): number {
    const w = (2 * Math.PI * k) / FRAME_SIZE;
    const coeff = 2 * Math.cos(w);
    let s0 = 0, s1 = 0, s2 = 0;
    for (let i = 0; i < FRAME_SIZE; i++) {
        const idx = start + i;
        s0 = (samples[idx] || 0) + coeff * s1 - s2;
        s2 = s1;
        s1 = s0;
    }
    return s1 * s1 + s2 * s2 - coeff * s1 * s2;
}

function buildSyncFrame(): Float32Array {
    const sync = new Float32Array(SYMBOL_LENGTH);

    for (let i = 0; i < FRAME_SIZE; i++) {
        const sample = SYNC_BINS.reduce((sum, bin) => {
            return sum + Math.cos((2 * Math.PI * bin * i) / FRAME_SIZE);
        }, 0) / 4.0;

        sync[i + CYCLIC_PREFIX] = sample;

        if (i < CYCLIC_PREFIX) {
            const cpSample = SYNC_BINS.reduce((sum, bin) => {
                return (
                    sum +
                    Math.cos(
                        (2 * Math.PI * bin * (i + FRAME_SIZE - CYCLIC_PREFIX)) /
                        FRAME_SIZE
                    )
                );
            }, 0) / 4.0;

            sync[i] = cpSample;
        }
    }

    return sync;
}

function normalizedCorrelation(
    samples: Float32Array,
    start: number,
    template: Float32Array
): number {
    if (start < 0 || start + template.length > samples.length) return 0;

    let dot = 0;
    let signalEnergy = 0;
    let templateEnergy = 0;

    for (let i = 0; i < template.length; i++) {
        const signal = samples[start + i];
        const ref = template[i];
        dot += signal * ref;
        signalEnergy += signal * signal;
        templateEnergy += ref * ref;
    }

    if (signalEnergy === 0 || templateEnergy === 0) return 0;
    return Math.abs(dot) / Math.sqrt(signalEnergy * templateEnergy);
}

function decodeFrameBytes(samples: Float32Array, start: number): number[] {
    const powers = new Array<number>(DATA_BIN_COUNT);
    for (let i = 0; i < DATA_BIN_COUNT; i++) {
        powers[i] = goertzel(samples, start + CYCLIC_PREFIX, DATA_BIN_START + i);
    }

    const sorted = [...powers].sort((a, b) => b - a);
    let threshold = sorted[0] ?? 0;
    let maxGap = Number.NEGATIVE_INFINITY;

    for (let i = 0; i < sorted.length - 1; i++) {
        const gap =
            Math.log(sorted[i] + 1e-9) - Math.log(sorted[i + 1] + 1e-9);
        if (gap > maxGap) {
            maxGap = gap;
            threshold = (sorted[i] + sorted[i + 1]) / 2;
        }
    }

    const bytes = new Array<number>(8).fill(0);
    for (let byteIndex = 0; byteIndex < 8; byteIndex++) {
        let byte = 0;
        for (let bit = 0; bit < 8; bit++) {
            if (powers[byteIndex * 8 + bit] > threshold) byte |= (1 << bit);
        }
        bytes[byteIndex] = byte;
    }

    return bytes;
}

function decodeFromStart(
    samples: Float32Array,
    start: number,
    syncFrame: Float32Array,
    onProgress?: (p: number) => void
): Uint8Array | null {
    let cursor = start + SYMBOL_LENGTH;
    const decoded: number[] = [];
    let expected = -1;
    let footerStart = -1;

    while (cursor + SYMBOL_LENGTH <= samples.length) {
        decoded.push(...decodeFrameBytes(samples, cursor));
        cursor += SYMBOL_LENGTH;

        if (expected === -1 && decoded.length >= 4) {
            expected = new DataView(new Uint8Array(decoded.slice(0, 4)).buffer)
                .getUint32(0, true);

            if (expected < 0 || expected > MAX_PAYLOAD_BYTES) return null;

            const frameCount = Math.ceil((4 + expected) / 8);
            footerStart = start + (frameCount + 1) * SYMBOL_LENGTH;

            if (footerStart + SYMBOL_LENGTH > samples.length) return null;
        }

        if (expected !== -1) {
            onProgress?.(
                Math.min(99, (decoded.length / Math.max(4 + expected, 1)) * 100)
            );

            if (decoded.length >= expected + 4) {
                const footerCorrelation = normalizedCorrelation(
                    samples,
                    footerStart,
                    syncFrame
                );
                if (footerCorrelation < MIN_SYNC_CORRELATION) return null;
                return new Uint8Array(decoded.slice(4, 4 + expected));
            }
        }
    }

    return null;
}

function findSyncCandidates(samples: Float32Array, sr: number, syncFrame: Float32Array): number[] {
    const searchLimit = Math.min(
        samples.length - syncFrame.length,
        sr * SYNC_SEARCH_SECONDS
    );

    const scored: Array<{ start: number; score: number }> = [];

    for (let i = 0; i <= searchLimit; i++) {
        const score = normalizedCorrelation(samples, i, syncFrame);
        if (score < 0.15) continue;

        const existing = scored.find((entry) => Math.abs(entry.start - i) < SYMBOL_LENGTH / 2);
        if (existing) {
            if (score > existing.score) {
                existing.start = i;
                existing.score = score;
            }
            continue;
        }

        scored.push({ start: i, score });
        scored.sort((a, b) => b.score - a.score);
        if (scored.length > SYNC_CANDIDATE_LIMIT) scored.length = SYNC_CANDIDATE_LIMIT;
    }

    const starts = scored.map((entry) => entry.start);
    if (!starts.includes(0)) starts.push(0);
    return starts.sort((a, b) => a - b);
}

/**
 * ENCODE: Binary → Audio
 */
export function binaryToAudio(data: Uint8Array, onProgress?: (p: number) => void): { samplesL: Float32Array; samplesR: Float32Array; sampleRate: number } {
    // Prefix payload with 4-byte length header
    const payload = new Uint8Array(4 + data.length);
    new DataView(payload.buffer).setUint32(0, data.length, true);
    payload.set(data, 4);

    const numFrames = Math.ceil(payload.length / 8);
    const total = (2 + numFrames) * SYMBOL_LENGTH;
    const samples = new Float32Array(total);
    const sync = buildSyncFrame();

    samples.set(sync, 0); // Header sync
    let offset = SYMBOL_LENGTH;

    for (let f = 0; f < numFrames; f++) {
        const frame = new Float32Array(SYMBOL_LENGTH);
        const active: number[] = [];
        for (let b = 0; b < 8; b++) {
            const byte = payload[f * 8 + b] || 0;
            for (let bit = 0; bit < 8; bit++) {
                if (byte & (1 << bit)) active.push(DATA_BIN_START + b * 8 + bit);
            }
        }

        // Scale each frame by its actual bin count so dense encrypted payloads do not clip.
        const scale = active.length > 0 ? 0.85 / active.length : 0;

        for (let i = 0; i < FRAME_SIZE; i++) {
            let sum = 0;
            for (const k of active) {
                sum += Math.cos((2 * Math.PI * k * i) / FRAME_SIZE + (k * 137) % 6.28);
            }
            frame[i + CYCLIC_PREFIX] = sum * scale;

            if (i < CYCLIC_PREFIX) {
                let cpS = 0;
                for (const k of active) {
                    cpS += Math.cos(
                        (2 * Math.PI * k * (i + FRAME_SIZE - CYCLIC_PREFIX)) /
                        FRAME_SIZE +
                        (k * 137) % 6.28
                    );
                }
                frame[i] = cpS * scale;
            }
        }
        samples.set(frame, offset);
        offset += SYMBOL_LENGTH;
        if (onProgress && f % 100 === 0) onProgress((f / numFrames) * 100);
    }
    samples.set(sync, offset); // Footer sync
    onProgress?.(100);
    return { samplesL: samples, samplesR: samples, sampleRate: SAMPLE_RATE };
}

/**
 * DECODE: Audio → Binary
 */
export function audioToBinary(samples: Float32Array, sr: number, onProgress?: (p: number) => void): Uint8Array {
    const syncFrame = buildSyncFrame();
    const candidates = findSyncCandidates(samples, sr, syncFrame);

    for (const start of candidates) {
        const decoded = decodeFromStart(samples, start, syncFrame, onProgress);
        if (decoded) {
            onProgress?.(100);
            return decoded;
        }
    }

    onProgress?.(100);
    return new Uint8Array(0);
}

export function generateWavFile(l: Float32Array, r: Float32Array, sr: number): Blob {
    const size = l.length * 4;
    const b = new ArrayBuffer(44 + size), v = new DataView(b);
    const s = (o: number, st: string) => { for (let i = 0; i < st.length; i++) v.setUint8(o + i, st.charCodeAt(i)); };
    s(0, 'RIFF'); v.setUint32(4, 36 + size, true); s(8, 'WAVE'); s(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, sr, true);
    v.setUint32(28, sr * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, size, true);
    for (let i = 0; i < l.length; i++) {
        v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, l[i])) * 32767, true);
        v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, r[i])) * 32767, true);
    }
    return new Blob([b], { type: 'audio/wav' });
}

export function parseWavFile(b: ArrayBuffer): { samplesL: Float32Array; samplesR: Float32Array; sampleRate: number } {
    const v = new DataView(b);
    // RIFF header
    if (String.fromCharCode(v.getUint8(0), v.getUint8(1), v.getUint8(2), v.getUint8(3)) !== 'RIFF') {
        throw new Error('Invalid WAV file');
    }

    let offset = 12; // start after RIFF header
    let fmtChunkFound = false;
    let dataOffset = -1;
    let dataLength = 0;
    let sampleRate = 22050;
    let numChannels = 2;
    let bitsPerSample = 16;

    while (offset < v.byteLength - 8) {
        const chunkId = String.fromCharCode(
            v.getUint8(offset),
            v.getUint8(offset + 1),
            v.getUint8(offset + 2),
            v.getUint8(offset + 3)
        );
        const chunkSize = v.getUint32(offset + 4, true);
        const chunkDataStart = offset + 8;

        if (chunkId === 'fmt ') {
            fmtChunkFound = true;
            const audioFormat = v.getUint16(chunkDataStart, true);
            numChannels = v.getUint16(chunkDataStart + 2, true);
            sampleRate = v.getUint32(chunkDataStart + 4, true);
            bitsPerSample = v.getUint16(chunkDataStart + 14, true);
            // only PCM (1) is supported here; other formats may require more handling
            if (audioFormat !== 1 && audioFormat !== 0) {
                // non-PCM: try to continue but may fail
            }
        } else if (chunkId === 'data') {
            dataOffset = chunkDataStart;
            dataLength = chunkSize;
            break; // we can stop once we find data
        }

        offset = chunkDataStart + chunkSize;
    }

    if (dataOffset === -1) throw new Error('WAV data chunk not found');

    // Interpret samples according to channels and bitsPerSample
    const bytesPerSample = bitsPerSample / 8;
    const frameCount = Math.floor(dataLength / (bytesPerSample * numChannels));
    const samplesL = new Float32Array(frameCount);
    const samplesR = new Float32Array(frameCount);

    for (let i = 0; i < frameCount; i++) {
        const base = dataOffset + i * bytesPerSample * numChannels;
        if (bytesPerSample === 1) {
            // 8-bit PCM unsigned
            const s1 = v.getUint8(base) - 128;
            samplesL[i] = s1 / 128;
            if (numChannels > 1) {
                const s2 = v.getUint8(base + 1) - 128;
                samplesR[i] = s2 / 128;
            } else {
                samplesR[i] = samplesL[i];
            }
        } else if (bytesPerSample === 2) {
            // 16-bit PCM signed
            const s1 = v.getInt16(base, true);
            samplesL[i] = s1 / 32767;
            if (numChannels > 1) {
                const s2 = v.getInt16(base + 2, true);
                samplesR[i] = s2 / 32767;
            } else {
                samplesR[i] = samplesL[i];
            }
        } else {
            // unsupported bit depth
            throw new Error('Unsupported WAV bit depth: ' + bitsPerSample);
        }
    }

    return { samplesL, samplesR, sampleRate };
}

export function getAudioDuration(n: number, sampleRate: number = SAMPLE_RATE): number { return n / sampleRate; }
export { SAMPLE_RATE };
