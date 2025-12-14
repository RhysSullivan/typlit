import type { Widget, Bounds, TimelineSegment } from '../core/types';
import type { PixelBuffer } from '../core/PixelBuffer';
import { registerWidget, buildWidget, type WidgetNode } from '../core/render';
import { parseColor, type ColorString } from '../core/color';
import { DEFAULT_FPS, delayToFps, fpsToDelay, type TimingConfig } from '../core/timing';

export interface RootProps {
  /** Frames per second for the animation (default: 20) */
  fps?: number;
  /** @deprecated Use fps instead. Frame delay in milliseconds. */
  delay?: number;
  /** Expiration time in seconds (metadata for Tidbyt) */
  maxAge?: number;
  /** Background color (default transparent) */
  background?: ColorString;
  children?: any;
}

class RootWidget implements Widget {
  private child: Widget | null;
  private fps: number;
  private background: ColorString | undefined;
  
  constructor(node: WidgetNode) {
    // Support both fps (new) and delay (deprecated)
    if (node.props.fps != null) {
      this.fps = node.props.fps;
    } else if (node.props.delay != null) {
      // Convert legacy delay to fps
      this.fps = delayToFps(node.props.delay);
    } else {
      this.fps = DEFAULT_FPS;
    }
    
    this.background = node.props.background;
    this.child = node.children[0] ? buildWidget(node.children[0]) : null;
    
    // Propagate timing to children
    if (this.child?.setTiming) {
      this.child.setTiming({ fps: this.fps });
    }
  }
  
  paintBounds(bounds: Bounds, _frameIdx: number): Bounds {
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
  
  getTimeline(): TimelineSegment[] {
    return this.child?.getTimeline?.() ?? [{
      type: 'animate',
      startFrame: 0,
      endFrame: this.frameCount() - 1,
    }];
  }
  
  setTiming(config: TimingConfig): void {
    this.fps = config.fps;
    if (this.child?.setTiming) {
      this.child.setTiming(config);
    }
  }
  
  /** Get the configured fps */
  getFps(): number {
    return this.fps;
  }
  
  /** @deprecated Use getFps() instead. Get delay between frames in ms. */
  getDelay(): number {
    return fpsToDelay(this.fps);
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
