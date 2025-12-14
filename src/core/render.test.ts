import { test, expect, describe } from 'bun:test';
import { jsx } from '../jsx-runtime';
import { jsxDEV } from '../jsx-dev-runtime';
import { render, resolveTree, buildWidget } from './render';
import { PixelBuffer } from './PixelBuffer';

// Import widgets to register them
import '../widgets/Root';
import '../widgets/Box';
import '../widgets/Row';
import '../widgets/Column';
import '../widgets/Text';
import '../widgets/Stack';

// Register a test font
import { registerFont } from '../fonts/parser';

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
CHARS 2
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
ENDFONT
`;

registerFont('tb-8', TEST_FONT);

describe('JSX Runtime', () => {
  test('jsx creates element with type and props', () => {
    const element = jsx('Box', { color: '#f00' });
    expect(element.type).toBe('Box');
    expect(element.props.color).toBe('#f00');
    expect(element.children).toEqual([]);
  });

  test('jsx extracts children from props', () => {
    const child = jsx('Text', { content: 'Hello' });
    const element = jsx('Box', { color: '#f00', children: child });
    
    expect(element.type).toBe('Box');
    expect(element.props.color).toBe('#f00');
    expect(element.props.children).toBeUndefined(); // children should be extracted
    expect(element.children).toHaveLength(1);
    expect(element.children[0]).toBe(child);
  });

  test('jsx handles array children', () => {
    const child1 = jsx('Text', { content: 'A' });
    const child2 = jsx('Text', { content: 'B' });
    const element = jsx('Column', { children: [child1, child2] });
    
    expect(element.children).toHaveLength(2);
  });

  test('jsxDEV works like jsx', () => {
    const element = jsxDEV('Box', { color: '#f00' }, undefined, false, undefined, undefined);
    expect(element.type).toBe('Box');
    expect(element.props.color).toBe('#f00');
  });
});

describe('Tree Resolution', () => {
  test('resolves simple widget tree', async () => {
    const element = jsx('Box', { color: '#f00' });
    const tree = await resolveTree(element);
    
    expect(tree).not.toBeNull();
    expect(tree!.type).toBe('Box');
    expect(tree!.props.color).toBe('#f00');
  });

  test('resolves nested widget tree', async () => {
    const text = jsx('Text', { content: 'Hello' });
    const box = jsx('Box', { color: '#f00', children: text });
    const root = jsx('Root', { children: box });
    
    const tree = await resolveTree(root);
    
    expect(tree).not.toBeNull();
    expect(tree!.type).toBe('Root');
    expect(tree!.children).toHaveLength(1);
    expect(tree!.children[0].type).toBe('Box');
    expect(tree!.children[0].children).toHaveLength(1);
    expect(tree!.children[0].children[0].type).toBe('Text');
  });

  test('resolves function component', async () => {
    function MyComponent() {
      return jsx('Box', { color: '#0f0' });
    }
    
    const element = jsx(MyComponent, {});
    const tree = await resolveTree(element);
    
    expect(tree).not.toBeNull();
    expect(tree!.type).toBe('Box');
    expect(tree!.props.color).toBe('#0f0');
  });

  test('resolves async function component', async () => {
    async function AsyncComponent() {
      await new Promise(r => setTimeout(r, 10));
      return jsx('Box', { color: '#00f' });
    }
    
    const element = jsx(AsyncComponent, {});
    const tree = await resolveTree(element);
    
    expect(tree).not.toBeNull();
    expect(tree!.type).toBe('Box');
    expect(tree!.props.color).toBe('#00f');
  });
});

describe('Widget Building', () => {
  test('builds Box widget', async () => {
    const element = jsx('Box', { color: '#f00', width: 10, height: 10 });
    const tree = await resolveTree(element);
    const widget = buildWidget(tree!);
    
    expect(widget).toBeDefined();
    expect(widget.frameCount()).toBe(1);
  });

  test('builds Root with child', async () => {
    const box = jsx('Box', { color: '#f00' });
    const root = jsx('Root', { children: box });
    
    const tree = await resolveTree(root);
    const widget = buildWidget(tree!);
    
    expect(widget).toBeDefined();
    expect(widget.frameCount()).toBe(1);
  });
});

describe('Rendering', () => {
  test('renders empty Root to black', async () => {
    const element = jsx('Root', {});
    const frames = await render(element, { width: 4, height: 4 });
    
    expect(frames).toHaveLength(1);
    expect(frames[0].width).toBe(4);
    expect(frames[0].height).toBe(4);
    
    // All pixels should be black (Tidbyt has black background)
    const data = frames[0].getImageData();
    for (let i = 0; i < data.length; i += 4) {
      expect(data[i]).toBe(0);     // R
      expect(data[i+1]).toBe(0);   // G
      expect(data[i+2]).toBe(0);   // B
      expect(data[i+3]).toBe(255); // A (opaque black)
    }
  });

  test('renders Box with color', async () => {
    const box = jsx('Box', { color: '#ff0000', width: 4, height: 4 });
    const root = jsx('Root', { children: box });
    
    const frames = await render(root, { width: 4, height: 4 });
    
    expect(frames).toHaveLength(1);
    const data = frames[0].getImageData();
    
    // First pixel should be red
    expect(data[0]).toBe(255);   // R
    expect(data[1]).toBe(0);     // G
    expect(data[2]).toBe(0);     // B
    expect(data[3]).toBe(255);   // A
  });

  test('renders nested structure', async () => {
    const text = jsx('Text', { content: 'H', color: '#fff' });
    const box = jsx('Box', { color: '#000', children: text });
    const root = jsx('Root', { children: box });
    
    const frames = await render(root, { width: 64, height: 32 });
    
    expect(frames).toHaveLength(1);
    
    // Should have some non-zero pixels from the text
    const data = frames[0].getImageData();
    let hasNonZero = false;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] > 0 || data[i+1] > 0 || data[i+2] > 0) {
        hasNonZero = true;
        break;
      }
    }
    expect(hasNonZero).toBe(true);
  });

  test('renders Row with multiple children', async () => {
    const box1 = jsx('Box', { color: '#f00', width: 10, height: 10 });
    const box2 = jsx('Box', { color: '#0f0', width: 10, height: 10 });
    const row = jsx('Row', { children: [box1, box2] });
    const root = jsx('Root', { children: row });
    
    const frames = await render(root, { width: 64, height: 32 });
    
    expect(frames).toHaveLength(1);
    const data = frames[0].getImageData();
    
    // Check first pixel (should be red)
    expect(data[0]).toBe(255);   // R
    expect(data[1]).toBe(0);     // G
    expect(data[2]).toBe(0);     // B
    
    // Check pixel at x=10 (should be green)
    const greenIdx = 10 * 4;
    expect(data[greenIdx]).toBe(0);     // R
    expect(data[greenIdx+1]).toBe(255); // G
    expect(data[greenIdx+2]).toBe(0);   // B
  });
});

describe('Color Parsing', () => {
  test('renders different color formats', async () => {
    // Test #rgb format
    const box1 = jsx('Box', { color: '#f00', width: 2, height: 2 });
    const root1 = jsx('Root', { children: box1 });
    const frames1 = await render(root1, { width: 2, height: 2 });
    const data1 = frames1[0].getImageData();
    expect(data1[0]).toBe(255); // Red
    
    // Test #rrggbb format
    const box2 = jsx('Box', { color: '#00ff00', width: 2, height: 2 });
    const root2 = jsx('Root', { children: box2 });
    const frames2 = await render(root2, { width: 2, height: 2 });
    const data2 = frames2[0].getImageData();
    expect(data2[1]).toBe(255); // Green
  });
});

describe('Function Components (like examples)', () => {
  // Simulating what hello.tsx does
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
    const root = jsxDEV('Root', { delay: 500, children: box }, undefined, false, undefined, undefined);
    return root;
  }

  test('HelloWorld component renders', async () => {
    const element = jsxDEV(HelloWorld, {}, undefined, false, undefined, undefined);
    console.log('[test] HelloWorld element:', JSON.stringify(element, (key, val) => {
      if (typeof val === 'function') return `[Function: ${val.name}]`;
      return val;
    }, 2));
    
    const frames = await render(element, { width: 64, height: 32 });
    
    expect(frames).toHaveLength(1);
    
    // Check that something was rendered (not all zeros)
    const data = frames[0].getImageData();
    let hasNonZero = false;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] > 0 || data[i+1] > 0 || data[i+2] > 0 || data[i+3] > 0) {
        hasNonZero = true;
        break;
      }
    }
    console.log('[test] Has non-zero pixels:', hasNonZero);
    expect(hasNonZero).toBe(true);
  });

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
    const root = jsxDEV('Root', { children: row }, undefined, false, undefined, undefined);
    return root;
  }

  test('ColorBoxes component renders with colors', async () => {
    const element = jsxDEV(ColorBoxes, {}, undefined, false, undefined, undefined);
    const frames = await render(element, { width: 64, height: 32 });
    
    expect(frames).toHaveLength(1);
    const data = frames[0].getImageData();
    
    // Should have red, green, blue, and yellow pixels somewhere
    let hasRed = false, hasGreen = false, hasBlue = false;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] === 255 && data[i+1] === 0 && data[i+2] === 0) hasRed = true;
      if (data[i] === 0 && data[i+1] === 255 && data[i+2] === 0) hasGreen = true;
      if (data[i] === 0 && data[i+1] === 0 && data[i+2] === 255) hasBlue = true;
    }
    
    console.log('[test] Colors found - Red:', hasRed, 'Green:', hasGreen, 'Blue:', hasBlue);
    expect(hasRed).toBe(true);
    expect(hasGreen).toBe(true);
    expect(hasBlue).toBe(true);
  });
});
