import type { Color, Bounds } from './types';
import { blendColor, Colors } from './color';

/**
 * Pure TypeScript pixel buffer for rendering.
 * No Canvas dependency - works in any JS environment.
 */
export class PixelBuffer {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
  
  // Clipping region
  private clipX: number = 0;
  private clipY: number = 0;
  private clipWidth: number;
  private clipHeight: number;
  
  // Transform offset
  private offsetX: number = 0;
  private offsetY: number = 0;
  
  // State stack for push/pop
  private stateStack: Array<{
    clipX: number;
    clipY: number;
    clipWidth: number;
    clipHeight: number;
    offsetX: number;
    offsetY: number;
  }> = [];
  
  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.clipWidth = width;
    this.clipHeight = height;
    // RGBA format, 4 bytes per pixel
    this.data = new Uint8ClampedArray(width * height * 4);
  }
  
  /**
   * Save current transform/clip state
   */
  push(): void {
    this.stateStack.push({
      clipX: this.clipX,
      clipY: this.clipY,
      clipWidth: this.clipWidth,
      clipHeight: this.clipHeight,
      offsetX: this.offsetX,
      offsetY: this.offsetY,
    });
  }
  
  /**
   * Restore previous transform/clip state
   */
  pop(): void {
    const state = this.stateStack.pop();
    if (state) {
      this.clipX = state.clipX;
      this.clipY = state.clipY;
      this.clipWidth = state.clipWidth;
      this.clipHeight = state.clipHeight;
      this.offsetX = state.offsetX;
      this.offsetY = state.offsetY;
    }
  }
  
  /**
   * Translate subsequent draw operations
   */
  translate(x: number, y: number): void {
    this.offsetX += x;
    this.offsetY += y;
  }
  
  /**
   * Set clipping rectangle (in current coordinate space)
   */
  clip(x: number, y: number, width: number, height: number): void {
    // Transform to buffer coordinates
    const absX = this.offsetX + x;
    const absY = this.offsetY + y;
    
    // Intersect with current clip region
    const newX = Math.max(this.clipX, absX);
    const newY = Math.max(this.clipY, absY);
    const newRight = Math.min(this.clipX + this.clipWidth, absX + width);
    const newBottom = Math.min(this.clipY + this.clipHeight, absY + height);
    
    this.clipX = newX;
    this.clipY = newY;
    this.clipWidth = Math.max(0, newRight - newX);
    this.clipHeight = Math.max(0, newBottom - newY);
  }
  
  /**
   * Set a single pixel with alpha blending
   */
  setPixel(x: number, y: number, color: Color): void {
    // Apply transform
    const absX = Math.floor(this.offsetX + x);
    const absY = Math.floor(this.offsetY + y);
    
    // Clip check
    if (absX < this.clipX || absX >= this.clipX + this.clipWidth) return;
    if (absY < this.clipY || absY >= this.clipY + this.clipHeight) return;
    if (absX < 0 || absX >= this.width || absY < 0 || absY >= this.height) return;
    
    const i = (absY * this.width + absX) * 4;
    
    if (color.a === 255) {
      // Opaque - direct write
      this.data[i] = color.r;
      this.data[i + 1] = color.g;
      this.data[i + 2] = color.b;
      this.data[i + 3] = color.a;
    } else if (color.a > 1) {
      // Alpha blend - skip alpha=1 as it produces nearly-black pixels that 
      // Pixlet rounds to pure black
      const dst: Color = {
        r: this.data[i],
        g: this.data[i + 1],
        b: this.data[i + 2],
        a: this.data[i + 3],
      };
      const blended = blendColor(color, dst);
      this.data[i] = blended.r;
      this.data[i + 1] = blended.g;
      this.data[i + 2] = blended.b;
      this.data[i + 3] = blended.a;
    }
    // else: alpha <= 1, treat as fully transparent (don't draw)
  }
  
  /**
   * Get a single pixel's color (without transforms, directly from buffer)
   */
  getPixel(x: number, y: number): Color | null {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return null;
    
    const i = (y * this.width + x) * 4;
    return {
      r: this.data[i],
      g: this.data[i + 1],
      b: this.data[i + 2],
      a: this.data[i + 3],
    };
  }
  
  /**
   * Fill a rectangle with a color
   */
  fillRect(x: number, y: number, width: number, height: number, color: Color): void {
    if (color.a === 0) return;
    
    for (let dy = 0; dy < height; dy++) {
      for (let dx = 0; dx < width; dx++) {
        this.setPixel(x + dx, y + dy, color);
      }
    }
  }
  
  /**
   * Copy another PixelBuffer onto this one
   */
  blit(src: PixelBuffer, x: number, y: number): void {
    for (let sy = 0; sy < src.height; sy++) {
      for (let sx = 0; sx < src.width; sx++) {
        const si = (sy * src.width + sx) * 4;
        const color: Color = {
          r: src.data[si],
          g: src.data[si + 1],
          b: src.data[si + 2],
          a: src.data[si + 3],
        };
        this.setPixel(x + sx, y + sy, color);
      }
    }
  }
  
  /**
   * Clear the entire buffer
   */
  clear(color: Color = Colors.transparent): void {
    for (let i = 0; i < this.data.length; i += 4) {
      this.data[i] = color.r;
      this.data[i + 1] = color.g;
      this.data[i + 2] = color.b;
      this.data[i + 3] = color.a;
    }
  }
  
  /**
   * Create a copy of this buffer
   */
  clone(): PixelBuffer {
    const copy = new PixelBuffer(this.width, this.height);
    copy.data.set(this.data);
    return copy;
  }
  
  /**
   * Get raw RGBA data (for Canvas ImageData or encoding)
   */
  getImageData(): Uint8ClampedArray {
    return this.data;
  }
}
