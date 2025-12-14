import type { Widget, Bounds } from '../core/types';
import type { PixelBuffer } from '../core/PixelBuffer';
import { registerWidget, type WidgetNode } from '../core/render';
import { parseColor, type ColorString } from '../core/color';

export interface PlotProps {
  /** Data points as [x, y] tuples */
  data: [number, number][];
  /** Width of the plot */
  width: number;
  /** Height of the plot */
  height: number;
  /** Line color (default: white) */
  color?: ColorString;
  /** Line color for Y-values below 0 */
  colorInverted?: ColorString;
  /** X-axis limits [min, max] */
  xLim?: [number, number];
  /** Y-axis limits [min, max] */
  yLim?: [number, number];
  /** Fill area between line and X-axis */
  fill?: boolean;
  /** Fill color for Y-values above 0 */
  fillColor?: ColorString;
  /** Fill color for Y-values below 0 */
  fillColorInverted?: ColorString;
  /** Chart type: "line" or "scatter" */
  chartType?: 'line' | 'scatter';
}

interface PathPoint {
  x: number;
  y: number;
}

/**
 * Dampen a color by a factor (for fill color)
 */
function dampenColor(r: number, g: number, b: number, factor: number): { r: number; g: number; b: number } {
  return {
    r: Math.floor(r * factor),
    g: Math.floor(g * factor),
    b: Math.floor(b * factor),
  };
}

/**
 * Bresenham's line algorithm - generates points along a line segment
 */
function lineSegment(x0: number, y0: number, x1: number, y1: number): PathPoint[] {
  const points: PathPoint[] = [];
  
  let dx = Math.abs(x1 - x0);
  const sx = x0 < x1 ? 1 : -1;
  
  let dy = -Math.abs(y1 - y0);
  const sy = y0 < y1 ? 1 : -1;
  
  // Handle vertical line
  if (dx === 0) {
    for (; y0 !== y1; y0 += sy) {
      points.push({ x: x0, y: y0 });
    }
    points.push({ x: x0, y: y0 });
    return points;
  }
  
  // Handle horizontal line
  if (dy === 0) {
    for (; x0 !== x1; x0 += sx) {
      points.push({ x: x0, y: y0 });
    }
    points.push({ x: x0, y: y0 });
    return points;
  }
  
  let err = dx + dy;
  
  points.push({ x: x0, y: y0 });
  while (x0 !== x1 || y0 !== y1) {
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x0 += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y0 += sy;
    }
    points.push({ x: x0, y: y0 });
  }
  
  return points;
}

/**
 * Generate all points along a polyline through vertices
 */
function polyLine(vertices: PathPoint[]): PathPoint[] {
  const path: PathPoint[] = [];
  for (let i = 0; i < vertices.length - 1; i++) {
    const segment = lineSegment(
      vertices[i].x,
      vertices[i].y,
      vertices[i + 1].x,
      vertices[i + 1].y
    );
    path.push(...segment);
  }
  return path;
}

class PlotWidget implements Widget {
  private data: [number, number][];
  private width: number;
  private height: number;
  private color: ColorString;
  private colorInverted: ColorString | undefined;
  private xLim: [number, number] | undefined;
  private yLim: [number, number] | undefined;
  private fill: boolean;
  private fillColor: ColorString | undefined;
  private fillColorInverted: ColorString | undefined;
  private chartType: 'line' | 'scatter';
  
  constructor(node: WidgetNode) {
    this.data = node.props.data ?? [];
    this.width = node.props.width;
    this.height = node.props.height;
    this.color = node.props.color ?? '#fff';
    this.colorInverted = node.props.colorInverted;
    this.xLim = node.props.xLim;
    this.yLim = node.props.yLim;
    this.fill = node.props.fill ?? false;
    this.fillColor = node.props.fillColor;
    this.fillColorInverted = node.props.fillColorInverted;
    this.chartType = node.props.chartType ?? 'line';
  }
  
  /**
   * Compute X and Y limits from data or props
   */
  private computeLimits(): { xMin: number; xMax: number; yMin: number; yMax: number } {
    // If all limits set by user, use them
    if (this.xLim && this.yLim) {
      return {
        xMin: this.xLim[0],
        xMax: this.xLim[1],
        yMin: this.yLim[0],
        yMax: this.yLim[1],
      };
    }
    
    // Compute from data
    if (this.data.length === 0) {
      return { xMin: 0, xMax: 1, yMin: 0, yMax: 1 };
    }
    
    let minX = this.data[0][0];
    let maxX = this.data[0][0];
    let minY = this.data[0][1];
    let maxY = this.data[0][1];
    
    for (let i = 1; i < this.data.length; i++) {
      const [x, y] = this.data[i];
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    
    // Use user-provided limits or computed ones
    let xMin = this.xLim?.[0] ?? minX;
    let xMax = this.xLim?.[1] ?? maxX;
    let yMin = this.yLim?.[0] ?? minY;
    let yMax = this.yLim?.[1] ?? maxY;
    
    // Handle edge cases
    if (xMax <= xMin) xMax = xMin + 0.5;
    if (yMax <= yMin) yMax = yMin + 0.5;
    
    return { xMin, xMax, yMin, yMax };
  }
  
  /**
   * Translate data points to pixel coordinates
   */
  private translatePoints(): { points: PathPoint[]; invThreshold: number } {
    const { xMin, xMax, yMin, yMax } = this.computeLimits();
    
    const points: PathPoint[] = this.data.map(([x, y]) => {
      const nX = (x - xMin) / (xMax - xMin);
      const nY = (y - yMin) / (yMax - yMin);
      return {
        x: Math.round(nX * (this.width - 1)),
        y: this.height - 1 - Math.round(nY * (this.height - 1)),
      };
    });
    
    // Y threshold for inverted colors (where Y=0 maps to)
    const invThreshold = this.height - 1 - Math.round(((0 - yMin) / (yMax - yMin)) * (this.height - 1));
    
    return { points, invThreshold };
  }
  
  paintBounds(bounds: Bounds, frameIdx: number): Bounds {
    return { x: 0, y: 0, width: this.width, height: this.height };
  }
  
  paint(buf: PixelBuffer, bounds: Bounds, frameIdx: number): void {
    const { points, invThreshold } = this.translatePoints();
    
    // Parse colors
    const lineColor = parseColor(this.color);
    const lineColorInv = this.colorInverted ? parseColor(this.colorInverted) : lineColor;
    
    // Fill colors (dampened by default)
    const dampFactor = 0x55 / 255;
    let fillColorAbove = this.fillColor 
      ? parseColor(this.fillColor)
      : { ...dampenColor(lineColor.r, lineColor.g, lineColor.b, dampFactor), a: 255 };
    let fillColorBelow = this.fillColorInverted
      ? parseColor(this.fillColorInverted)
      : { ...dampenColor(lineColorInv.r, lineColorInv.g, lineColorInv.b, dampFactor), a: 255 };
    
    // Generate polyline path
    const path = this.chartType === 'scatter' ? points : polyLine(points);
    
    // Draw fill if enabled
    if (this.fill) {
      for (const pt of path) {
        if (pt.x < 0 || pt.x >= this.width || pt.y < 0 || pt.y >= this.height) continue;
        
        if (pt.y > invThreshold) {
          // Below zero - fill upward to threshold
          for (let y = pt.y; y >= Math.max(0, invThreshold); y--) {
            buf.setPixel(pt.x, y, fillColorBelow);
          }
        } else {
          // Above zero - fill downward to threshold
          for (let y = pt.y; y <= Math.min(this.height - 1, invThreshold); y++) {
            buf.setPixel(pt.x, y, fillColorAbove);
          }
        }
      }
    }
    
    // Draw line/points
    for (const pt of path) {
      if (pt.x < 0 || pt.x >= this.width || pt.y < 0 || pt.y >= this.height) continue;
      
      const color = pt.y > invThreshold ? lineColorInv : lineColor;
      buf.setPixel(pt.x, pt.y, color);
    }
  }
  
  frameCount(): number {
    return 1;
  }
}

registerWidget('Plot', (node) => new PlotWidget(node));

export function Plot(props: PlotProps): any {
  return { type: 'Plot', props, children: [] };
}
