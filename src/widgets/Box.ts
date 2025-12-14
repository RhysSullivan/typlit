import type { Widget, Bounds } from '../core/types';
import type { PixelBuffer } from '../core/PixelBuffer';
import { registerWidget, buildWidget, type WidgetNode } from '../core/render';
import { parseColor, type ColorString } from '../core/color';
import type { TimingConfig } from '../core/timing';

export interface BoxProps {
  width?: number;
  height?: number;
  color?: ColorString;
  padding?: number;
  children?: any;
}

class BoxWidget implements Widget {
  private child: Widget | null;
  private width: number | undefined;
  private height: number | undefined;
  private color: ColorString | undefined;
  private padding: number;
  
  constructor(node: WidgetNode) {
    this.width = node.props.width;
    this.height = node.props.height;
    this.color = node.props.color;
    this.padding = node.props.padding ?? 0;
    this.child = node.children[0] ? buildWidget(node.children[0]) : null;
  }
  
  paintBounds(bounds: Bounds, frameIdx: number): Bounds {
    const w = this.width ?? bounds.width;
    const h = this.height ?? bounds.height;
    return { x: 0, y: 0, width: w, height: h };
  }
  
  paint(buf: PixelBuffer, bounds: Bounds, frameIdx: number): void {
    const w = this.width ?? bounds.width;
    const h = this.height ?? bounds.height;
    
    // Fill background
    if (this.color) {
      const color = parseColor(this.color);
      buf.fillRect(0, 0, w, h, color);
    }
    
    // Paint child centered with padding
    if (this.child) {
      const chW = w - this.padding * 2;
      const chH = h - this.padding * 2;
      
      if (chW > 0 && chH > 0) {
        const childBounds = this.child.paintBounds(
          { x: 0, y: 0, width: chW, height: chH },
          frameIdx
        );
        
        // Center the child
        const x = Math.floor(w / 2 - childBounds.width / 2);
        const y = Math.floor(h / 2 - childBounds.height / 2);
        
        buf.push();
        buf.clip(this.padding, this.padding, chW, chH);
        buf.translate(x, y);
        this.child.paint(buf, { x: 0, y: 0, width: chW, height: chH }, frameIdx);
        buf.pop();
      }
    }
  }
  
  frameCount(): number {
    return this.child?.frameCount() ?? 1;
  }
  
  setTiming(config: TimingConfig): void {
    if (this.child?.setTiming) {
      this.child.setTiming(config);
    }
  }
}

registerWidget('Box', (node) => new BoxWidget(node));

export function Box(props: BoxProps): any {
  const { children, ...rest } = props;
  const childArray = children == null ? [] : Array.isArray(children) ? children : [children];
  return { type: 'Box', props: rest, children: childArray };
}
