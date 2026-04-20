// Improved hash function using djb2 algorithm
function hashString(str: string): number {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash) ^ str.charCodeAt(i);
    hash = hash >>> 0; // Convert to unsigned 32-bit
  }
  return hash;
}

// Xorshift128 PRNG - much better randomness than LCG
class SeededRandom {
  private state: Uint32Array;
  
  constructor(seed: number) {
    // Initialize state with seed spread across 4 values
    this.state = new Uint32Array(4);
    this.state[0] = seed >>> 0;
    this.state[1] = (seed * 1664525 + 1013904223) >>> 0;
    this.state[2] = (this.state[1] * 1664525 + 1013904223) >>> 0;
    this.state[3] = (this.state[2] * 1664525 + 1013904223) >>> 0;
    
    // Warm up the generator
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
  
  // Generate 3 bytes at once for RGB
  nextRGB(): [number, number, number] {
    const n = this.next();
    return [
      n & 0xFF,
      (n >>> 8) & 0xFF,
      (n >>> 16) & 0xFF
    ];
  }
}

export interface ProcessedImage {
  id: string;
  originalName: string;
  originalDataUrl: string;
  processedDataUrl: string;
  width: number;
  height: number;
}

export async function processImage(
  file: File,
  secretKey: string,
  mode: 'encrypt' | 'decrypt',
  onProgress?: (progress: number) => void
): Promise<ProcessedImage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      const img = new Image();
      
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          
          if (!ctx) {
            reject(new Error('Failed to get canvas context'));
            return;
          }
          
          canvas.width = img.width;
          canvas.height = img.height;
          
          // Draw image to canvas
          ctx.drawImage(img, 0, 0);
          
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const pixels = imageData.data;
          
          // Create seeded random generator from key
          // Add mode to the key to ensure different sequence isn't needed for decrypt
          const seed = hashString(secretKey + '_salt_v2');
          const rng = new SeededRandom(seed);
          
          const totalPixels = pixels.length / 4;
          let lastReportedProgress = 0;
          
          // Process pixels in chunks for better performance
          const CHUNK_SIZE = 4096;
          
          for (let i = 0; i < pixels.length; i += 4) {
            // Get random values for this pixel
            const [rKey, gKey, bKey] = rng.nextRGB();
            
            // XOR each color channel
            pixels[i] = pixels[i] ^ rKey;       // R
            pixels[i + 1] = pixels[i + 1] ^ gKey; // G
            pixels[i + 2] = pixels[i + 2] ^ bKey; // B
            // Alpha stays unchanged
            
            // Report progress less frequently for performance
            if (onProgress) {
              const pixelIndex = i / 4;
              const progress = (pixelIndex / totalPixels) * 100;
              if (progress - lastReportedProgress >= 5) {
                onProgress(progress);
                lastReportedProgress = progress;
              }
            }
          }
          
          // Put the modified pixels back
          ctx.putImageData(imageData, 0, 0);
          
          // Always output as PNG to preserve exact pixel values
          const processedDataUrl = canvas.toDataURL('image/png', 1.0);
          
          if (onProgress) {
            onProgress(100);
          }
          
          resolve({
            id: crypto.randomUUID(),
            originalName: file.name,
            originalDataUrl: e.target?.result as string,
            processedDataUrl,
            width: img.width,
            height: img.height,
          });
        } catch (error) {
          console.error('Image processing error:', error);
          reject(error);
        }
      };
      
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = e.target?.result as string;
    };
    
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export async function processImages(
  files: File[],
  secretKey: string,
  mode: 'encrypt' | 'decrypt',
  onProgress?: (fileIndex: number, progress: number) => void
): Promise<ProcessedImage[]> {
  const results: ProcessedImage[] = [];
  
  for (let i = 0; i < files.length; i++) {
    const result = await processImage(
      files[i],
      secretKey,
      mode,
      (progress) => onProgress?.(i, progress)
    );
    results.push(result);
  }
  
  return results;
}

export function downloadImage(dataUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function downloadAllImages(images: ProcessedImage[], prefix: string): Promise<void> {
  for (const image of images) {
    const baseName = image.originalName.replace(/\.[^/.]+$/, '');
    downloadImage(image.processedDataUrl, `${prefix}_${baseName}.png`);
    // Small delay between downloads
    await new Promise(resolve => setTimeout(resolve, 200));
  }
}
