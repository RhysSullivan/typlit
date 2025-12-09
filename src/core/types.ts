import type { PixelBuffer } from './PixelBuffer';

// RGBA color
export interface Color {
  r: number;
  g: number;
  b: number;
  a: number;
}

// Rectangle bounds
export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

// Widget interface - all widgets implement this
export interface Widget {
  // Calculate the bounds this widget will paint into
  paintBounds(bounds: Bounds, frameIdx: number): Bounds;
  
  // Paint the widget to the pixel buffer
  paint(buf: PixelBuffer, bounds: Bounds, frameIdx: number): void;
  
  // Number of frames in this widget's animation
  frameCount(): number;
}

// Alignment options for layout widgets
export type MainAlign = 
  | 'start' 
  | 'end' 
  | 'center' 
  | 'space_between' 
  | 'space_evenly' 
  | 'space_around';

export type CrossAlign = 'start' | 'end' | 'center';

// Default frame dimensions (Tidbyt display size)
export const DEFAULT_WIDTH = 64;
export const DEFAULT_HEIGHT = 32;

// Utility to create bounds
export function bounds(x: number, y: number, width: number, height: number): Bounds {
  return { x, y, width, height };
}

// Utility to get max frame count from array of widgets
export function maxFrameCount(widgets: Widget[]): number {
  let max = 1;
  for (const w of widgets) {
    const c = w.frameCount();
    if (c > max) max = c;
  }
  return max;
}

// Modulo that handles negative numbers correctly
export function mod(a: number, m: number): number {
  return ((a % m) + m) % m;
}
