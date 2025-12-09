import type { Color } from './types';

// Pre-defined colors
export const Colors = {
  transparent: { r: 0, g: 0, b: 0, a: 0 },
  black: { r: 0, g: 0, b: 0, a: 255 },
  white: { r: 255, g: 255, b: 255, a: 255 },
  red: { r: 255, g: 0, b: 0, a: 255 },
  green: { r: 0, g: 255, b: 0, a: 255 },
  blue: { r: 0, g: 0, b: 255, a: 255 },
  yellow: { r: 255, g: 255, b: 0, a: 255 },
  cyan: { r: 0, g: 255, b: 255, a: 255 },
  magenta: { r: 255, g: 0, b: 255, a: 255 },
} as const;

// Type-safe color strings
export type ColorName = keyof typeof Colors;
export type HexColor = `#${string}`;
export type ColorString = HexColor | ColorName;

// Parse color strings (hex or named)
export function parseColor(color: ColorString): Color {
  // Check named colors first
  if (color in Colors) {
    return Colors[color as ColorName];
  }
  
  // Must be hex format
  if (!color.startsWith('#')) {
    throw new Error(`Invalid color format: ${color} (must be hex like #rgb or a named color)`);
  }
  
  const value = color.slice(1);
  
  switch (value.length) {
    case 3: {
      // #rgb -> #rrggbb
      const r = parseInt(value[0] + value[0], 16);
      const g = parseInt(value[1] + value[1], 16);
      const b = parseInt(value[2] + value[2], 16);
      return { r, g, b, a: 255 };
    }
    case 4: {
      // #rgba -> #rrggbbaa
      const r = parseInt(value[0] + value[0], 16);
      const g = parseInt(value[1] + value[1], 16);
      const b = parseInt(value[2] + value[2], 16);
      const a = parseInt(value[3] + value[3], 16);
      return { r, g, b, a };
    }
    case 6: {
      // #rrggbb
      const r = parseInt(value.slice(0, 2), 16);
      const g = parseInt(value.slice(2, 4), 16);
      const b = parseInt(value.slice(4, 6), 16);
      return { r, g, b, a: 255 };
    }
    case 8: {
      // #rrggbbaa
      const r = parseInt(value.slice(0, 2), 16);
      const g = parseInt(value.slice(2, 4), 16);
      const b = parseInt(value.slice(4, 6), 16);
      const a = parseInt(value.slice(6, 8), 16);
      return { r, g, b, a };
    }
    default:
      throw new Error(`Invalid color format: ${color}`);
  }
}

// Blend two colors with alpha compositing (src over dst)
export function blendColor(src: Color, dst: Color): Color {
  if (src.a === 255) return src;
  if (src.a === 0) return dst;
  
  const srcA = src.a / 255;
  const dstA = dst.a / 255;
  const outA = srcA + dstA * (1 - srcA);
  
  if (outA === 0) return Colors.transparent;
  
  return {
    r: Math.round((src.r * srcA + dst.r * dstA * (1 - srcA)) / outA),
    g: Math.round((src.g * srcA + dst.g * dstA * (1 - srcA)) / outA),
    b: Math.round((src.b * srcA + dst.b * dstA * (1 - srcA)) / outA),
    a: Math.round(outA * 255),
  };
}
