import type { Widget, Bounds } from '../core/types';
import type { PixelBuffer } from '../core/PixelBuffer';
import { registerWidget, buildWidget, type WidgetNode } from '../core/render';
import { parseColor, type ColorString } from '../core/color';

export interface CircleProps {
  diameter: number;
  color?: ColorString;
  children?: any;
}

class CircleWidget implements Widget {
  private diameter: number;
  private color: ColorString;
  private child: Widget | null;
  
  constructor(node: WidgetNode) {
    this.diameter = node.props.diameter ?? 10;
    this.color = node.props.color ?? '#FFFFFF';
    this.child = node.children[0] ? buildWidget(node.children[0]) : null;
  }
  
  paintBounds(_bounds: Bounds, _frameIdx: number): Bounds {
    return { x: 0, y: 0, width: this.diameter, height: this.diameter };
  }
  
  paint(buf: PixelBuffer, _bounds: Bounds, frameIdx: number): void {
    const d = this.diameter;
    const color = parseColor(this.color);
    const r = d / 2;
    const cx = r;
    const cy = r;
    
    // Draw filled circle using midpoint algorithm
    for (let y = 0; y < d; y++) {
      for (let x = 0; x < d; x++) {
        // Distance from center (using center of pixel)
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist <= r) {
          buf.setPixel(x, y, color);
        }
      }
    }
    
    // Paint child centered in circle
    if (this.child) {
      const childBounds = this.child.paintBounds(
        { x: 0, y: 0, width: d, height: d },
        frameIdx
      );
      
      // Center the child
      const x = Math.floor(d / 2 - childBounds.width / 2);
      const y = Math.floor(d / 2 - childBounds.height / 2);
      
      buf.push();
      buf.translate(x, y);
      this.child.paint(buf, { x: 0, y: 0, width: d, height: d }, frameIdx);
      buf.pop();
    }
  }
  
  frameCount(): number {
    return this.child?.frameCount() ?? 1;
  }
}

registerWidget('Circle', (node) => new CircleWidget(node));

export function Circle(props: CircleProps): any {
  const { children, ...rest } = props;
  const childArray = children == null ? [] : Array.isArray(children) ? children : [children];
  return { type: 'Circle', props: rest, children: childArray };
}
