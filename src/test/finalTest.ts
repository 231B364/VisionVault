import { binaryToAudio, audioToBinary, SAMPLE_RATE, generateWavFile, parseWavFile } from '../utils/audioCodec';

async function verify() {
    // Generate some random bytes
    const original = new Uint8Array(100);
    for (let i = 0; i < 100; i++) original[i] = Math.floor(Math.random() * 256);

    console.log("Original: ", Array.from(original.slice(0, 16)), "...");

    // 1. Encode
    const { samplesL, samplesR } = binaryToAudio(original);

    // 2. Mock WAV Roundtrip (this catches any quantization noise or clipping)
    const blob = generateWavFile(samplesL, samplesR, SAMPLE_RATE);
    const buffer = await blob.arrayBuffer();
    const { samplesL: restoredL } = parseWavFile(buffer);

    console.log("Samples L Length:", restoredL.length);
    let maxAmp = 0;
    for (let i = 0; i < restoredL.length; i++) {
        if (Math.abs(restoredL[i]) > maxAmp) maxAmp = Math.abs(restoredL[i]);
    }
    console.log("Max Amplitude in restored audio:", maxAmp);

    // 3. Decode
    const decoded = audioToBinary(restoredL, SAMPLE_RATE);

    console.log("Decoded:  ", Array.from(decoded.slice(0, 16)), "...");

    // 4. Comparison
    let match = true;
    if (original.length !== decoded.length) {
        console.error(`Length mismatch: ${original.length} vs ${decoded.length}`);
        match = false;
    } else {
        for (let i = 0; i < original.length; i++) {
            if (original[i] !== decoded[i]) {
                console.error(`Mismatch at byte ${i}: ${original[i]} vs ${decoded[i]}`);
                match = false;
                break;
            }
        }
    }

    if (match) {
        console.log("SUCCESS: Bit-perfect reconstruction achieved!");
    } else {
        console.log("FAILURE: Data corrupted during roundtrip.");
        process.exit(1);
    }
}

verify().catch(console.error);
