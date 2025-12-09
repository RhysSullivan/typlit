import type { Widget, Bounds } from '../core/types';
import { PixelBuffer } from '../core/PixelBuffer';
import { registerWidget, type WidgetNode } from '../core/render';
import { parseColor, type ColorString } from '../core/color';
import { getFont, measureText, type BDFFont } from '../fonts/parser';

export interface TextProps {
  content: string;
  font?: string;
  color?: ColorString;
  height?: number;
  offset?: number;
}

const DEFAULT_FONT = 'tb-8';

class TextWidget implements Widget {
  private content: string;
  private fontName: string;
  private color: ColorString;
  private heightOverride: number | undefined;
  private offset: number;
  
  // Cached rendering
  private renderedWidth: number = 0;
  private renderedHeight: number = 0;
  private glyphBuffer: PixelBuffer | null = null;
  
  constructor(node: WidgetNode) {
    this.content = node.props.content ?? '';
    this.fontName = node.props.font ?? DEFAULT_FONT;
    this.color = node.props.color ?? '#fff';
    this.heightOverride = node.props.height;
    this.offset = node.props.offset ?? 0;
  }
  
  private ensureRendered(): void {
    if (this.glyphBuffer) return;
    
    const font = getFont(this.fontName);
    if (!font) {
      // Fallback: just use content length * 6 as width estimate
      this.renderedWidth = this.content.length * 6;
      this.renderedHeight = 8;
      return;
    }
    
    const { width, height, buffer } = renderText(
      this.content,
      font,
      parseColor(this.color),
      this.heightOverride,
      this.offset
    );
    
    this.renderedWidth = width;
    this.renderedHeight = height;
    this.glyphBuffer = buffer;
  }
  
  paintBounds(_bounds: Bounds, _frameIdx: number): Bounds {
    this.ensureRendered();
    return { x: 0, y: 0, width: this.renderedWidth, height: this.renderedHeight };
  }
  
  paint(buf: PixelBuffer, _bounds: Bounds, _frameIdx: number): void {
    this.ensureRendered();
    if (this.glyphBuffer) {
      buf.blit(this.glyphBuffer, 0, 0);
    }
  }
  
  frameCount(): number {
    return 1;
  }
}

// Render text to a PixelBuffer using BDF font
function renderText(
  content: string,
  font: BDFFont,
  color: { r: number; g: number; b: number; a: number },
  heightOverride?: number,
  offset: number = 0
): { width: number; height: number; buffer: PixelBuffer } {
  const { width } = measureText(content, font);
  const height = heightOverride ?? (font.ascent + font.descent);
  
  const buffer = new PixelBuffer(Math.max(1, width), Math.max(1, height));
  
  let x = 0;
  const baseline = height - font.descent - offset;
  
  for (const char of content) {
    const glyph = font.glyphs.get(char.charCodeAt(0)) ?? font.glyphs.get(32); // fallback to space
    if (!glyph) continue;
    
    // Draw glyph bitmap
    for (let gy = 0; gy < glyph.height; gy++) {
      for (let gx = 0; gx < glyph.width; gx++) {
        const byteIdx = gy * Math.ceil(glyph.width / 8) + Math.floor(gx / 8);
        const bitIdx = 7 - (gx % 8);
        const bit = (glyph.bitmap[byteIdx] >> bitIdx) & 1;
        
        if (bit) {
          const px = x + glyph.xOffset + gx;
          const py = baseline - glyph.yOffset - glyph.height + gy;
          buffer.setPixel(px, py, color);
        }
      }
    }
    
    x += glyph.deviceWidth;
  }
  
  return { width, height, buffer };
}

registerWidget('Text', (node) => new TextWidget(node));

export function Text(props: TextProps): any {
  return { type: 'Text', props, children: [] };
}
