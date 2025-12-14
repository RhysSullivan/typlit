import type { PixelBuffer } from './PixelBuffer';
import type { Color } from './types';

/**
 * Options for ASCII rendering
 */
export interface AsciiOptions {
  /** Characters to use for different brightness levels (darkest to brightest) */
  charset?: string;
  /** Whether to use colored ANSI output (for terminal) */
  color?: boolean;
  /** Character to use for transparent pixels */
  transparent?: string;
}

// Default charset from darkest to brightest
const DEFAULT_CHARSET = ' .:-=+*#%@';

/**
 * Calculate perceived brightness of a color (0-255)
 * Uses luminance formula weighted for human perception
 */
function getBrightness(color: Color): number {
  // Standard luminance coefficients
  return Math.round(0.299 * color.r + 0.587 * color.g + 0.114 * color.b);
}

/**
 * Get ANSI 256-color code for a color
 */
function getAnsi256Color(color: Color): number {
  // Convert to 6x6x6 color cube (indices 16-231)
  const r = Math.round(color.r / 255 * 5);
  const g = Math.round(color.g / 255 * 5);
  const b = Math.round(color.b / 255 * 5);
  return 16 + 36 * r + 6 * g + b;
}

/**
 * Wrap text with ANSI color codes for terminal output
 */
function ansiColor(text: string, color: Color): string {
  const code = getAnsi256Color(color);
  return `\x1b[38;5;${code}m${text}\x1b[0m`;
}

/**
 * Convert a PixelBuffer to an ASCII art string
 */
export function toAscii(buffer: PixelBuffer, options: AsciiOptions = {}): string {
  const {
    charset = DEFAULT_CHARSET,
    color = false,
    transparent = ' ',
  } = options;

  const lines: string[] = [];
  
  for (let y = 0; y < buffer.height; y++) {
    let line = '';
    for (let x = 0; x < buffer.width; x++) {
      const pixel = buffer.getPixel(x, y);
      
      if (!pixel || pixel.a === 0) {
        // Transparent pixel
        line += transparent;
        continue;
      }
      
      // Map brightness to charset index
      const brightness = getBrightness(pixel);
      const charIndex = Math.floor((brightness / 255) * (charset.length - 1));
      const char = charset[charIndex];
      
      if (color && pixel.a > 0) {
        line += ansiColor(char, pixel);
      } else {
        line += char;
      }
    }
    lines.push(line);
  }
  
  return lines.join('\n');
}

/**
 * Convert a PixelBuffer to a simple block character representation.
 * Uses Unicode block elements for better visual fidelity.
 */
export function toBlocks(buffer: PixelBuffer, options: { color?: boolean } = {}): string {
  const { color = false } = options;
  const lines: string[] = [];
  
  // Process two rows at a time using half-block characters
  for (let y = 0; y < buffer.height; y += 2) {
    let line = '';
    for (let x = 0; x < buffer.width; x++) {
      const topPixel = buffer.getPixel(x, y);
      const bottomPixel = y + 1 < buffer.height ? buffer.getPixel(x, y + 1) : null;
      
      const topVisible = topPixel && topPixel.a > 0;
      const bottomVisible = bottomPixel && bottomPixel.a > 0;
      
      let char: string;
      let displayColor: Color | null = null;
      
      if (topVisible && bottomVisible) {
        // Both pixels visible - use upper half block with top color as foreground
        // and bottom color as background
        char = '▀';
        displayColor = topPixel;
        if (color) {
          const topCode = getAnsi256Color(topPixel!);
          const bottomCode = getAnsi256Color(bottomPixel!);
          line += `\x1b[38;5;${topCode}m\x1b[48;5;${bottomCode}m${char}\x1b[0m`;
          continue;
        }
      } else if (topVisible) {
        char = '▀';
        displayColor = topPixel;
      } else if (bottomVisible) {
        char = '▄';
        displayColor = bottomPixel;
      } else {
        char = ' ';
      }
      
      if (color && displayColor) {
        line += ansiColor(char, displayColor);
      } else {
        line += char;
      }
    }
    lines.push(line);
  }
  
  return lines.join('\n');
}

/**
 * Print a PixelBuffer to console with a border for easy visualization
 */
export function printBuffer(buffer: PixelBuffer, options: AsciiOptions & { title?: string } = {}): void {
  const { title } = options;
  const ascii = toAscii(buffer, options);
  const lines = ascii.split('\n');
  
  const width = buffer.width;
  const border = '─'.repeat(width);
  
  if (title) {
    console.log(`┌─ ${title} ${'─'.repeat(Math.max(0, width - title.length - 3))}┐`);
  } else {
    console.log(`┌${border}┐`);
  }
  
  for (const line of lines) {
    // Pad line to width (in case of short lines due to trailing spaces)
    const paddedLine = line.padEnd(width);
    console.log(`│${paddedLine}│`);
  }
  
  console.log(`└${border}┘`);
}

/**
 * Print a PixelBuffer using block characters (higher visual fidelity)
 */
export function printBlocks(buffer: PixelBuffer, options: { color?: boolean; title?: string } = {}): void {
  const { title, color = false } = options;
  const blocks = toBlocks(buffer, { color });
  const lines = blocks.split('\n');
  
  const width = buffer.width;
  const border = '─'.repeat(width);
  
  if (title) {
    console.log(`┌─ ${title} ${'─'.repeat(Math.max(0, width - title.length - 3))}┐`);
  } else {
    console.log(`┌${border}┐`);
  }
  
  for (const line of lines) {
    // For colored output, we can't easily pad, so just print
    if (color) {
      console.log(`│${line}│`);
    } else {
      const paddedLine = line.padEnd(width);
      console.log(`│${paddedLine}│`);
    }
  }
  
  console.log(`└${border}┘`);
}
