import type { Widget, Bounds, MainAlign, CrossAlign } from '../core/types';
import type { PixelBuffer } from '../core/PixelBuffer';
import { buildWidget, type WidgetNode } from '../core/render';
import { maxFrameCount } from '../core/types';
import type { TimingConfig } from '../core/timing';

/**
 * Shared implementation for Row and Column layouts.
 * Ported from Pixlet's vector.go
 */
export class VectorWidget implements Widget {
  private children: Widget[];
  private mainAlign: MainAlign;
  private crossAlign: CrossAlign;
  private expanded: boolean;
  private vertical: boolean;
  
  constructor(node: WidgetNode, vertical: boolean) {
    this.vertical = vertical;
    // Support both camelCase (mainAlign) and snake_case (main_align) for Pixlet compatibility
    this.mainAlign = (node.props.mainAlign ?? node.props.main_align ?? 'start') as MainAlign;
    this.crossAlign = (node.props.crossAlign ?? node.props.cross_align ?? 'start') as CrossAlign;
    this.expanded = node.props.expanded ?? false;
    this.children = node.children.map(buildWidget);
  }
  
  paintBounds(bounds: Bounds, frameIdx: number): Bounds {
    const dx = this.vertical ? 0 : 1;
    const dy = this.vertical ? 1 : 0;
    
    const boundsW = bounds.width;
    const boundsH = bounds.height;
    
    let maxW = 0, maxH = 0;
    let sumW = 0, sumH = 0;
    
    for (const child of this.children) {
      const cb = child.paintBounds(
        { x: 0, y: 0, width: boundsW - dx * sumW, height: boundsH - dy * sumH },
        frameIdx
      );
      
      const imW = cb.width;
      const imH = cb.height;
      
      sumW += imW;
      if (imW > maxW) maxW = imW;
      sumH += imH;
      if (imH > maxH) maxH = imH;
      
      // Check overflow on main axis
      if (sumW * dx >= boundsW || sumH * dy >= boundsH) {
        break;
      }
    }
    
    // For Row (horizontal): width = sumW (total children width), height = maxH (tallest child)
    // For Column (vertical): width = maxW (widest child), height = sumH (total children height)
    // When expanded, only the MAIN axis expands, not the cross axis
    let width = dx * sumW + dy * maxW;
    let height = dx * maxH + dy * sumH;
    
    if (this.expanded) {
      // Expand only along main axis
      width = dx * boundsW + dy * maxW;
      height = dx * maxH + dy * boundsH;
    }
    
    if (height > boundsH) height = boundsH;
    if (width > boundsW) width = boundsW;
    
    return { x: 0, y: 0, width, height };
  }
  
  paint(buf: PixelBuffer, bounds: Bounds, frameIdx: number): void {
    const dx = this.vertical ? 0 : 1;
    const dy = this.vertical ? 1 : 0;
    
    const boundsW = bounds.width;
    const boundsH = bounds.height;
    
    // First pass: measure children
    let maxW = 0, maxH = 0;
    let sumW = 0, sumH = 0;
    const childrenBounds: Bounds[] = [];
    
    for (const child of this.children) {
      const cb = child.paintBounds(
        { x: 0, y: 0, width: boundsW - dx * sumW, height: boundsH - dy * sumH },
        frameIdx
      );
      
      const imW = cb.width;
      const imH = cb.height;
      
      sumW += imW;
      if (imW > maxW) maxW = imW;
      sumH += imH;
      if (imH > maxH) maxH = imH;
      
      childrenBounds.push(cb);
      
      if (sumW * dx >= boundsW || sumH * dy >= boundsH) {
        break;
      }
    }
    
    // Compute final dimensions
    // For Row (horizontal): width = sumW (total children width), height = maxH (tallest child)
    // For Column (vertical): width = maxW (widest child), height = sumH (total children height)
    // When expanded, only the MAIN axis expands, not the cross axis
    let width = dx * sumW + dy * maxW;
    let height = dx * maxH + dy * sumH;
    
    if (this.expanded) {
      // Expand only along main axis
      width = dx * boundsW + dy * maxW;
      height = dx * maxH + dy * boundsH;
    }
    
    if (height > boundsH) height = boundsH;
    if (width > boundsW) width = boundsW;
    
    // Compute offset and spacing based on alignment
    let offset = 0;
    let spacing = 0;
    let spacingResidual = 0;
    
    const remaining = Math.max(0, dx * (width - sumW) + dy * (height - sumH));
    const n = childrenBounds.length;
    
    switch (this.mainAlign) {
      case 'start':
        break;
      case 'end':
        offset = Math.max(0, dx * (width - sumW) + dy * (height - sumH));
        break;
      case 'space_evenly':
        spacing = Math.floor(remaining / (n + 1));
        spacingResidual = remaining % (n + 1);
        offset = spacing;
        break;
      case 'space_around':
        spacing = Math.floor(remaining / n);
        spacingResidual = remaining % n;
        offset = Math.floor(spacing / 2);
        break;
      case 'center':
        offset = Math.floor(remaining / 2);
        break;
      case 'space_between':
        if (n > 1) {
          spacing = Math.floor(remaining / (n - 1));
          spacingResidual = remaining % (n - 1);
          if (spacingResidual > 0) {
            offset = -1;
            spacingResidual += 1;
          }
        }
        break;
    }
    
    // Second pass: draw children
    sumW = 0;
    sumH = 0;
    
    for (let i = 0; i < childrenBounds.length; i++) {
      const cb = childrenBounds[i];
      const child = this.children[i];
      const imW = cb.width;
      const imH = cb.height;
      
      // Distribute residual space
      if (spacingResidual > 0) {
        offset += 1;
        spacingResidual -= 1;
      }
      
      // Cross axis position
      let crossOffset = 0;
      switch (this.crossAlign) {
        case 'start':
          break;
        case 'center':
          crossOffset = Math.floor((dx * (height - imH) + dy * (width - imW)) / 2);
          break;
        case 'end':
          crossOffset = dx * (height - imH) + dy * (width - imW);
          break;
      }
      
      buf.push();
      buf.translate(dx * offset + dy * crossOffset, dx * crossOffset + dy * offset);
      buf.clip(0, 0, cb.width, cb.height);
      child.paint(buf, { x: 0, y: 0, width: boundsW - dx * sumW, height: boundsH - dy * sumH }, frameIdx);
      buf.pop();
      
      sumW += imW;
      sumH += imH;
      offset += dx * imW + dy * imH + spacing;
      
      if (offset >= dx * boundsW + dy * boundsH) {
        break;
      }
    }
  }
  
  frameCount(): number {
    return maxFrameCount(this.children);
  }
  
  setTiming(config: TimingConfig): void {
    for (const child of this.children) {
      if (child.setTiming) {
        child.setTiming(config);
      }
    }
  }
}
