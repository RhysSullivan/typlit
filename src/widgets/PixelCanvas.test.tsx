import { describe, expect, it, beforeAll } from 'bun:test';
import { render, loadBuiltinFonts } from '../index';
import { PixelCanvas } from './PixelCanvas';
import type { ColorString } from '../core/color';

beforeAll(async () => {
  await loadBuiltinFonts();
});

describe('PixelCanvas', () => {
  it('renders a single pixel', async () => {
    const frames = await render(
      <PixelCanvas
        width={64}
        height={32}
        draw={(ctx) => {
          ctx.setPixel(10, 10, '#ff0000');
        }}
      />
    );
    
    expect(frames.length).toBe(1);
    const pixel = frames[0].getPixel(10, 10);
    expect(pixel.r).toBe(255);
    expect(pixel.g).toBe(0);
    expect(pixel.b).toBe(0);
  });
  
  it('renders a filled rectangle', async () => {
    const frames = await render(
      <PixelCanvas
        width={64}
        height={32}
        draw={(ctx) => {
          ctx.fillRect(5, 5, 10, 10, '#00ff00');
        }}
      />
    );
    
    expect(frames.length).toBe(1);
    // Check corner pixels of the rectangle
    const topLeft = frames[0].getPixel(5, 5);
    const bottomRight = frames[0].getPixel(14, 14);
    const outside = frames[0].getPixel(4, 4);
    
    expect(topLeft.g).toBe(255);
    expect(bottomRight.g).toBe(255);
    expect(outside.g).toBe(0); // Outside should be transparent/black
  });
  
  it('provides correct dimensions in context', async () => {
    let capturedWidth = 0;
    let capturedHeight = 0;
    
    await render(
      <PixelCanvas
        width={32}
        height={16}
        draw={(ctx) => {
          capturedWidth = ctx.width;
          capturedHeight = ctx.height;
        }}
      />
    );
    
    expect(capturedWidth).toBe(32);
    expect(capturedHeight).toBe(16);
  });
  
  it('draws horizontal and vertical lines', async () => {
    const frames = await render(
      <PixelCanvas
        width={64}
        height={32}
        draw={(ctx) => {
          ctx.hLine(0, 5, 10, '#ff0000');
          ctx.vLine(20, 0, 10, '#00ff00');
        }}
      />
    );
    
    // Check horizontal line
    expect(frames[0].getPixel(0, 5).r).toBe(255);
    expect(frames[0].getPixel(9, 5).r).toBe(255);
    expect(frames[0].getPixel(10, 5).r).toBe(0); // End of line
    
    // Check vertical line
    expect(frames[0].getPixel(20, 0).g).toBe(255);
    expect(frames[0].getPixel(20, 9).g).toBe(255);
    expect(frames[0].getPixel(20, 10).g).toBe(0); // End of line
  });
  
  it('clips pixels outside bounds', async () => {
    const frames = await render(
      <PixelCanvas
        width={10}
        height={10}
        draw={(ctx) => {
          // Try to draw outside bounds - should not crash
          ctx.setPixel(-1, -1, '#ff0000');
          ctx.setPixel(100, 100, '#ff0000');
          ctx.fillRect(-5, -5, 20, 20, '#00ff00'); // Partially outside
        }}
      />
    );
    
    // Should render without error
    expect(frames.length).toBe(1);
    // The fillRect should still color pixels within bounds
    expect(frames[0].getPixel(0, 0).g).toBe(255);
    expect(frames[0].getPixel(9, 9).g).toBe(255);
  });
  
  it('supports background color', async () => {
    const frames = await render(
      <PixelCanvas
        width={64}
        height={32}
        background={'#0000ff' as ColorString}
        draw={() => {
          // Don't draw anything - background should show
        }}
      />
    );
    
    const pixel = frames[0].getPixel(32, 16);
    expect(pixel.b).toBe(255);
  });
});
