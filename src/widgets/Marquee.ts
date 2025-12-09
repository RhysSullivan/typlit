import type { Widget, Bounds } from '../core/types';
import type { PixelBuffer } from '../core/PixelBuffer';
import { registerWidget, buildWidget, type WidgetNode } from '../core/render';
import { DEFAULT_WIDTH, DEFAULT_HEIGHT } from '../core/types';

export interface MarqueeProps {
  width?: number;           // Width of marquee (required for horizontal)
  height?: number;          // Height of marquee (required for vertical)
  offsetStart?: number;     // Starting position offset
  offsetEnd?: number;       // Ending position offset
  scrollDirection?: 'horizontal' | 'vertical';  // Default horizontal
  align?: 'start' | 'center' | 'end';  // Alignment when content fits
  delay?: number;           // Frames to delay before scrolling
  children?: any;
}

class MarqueeWidget implements Widget {
  private child: Widget | null;
  private width: number;
  private height: number;
  private offsetStart: number;
  private offsetEnd: number;
  private isVertical: boolean;
  private align: 'start' | 'center' | 'end';
  private delay: number;
  
  constructor(node: WidgetNode) {
    this.width = node.props.width ?? DEFAULT_WIDTH;
    this.height = node.props.height ?? DEFAULT_HEIGHT;
    this.offsetStart = node.props.offsetStart ?? 0;
    this.offsetEnd = node.props.offsetEnd ?? 0;
    this.isVertical = node.props.scrollDirection === 'vertical';
    this.align = node.props.align ?? 'start';
    this.delay = node.props.delay ?? 0;
    this.child = node.children[0] ? buildWidget(node.children[0]) : null;
  }
  
  private getChildSize(): number {
    if (!this.child) return 0;
    
    // Get child bounds with ample space to measure full size
    const childBounds = this.isVertical
      ? this.child.paintBounds({ x: 0, y: 0, width: DEFAULT_WIDTH, height: this.height * 10 }, 0)
      : this.child.paintBounds({ x: 0, y: 0, width: this.width * 10, height: DEFAULT_HEIGHT }, 0);
    
    return this.isVertical ? childBounds.height : childBounds.width;
  }
  
  paintBounds(bounds: Bounds, frameIdx: number): Bounds {
    if (!this.child) {
      return { x: 0, y: 0, width: this.width, height: this.height };
    }
    
    const childBounds = this.isVertical
      ? this.child.paintBounds({ x: 0, y: 0, width: bounds.width, height: this.height * 10 }, 0)
      : this.child.paintBounds({ x: 0, y: 0, width: this.width * 10, height: bounds.height }, 0);
    
    if (this.isVertical) {
      return { x: 0, y: 0, width: childBounds.width, height: this.height };
    } else {
      return { x: 0, y: 0, width: this.width, height: childBounds.height };
    }
  }
  
  frameCount(): number {
    const childSize = this.getChildSize();
    const size = this.isVertical ? this.height : this.width;
    
    // If content fits, no scrolling needed
    if (childSize <= size) {
      return 1;
    }
    
    let offstart = Math.max(this.offsetStart, -childSize);
    let offend = Math.max(this.offsetEnd, -childSize);
    
    // Calculate total frames
    // Scroll out: childSize + offstart frames
    // Scroll in: size - offend frames
    if (offstart === offend) {
      return childSize + offstart + size - offend + this.delay;
    } else {
      return childSize + offstart + size - offend + 1 + this.delay;
    }
  }
  
  paint(buf: PixelBuffer, bounds: Bounds, frameIdx: number): void {
    if (!this.child) return;
    
    const childBounds = this.isVertical
      ? this.child.paintBounds({ x: 0, y: 0, width: bounds.width, height: this.height * 10 }, 0)
      : this.child.paintBounds({ x: 0, y: 0, width: this.width * 10, height: bounds.height }, 0);
    
    const childSize = this.isVertical ? childBounds.height : childBounds.width;
    const size = this.isVertical ? this.height : this.width;
    
    let offstart = Math.max(this.offsetStart, -childSize);
    let offend = Math.max(this.offsetEnd, -childSize);
    
    const loopIdx = childSize + offstart + this.delay;
    const endIdx = childSize + offstart + size - offend + this.delay;
    
    let offset: number;
    let alignFactor = 0;  // default: start
    
    if (childSize <= size) {
      // Content fits, use alignment
      offset = 0;
      if (this.align === 'center') {
        alignFactor = 0.5;
        offset = Math.floor(size / 2);
      } else if (this.align === 'end') {
        alignFactor = 1;
        offset = size;
      }
    } else if (frameIdx <= this.delay) {
      // During delay period
      offset = offstart;
    } else if (frameIdx <= loopIdx) {
      // Scrolling out of view
      offset = offstart - frameIdx + this.delay;
    } else if (frameIdx <= endIdx) {
      // Scrolling back into view
      offset = offend + (endIdx - frameIdx);
    } else {
      // Past end, freeze at final position
      offset = offend;
    }
    
    // Adjust offset for alignment factor
    offset -= Math.floor(alignFactor * childSize);
    
    // Paint with clipping and translation
    const pb = this.paintBounds(bounds, frameIdx);
    
    buf.push();
    buf.clip(0, 0, pb.width, pb.height);
    
    if (this.isVertical) {
      buf.translate(0, offset);
      this.child.paint(buf, { x: 0, y: 0, width: bounds.width, height: this.height * 10 }, 0);
    } else {
      buf.translate(offset, 0);
      this.child.paint(buf, { x: 0, y: 0, width: this.width * 10, height: bounds.height }, 0);
    }
    
    buf.pop();
  }
}

registerWidget('Marquee', (node) => new MarqueeWidget(node));

export function Marquee(props: MarqueeProps): any {
  const { children, ...rest } = props;
  const childArray = children == null ? [] : Array.isArray(children) ? children : [children];
  return { type: 'Marquee', props: rest, children: childArray };
}
