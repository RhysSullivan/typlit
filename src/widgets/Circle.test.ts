import { describe, expect, test } from 'bun:test';
import { PixelBuffer } from '../core/PixelBuffer';
import { buildWidget } from '../core/render';
import '../widgets/Circle';

describe('Circle', () => {
  test('renders a filled circle', () => {
    const node = {
      type: 'Circle',
      props: { diameter: 10, color: '#FF0000' },
      children: [],
    };
    
    const widget = buildWidget(node);
    const buf = new PixelBuffer(10, 10);
    
    widget.paint(buf, { x: 0, y: 0, width: 10, height: 10 }, 0);
    
    // Center pixel should be red
    const center = buf.getPixel(5, 5)!;
    expect(center.r).toBe(255);
    expect(center.g).toBe(0);
    expect(center.b).toBe(0);
    expect(center.a).toBe(255);
    
    // Corner pixel should be transparent (outside circle)
    const corner = buf.getPixel(0, 0)!;
    expect(corner.a).toBe(0);
  });
  
  test('returns correct bounds', () => {
    const node = {
      type: 'Circle',
      props: { diameter: 15 },
      children: [],
    };
    
    const widget = buildWidget(node);
    const bounds = widget.paintBounds({ x: 0, y: 0, width: 64, height: 32 }, 0);
    
    expect(bounds.width).toBe(15);
    expect(bounds.height).toBe(15);
  });
  
  test('uses default white color', () => {
    const node = {
      type: 'Circle',
      props: { diameter: 6 },
      children: [],
    };
    
    const widget = buildWidget(node);
    const buf = new PixelBuffer(6, 6);
    
    widget.paint(buf, { x: 0, y: 0, width: 6, height: 6 }, 0);
    
    // Center should be white
    const center = buf.getPixel(3, 3)!;
    expect(center.r).toBe(255);
    expect(center.g).toBe(255);
    expect(center.b).toBe(255);
  });
  
  test('small diameter renders correctly', () => {
    const node = {
      type: 'Circle',
      props: { diameter: 3, color: '#00FF00' },
      children: [],
    };
    
    const widget = buildWidget(node);
    const buf = new PixelBuffer(3, 3);
    
    widget.paint(buf, { x: 0, y: 0, width: 3, height: 3 }, 0);
    
    // Center pixel should be green
    const center = buf.getPixel(1, 1)!;
    expect(center.r).toBe(0);
    expect(center.g).toBe(255);
    expect(center.b).toBe(0);
  });
});
