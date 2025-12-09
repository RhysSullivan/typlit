import { test, expect, describe, beforeAll } from 'bun:test';
import { jsx } from '../jsx-runtime';
import { resolveTree, buildWidget } from '../core/render';
import { PixelBuffer } from '../core/PixelBuffer';
import { registerFont } from '../fonts/parser';
import './Text'; // Register Text widget

// Register a test font before running tests
beforeAll(() => {
  const TEST_FONT = `STARTFONT 2.1
FONT -Test-5x7
SIZE 7 75 75
FONTBOUNDINGBOX 5 7 0 0
FONT_ASCENT 6
FONT_DESCENT 1
STARTPROPERTIES 2
FONT_ASCENT 6
FONT_DESCENT 1
ENDPROPERTIES
CHARS 3
STARTCHAR space
ENCODING 32
SWIDTH 500 0
DWIDTH 5 0
BBX 5 7 0 0
BITMAP
00
00
00
00
00
00
00
ENDCHAR
STARTCHAR H
ENCODING 72
SWIDTH 500 0
DWIDTH 5 0
BBX 5 7 0 0
BITMAP
88
88
F8
88
88
88
00
ENDCHAR
STARTCHAR i
ENCODING 105
SWIDTH 500 0
DWIDTH 5 0
BBX 5 7 0 0
BITMAP
20
00
60
20
20
70
00
ENDCHAR
ENDFONT
`;
  registerFont('tb-8', TEST_FONT);
});

describe('Text Widget', () => {
  test('renders text with color', async () => {
    const element = jsx('Text', { content: 'H', color: '#ffffff' });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    const buf = new PixelBuffer(10, 10);
    widget.paint(buf, { x: 0, y: 0, width: 10, height: 10 }, 0);
    
    const data = buf.getImageData();
    
    // Should have some white pixels from the 'H' glyph
    let hasWhite = false;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] === 255 && data[i+1] === 255 && data[i+2] === 255 && data[i+3] === 255) {
        hasWhite = true;
        break;
      }
    }
    expect(hasWhite).toBe(true);
  });

  test('renders text with specific color', async () => {
    const element = jsx('Text', { content: 'H', color: '#ff0000' });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    const buf = new PixelBuffer(10, 10);
    widget.paint(buf, { x: 0, y: 0, width: 10, height: 10 }, 0);
    
    const data = buf.getImageData();
    
    // Should have some red pixels
    let hasRed = false;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] === 255 && data[i+1] === 0 && data[i+2] === 0 && data[i+3] === 255) {
        hasRed = true;
        break;
      }
    }
    expect(hasRed).toBe(true);
  });

  test('paintBounds returns text dimensions', async () => {
    const element = jsx('Text', { content: 'Hi', color: '#fff' });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    const bounds = widget.paintBounds({ x: 0, y: 0, width: 64, height: 32 }, 0);
    // 'Hi' with 5px wide glyphs = 10px
    expect(bounds.width).toBe(10);
    expect(bounds.height).toBe(7); // font ascent + descent
  });

  test('empty text renders nothing', async () => {
    const element = jsx('Text', { content: '', color: '#fff' });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    const buf = new PixelBuffer(10, 10);
    widget.paint(buf, { x: 0, y: 0, width: 10, height: 10 }, 0);
    
    const data = buf.getImageData();
    // All transparent
    let hasNonTransparent = false;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i+3] !== 0) {
        hasNonTransparent = true;
        break;
      }
    }
    expect(hasNonTransparent).toBe(false);
  });

  test('frameCount is 1', async () => {
    const element = jsx('Text', { content: 'Hello', color: '#fff' });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    expect(widget.frameCount()).toBe(1);
  });
});
