import { test, expect, describe } from 'bun:test';
import { jsx } from '../jsx-runtime';
import { resolveTree, buildWidget } from '../core/render';
import { PixelBuffer } from '../core/PixelBuffer';
import './Root'; // Register Root widget
import './Box';  // Register Box widget

describe('Root Widget', () => {
  test('renders empty root as transparent', async () => {
    const element = jsx('Root', {});
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    const buf = new PixelBuffer(4, 4);
    widget.paint(buf, { x: 0, y: 0, width: 4, height: 4 }, 0);
    
    const data = buf.getImageData();
    // All pixels should be transparent
    for (let i = 0; i < data.length; i += 4) {
      expect(data[i+3]).toBe(0);
    }
  });

  test('renders root with background color', async () => {
    const element = jsx('Root', { background: '#ff0000' });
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

  test('renders child widget', async () => {
    const box = jsx('Box', { color: '#00ff00', width: 4, height: 4 });
    const element = jsx('Root', { children: box });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    const buf = new PixelBuffer(4, 4);
    widget.paint(buf, { x: 0, y: 0, width: 4, height: 4 }, 0);
    
    const data = buf.getImageData();
    // First pixel should be green
    expect(data[0]).toBe(0);     // R
    expect(data[1]).toBe(255);   // G
    expect(data[2]).toBe(0);     // B
    expect(data[3]).toBe(255);   // A
  });

  test('frameCount matches child', async () => {
    const box = jsx('Box', { color: '#fff' });
    const element = jsx('Root', { children: box });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    expect(widget.frameCount()).toBe(1);
  });
});
