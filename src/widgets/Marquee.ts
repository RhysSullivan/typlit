import type { Widget, Bounds, TimelineSegment } from '../core/types';
import type { PixelBuffer } from '../core/PixelBuffer';
import { registerWidget, buildWidget, type WidgetNode } from '../core/render';
import { DEFAULT_WIDTH, DEFAULT_HEIGHT } from '../core/types';
import { DEFAULT_FPS, toFrames, type Duration, type TimingConfig } from '../core/timing';

export interface MarqueeProps {
  /** Width of marquee viewport (required for horizontal) */
  width?: number;
  /** Height of marquee viewport (required for vertical) */
  height?: number;
  /** Starting position offset in pixels */
  offsetStart?: number;
  /** Ending position offset in pixels */
  offsetEnd?: number;
  /** Scroll direction - 'horizontal' (default) or 'vertical' */
  scrollDirection?: 'horizontal' | 'vertical';
  /** Alignment when content fits without scrolling */
  align?: 'start' | 'center' | 'end';
  /** Time to hold before scrolling starts (e.g., "2s", "500ms") */
  hold?: Duration;
  /** @deprecated Use hold instead. Frames to delay before scrolling. */
  delay?: number;
  /** Scroll speed in pixels per frame. Default is 1. Use 0.5 for smoother/slower scrolling. */
  speed?: number;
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
  private holdFrames: number;
  private fps: number;
  private holdDuration: Duration | undefined;
  private speed: number;
  
  constructor(node: WidgetNode) {
    this.width = node.props.width ?? DEFAULT_WIDTH;
    this.height = node.props.height ?? DEFAULT_HEIGHT;
    this.offsetStart = node.props.offsetStart ?? 0;
    this.offsetEnd = node.props.offsetEnd ?? 0;
    this.isVertical = node.props.scrollDirection === 'vertical';
    this.align = node.props.align ?? 'start';
    this.fps = DEFAULT_FPS;
    this.speed = node.props.speed ?? 1;
    
    // Support both hold (new Duration) and delay (deprecated frames)
    this.holdDuration = node.props.hold;
    if (node.props.hold != null) {
      this.holdFrames = toFrames(node.props.hold, this.fps);
    } else {
      this.holdFrames = node.props.delay ?? 0;
    }
    
    this.child = node.children[0] ? buildWidget(node.children[0]) : null;
    
    // Propagate timing to child
    if (this.child?.setTiming) {
      this.child.setTiming({ fps: this.fps });
    }
  }
  
  setTiming(config: TimingConfig): void {
    this.fps = config.fps;
    
    // Recalculate hold frames if using Duration
    if (this.holdDuration != null) {
      this.holdFrames = toFrames(this.holdDuration, this.fps);
    }
    
    // Propagate to child
    if (this.child?.setTiming) {
      this.child.setTiming(config);
    }
  }
  
  private getChildSize(): number {
    if (!this.child) return 0;
    
    // Get child bounds with ample space to measure full size
    const childBounds = this.isVertical
      ? this.child.paintBounds({ x: 0, y: 0, width: DEFAULT_WIDTH, height: this.height * 10 }, 0)
      : this.child.paintBounds({ x: 0, y: 0, width: this.width * 10, height: DEFAULT_HEIGHT }, 0);
    
    return this.isVertical ? childBounds.height : childBounds.width;
  }
  
  paintBounds(bounds: Bounds, _frameIdx: number): Bounds {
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
    
    // If content fits, no scrolling needed - but still honor hold time
    if (childSize <= size) {
      return Math.max(1, this.holdFrames);
    }
    
    // Scroll distance: content scrolls until halfway off screen
    // This allows a smoother transition to the next page
    const scrollDistance = childSize - Math.floor(size / 2);
    const scrollFrames = Math.ceil(scrollDistance / this.speed);
    
    return scrollFrames + this.holdFrames;
  }
  
  getTimeline(): TimelineSegment[] {
    const childSize = this.getChildSize();
    const size = this.isVertical ? this.height : this.width;
    
    // If content fits, single static segment
    if (childSize <= size) {
      return [{
        type: 'animate',
        startFrame: 0,
        endFrame: 0,
      }];
    }
    
    const segments: TimelineSegment[] = [];
    const total = this.frameCount();
    
    // Hold segment (if any)
    if (this.holdFrames > 0) {
      segments.push({
        type: 'hold',
        startFrame: 0,
        endFrame: this.holdFrames - 1,
        label: 'Hold',
      });
    }
    
    // Scroll segment
    if (this.holdFrames < total) {
      segments.push({
        type: 'scroll',
        startFrame: this.holdFrames,
        endFrame: total - 1,
        label: 'Scroll',
      });
    }
    
    return segments;
  }
  
  paint(buf: PixelBuffer, bounds: Bounds, frameIdx: number): void {
    if (!this.child) return;
    
    const childBounds = this.isVertical
      ? this.child.paintBounds({ x: 0, y: 0, width: bounds.width, height: this.height * 10 }, 0)
      : this.child.paintBounds({ x: 0, y: 0, width: this.width * 10, height: bounds.height }, 0);
    
    const childSize = this.isVertical ? childBounds.height : childBounds.width;
    const size = this.isVertical ? this.height : this.width;
    
    const pb = this.paintBounds(bounds, frameIdx);
    
    buf.push();
    buf.clip(0, 0, pb.width, pb.height);
    
    if (childSize <= size) {
      // Content fits, use alignment (no scrolling)
      let offset = 0;
      if (this.align === 'center') {
        offset = Math.floor((size - childSize) / 2);
      } else if (this.align === 'end') {
        offset = size - childSize;
      }
      
      if (this.isVertical) {
        buf.translate(0, offset);
        this.child.paint(buf, { x: 0, y: 0, width: bounds.width, height: this.height * 10 }, 0);
      } else {
        buf.translate(offset, 0);
        this.child.paint(buf, { x: 0, y: 0, width: this.width * 10, height: bounds.height }, 0);
      }
    } else {
      // Single scroll - no wrapping
      // Calculate scroll offset
      let scrollPixels = 0;
      if (frameIdx > this.holdFrames) {
        scrollPixels = Math.floor((frameIdx - this.holdFrames) * this.speed);
      }
      
      // Base offset starts at offsetStart and decreases as we scroll
      const offset = this.offsetStart - scrollPixels;
      
      // Paint content at current scroll position
      if (this.isVertical) {
        buf.push();
        buf.translate(0, offset);
        this.child.paint(buf, { x: 0, y: 0, width: bounds.width, height: this.height * 10 }, 0);
        buf.pop();
      } else {
        buf.push();
        buf.translate(offset, 0);
        this.child.paint(buf, { x: 0, y: 0, width: this.width * 10, height: bounds.height }, 0);
        buf.pop();
      }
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
