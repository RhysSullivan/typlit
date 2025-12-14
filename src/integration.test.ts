import { test, expect, describe, beforeAll } from 'bun:test';
import { jsxDEV } from './jsx-dev-runtime';
import { render } from './core/render';
import { registerFont } from './fonts/parser';

// Import all widgets to register them
import './widgets/Root';
import './widgets/Box';
import './widgets/Row';
import './widgets/Column';
import './widgets/Stack';
import './widgets/Padding';
import './widgets/Animation';
import './widgets/Text';
import './widgets/Marquee';

// Register test font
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
CHARS 27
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
STARTCHAR W
ENCODING 87
SWIDTH 500 0
DWIDTH 5 0
BBX 5 7 0 0
BITMAP
88
88
A8
A8
D8
88
00
ENDCHAR
STARTCHAR d
ENCODING 100
SWIDTH 500 0
DWIDTH 5 0
BBX 5 7 0 0
BITMAP
08
08
78
88
88
78
00
ENDCHAR
STARTCHAR e
ENCODING 101
SWIDTH 500 0
DWIDTH 5 0
BBX 5 7 0 0
BITMAP
00
70
88
F8
80
70
00
ENDCHAR
STARTCHAR l
ENCODING 108
SWIDTH 500 0
DWIDTH 5 0
BBX 5 7 0 0
BITMAP
60
20
20
20
20
70
00
ENDCHAR
STARTCHAR o
ENCODING 111
SWIDTH 500 0
DWIDTH 5 0
BBX 5 7 0 0
BITMAP
00
70
88
88
88
70
00
ENDCHAR
STARTCHAR r
ENCODING 114
SWIDTH 500 0
DWIDTH 5 0
BBX 5 7 0 0
BITMAP
00
B0
C8
80
80
80
00
ENDCHAR
STARTCHAR !
ENCODING 33
SWIDTH 500 0
DWIDTH 5 0
BBX 5 7 0 0
BITMAP
20
20
20
20
00
20
00
ENDCHAR
ENDFONT
`;
  registerFont('tb-8', TEST_FONT);
});

// Helper to check if buffer has any non-transparent pixels
function hasVisiblePixels(data: Uint8ClampedArray): boolean {
  for (let i = 0; i < data.length; i += 4) {
    if (data[i+3] > 0) return true;
  }
  return false;
}

// Helper to check if buffer has specific color
function hasColor(data: Uint8ClampedArray, r: number, g: number, b: number): boolean {
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] === r && data[i+1] === g && data[i+2] === b && data[i+3] === 255) {
      return true;
    }
  }
  return false;
}

describe('Integration: Full Render Pipeline', () => {
  test('HelloWorld-like component renders correctly', async () => {
    // Simulate HelloWorld from examples/hello.tsx
    function HelloWorld() {
      const text1 = jsxDEV('Text', { content: 'Hello', color: '#0ff' }, undefined, false, undefined, undefined);
      const text2 = jsxDEV('Text', { content: 'World!', color: '#f80' }, undefined, false, undefined, undefined);
      const column = jsxDEV('Column', { 
        mainAlign: 'center', 
        crossAlign: 'center', 
        expanded: true,
        children: [text1, text2]
      }, undefined, false, undefined, undefined);
      const box = jsxDEV('Box', { color: '#111', children: column }, undefined, false, undefined, undefined);
      return jsxDEV('Root', { delay: 500, children: box }, undefined, false, undefined, undefined);
    }

    const element = jsxDEV(HelloWorld, {}, undefined, false, undefined, undefined);
    const frames = await render(element, { width: 64, height: 32 });

    expect(frames).toHaveLength(1);
    const data = frames[0].getImageData();
    
    // Should have visible pixels
    expect(hasVisiblePixels(data)).toBe(true);
    
    // Should have the background color (#111 = 17, 17, 17)
    expect(hasColor(data, 17, 17, 17)).toBe(true);
    
    // Should have cyan text (#0ff = 0, 255, 255)
    expect(hasColor(data, 0, 255, 255)).toBe(true);
  });

  test('ColorBoxes-like component renders all colors', async () => {
    function ColorBoxes() {
      const boxes = [
        jsxDEV('Box', { width: 12, height: 12, color: '#f00' }, undefined, false, undefined, undefined),
        jsxDEV('Box', { width: 12, height: 12, color: '#0f0' }, undefined, false, undefined, undefined),
        jsxDEV('Box', { width: 12, height: 12, color: '#00f' }, undefined, false, undefined, undefined),
        jsxDEV('Box', { width: 12, height: 12, color: '#ff0' }, undefined, false, undefined, undefined),
      ];
      const row = jsxDEV('Row', { 
        expanded: true, 
        mainAlign: 'space_evenly', 
        crossAlign: 'center',
        children: boxes 
      }, undefined, false, undefined, undefined);
      return jsxDEV('Root', { children: row }, undefined, false, undefined, undefined);
    }

    const element = jsxDEV(ColorBoxes, {}, undefined, false, undefined, undefined);
    const frames = await render(element, { width: 64, height: 32 });

    expect(frames).toHaveLength(1);
    const data = frames[0].getImageData();
    
    // Should have all four colors
    expect(hasColor(data, 255, 0, 0)).toBe(true);   // red
    expect(hasColor(data, 0, 255, 0)).toBe(true);   // green
    expect(hasColor(data, 0, 0, 255)).toBe(true);   // blue
    expect(hasColor(data, 255, 255, 0)).toBe(true); // yellow
  });

  test('Animation component renders multiple frames', async () => {
    function BlinkingText() {
      // Use characters that exist in our test font (H, e, l, o, !)
      const frame1 = jsxDEV('Text', { content: 'Hello', color: '#fff' }, undefined, false, undefined, undefined);
      const frame2 = jsxDEV('Text', { content: 'World!', color: '#fff' }, undefined, false, undefined, undefined);
      const animation = jsxDEV('Animation', { children: [frame1, frame2] }, undefined, false, undefined, undefined);
      const column = jsxDEV('Column', { mainAlign: 'center', crossAlign: 'center', expanded: true, children: animation }, undefined, false, undefined, undefined);
      const box = jsxDEV('Box', { color: '#000', children: column }, undefined, false, undefined, undefined);
      return jsxDEV('Root', { delay: 500, children: box }, undefined, false, undefined, undefined);
    }

    const element = jsxDEV(BlinkingText, {}, undefined, false, undefined, undefined);
    const frames = await render(element, { width: 64, height: 32 });

    // Should have 2 animation frames
    expect(frames).toHaveLength(2);
    
    // Both frames should have white pixels (text)
    expect(hasColor(frames[0].getImageData(), 255, 255, 255)).toBe(true);
    expect(hasColor(frames[1].getImageData(), 255, 255, 255)).toBe(true);
  });

  test('StackedLayers-like component renders layers correctly', async () => {
    function StackedLayers() {
      const background = jsxDEV('Box', { color: '#300', width: 64, height: 32 }, undefined, false, undefined, undefined);
      const middleBox = jsxDEV('Box', { color: '#060', width: 40, height: 20 }, undefined, false, undefined, undefined);
      const middleRow = jsxDEV('Row', { mainAlign: 'center', crossAlign: 'center', expanded: true, children: middleBox }, undefined, false, undefined, undefined);
      const text = jsxDEV('Text', { content: 'HI', color: '#fff' }, undefined, false, undefined, undefined);
      const textRow = jsxDEV('Row', { mainAlign: 'center', crossAlign: 'center', expanded: true, children: text }, undefined, false, undefined, undefined);
      const stack = jsxDEV('Stack', { children: [background, middleRow, textRow] }, undefined, false, undefined, undefined);
      return jsxDEV('Root', { children: stack }, undefined, false, undefined, undefined);
    }

    const element = jsxDEV(StackedLayers, {}, undefined, false, undefined, undefined);
    const frames = await render(element, { width: 64, height: 32 });

    expect(frames).toHaveLength(1);
    const data = frames[0].getImageData();
    
    // Should have dark red background (#300 = 51, 0, 0)
    expect(hasColor(data, 51, 0, 0)).toBe(true);
    // Should have dark green middle (#060 = 0, 102, 0)
    expect(hasColor(data, 0, 102, 0)).toBe(true);
    // Should have white text
    expect(hasColor(data, 255, 255, 255)).toBe(true);
  });

  test('Nested components resolve correctly', async () => {
    function InnerComponent() {
      return jsxDEV('Box', { color: '#f00', width: 10, height: 10 }, undefined, false, undefined, undefined);
    }
    
    function OuterComponent() {
      const inner = jsxDEV(InnerComponent, {}, undefined, false, undefined, undefined);
      return jsxDEV('Root', { children: inner }, undefined, false, undefined, undefined);
    }

    const element = jsxDEV(OuterComponent, {}, undefined, false, undefined, undefined);
    const frames = await render(element, { width: 64, height: 32 });

    expect(frames).toHaveLength(1);
    expect(hasColor(frames[0].getImageData(), 255, 0, 0)).toBe(true);
  });

  test('Async components resolve correctly', async () => {
    async function AsyncComponent() {
      await new Promise(r => setTimeout(r, 10));
      return jsxDEV('Box', { color: '#00f', width: 10, height: 10 }, undefined, false, undefined, undefined);
    }

    function Wrapper() {
      const async = jsxDEV(AsyncComponent, {}, undefined, false, undefined, undefined);
      return jsxDEV('Root', { children: async }, undefined, false, undefined, undefined);
    }

    const element = jsxDEV(Wrapper, {}, undefined, false, undefined, undefined);
    const frames = await render(element, { width: 64, height: 32 });

    expect(frames).toHaveLength(1);
    expect(hasColor(frames[0].getImageData(), 0, 0, 255)).toBe(true);
  });
});

describe('Integration: Widget Registry', () => {
  test('all widgets are registered', async () => {
    const widgets = ['Root', 'Box', 'Row', 'Column', 'Stack', 'Padding', 'Animation', 'Text', 'Marquee'];
    
    for (const widgetName of widgets) {
      const element = jsxDEV(widgetName, {}, undefined, false, undefined, undefined);
      // Should not throw "Unknown widget type"
      await expect(render(jsxDEV('Root', { children: element }, undefined, false, undefined, undefined), { width: 4, height: 4 })).resolves.toBeDefined();
    }
  });
});

describe('Integration: Edge Cases', () => {
  test('deeply nested structure renders', async () => {
    const text = jsxDEV('Text', { content: 'X', color: '#fff' }, undefined, false, undefined, undefined);
    const box1 = jsxDEV('Box', { children: text }, undefined, false, undefined, undefined);
    const col = jsxDEV('Column', { children: box1 }, undefined, false, undefined, undefined);
    const row = jsxDEV('Row', { children: col }, undefined, false, undefined, undefined);
    const stack = jsxDEV('Stack', { children: row }, undefined, false, undefined, undefined);
    const box2 = jsxDEV('Box', { color: '#000', children: stack }, undefined, false, undefined, undefined);
    const root = jsxDEV('Root', { children: box2 }, undefined, false, undefined, undefined);

    const frames = await render(root, { width: 64, height: 32 });
    expect(frames).toHaveLength(1);
    expect(hasVisiblePixels(frames[0].getImageData())).toBe(true);
  });

  test('empty Root renders black', async () => {
    const root = jsxDEV('Root', {}, undefined, false, undefined, undefined);
    const frames = await render(root, { width: 4, height: 4 });
    
    expect(frames).toHaveLength(1);
    const data = frames[0].getImageData();
    
    // All pixels should be opaque black (Tidbyt has black background)
    for (let i = 0; i < data.length; i += 4) {
      expect(data[i]).toBe(0);     // R
      expect(data[i+1]).toBe(0);   // G
      expect(data[i+2]).toBe(0);   // B
      expect(data[i+3]).toBe(255); // A (opaque)
    }
  });

  test('many children in Row renders all', async () => {
    const boxes = Array.from({ length: 10 }, (_, i) => 
      jsxDEV('Box', { width: 4, height: 4, color: i % 2 === 0 ? '#f00' : '#0f0' }, undefined, false, undefined, undefined)
    );
    const row = jsxDEV('Row', { children: boxes }, undefined, false, undefined, undefined);
    const root = jsxDEV('Root', { children: row }, undefined, false, undefined, undefined);

    const frames = await render(root, { width: 64, height: 32 });
    expect(frames).toHaveLength(1);
    
    const data = frames[0].getImageData();
    expect(hasColor(data, 255, 0, 0)).toBe(true);
    expect(hasColor(data, 0, 255, 0)).toBe(true);
  });
});
