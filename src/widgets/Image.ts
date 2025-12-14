import type { Widget, Bounds, Color } from '../core/types';
import type { PixelBuffer } from '../core/PixelBuffer';
import { registerWidget, type WidgetNode } from '../core/render';

export interface ImageProps {
  src: string;           // Base64 encoded image data (PNG, GIF, etc.)
  width?: number;        // Optional: scale to this width
  height?: number;       // Optional: scale to this height
}

// Decoded image data
interface DecodedImage {
  width: number;
  height: number;
  pixels: Color[];  // RGBA pixels, row by row
}

// Decode base64 string to Uint8Array
function decodeBase64(base64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(base64, 'base64'));
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

// PNG decoder - uses Bun's native zlib
function decodePNG(data: Uint8Array): DecodedImage {
  // PNG signature check
  const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
  for (let i = 0; i < 8; i++) {
    if (data[i] !== PNG_SIGNATURE[i]) {
      throw new Error('Invalid PNG signature');
    }
  }
  
  let offset = 8;
  let width = 0;
  let height = 0;
  let colorType = 0;
  let palette: Color[] = [];
  let transparency: number[] | null = null;
  const idatChunks: Uint8Array[] = [];
  
  // Read chunks
  while (offset < data.length) {
    const length = (data[offset] << 24) | (data[offset + 1] << 16) | (data[offset + 2] << 8) | data[offset + 3];
    const type = String.fromCharCode(data[offset + 4], data[offset + 5], data[offset + 6], data[offset + 7]);
    const chunkData = data.slice(offset + 8, offset + 8 + length);
    
    if (type === 'IHDR') {
      width = (chunkData[0] << 24) | (chunkData[1] << 16) | (chunkData[2] << 8) | chunkData[3];
      height = (chunkData[4] << 24) | (chunkData[5] << 16) | (chunkData[6] << 8) | chunkData[7];
      colorType = chunkData[9];
    } else if (type === 'PLTE') {
      for (let i = 0; i < chunkData.length; i += 3) {
        palette.push({ r: chunkData[i], g: chunkData[i + 1], b: chunkData[i + 2], a: 255 });
      }
    } else if (type === 'tRNS') {
      if (colorType === 3) {
        transparency = Array.from(chunkData);
      }
    } else if (type === 'IDAT') {
      idatChunks.push(chunkData);
    } else if (type === 'IEND') {
      break;
    }
    
    offset += 12 + length;
  }
  
  // Combine and decompress IDAT chunks
  const totalLength = idatChunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const compressedData = new Uint8Array(totalLength);
  let pos = 0;
  for (const chunk of idatChunks) {
    compressedData.set(chunk, pos);
    pos += chunk.length;
  }
  
  // Decompress using Bun's native zlib (skip zlib header/footer)
  const deflateData = compressedData.slice(2, -4);
  const decompressed = new Uint8Array(Bun.inflateSync(deflateData.buffer as ArrayBuffer));
  
  // Apply transparency to palette
  if (transparency && palette.length > 0) {
    for (let i = 0; i < transparency.length && i < palette.length; i++) {
      palette[i].a = transparency[i];
    }
  }
  
  // Calculate bytes per pixel
  const bytesPerPixel = colorType === 6 ? 4 : colorType === 2 ? 3 : colorType === 4 ? 2 : 1;
  const scanlineLength = width * bytesPerPixel;
  
  // Reconstruct pixels with PNG filter
  const reconstructed = new Uint8Array(height * scanlineLength);
  
  for (let y = 0; y < height; y++) {
    const filterType = decompressed[y * (scanlineLength + 1)];
    const scanlineStart = y * (scanlineLength + 1) + 1;
    const outStart = y * scanlineLength;
    const prevStart = (y - 1) * scanlineLength;
    
    for (let x = 0; x < scanlineLength; x++) {
      const raw = decompressed[scanlineStart + x];
      const a = x >= bytesPerPixel ? reconstructed[outStart + x - bytesPerPixel] : 0;
      const b = y > 0 ? reconstructed[prevStart + x] : 0;
      const c = (x >= bytesPerPixel && y > 0) ? reconstructed[prevStart + x - bytesPerPixel] : 0;
      
      let value: number;
      switch (filterType) {
        case 0: value = raw; break;
        case 1: value = (raw + a) & 0xff; break;
        case 2: value = (raw + b) & 0xff; break;
        case 3: value = (raw + Math.floor((a + b) / 2)) & 0xff; break;
        case 4: value = (raw + paethPredictor(a, b, c)) & 0xff; break;
        default: value = raw;
      }
      reconstructed[outStart + x] = value;
    }
  }
  
  // Convert to RGBA pixels
  const pixels: Color[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * scanlineLength + x * bytesPerPixel;
      let r: number, g: number, b: number, a: number;
      
      if (colorType === 6) {
        r = reconstructed[idx]; g = reconstructed[idx + 1]; b = reconstructed[idx + 2]; a = reconstructed[idx + 3];
      } else if (colorType === 2) {
        r = reconstructed[idx]; g = reconstructed[idx + 1]; b = reconstructed[idx + 2]; a = 255;
      } else if (colorType === 4) {
        r = g = b = reconstructed[idx]; a = reconstructed[idx + 1];
      } else if (colorType === 3 && palette.length > 0) {
        const c = palette[reconstructed[idx]] || { r: 0, g: 0, b: 0, a: 255 };
        r = c.r; g = c.g; b = c.b; a = c.a;
      } else {
        r = g = b = reconstructed[idx]; a = 255;
      }
      pixels.push({ r, g, b, a });
    }
  }
  
  return { width, height, pixels };
}

function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/**
 * Resize image using nearest-neighbor with area averaging.
 * Matches Go's github.com/nfnt/resize NearestNeighbor algorithm.
 */
function resizeImage(src: DecodedImage, dstW: number, dstH: number): DecodedImage {
  const { width: srcW, height: srcH, pixels: srcPixels } = src;
  
  // No resize needed
  if (dstW === srcW && dstH === srcH) {
    return src;
  }
  
  const scaleX = srcW / dstW;
  const scaleY = srcH / dstH;
  
  // Calculate filter length (for downscaling, this determines how many source pixels to average)
  const filterLengthX = Math.max(Math.ceil(scaleX), 1);
  const filterLengthY = Math.max(Math.ceil(scaleY), 1);
  
  // First pass: resize horizontally
  const intermediate: Color[] = new Array(srcH * dstW);
  for (let y = 0; y < srcH; y++) {
    for (let x = 0; x < dstW; x++) {
      // Calculate which source pixels to sample (matches Go resize library)
      const interpX = scaleX * (x + 0.5) - 0.5;
      const startX = Math.floor(interpX) - Math.floor(filterLengthX / 2) + 1;
      
      let r = 0, g = 0, b = 0, a = 0, count = 0;
      for (let i = 0; i < filterLengthX; i++) {
        const srcX = Math.max(0, Math.min(srcW - 1, startX + i));
        const p = srcPixels[y * srcW + srcX];
        r += p.r; g += p.g; b += p.b; a += p.a;
        count++;
      }
      
      intermediate[y * dstW + x] = {
        r: Math.round(r / count),
        g: Math.round(g / count),
        b: Math.round(b / count),
        a: Math.round(a / count),
      };
    }
  }
  
  // Second pass: resize vertically
  const dstPixels: Color[] = new Array(dstH * dstW);
  for (let y = 0; y < dstH; y++) {
    for (let x = 0; x < dstW; x++) {
      const interpY = scaleY * (y + 0.5) - 0.5;
      const startY = Math.floor(interpY) - Math.floor(filterLengthY / 2) + 1;
      
      let r = 0, g = 0, b = 0, a = 0, count = 0;
      for (let i = 0; i < filterLengthY; i++) {
        const srcY = Math.max(0, Math.min(srcH - 1, startY + i));
        const p = intermediate[srcY * dstW + x];
        r += p.r; g += p.g; b += p.b; a += p.a;
        count++;
      }
      
      dstPixels[y * dstW + x] = {
        r: Math.round(r / count),
        g: Math.round(g / count),
        b: Math.round(b / count),
        a: Math.round(a / count),
      };
    }
  }
  
  return { width: dstW, height: dstH, pixels: dstPixels };
}

class ImageWidget implements Widget {
  private imageData: DecodedImage | null = null;
  private scaledData: DecodedImage | null = null;
  private targetWidth: number | undefined;
  private targetHeight: number | undefined;
  
  constructor(node: WidgetNode) {
    this.targetWidth = node.props.width;
    this.targetHeight = node.props.height;
    
    try {
      const base64 = node.props.src as string;
      if (!base64) return;
      this.imageData = decodePNG(decodeBase64(base64));
      
      // Pre-scale image if dimensions specified (matches Pixlet behavior)
      const { width: dstW, height: dstH } = this.getDisplaySize();
      if (dstW !== this.imageData.width || dstH !== this.imageData.height) {
        this.scaledData = resizeImage(this.imageData, dstW, dstH);
      }
    } catch (e) {
      console.warn('Image decode error:', e instanceof Error ? e.message : e);
    }
  }
  
  private getDisplaySize(): { width: number; height: number } {
    if (!this.imageData) return { width: this.targetWidth ?? 0, height: this.targetHeight ?? 0 };
    
    const { width: srcW, height: srcH } = this.imageData;
    if (this.targetWidth && this.targetHeight) return { width: this.targetWidth, height: this.targetHeight };
    if (this.targetWidth) return { width: this.targetWidth, height: Math.round(srcH * this.targetWidth / srcW) };
    if (this.targetHeight) return { width: Math.round(srcW * this.targetHeight / srcH), height: this.targetHeight };
    return { width: srcW, height: srcH };
  }
  
  paintBounds(_bounds: Bounds, _frameIdx: number): Bounds {
    const { width, height } = this.getDisplaySize();
    return { x: 0, y: 0, width, height };
  }
  
  paint(buf: PixelBuffer, _bounds: Bounds, _frameIdx: number): void {
    const data = this.scaledData || this.imageData;
    if (!data) return;
    
    const { width, height, pixels } = data;
    
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const pixel = pixels[y * width + x];
        if (pixel?.a > 0) buf.setPixel(x, y, pixel);
      }
    }
  }
  
  frameCount(): number { return 1; }
}

registerWidget('Image', (node) => new ImageWidget(node));

export function Image(props: ImageProps): any {
  return { type: 'Image', props, children: [] };
}
