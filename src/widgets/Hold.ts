import type { Widget, Bounds, TimelineSegment } from '../core/types';
import type { PixelBuffer } from '../core/PixelBuffer';
import { registerWidget, buildWidget, type WidgetNode } from '../core/render';
import { DEFAULT_FPS, toFrames, type Duration, type TimingConfig } from '../core/timing';

export interface HoldProps {
  /** Duration to hold the content (e.g., "2s", "500ms") */
  duration: Duration;
  /** Optional label for this hold segment (shown on scrubber) */
  label?: string;
  children?: any;
}

/**
 * Hold displays its child for a specified duration.
 * Useful for creating static segments in animations.
 * 
 * @example
 * ```tsx
 * <Hold duration="2s" label="Intro">
 *   <Text content="Welcome!" />
 * </Hold>
 * ```
 */
class HoldWidget implements Widget {
  private child: Widget | null;
  private holdFrames: number;
  private fps: number;
  private holdDuration: Duration;
  private label: string | undefined;
  
  constructor(node: WidgetNode) {
    this.fps = DEFAULT_FPS;
    this.holdDuration = node.props.duration ?? '1s';
    this.holdFrames = toFrames(this.holdDuration, this.fps);
    this.label = node.props.label;
    
    this.child = node.children[0] ? buildWidget(node.children[0]) : null;
    
    // Propagate timing to child
    if (this.child?.setTiming) {
      this.child.setTiming({ fps: this.fps });
    }
  }
  
  setTiming(config: TimingConfig): void {
    this.fps = config.fps;
    this.holdFrames = toFrames(this.holdDuration, this.fps);
    
    // Propagate to child
    if (this.child?.setTiming) {
      this.child.setTiming(config);
    }
  }
  
  paintBounds(bounds: Bounds, _frameIdx: number): Bounds {
    if (!this.child) {
      return { x: 0, y: 0, width: 0, height: 0 };
    }
    // Child is always painted at frame 0 (it's held static)
    return this.child.paintBounds(bounds, 0);
  }
  
  paint(buf: PixelBuffer, bounds: Bounds, _frameIdx: number): void {
    if (!this.child) return;
    // Always paint child at frame 0 (static hold)
    this.child.paint(buf, bounds, 0);
  }
  
  frameCount(): number {
    return Math.max(1, this.holdFrames);
  }
  
  getTimeline(): TimelineSegment[] {
    return [{
      type: 'hold',
      startFrame: 0,
      endFrame: this.frameCount() - 1,
      label: this.label ?? 'Hold',
    }];
  }
}

registerWidget('Hold', (node) => new HoldWidget(node));

export function Hold(props: HoldProps): any {
  const { children, ...rest } = props;
  const childArray = children == null ? [] : Array.isArray(children) ? children : [children];
  return { type: 'Hold', props: rest, children: childArray };
}
