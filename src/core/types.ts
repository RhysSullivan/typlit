import type { PixelBuffer } from './PixelBuffer';
import type { TimingConfig } from './timing';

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

/**
 * Timeline segment types for scrubber visualization.
 */
export type TimelineSegmentType = 'hold' | 'animate' | 'scroll';

/**
 * A segment of the animation timeline.
 * Used by the preview scrubber to show different phases of the animation.
 */
export interface TimelineSegment {
  /** Type of segment - affects how it's displayed on scrubber */
  type: TimelineSegmentType;
  /** Starting frame (inclusive) */
  startFrame: number;
  /** Ending frame (inclusive) */
  endFrame: number;
  /** Optional label for the segment (e.g., "Intro", "Page 1") */
  label?: string;
}

// Widget interface - all widgets implement this
export interface Widget {
  // Calculate the bounds this widget will paint into
  paintBounds(bounds: Bounds, frameIdx: number): Bounds;
  
  // Paint the widget to the pixel buffer
  paint(buf: PixelBuffer, bounds: Bounds, frameIdx: number): void;
  
  // Number of frames in this widget's animation
  frameCount(): number;
  
  /**
   * Get timeline segments for scrubber visualization.
   * Optional - widgets that don't implement this are treated as a single 'animate' segment.
   */
  getTimeline?(): TimelineSegment[];
  
  /**
   * Set the timing configuration for this widget and its children.
   * Called during widget tree construction.
   */
  setTiming?(config: TimingConfig): void;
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

/**
 * Collect timeline segments from a widget tree.
 * Flattens nested segments and adjusts frame offsets.
 */
export function collectTimeline(widgets: Widget[]): TimelineSegment[] {
  const segments: TimelineSegment[] = [];
  let offset = 0;
  
  for (const widget of widgets) {
    const widgetSegments = widget.getTimeline?.() ?? [{
      type: 'animate' as TimelineSegmentType,
      startFrame: 0,
      endFrame: widget.frameCount() - 1,
    }];
    
    for (const seg of widgetSegments) {
      segments.push({
        ...seg,
        startFrame: seg.startFrame + offset,
        endFrame: seg.endFrame + offset,
      });
    }
    
    offset += widget.frameCount();
  }
  
  return segments;
}
