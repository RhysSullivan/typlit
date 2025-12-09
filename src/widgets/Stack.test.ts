import { test, expect, describe } from 'bun:test';
import { jsx } from '../jsx-runtime';
import { resolveTree, buildWidget } from '../core/render';
import { PixelBuffer } from '../core/PixelBuffer';
import './Stack'; // Register Stack widget
import './Box';   // Register Box widget

describe('Stack Widget', () => {
  test('renders children on top of each other', async () => {
    const box1 = jsx('Box', { color: '#ff0000', width: 8, height: 8 });
    const box2 = jsx('Box', { color: '#00ff00', width: 4, height: 4 });
    const element = jsx('Stack', { children: [box1, box2] });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    const buf = new PixelBuffer(8, 8);
    widget.paint(buf, { x: 0, y: 0, width: 8, height: 8 }, 0);
    
    const data = buf.getImageData();
    
    // Top-left corner (0,0) should be green (box2 on top)
    expect(data[0]).toBe(0);     // R
    expect(data[1]).toBe(255);   // G
    expect(data[2]).toBe(0);     // B
    
    // Position (5, 0) should be red (outside box2 but inside box1)
    const idx = 5 * 4;
    expect(data[idx]).toBe(255);   // R
    expect(data[idx+1]).toBe(0);   // G
  });

  test('later children are on top (z-order)', async () => {
    const box1 = jsx('Box', { color: '#0000ff', width: 4, height: 4 });
    const box2 = jsx('Box', { color: '#ff0000', width: 4, height: 4 });
    const element = jsx('Stack', { children: [box1, box2] });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    const buf = new PixelBuffer(4, 4);
    widget.paint(buf, { x: 0, y: 0, width: 4, height: 4 }, 0);
    
    const data = buf.getImageData();
    // Should be red (box2 on top)
    expect(data[0]).toBe(255);   // R
    expect(data[1]).toBe(0);     // G
    expect(data[2]).toBe(0);     // B
  });

  test('paintBounds returns largest child bounds', async () => {
    const box1 = jsx('Box', { color: '#ff0000', width: 10, height: 5 });
    const box2 = jsx('Box', { color: '#00ff00', width: 5, height: 10 });
    const element = jsx('Stack', { children: [box1, box2] });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    const bounds = widget.paintBounds({ x: 0, y: 0, width: 64, height: 32 }, 0);
    expect(bounds.width).toBe(10);  // max of 10, 5
    expect(bounds.height).toBe(10); // max of 5, 10
  });

  test('empty stack renders nothing', async () => {
    const element = jsx('Stack', {});
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    const buf = new PixelBuffer(4, 4);
    widget.paint(buf, { x: 0, y: 0, width: 4, height: 4 }, 0);
    
    const data = buf.getImageData();
    // All transparent
    for (let i = 0; i < data.length; i += 4) {
      expect(data[i+3]).toBe(0);
    }
  });
});
