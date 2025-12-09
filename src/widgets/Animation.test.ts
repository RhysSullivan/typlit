import { test, expect, describe } from 'bun:test';
import { jsx } from '../jsx-runtime';
import { resolveTree, buildWidget } from '../core/render';
import { PixelBuffer } from '../core/PixelBuffer';
import './Animation'; // Register Animation widget
import './Box';       // Register Box widget

describe('Animation Widget', () => {
  test('frameCount equals number of children', async () => {
    const frame1 = jsx('Box', { color: '#ff0000', width: 4, height: 4 });
    const frame2 = jsx('Box', { color: '#00ff00', width: 4, height: 4 });
    const frame3 = jsx('Box', { color: '#0000ff', width: 4, height: 4 });
    const element = jsx('Animation', { children: [frame1, frame2, frame3] });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    expect(widget.frameCount()).toBe(3);
  });

  test('renders different frame based on frameIdx', async () => {
    const frame1 = jsx('Box', { color: '#ff0000', width: 4, height: 4 });
    const frame2 = jsx('Box', { color: '#00ff00', width: 4, height: 4 });
    const element = jsx('Animation', { children: [frame1, frame2] });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    // Frame 0 should be red
    const buf0 = new PixelBuffer(4, 4);
    widget.paint(buf0, { x: 0, y: 0, width: 4, height: 4 }, 0);
    const data0 = buf0.getImageData();
    expect(data0[0]).toBe(255); // R
    expect(data0[1]).toBe(0);   // G
    
    // Frame 1 should be green
    const buf1 = new PixelBuffer(4, 4);
    widget.paint(buf1, { x: 0, y: 0, width: 4, height: 4 }, 1);
    const data1 = buf1.getImageData();
    expect(data1[0]).toBe(0);   // R
    expect(data1[1]).toBe(255); // G
  });

  test('frameIdx wraps around', async () => {
    const frame1 = jsx('Box', { color: '#ff0000', width: 4, height: 4 });
    const frame2 = jsx('Box', { color: '#00ff00', width: 4, height: 4 });
    const element = jsx('Animation', { children: [frame1, frame2] });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    // Frame 2 should wrap to frame 0 (red)
    const buf = new PixelBuffer(4, 4);
    widget.paint(buf, { x: 0, y: 0, width: 4, height: 4 }, 2);
    const data = buf.getImageData();
    expect(data[0]).toBe(255); // R
    expect(data[1]).toBe(0);   // G
  });

  test('empty animation has 1 frame', async () => {
    const element = jsx('Animation', {});
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    expect(widget.frameCount()).toBe(1);
  });

  test('single child animation has 1 frame', async () => {
    const frame = jsx('Box', { color: '#ff0000', width: 4, height: 4 });
    const element = jsx('Animation', { children: frame });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    expect(widget.frameCount()).toBe(1);
  });
});
