import type { Widget, Bounds } from '../core/types';
import type { PixelBuffer } from '../core/PixelBuffer';
import { registerWidget, buildWidget, type WidgetNode } from '../core/render';
import { parseColor, type ColorString } from '../core/color';

export interface RootProps {
  delay?: number;      // Frame delay in milliseconds
  maxAge?: number;     // Expiration time in seconds
  background?: ColorString; // Background color (default transparent)
  children?: any;
}

class RootWidget implements Widget {
  private child: Widget | null;
  private delay: number;
  private background: ColorString | undefined;
  
  constructor(node: WidgetNode) {
    this.delay = node.props.delay ?? 50;
    this.background = node.props.background;
    this.child = node.children[0] ? buildWidget(node.children[0]) : null;
  }
  
  paintBounds(bounds: Bounds, frameIdx: number): Bounds {
    return bounds;
  }
  
  paint(buf: PixelBuffer, bounds: Bounds, frameIdx: number): void {
    // Fill background if specified
    if (this.background) {
      const color = parseColor(this.background);
      buf.fillRect(0, 0, bounds.width, bounds.height, color);
    }
    
    // Paint child
    if (this.child) {
      this.child.paint(buf, bounds, frameIdx);
    }
  }
  
  frameCount(): number {
    return this.child?.frameCount() ?? 1;
  }
  
  getDelay(): number {
    return this.delay;
  }
}

// Register the widget
registerWidget('Root', (node) => new RootWidget(node));

// JSX component type (for type checking only)
export function Root(props: RootProps): any {
  const { children, ...rest } = props;
  const childArray = children == null ? [] : Array.isArray(children) ? children : [children];
  return { type: 'Root', props: rest, children: childArray };
}
