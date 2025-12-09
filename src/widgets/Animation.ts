import type { Widget, Bounds } from '../core/types';
import type { PixelBuffer } from '../core/PixelBuffer';
import { registerWidget, buildWidget, type WidgetNode } from '../core/render';

export interface AnimationProps {
  children?: any;
}

/**
 * Animation turns a list of children into an animation,
 * where each child is a frame.
 */
class AnimationWidget implements Widget {
  private children: Widget[];
  
  constructor(node: WidgetNode) {
    this.children = node.children.map(buildWidget);
  }
  
  paintBounds(bounds: Bounds, frameIdx: number): Bounds {
    if (this.children.length === 0) {
      return { x: 0, y: 0, width: 0, height: 0 };
    }
    const idx = frameIdx % this.children.length;
    return this.children[idx].paintBounds(bounds, 0);
  }
  
  paint(buf: PixelBuffer, bounds: Bounds, frameIdx: number): void {
    if (this.children.length === 0) return;
    const idx = frameIdx % this.children.length;
    this.children[idx].paint(buf, bounds, 0);
  }
  
  frameCount(): number {
    return this.children.length || 1;
  }
}

registerWidget('Animation', (node) => new AnimationWidget(node));

export function Animation(props: AnimationProps): any {
  const { children, ...rest } = props;
  const childArray = children == null ? [] : Array.isArray(children) ? children : [children];
  return { type: 'Animation', props: rest, children: childArray };
}
