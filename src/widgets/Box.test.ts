import { test, expect, describe } from 'bun:test';
import { jsx } from '../jsx-runtime';
import { resolveTree, buildWidget } from '../core/render';
import { PixelBuffer } from '../core/PixelBuffer';
import './Box'; // Register Box widget

describe('Box Widget', () => {
  test('renders solid color box', async () => {
    const element = jsx('Box', { color: '#ff0000', width: 4, height: 4 });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    const buf = new PixelBuffer(4, 4);
    widget.paint(buf, { x: 0, y: 0, width: 4, height: 4 }, 0);
    
    const data = buf.getImageData();
    // All pixels should be red
    for (let i = 0; i < data.length; i += 4) {
      expect(data[i]).toBe(255);   // R
      expect(data[i+1]).toBe(0);   // G
      expect(data[i+2]).toBe(0);   // B
      expect(data[i+3]).toBe(255); // A
    }
  });

  test('renders box with specified dimensions', async () => {
    const element = jsx('Box', { color: '#00ff00', width: 10, height: 5 });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    const bounds = widget.paintBounds({ x: 0, y: 0, width: 64, height: 32 }, 0);
    expect(bounds.width).toBe(10);
    expect(bounds.height).toBe(5);
  });

  test('renders box without dimensions (fills available space)', async () => {
    const element = jsx('Box', { color: '#0000ff' });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    const buf = new PixelBuffer(8, 4);
    widget.paint(buf, { x: 0, y: 0, width: 8, height: 4 }, 0);
    
    const data = buf.getImageData();
    // All pixels should be blue
    for (let i = 0; i < data.length; i += 4) {
      expect(data[i]).toBe(0);     // R
      expect(data[i+1]).toBe(0);   // G
      expect(data[i+2]).toBe(255); // B
      expect(data[i+3]).toBe(255); // A
    }
  });

  test('renders transparent box (no color)', async () => {
    const element = jsx('Box', { width: 4, height: 4 });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    const buf = new PixelBuffer(4, 4);
    widget.paint(buf, { x: 0, y: 0, width: 4, height: 4 }, 0);
    
    const data = buf.getImageData();
    // All pixels should be transparent
    for (let i = 0; i < data.length; i += 4) {
      expect(data[i+3]).toBe(0); // A = 0 (transparent)
    }
  });

  test('frameCount is 1', async () => {
    const element = jsx('Box', { color: '#fff' });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    expect(widget.frameCount()).toBe(1);
  });
});
