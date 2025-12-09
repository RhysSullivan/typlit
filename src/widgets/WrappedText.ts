import type { Widget, Bounds } from '../core/types';
import { PixelBuffer } from '../core/PixelBuffer';
import { registerWidget, type WidgetNode } from '../core/render';
import { parseColor, type ColorString } from '../core/color';
import { getFont, measureText, type BDFFont } from '../fonts/parser';

export interface WrappedTextProps {
  content: string;
  font?: string;
  color?: ColorString;
  width?: number;          // Width to wrap at (defaults to parent bounds)
  height?: number;         // Max height (defaults to parent bounds)
  linespacing?: number;    // Extra spacing between lines (default 0)
  align?: 'left' | 'center' | 'right';  // Text alignment (default left)
}

const DEFAULT_FONT = 'tb-8';

class WrappedTextWidget implements Widget {
  private content: string;
  private fontName: string;
  private color: ColorString;
  private maxWidth: number | undefined;
  private maxHeight: number | undefined;
  private linespacing: number;
  private align: 'left' | 'center' | 'right';
  
  // Cached rendering
  private renderedWidth: number = 0;
  private renderedHeight: number = 0;
  private glyphBuffer: PixelBuffer | null = null;
  private cachedBoundsWidth: number = -1;
  
  constructor(node: WidgetNode) {
    this.content = node.props.content ?? '';
    this.fontName = node.props.font ?? DEFAULT_FONT;
    this.color = node.props.color ?? '#fff';
    this.maxWidth = node.props.width;
    this.maxHeight = node.props.height;
    this.linespacing = node.props.linespacing ?? 0;
    this.align = node.props.align ?? 'left';
  }
  
  /**
   * Word-wrap text to fit within maxWidth
   */
  private wrapText(font: BDFFont, maxWidth: number): string[] {
    if (!this.content) return [];
    
    const words = this.content.split(' ');
    const lines: string[] = [];
    let currentLine = '';
    
    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      const { width } = measureText(testLine, font);
      
      if (width <= maxWidth || !currentLine) {
        currentLine = testLine;
      } else {
        lines.push(currentLine);
        currentLine = word;
      }
    }
    
    if (currentLine) {
      lines.push(currentLine);
    }
    
    return lines;
  }
  
  private ensureRendered(boundsWidth: number): void {
    if (this.glyphBuffer && this.cachedBoundsWidth === boundsWidth) return;
    
    const font = getFont(this.fontName);
    if (!font) {
      // Fallback
      this.renderedWidth = this.content.length * 6;
      this.renderedHeight = 8;
      return;
    }
    
    const maxWidth = this.maxWidth ?? boundsWidth;
    const lines = this.wrapText(font, maxWidth);
    const lineHeight = font.ascent + font.descent;
    const totalLineSpacing = Math.max(0, lines.length - 1) * this.linespacing;
    
    // Calculate dimensions
    let maxLineWidth = 0;
    for (const line of lines) {
      const { width } = measureText(line, font);
      maxLineWidth = Math.max(maxLineWidth, width);
    }
    
    this.renderedWidth = Math.min(maxLineWidth, maxWidth);
    this.renderedHeight = lines.length * lineHeight + totalLineSpacing;
    
    if (this.maxHeight) {
      this.renderedHeight = Math.min(this.renderedHeight, this.maxHeight);
    }
    
    // Render to buffer
    const buffer = new PixelBuffer(
      Math.max(1, this.renderedWidth),
      Math.max(1, this.renderedHeight)
    );
    
    const color = parseColor(this.color);
    let y = 0;
    
    for (const line of lines) {
      if (y + lineHeight > this.renderedHeight) break;
      
      const { width: lineWidth } = measureText(line, font);
      
      // Calculate x offset based on alignment
      let x = 0;
      if (this.align === 'center') {
        x = Math.floor((this.renderedWidth - lineWidth) / 2);
      } else if (this.align === 'right') {
        x = this.renderedWidth - lineWidth;
      }
      
      // Render each character
      const baseline = y + font.ascent;
      let charX = x;
      
      for (const char of line) {
        const glyph = font.glyphs.get(char.charCodeAt(0)) ?? font.glyphs.get(32);
        if (!glyph) continue;
        
        // Draw glyph bitmap
        for (let gy = 0; gy < glyph.height; gy++) {
          for (let gx = 0; gx < glyph.width; gx++) {
            const byteIdx = gy * Math.ceil(glyph.width / 8) + Math.floor(gx / 8);
            const bitIdx = 7 - (gx % 8);
            const bit = (glyph.bitmap[byteIdx] >> bitIdx) & 1;
            
            if (bit) {
              const px = charX + glyph.xOffset + gx;
              const py = baseline - glyph.yOffset - glyph.height + gy;
              buffer.setPixel(px, py, color);
            }
          }
        }
        
        charX += glyph.deviceWidth;
      }
      
      y += lineHeight + this.linespacing;
    }
    
    this.glyphBuffer = buffer;
    this.cachedBoundsWidth = boundsWidth;
  }
  
  paintBounds(bounds: Bounds, _frameIdx: number): Bounds {
    this.ensureRendered(bounds.width);
    return { x: 0, y: 0, width: this.renderedWidth, height: this.renderedHeight };
  }
  
  paint(buf: PixelBuffer, bounds: Bounds, _frameIdx: number): void {
    this.ensureRendered(bounds.width);
    if (this.glyphBuffer) {
      buf.blit(this.glyphBuffer, 0, 0);
    }
  }
  
  frameCount(): number {
    return 1;
  }
}

registerWidget('WrappedText', (node) => new WrappedTextWidget(node));

export function WrappedText(props: WrappedTextProps): any {
  return { type: 'WrappedText', props, children: [] };
}
