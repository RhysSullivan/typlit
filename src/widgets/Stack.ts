import type { Widget, Bounds } from '../core/types';
import type { PixelBuffer } from '../core/PixelBuffer';
import { registerWidget, buildWidget, type WidgetNode } from '../core/render';
import { maxFrameCount } from '../core/types';
import type { TimingConfig } from '../core/timing';

export interface StackProps {
  children?: any;
}

class StackWidget implements Widget {
  private children: Widget[];
  
  constructor(node: WidgetNode) {
    this.children = node.children.map(buildWidget);
  }
  
  setTiming(config: TimingConfig): void {
    for (const child of this.children) {
      if (child.setTiming) {
        child.setTiming(config);
      }
    }
  }
  
  paintBounds(bounds: Bounds, frameIdx: number): Bounds {
    let width = 0, height = 0;
    
    for (const child of this.children) {
      const cb = child.paintBounds(bounds, frameIdx);
      if (cb.width > width) width = cb.width;
      if (cb.height > height) height = cb.height;
    }
    
    if (width > bounds.width) width = bounds.width;
    if (height > bounds.height) height = bounds.height;
    
    return { x: 0, y: 0, width, height };
  }
  
  paint(buf: PixelBuffer, bounds: Bounds, frameIdx: number): void {
    for (const child of this.children) {
      buf.push();
      child.paint(buf, bounds, frameIdx);
      buf.pop();
    }
  }
  
  frameCount(): number {
    return maxFrameCount(this.children);
  }
}

registerWidget('Stack', (node) => new StackWidget(node));

export function Stack(props: StackProps): any {
  const { children, ...rest } = props;
  const childArray = children == null ? [] : Array.isArray(children) ? children : [children];
  return { type: 'Stack', props: rest, children: childArray };
}
