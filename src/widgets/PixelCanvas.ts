import type { Widget, Bounds } from '../core/types';
import type { PixelBuffer } from '../core/PixelBuffer';
import { registerWidget, type WidgetNode } from '../core/render';
import { parseColor, type ColorString } from '../core/color';

/**
 * Drawing context for PixelCanvas.
 * Provides simple primitives for pixel-level drawing.
 */
export interface CanvasContext {
  /** Canvas width in pixels */
  width: number;
  /** Canvas height in pixels */
  height: number;
  /** Current frame index (for animations) */
  frameIdx: number;
  
  /** Set a single pixel */
  setPixel(x: number, y: number, color: ColorString): void;
  
  /** Draw a filled rectangle */
  fillRect(x: number, y: number, w: number, h: number, color: ColorString): void;
  
  /** Draw a horizontal line */
  hLine(x: number, y: number, length: number, color: ColorString): void;
  
  /** Draw a vertical line */
  vLine(x: number, y: number, length: number, color: ColorString): void;
  
  /** Draw an unfilled rectangle (border only) */
  strokeRect(x: number, y: number, w: number, h: number, color: ColorString, thickness?: number): void;
  
  /** Clear the canvas (fill with transparent or specified color) */
  clear(color?: ColorString): void;
}

export interface PixelCanvasProps {
  /** Width of the canvas (default: 64) */
  width?: number;
  /** Height of the canvas (default: 32) */
  height?: number;
  /** Background color (default: transparent) */
  background?: ColorString;
  /** Drawing function called for each frame */
  draw: (ctx: CanvasContext) => void;
}

/**
 * PixelCanvas widget for custom pixel-level drawing.
 * 
 * Usage:
 * ```tsx
 * <PixelCanvas
 *   width={64}
 *   height={32}
 *   draw={(ctx) => {
 *     ctx.fillRect(10, 10, 20, 10, '#ff0000');
 *     ctx.setPixel(5, 5, '#00ff00');
 *   }}
 * />
 * ```
 */
class PixelCanvasWidget implements Widget {
  private width: number;
  private height: number;
  private background?: ColorString;
  private drawFn: (ctx: CanvasContext) => void;
  
  constructor(node: WidgetNode) {
    this.width = node.props.width ?? 64;
    this.height = node.props.height ?? 32;
    this.background = node.props.background;
    this.drawFn = node.props.draw;
    
    if (typeof this.drawFn !== 'function') {
      throw new Error('PixelCanvas requires a draw function');
    }
  }
  
  paintBounds(_bounds: Bounds, _frameIdx: number): Bounds {
    return { x: 0, y: 0, width: this.width, height: this.height };
  }
  
  paint(buf: PixelBuffer, bounds: Bounds, frameIdx: number): void {
    const w = Math.min(this.width, bounds.width);
    const h = Math.min(this.height, bounds.height);
    
    // Fill background if specified
    if (this.background) {
      const bg = parseColor(this.background);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          buf.setPixel(x, y, bg);
        }
      }
    }
    
    // Create context for drawing
    const ctx: CanvasContext = {
      width: w,
      height: h,
      frameIdx,
      
      setPixel(x: number, y: number, color: ColorString) {
        if (x >= 0 && x < w && y >= 0 && y < h) {
          buf.setPixel(x, y, parseColor(color));
        }
      },
      
      fillRect(x: number, y: number, rw: number, rh: number, color: ColorString) {
        const c = parseColor(color);
        for (let dy = 0; dy < rh; dy++) {
          for (let dx = 0; dx < rw; dx++) {
            const px = x + dx;
            const py = y + dy;
            if (px >= 0 && px < w && py >= 0 && py < h) {
              buf.setPixel(px, py, c);
            }
          }
        }
      },
      
      hLine(x: number, y: number, length: number, color: ColorString) {
        const c = parseColor(color);
        for (let i = 0; i < length; i++) {
          const px = x + i;
          if (px >= 0 && px < w && y >= 0 && y < h) {
            buf.setPixel(px, y, c);
          }
        }
      },
      
      vLine(x: number, y: number, length: number, color: ColorString) {
        const c = parseColor(color);
        for (let i = 0; i < length; i++) {
          const py = y + i;
          if (x >= 0 && x < w && py >= 0 && py < h) {
            buf.setPixel(x, py, c);
          }
        }
      },
      
      strokeRect(x: number, y: number, rw: number, rh: number, color: ColorString, thickness = 1) {
        const c = parseColor(color);
        for (let t = 0; t < thickness; t++) {
          // Top and bottom
          for (let dx = 0; dx < rw; dx++) {
            const px = x + dx;
            if (px >= 0 && px < w) {
              if (y + t >= 0 && y + t < h) buf.setPixel(px, y + t, c);
              if (y + rh - 1 - t >= 0 && y + rh - 1 - t < h) buf.setPixel(px, y + rh - 1 - t, c);
            }
          }
          // Left and right
          for (let dy = 0; dy < rh; dy++) {
            const py = y + dy;
            if (py >= 0 && py < h) {
              if (x + t >= 0 && x + t < w) buf.setPixel(x + t, py, c);
              if (x + rw - 1 - t >= 0 && x + rw - 1 - t < h) buf.setPixel(x + rw - 1 - t, py, c);
            }
          }
        }
      },
      
      clear(color?: ColorString) {
        const c = color ? parseColor(color) : { r: 0, g: 0, b: 0, a: 0 };
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            buf.setPixel(x, y, c);
          }
        }
      },
    };
    
    // Call the user's draw function
    this.drawFn(ctx);
  }
  
  frameCount(): number {
    return 1;
  }
}

registerWidget('PixelCanvas', (node) => new PixelCanvasWidget(node));

export function PixelCanvas(props: PixelCanvasProps): any {
  return { type: 'PixelCanvas', props, children: [] };
}
