import type { Widget, Bounds } from '../core/types';
import type { PixelBuffer } from '../core/PixelBuffer';
import { registerWidget, buildWidget, type WidgetNode } from '../core/render';
import { parseColor, type ColorString } from '../core/color';
import type { TimingConfig } from '../core/timing';

export interface PaddingProps {
  pad?: number | [number, number, number, number]; // uniform or [left, top, right, bottom]
  color?: ColorString;
  expanded?: boolean;
  children?: any;
}

class PaddingWidget implements Widget {
  private child: Widget | null;
  private left: number;
  private top: number;
  private right: number;
  private bottom: number;
  private color: ColorString | undefined;
  private expanded: boolean;
  
  constructor(node: WidgetNode) {
    const pad = node.props.pad ?? 0;
    if (typeof pad === 'number') {
      this.left = this.top = this.right = this.bottom = pad;
    } else {
      [this.left, this.top, this.right, this.bottom] = pad;
    }
    this.color = node.props.color;
    this.expanded = node.props.expanded ?? false;
    this.child = node.children[0] ? buildWidget(node.children[0]) : null;
  }
  
  paintBounds(bounds: Bounds, frameIdx: number): Bounds {
    if (!this.child) {
      return { x: 0, y: 0, width: 0, height: 0 };
    }
    
    const innerW = bounds.width - this.left - this.right;
    const innerH = bounds.height - this.top - this.bottom;
    
    if (innerW <= 0 || innerH <= 0) {
      return { x: 0, y: 0, width: 0, height: 0 };
    }
    
    const cb = this.child.paintBounds({ x: 0, y: 0, width: innerW, height: innerH }, frameIdx);
    
    return {
      x: 0,
      y: 0,
      width: cb.width + this.left + this.right,
      height: cb.height + this.top + this.bottom,
    };
  }
  
  paint(buf: PixelBuffer, bounds: Bounds, frameIdx: number): void {
    const pb = this.paintBounds(bounds, frameIdx);
    
    // Fill background
    if (this.color) {
      const color = parseColor(this.color);
      buf.fillRect(0, 0, pb.width, pb.height, color);
    }
    
    if (!this.child) return;
    
    const innerW = bounds.width - this.left - this.right;
    const innerH = bounds.height - this.top - this.bottom;
    
    if (innerW <= 0 || innerH <= 0) return;
    
    buf.push();
    buf.translate(this.left, this.top);
    buf.clip(0, 0, innerW, innerH);
    this.child.paint(buf, { x: 0, y: 0, width: innerW, height: innerH }, frameIdx);
    buf.pop();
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

registerWidget('Padding', (node) => new PaddingWidget(node));

export function Padding(props: PaddingProps): any {
  const { children, ...rest } = props;
  const childArray = children == null ? [] : Array.isArray(children) ? children : [children];
  return { type: 'Padding', props: rest, children: childArray };
}
