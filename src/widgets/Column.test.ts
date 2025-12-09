import { test, expect, describe } from 'bun:test';
import { jsx } from '../jsx-runtime';
import { resolveTree, buildWidget } from '../core/render';
import { PixelBuffer } from '../core/PixelBuffer';
import './Column'; // Register Column widget
import './Box';    // Register Box widget

describe('Column Widget', () => {
  test('lays out children vertically', async () => {
    const box1 = jsx('Box', { color: '#ff0000', width: 4, height: 4 });
    const box2 = jsx('Box', { color: '#00ff00', width: 4, height: 4 });
    const element = jsx('Column', { children: [box1, box2] });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    const buf = new PixelBuffer(4, 16);
    widget.paint(buf, { x: 0, y: 0, width: 4, height: 16 }, 0);
    
    const data = buf.getImageData();
    
    // Pixel at y=0 should be red
    expect(data[0]).toBe(255); // R
    expect(data[1]).toBe(0);   // G
    
    // Pixel at y=4 should be green
    const greenIdx = (4 * 4) * 4; // y=4, x=0
    expect(data[greenIdx]).toBe(0);     // R
    expect(data[greenIdx+1]).toBe(255); // G
  });

  test('mainAlign center (vertical, with expanded)', async () => {
    const box = jsx('Box', { color: '#ff0000', width: 4, height: 4 });
    const element = jsx('Column', { mainAlign: 'center', expanded: true, children: box });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    const buf = new PixelBuffer(4, 16);
    widget.paint(buf, { x: 0, y: 0, width: 4, height: 16 }, 0);
    
    const data = buf.getImageData();
    // y=0 should be transparent (box is centered)
    expect(data[3]).toBe(0);
    // y=6 (middle of 16px - 4px/2) should be red
    const idx = (6 * 4) * 4;
    expect(data[idx]).toBe(255);
  });

  test('crossAlign center (horizontal)', async () => {
    // Test crossAlign center without expanded - Column will be sized to child
    const box = jsx('Box', { color: '#ff0000', width: 2, height: 4 });
    const element = jsx('Column', { crossAlign: 'center', children: box });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    // Without expanded, the Column's width = child's width = 2
    // crossAlign center has no effect when child fills the cross axis
    const bounds = widget.paintBounds({ x: 0, y: 0, width: 8, height: 8 }, 0);
    expect(bounds.width).toBe(2);
    expect(bounds.height).toBe(4);
    
    const buf = new PixelBuffer(8, 8);
    widget.paint(buf, { x: 0, y: 0, width: 8, height: 8 }, 0);
    
    const data = buf.getImageData();
    // x=0 should be red (child starts at 0 since width matches)
    expect(data[0]).toBe(255);
  });

  test('expanded fills main axis only', async () => {
    const box = jsx('Box', { color: '#ff0000', width: 4, height: 4 });
    const element = jsx('Column', { expanded: true, children: box });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    const bounds = widget.paintBounds({ x: 0, y: 0, width: 64, height: 32 }, 0);
    // Column expanded fills height (main axis) but width stays at max child width
    expect(bounds.width).toBe(4);  // Child's width
    expect(bounds.height).toBe(32); // Expanded to full height
  });
});
