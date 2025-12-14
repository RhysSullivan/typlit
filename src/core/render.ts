import type { JSXElement } from '../jsx-runtime';
import type { Widget, Bounds, TimelineSegment } from './types';
import { PixelBuffer } from './PixelBuffer';
import { DEFAULT_WIDTH, DEFAULT_HEIGHT } from './types';
import { DEFAULT_FPS, fpsToDelay, type TimingConfig } from './timing';

// Widget node after JSX resolution
export interface WidgetNode {
  type: string;
  props: Record<string, any>;
  children: WidgetNode[];
}

// Registry of widget implementations
type WidgetFactory = (node: WidgetNode) => Widget;
const widgetRegistry = new Map<string, WidgetFactory>();

export function registerWidget(name: string, factory: WidgetFactory): void {
  widgetRegistry.set(name, factory);
}

/**
 * Resolve a JSX tree to a WidgetNode tree.
 * Handles async components by awaiting them.
 */
export async function resolveTree(element: JSXElement | null | undefined): Promise<WidgetNode | null> {
  if (element == null) return null;
  
  const { type, props, children } = element;
  
  // If it's a function component, call it
  if (typeof type === 'function') {
    // Pass children into props for the component
    const componentProps = { ...props, children };
    const result = type(componentProps);
    
    // Await if async
    const resolved = result instanceof Promise ? await result : result;
    
    // Recursively resolve the returned tree
    return resolveTree(resolved);
  }
  
  // It's a built-in widget - resolve children recursively (in parallel)
  // Filter out falsy values that might come from conditional rendering
  // Cast to unknown first since runtime values can be boolean/string from JSX conditionals
  const resolvedChildren = await Promise.all(
    (children as unknown[])
      .filter((c): c is JSXElement => 
        c != null && c !== false && c !== true && c !== '' && typeof c === 'object'
      )
      .map(resolveTree)
  );
  
  return {
    type: type as string,
    props,
    children: resolvedChildren.filter((c): c is WidgetNode => c != null),
  };
}

/**
 * Convert a WidgetNode tree to a Widget instance tree
 */
export function buildWidget(node: WidgetNode): Widget {
  const factory = widgetRegistry.get(node.type);
  if (!factory) {
    throw new Error(`Unknown widget type: ${node.type}`);
  }
  return factory(node);
}

export interface RenderOptions {
  width?: number;
  height?: number;
  maxFrames?: number;
  background?: string;
  /** Frames per second - used for timing calculations (default: 20) */
  fps?: number;
}

/**
 * Result of rendering an animation.
 * Includes frames, timeline metadata, and timing information.
 */
export interface RenderResult {
  /** Rendered pixel buffers, one per frame */
  frames: PixelBuffer[];
  /** Timeline segments for scrubber visualization */
  timeline: TimelineSegment[];
  /** Frames per second */
  fps: number;
  /** Total duration in seconds */
  totalDuration: number;
  /** Delay between frames in milliseconds (for playback) */
  delay: number;
}

/**
 * Render a JSX element to an array of PixelBuffer frames
 */
export async function render(
  element: JSXElement,
  options: RenderOptions = {}
): Promise<PixelBuffer[]> {
  const {
    width = DEFAULT_WIDTH,
    height = DEFAULT_HEIGHT,
    maxFrames = 2000,
  } = options;
  
  // Resolve async components
  const tree = await resolveTree(element);
  if (!tree) {
    return [new PixelBuffer(width, height)];
  }
  
  // Build widget instance
  const widget = buildWidget(tree);
  
  // Determine frame count
  let frameCount = widget.frameCount();
  if (frameCount > maxFrames) {
    frameCount = maxFrames;
  }
  
  // Render each frame
  const frames: PixelBuffer[] = [];
  const bounds: Bounds = { x: 0, y: 0, width, height };
  
  for (let i = 0; i < frameCount; i++) {
    const buf = new PixelBuffer(width, height);
    // Fill with black background - Tidbyt displays have a black background,
    // and this ensures proper alpha blending for semi-transparent pixels
    buf.fillRect(0, 0, width, height, { r: 0, g: 0, b: 0, a: 255 });
    widget.paint(buf, bounds, i);
    frames.push(buf);
  }
  
  return frames;
}

/**
 * Render a JSX element with full timeline and timing information.
 * Use this for preview systems that need scrubber data.
 */
export async function renderWithTimeline(
  element: JSXElement,
  options: RenderOptions = {}
): Promise<RenderResult> {
  const {
    width = DEFAULT_WIDTH,
    height = DEFAULT_HEIGHT,
    maxFrames = 2000,
    fps = DEFAULT_FPS,
  } = options;
  
  // Resolve async components
  const tree = await resolveTree(element);
  if (!tree) {
    const emptyBuf = new PixelBuffer(width, height);
    return {
      frames: [emptyBuf],
      timeline: [{ type: 'animate', startFrame: 0, endFrame: 0 }],
      fps,
      totalDuration: fpsToDelay(fps) / 1000,
      delay: fpsToDelay(fps),
    };
  }
  
  // Build widget instance
  const widget = buildWidget(tree);
  
  // Set timing config on widgets that support it
  const timingConfig: TimingConfig = { fps };
  if (widget.setTiming) {
    widget.setTiming(timingConfig);
  }
  
  // Determine frame count
  let frameCount = widget.frameCount();
  if (frameCount > maxFrames) {
    frameCount = maxFrames;
  }
  
  // Get timeline segments from widget
  const timeline: TimelineSegment[] = widget.getTimeline?.() ?? [{
    type: 'animate',
    startFrame: 0,
    endFrame: frameCount - 1,
  }];
  
  // Render each frame
  const frames: PixelBuffer[] = [];
  const bounds: Bounds = { x: 0, y: 0, width, height };
  
  for (let i = 0; i < frameCount; i++) {
    const buf = new PixelBuffer(width, height);
    buf.fillRect(0, 0, width, height, { r: 0, g: 0, b: 0, a: 255 });
    widget.paint(buf, bounds, i);
    frames.push(buf);
  }
  
  const delay = fpsToDelay(fps);
  const totalDuration = frameCount / fps;
  
  return {
    frames,
    timeline,
    fps,
    totalDuration,
    delay,
  };
}

/**
 * Render to ImageData array (for Canvas)
 */
export async function renderToImageData(
  element: JSXElement,
  options: RenderOptions = {}
): Promise<ImageData[]> {
  const frames = await render(element, options);
  const { width = DEFAULT_WIDTH, height = DEFAULT_HEIGHT } = options;
  
  return frames.map(buf => {
    const data = new Uint8ClampedArray(buf.getImageData());
    return new ImageData(data, width, height);
  });
}
