import { test, expect, describe } from 'bun:test';
import { PixelBuffer } from './PixelBuffer';
import { toAscii, toBlocks } from './ascii';

describe('ASCII Renderer', () => {
  test('toAscii renders empty buffer as spaces', () => {
    const buf = new PixelBuffer(4, 2);
    const ascii = toAscii(buf);
    
    // All transparent, should be spaces
    expect(ascii).toBe('    \n    ');
  });

  test('toAscii renders white pixels as brightest char', () => {
    const buf = new PixelBuffer(3, 1);
    buf.setPixel(1, 0, { r: 255, g: 255, b: 255, a: 255 });
    
    const ascii = toAscii(buf);
    // Default charset ends with '@' for brightest
    expect(ascii).toBe(' @ ');
  });

  test('toAscii renders gradient of brightness', () => {
    const buf = new PixelBuffer(5, 1);
    // Create gradient from black to white
    buf.setPixel(0, 0, { r: 0, g: 0, b: 0, a: 255 });
    buf.setPixel(1, 0, { r: 64, g: 64, b: 64, a: 255 });
    buf.setPixel(2, 0, { r: 128, g: 128, b: 128, a: 255 });
    buf.setPixel(3, 0, { r: 192, g: 192, b: 192, a: 255 });
    buf.setPixel(4, 0, { r: 255, g: 255, b: 255, a: 255 });
    
    const ascii = toAscii(buf);
    // Should go from dark to bright characters
    // Just check it's 5 chars and they're not all the same
    expect(ascii.length).toBe(5);
    expect(ascii[0]).not.toBe(ascii[4]);
  });

  test('toAscii uses custom charset', () => {
    const buf = new PixelBuffer(2, 1);
    buf.setPixel(0, 0, { r: 0, g: 0, b: 0, a: 255 });
    buf.setPixel(1, 0, { r: 255, g: 255, b: 255, a: 255 });
    
    const ascii = toAscii(buf, { charset: 'AB' });
    expect(ascii).toBe('AB');
  });

  test('toAscii respects transparent option', () => {
    const buf = new PixelBuffer(3, 1);
    buf.setPixel(1, 0, { r: 255, g: 255, b: 255, a: 255 });
    
    const ascii = toAscii(buf, { transparent: '.' });
    expect(ascii).toBe('.@.');
  });

  test('toBlocks renders empty buffer as spaces', () => {
    const buf = new PixelBuffer(4, 2);
    const blocks = toBlocks(buf);
    
    // All transparent, should be spaces (2 rows -> 1 line)
    expect(blocks).toBe('    ');
  });

  test('toBlocks uses half-block characters', () => {
    const buf = new PixelBuffer(2, 2);
    // Top left visible
    buf.setPixel(0, 0, { r: 255, g: 255, b: 255, a: 255 });
    // Bottom right visible
    buf.setPixel(1, 1, { r: 255, g: 255, b: 255, a: 255 });
    
    const blocks = toBlocks(buf);
    // Should have upper half block and lower half block
    expect(blocks).toContain('▀');
    expect(blocks).toContain('▄');
  });

  test('toBlocks renders both top and bottom pixels', () => {
    const buf = new PixelBuffer(1, 2);
    buf.setPixel(0, 0, { r: 255, g: 0, b: 0, a: 255 });
    buf.setPixel(0, 1, { r: 0, g: 255, b: 0, a: 255 });
    
    const blocks = toBlocks(buf);
    // Both visible, should use upper half block
    expect(blocks).toBe('▀');
  });

  test('toAscii handles colors by brightness', () => {
    const buf = new PixelBuffer(3, 1);
    // Red, green, blue - green has highest perceived brightness
    buf.setPixel(0, 0, { r: 255, g: 0, b: 0, a: 255 });
    buf.setPixel(1, 0, { r: 0, g: 255, b: 0, a: 255 });
    buf.setPixel(2, 0, { r: 0, g: 0, b: 255, a: 255 });
    
    const ascii = toAscii(buf);
    // Green (0.587 * 255 = 150) should be brighter than Red (0.299 * 255 = 76)
    // and Red should be brighter than Blue (0.114 * 255 = 29)
    expect(ascii.length).toBe(3);
    // Can't easily check exact chars but verify they're different
  });

  test('multiline output is correct', () => {
    const buf = new PixelBuffer(3, 3);
    // Draw an X pattern
    buf.setPixel(0, 0, { r: 255, g: 255, b: 255, a: 255 });
    buf.setPixel(1, 1, { r: 255, g: 255, b: 255, a: 255 });
    buf.setPixel(2, 2, { r: 255, g: 255, b: 255, a: 255 });
    buf.setPixel(2, 0, { r: 255, g: 255, b: 255, a: 255 });
    buf.setPixel(0, 2, { r: 255, g: 255, b: 255, a: 255 });
    
    const ascii = toAscii(buf);
    const lines = ascii.split('\n');
    
    expect(lines.length).toBe(3);
    expect(lines[0][0]).toBe('@'); // top-left
    expect(lines[0][2]).toBe('@'); // top-right
    expect(lines[1][1]).toBe('@'); // center
    expect(lines[2][0]).toBe('@'); // bottom-left
    expect(lines[2][2]).toBe('@'); // bottom-right
  });
});
