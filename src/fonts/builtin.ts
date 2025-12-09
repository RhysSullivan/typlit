// Built-in fonts for Typlit
// Fonts are loaded asynchronously from the data directory

import { registerFont } from './parser';

// Font data will be populated by the loader
const fontData: Record<string, string> = {};

// List of available built-in fonts
export const BUILTIN_FONTS = [
  'tb-8',
  'tom-thumb',
  'CG-pixel-3x5-mono',
  'CG-pixel-4x5-mono',
  '5x8',
  '6x13',
] as const;

export type BuiltinFont = (typeof BUILTIN_FONTS)[number];

/**
 * Load and register built-in fonts (for Node/Bun environments)
 */
export async function loadBuiltinFonts(): Promise<void> {
  // Use dynamic import for Bun.file compatibility
  const fontFiles: Record<BuiltinFont, string> = {
    'tb-8': 'tb-8.bdf',
    'tom-thumb': 'tom-thumb.bdf',
    'CG-pixel-3x5-mono': 'CG-pixel-3x5-mono.bdf',
    'CG-pixel-4x5-mono': 'CG-pixel-4x5-mono.bdf',
    '5x8': '5x8.bdf',
    '6x13': '6x13.bdf',
  };
  
  // In browser, fonts should be pre-registered via registerFont()
  // In Node/Bun, we can read from disk
  if (typeof globalThis.Bun !== 'undefined') {
    const path = await import('path');
    const fontsDir = path.join(import.meta.dir, 'data');
    
    for (const [name, filename] of Object.entries(fontFiles)) {
      try {
        const file = Bun.file(path.join(fontsDir, filename));
        const content = await file.text();
        fontData[name] = content;
        registerFont(name, content);
      } catch (e) {
        console.warn(`Failed to load font ${name}:`, e);
      }
    }
  }
}

/**
 * Register a built-in font from string data (for browser environments)
 */
export function registerBuiltinFont(name: BuiltinFont, content: string): void {
  fontData[name] = content;
  registerFont(name, content);
}

/**
 * Check if fonts have been loaded
 */
export function areFontsLoaded(): boolean {
  return Object.keys(fontData).length > 0;
}

// Re-export registerFont for convenience
export { registerFont };
