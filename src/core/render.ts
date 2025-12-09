import type { JSXElement } from '../jsx-runtime';
import type { Widget, Bounds } from './types';
import { PixelBuffer } from './PixelBuffer';
import { DEFAULT_WIDTH, DEFAULT_HEIGHT } from './types';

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
  const resolvedChildren = await Promise.all(
    children
      .filter((c): c is JSXElement => c != null && typeof c === 'object')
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
    widget.paint(buf, bounds, i);
    frames.push(buf);
  }
  
  return frames;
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
