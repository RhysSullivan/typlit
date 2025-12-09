import { PixelBuffer } from '../core/PixelBuffer';

export interface BDFGlyph {
  code: number;
  name: string;
  width: number;
  height: number;
  xOffset: number;
  yOffset: number;
  deviceWidth: number;
  bitmap: Uint8Array;
}

export interface BDFFont {
  name: string;
  size: number;
  ascent: number;
  descent: number;
  glyphs: Map<number, BDFGlyph>;
}

// Font cache
const fontCache = new Map<string, BDFFont>();

// Raw font data (will be populated by font loader)
const fontDataRaw = new Map<string, string>();

/**
 * Register a BDF font
 */
export function registerFont(name: string, bdfContent: string): void {
  fontDataRaw.set(name, bdfContent);
}

/**
 * Get a parsed font by name
 */
export function getFont(name: string): BDFFont | null {
  // Check cache
  if (fontCache.has(name)) {
    return fontCache.get(name)!;
  }
  
  // Parse from raw data
  const raw = fontDataRaw.get(name);
  if (!raw) {
    console.warn(`Font not found: ${name}`);
    return null;
  }
  
  const font = parseBDF(raw);
  fontCache.set(name, font);
  return font;
}

/**
 * Measure the width of text in a font
 */
export function measureText(text: string, font: BDFFont): { width: number; height: number } {
  let width = 0;
  for (const char of text) {
    const glyph = font.glyphs.get(char.charCodeAt(0)) ?? font.glyphs.get(32);
    if (glyph) {
      width += glyph.deviceWidth;
    }
  }
  return { width, height: font.ascent + font.descent };
}

/**
 * Parse a BDF font file
 */
export function parseBDF(content: string): BDFFont {
  const lines = content.split('\n');
  
  const font: BDFFont = {
    name: '',
    size: 8,
    ascent: 8,
    descent: 2,
    glyphs: new Map(),
  };
  
  let currentGlyph: Partial<BDFGlyph> | null = null;
  let inBitmap = false;
  let bitmapLines: string[] = [];
  
  for (const line of lines) {
    const trimmed = line.trim();
    const parts = trimmed.split(/\s+/);
    const keyword = parts[0];
    
    switch (keyword) {
      case 'FONT':
        font.name = parts.slice(1).join(' ');
        break;
        
      case 'SIZE':
        font.size = parseInt(parts[1], 10);
        break;
        
      case 'FONT_ASCENT':
        font.ascent = parseInt(parts[1], 10);
        break;
        
      case 'FONT_DESCENT':
        font.descent = parseInt(parts[1], 10);
        break;
        
      case 'STARTCHAR':
        currentGlyph = { name: parts[1] };
        bitmapLines = [];
        break;
        
      case 'ENCODING':
        if (currentGlyph) {
          currentGlyph.code = parseInt(parts[1], 10);
        }
        break;
        
      case 'DWIDTH':
        if (currentGlyph) {
          currentGlyph.deviceWidth = parseInt(parts[1], 10);
        }
        break;
        
      case 'BBX':
        if (currentGlyph) {
          currentGlyph.width = parseInt(parts[1], 10);
          currentGlyph.height = parseInt(parts[2], 10);
          currentGlyph.xOffset = parseInt(parts[3], 10);
          currentGlyph.yOffset = parseInt(parts[4], 10);
        }
        break;
        
      case 'BITMAP':
        inBitmap = true;
        break;
        
      case 'ENDCHAR':
        if (currentGlyph && currentGlyph.code !== undefined) {
          // Convert bitmap lines to Uint8Array
          const bitmap = new Uint8Array(bitmapLines.length * Math.ceil((currentGlyph.width ?? 8) / 8));
          for (let i = 0; i < bitmapLines.length; i++) {
            const hex = bitmapLines[i];
            const bytesPerRow = Math.ceil((currentGlyph.width ?? 8) / 8);
            for (let j = 0; j < bytesPerRow; j++) {
              const byteHex = hex.slice(j * 2, j * 2 + 2);
              if (byteHex) {
                bitmap[i * bytesPerRow + j] = parseInt(byteHex, 16);
              }
            }
          }
          
          font.glyphs.set(currentGlyph.code, {
            code: currentGlyph.code,
            name: currentGlyph.name ?? '',
            width: currentGlyph.width ?? 0,
            height: currentGlyph.height ?? 0,
            xOffset: currentGlyph.xOffset ?? 0,
            yOffset: currentGlyph.yOffset ?? 0,
            deviceWidth: currentGlyph.deviceWidth ?? currentGlyph.width ?? 0,
            bitmap,
          });
        }
        currentGlyph = null;
        inBitmap = false;
        break;
        
      default:
        if (inBitmap && trimmed && !trimmed.startsWith('ENDCHAR')) {
          bitmapLines.push(trimmed);
        }
        break;
    }
  }
  
  return font;
}

// Export PixelBuffer for text rendering
export { PixelBuffer };
