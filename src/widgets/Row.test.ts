import { test, expect, describe } from 'bun:test';
import { jsx } from '../jsx-runtime';
import { resolveTree, buildWidget } from '../core/render';
import { PixelBuffer } from '../core/PixelBuffer';
import './Row'; // Register Row widget
import './Box'; // Register Box widget

describe('Row Widget', () => {
  test('lays out children horizontally', async () => {
    const box1 = jsx('Box', { color: '#ff0000', width: 4, height: 4 });
    const box2 = jsx('Box', { color: '#00ff00', width: 4, height: 4 });
    const element = jsx('Row', { children: [box1, box2] });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    const buf = new PixelBuffer(16, 4);
    widget.paint(buf, { x: 0, y: 0, width: 16, height: 4 }, 0);
    
    const data = buf.getImageData();
    
    // Pixel at x=0 should be red
    expect(data[0]).toBe(255); // R
    expect(data[1]).toBe(0);   // G
    
    // Pixel at x=4 should be green
    const greenIdx = 4 * 4; // x=4, y=0
    expect(data[greenIdx]).toBe(0);     // R
    expect(data[greenIdx+1]).toBe(255); // G
  });

  test('mainAlign start (default)', async () => {
    const box = jsx('Box', { color: '#ff0000', width: 4, height: 4 });
    const element = jsx('Row', { mainAlign: 'start', children: box });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    const buf = new PixelBuffer(16, 4);
    widget.paint(buf, { x: 0, y: 0, width: 16, height: 4 }, 0);
    
    const data = buf.getImageData();
    // First pixel should be red
    expect(data[0]).toBe(255);
    // Pixel at x=8 should be transparent
    const idx = 8 * 4;
    expect(data[idx+3]).toBe(0);
  });

  test('mainAlign center (with expanded)', async () => {
    const box = jsx('Box', { color: '#ff0000', width: 4, height: 4 });
    const element = jsx('Row', { mainAlign: 'center', expanded: true, children: box });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    const buf = new PixelBuffer(16, 4);
    widget.paint(buf, { x: 0, y: 0, width: 16, height: 4 }, 0);
    
    const data = buf.getImageData();
    // First pixel should be transparent (box is centered)
    expect(data[3]).toBe(0);
    // Pixel at x=6 should be red (centered 4px box in 16px = starts at 6)
    const idx = 6 * 4;
    expect(data[idx]).toBe(255);
  });

  test('mainAlign end (with expanded)', async () => {
    const box = jsx('Box', { color: '#ff0000', width: 4, height: 4 });
    const element = jsx('Row', { mainAlign: 'end', expanded: true, children: box });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    const buf = new PixelBuffer(16, 4);
    widget.paint(buf, { x: 0, y: 0, width: 16, height: 4 }, 0);
    
    const data = buf.getImageData();
    // First pixel should be transparent
    expect(data[3]).toBe(0);
    // Last pixel (x=15) should be red
    const idx = 15 * 4;
    expect(data[idx]).toBe(255);
  });

  test('mainAlign space_between (with expanded)', async () => {
    const box1 = jsx('Box', { color: '#ff0000', width: 2, height: 2 });
    const box2 = jsx('Box', { color: '#00ff00', width: 2, height: 2 });
    const element = jsx('Row', { mainAlign: 'space_between', expanded: true, children: [box1, box2] });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    const buf = new PixelBuffer(10, 2);
    widget.paint(buf, { x: 0, y: 0, width: 10, height: 2 }, 0);
    
    const data = buf.getImageData();
    // First pixel should be red
    expect(data[0]).toBe(255);
    expect(data[1]).toBe(0);
    // Last pixel (x=9) should be green
    const idx = 9 * 4;
    expect(data[idx]).toBe(0);
    expect(data[idx+1]).toBe(255);
  });

  test('crossAlign center (without expanded)', async () => {
    // Test crossAlign center without expanded - Row will be sized to child
    const box = jsx('Box', { color: '#ff0000', width: 4, height: 2 });
    const element = jsx('Row', { crossAlign: 'center', children: box });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    // Without expanded, the Row's height = child's height = 2
    // crossAlign center has no effect when child fills the cross axis
    const bounds = widget.paintBounds({ x: 0, y: 0, width: 8, height: 8 }, 0);
    expect(bounds.width).toBe(4);
    expect(bounds.height).toBe(2);
    
    const buf = new PixelBuffer(8, 8);
    widget.paint(buf, { x: 0, y: 0, width: 8, height: 8 }, 0);
    
    const data = buf.getImageData();
    // y=0 should be red (child starts at 0 since height matches)
    expect(data[0]).toBe(255);
  });

  test('expanded fills main axis only', async () => {
    const box = jsx('Box', { color: '#ff0000', width: 4, height: 4 });
    const element = jsx('Row', { expanded: true, children: box });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    const bounds = widget.paintBounds({ x: 0, y: 0, width: 64, height: 32 }, 0);
    // Row expanded fills width (main axis) but height stays at max child height
    expect(bounds.width).toBe(64);  // Expanded to full width
    expect(bounds.height).toBe(4);  // Child's height
  });
});
