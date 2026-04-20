import { describe, expect, it } from 'vitest';
import {
    SAMPLE_RATE,
    audioToBinary,
    binaryToAudio,
    generateWavFile,
    parseWavFile,
} from '../utils/audioCodec';

function createPayload(length: number): Uint8Array {
    const bytes = new Uint8Array(length);
    let seed = 0x12345678;

    for (let i = 0; i < length; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        bytes[i] = seed & 0xff;
    }

    return bytes;
}

describe('audioCodec', () => {
    it('round-trips larger payloads through WAV quantization', async () => {
        const payload = createPayload(4096);
        const { samplesL, samplesR } = binaryToAudio(payload);
        const wav = generateWavFile(samplesL, samplesR, SAMPLE_RATE);
        const buffer = await wav.arrayBuffer();
        const { samplesL: restored } = parseWavFile(buffer);

        expect(audioToBinary(restored, SAMPLE_RATE)).toEqual(payload);
    });

    it('decodes correctly when the audio is shifted by leading padding', () => {
        const payload = createPayload(1024);
        const { samplesL } = binaryToAudio(payload);
        const padded = new Float32Array(samplesL.length + 91);

        padded.set(samplesL, 37);

        expect(audioToBinary(padded, SAMPLE_RATE)).toEqual(payload);
    });
});
