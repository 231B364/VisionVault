import { describe, it, expect } from 'vitest';

// Test the improved Xorshift128 encryption algorithm

// Improved hash function using djb2 algorithm
function hashString(str: string): number {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash) ^ str.charCodeAt(i);
    hash = hash >>> 0;
  }
  return hash;
}

// Xorshift128 PRNG
class SeededRandom {
  private state: Uint32Array;
  
  constructor(seed: number) {
    this.state = new Uint32Array(4);
    this.state[0] = seed >>> 0;
    this.state[1] = (seed * 1664525 + 1013904223) >>> 0;
    this.state[2] = (this.state[1] * 1664525 + 1013904223) >>> 0;
    this.state[3] = (this.state[2] * 1664525 + 1013904223) >>> 0;
    
    for (let i = 0; i < 20; i++) {
      this.next();
    }
  }
  
  next(): number {
    const s = this.state;
    let t = s[3];
    const x = s[0];
    
    s[3] = s[2];
    s[2] = s[1];
    s[1] = x;
    
    t ^= t << 11;
    t ^= t >>> 8;
    t ^= x ^ (x >>> 19);
    
    s[0] = t >>> 0;
    return t >>> 0;
  }
  
  nextByte(): number {
    return this.next() & 0xFF;
  }
  
  nextRGB(): [number, number, number] {
    const n = this.next();
    return [n & 0xFF, (n >>> 8) & 0xFF, (n >>> 16) & 0xFF];
  }
}

describe('Improved Encryption Algorithm', () => {
  it('should produce deterministic hash from string', () => {
    const hash1 = hashString('testKey123');
    const hash2 = hashString('testKey123');
    expect(hash1).toBe(hash2);
  });

  it('should produce different hashes for different strings', () => {
    const hash1 = hashString('key1');
    const hash2 = hashString('key2');
    expect(hash1).not.toBe(hash2);
  });

  it('should produce deterministic random sequence', () => {
    const rng1 = new SeededRandom(12345);
    const rng2 = new SeededRandom(12345);
    
    const sequence1 = [rng1.nextByte(), rng1.nextByte(), rng1.nextByte()];
    const sequence2 = [rng2.nextByte(), rng2.nextByte(), rng2.nextByte()];
    
    expect(sequence1).toEqual(sequence2);
  });

  it('should produce bytes in valid range 0-255', () => {
    const rng = new SeededRandom(99999);
    
    for (let i = 0; i < 1000; i++) {
      const byte = rng.nextByte();
      expect(byte).toBeGreaterThanOrEqual(0);
      expect(byte).toBeLessThan(256);
    }
  });

  it('should produce well-distributed random bytes', () => {
    const rng = new SeededRandom(42);
    const counts = new Array(256).fill(0);
    const numSamples = 25600;
    
    for (let i = 0; i < numSamples; i++) {
      counts[rng.nextByte()]++;
    }
    
    // Check that distribution is reasonably uniform (each value should appear ~100 times)
    const expectedPerBucket = numSamples / 256;
    const tolerance = expectedPerBucket * 0.5; // 50% tolerance
    
    let inRange = 0;
    for (const count of counts) {
      if (count >= expectedPerBucket - tolerance && count <= expectedPerBucket + tolerance) {
        inRange++;
      }
    }
    
    // At least 90% of buckets should be within tolerance
    expect(inRange).toBeGreaterThan(230);
  });

  it('XOR encryption should be reversible with RGB', () => {
    const originalR = 128;
    const originalG = 64;
    const originalB = 255;
    
    const seed = hashString('mySecretKey_salt_v2');
    const rng = new SeededRandom(seed);
    
    // Encrypt
    const [keyR, keyG, keyB] = rng.nextRGB();
    const encryptedR = originalR ^ keyR;
    const encryptedG = originalG ^ keyG;
    const encryptedB = originalB ^ keyB;
    
    // Decrypt (reset RNG)
    const rng2 = new SeededRandom(seed);
    const [decKeyR, decKeyG, decKeyB] = rng2.nextRGB();
    const decryptedR = encryptedR ^ decKeyR;
    const decryptedG = encryptedG ^ decKeyG;
    const decryptedB = encryptedB ^ decKeyB;
    
    expect(decryptedR).toBe(originalR);
    expect(decryptedG).toBe(originalG);
    expect(decryptedB).toBe(originalB);
  });

  it('different keys should produce different encrypted values', () => {
    const originalValue = 128;
    
    const rng1 = new SeededRandom(hashString('key1'));
    const rng2 = new SeededRandom(hashString('key2'));
    
    const encrypted1 = originalValue ^ rng1.nextByte();
    const encrypted2 = originalValue ^ rng2.nextByte();
    
    expect(encrypted1).not.toBe(encrypted2);
  });

  it('should handle full pixel array encryption/decryption', () => {
    // Simulate a 2x2 image (4 pixels with RGBA)
    const originalPixels = [
      255, 0, 0, 255,    // Red pixel
      0, 255, 0, 255,    // Green pixel
      0, 0, 255, 255,    // Blue pixel
      255, 255, 0, 255,  // Yellow pixel
    ];
    
    const seed = hashString('testEncryptionKey_salt_v2');
    
    // Encrypt
    const rng = new SeededRandom(seed);
    const encrypted = [...originalPixels];
    for (let i = 0; i < encrypted.length; i += 4) {
      const [rKey, gKey, bKey] = rng.nextRGB();
      encrypted[i] = encrypted[i] ^ rKey;
      encrypted[i + 1] = encrypted[i + 1] ^ gKey;
      encrypted[i + 2] = encrypted[i + 2] ^ bKey;
    }
    
    // Verify encryption changed at least some values
    const hasChanges = encrypted.some((val, i) => i % 4 !== 3 && val !== originalPixels[i]);
    expect(hasChanges).toBe(true);
    
    // Decrypt
    const rng2 = new SeededRandom(seed);
    const decrypted = [...encrypted];
    for (let i = 0; i < decrypted.length; i += 4) {
      const [rKey, gKey, bKey] = rng2.nextRGB();
      decrypted[i] = decrypted[i] ^ rKey;
      decrypted[i + 1] = decrypted[i + 1] ^ gKey;
      decrypted[i + 2] = decrypted[i + 2] ^ bKey;
    }
    
    // Verify decryption restored original
    expect(decrypted).toEqual(originalPixels);
  });

  it('encrypted values should look random (high entropy)', () => {
    // Create a solid color image (all same values)
    const solidColor = new Array(400).fill(0).map((_, i) => i % 4 === 3 ? 255 : 128);
    
    const seed = hashString('entropyTest_salt_v2');
    const rng = new SeededRandom(seed);
    const encrypted: number[] = [...solidColor];
    
    for (let i = 0; i < encrypted.length; i += 4) {
      const [rKey, gKey, bKey] = rng.nextRGB();
      encrypted[i] = encrypted[i] ^ rKey;
      encrypted[i + 1] = encrypted[i + 1] ^ gKey;
      encrypted[i + 2] = encrypted[i + 2] ^ bKey;
    }
    
    // Count unique RGB values - should be many different values, not just one
    const uniqueValues = new Set<string>();
    for (let i = 0; i < encrypted.length; i += 4) {
      uniqueValues.add(`${encrypted[i]},${encrypted[i+1]},${encrypted[i+2]}`);
    }
    
    // A solid 10x10 image (100 pixels) encrypted should have many unique colors
    expect(uniqueValues.size).toBeGreaterThan(50);
  });
});
