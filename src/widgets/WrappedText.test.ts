import { test, expect, describe } from 'bun:test';
import { PixelBuffer } from '../core/PixelBuffer';
import { buildWidget, type WidgetNode } from '../core/render';
import { loadBuiltinFonts } from '../fonts/builtin';

// Import to register widgets
import '../index';

// Helper to create a WidgetNode for WrappedText
function createWrappedTextNode(
  content: string,
  width?: number,
  height?: number,
  font?: string,
  align?: 'left' | 'center' | 'right',
  linespacing?: number
): WidgetNode {
  return {
    type: 'WrappedText',
    props: { content, width, height, font, align, linespacing },
    children: [],
  };
}

describe('WrappedText widget', () => {
  // Load fonts before tests
  test('loads fonts', async () => {
    await loadBuiltinFonts();
    expect(true).toBe(true);
  });

  test('renders single line text', () => {
    const node = createWrappedTextNode('Hello', 64);
    const widget = buildWidget(node);
    
    const bounds = widget.paintBounds({ x: 0, y: 0, width: 64, height: 32 }, 0);
    
    // Should have some width and height
    expect(bounds.width).toBeGreaterThan(0);
    expect(bounds.height).toBeGreaterThan(0);
  });
  
  test('wraps long text to multiple lines', () => {
    const node = createWrappedTextNode('This is a longer text that should wrap', 32);
    const widget = buildWidget(node);
    
    const singleLineNode = createWrappedTextNode('This is a longer text that should wrap', 200);
    const singleLineWidget = buildWidget(singleLineNode);
    
    const wrappedBounds = widget.paintBounds({ x: 0, y: 0, width: 32, height: 100 }, 0);
    const singleBounds = singleLineWidget.paintBounds({ x: 0, y: 0, width: 200, height: 100 }, 0);
    
    // Wrapped text should be taller (multiple lines)
    expect(wrappedBounds.height).toBeGreaterThan(singleBounds.height);
    // Wrapped text should be narrower
    expect(wrappedBounds.width).toBeLessThanOrEqual(32);
  });
  
  test('respects max height', () => {
    const node = createWrappedTextNode('Line one Line two Line three Line four', 30, 16);
    const widget = buildWidget(node);
    
    const bounds = widget.paintBounds({ x: 0, y: 0, width: 64, height: 32 }, 0);
    
    // Should not exceed max height
    expect(bounds.height).toBeLessThanOrEqual(16);
  });
  
  test('renders with different alignments', () => {
    const leftNode = createWrappedTextNode('Hi', 64, undefined, undefined, 'left');
    const centerNode = createWrappedTextNode('Hi', 64, undefined, undefined, 'center');
    const rightNode = createWrappedTextNode('Hi', 64, undefined, undefined, 'right');
    
    const leftWidget = buildWidget(leftNode);
    const centerWidget = buildWidget(centerNode);
    const rightWidget = buildWidget(rightNode);
    
    // All should render without errors
    const buf1 = new PixelBuffer(64, 32);
    const buf2 = new PixelBuffer(64, 32);
    const buf3 = new PixelBuffer(64, 32);
    
    leftWidget.paint(buf1, { x: 0, y: 0, width: 64, height: 32 }, 0);
    centerWidget.paint(buf2, { x: 0, y: 0, width: 64, height: 32 }, 0);
    rightWidget.paint(buf3, { x: 0, y: 0, width: 64, height: 32 }, 0);
    
    // Just verify they don't crash
    expect(true).toBe(true);
  });
  
  test('handles empty content', () => {
    const node = createWrappedTextNode('');
    const widget = buildWidget(node);
    
    const bounds = widget.paintBounds({ x: 0, y: 0, width: 64, height: 32 }, 0);
    
    // Empty text should have minimal dimensions
    expect(bounds.width).toBe(0);
    expect(bounds.height).toBe(0);
  });
  
  test('has single frame', () => {
    const node = createWrappedTextNode('Test');
    const widget = buildWidget(node);
    
    expect(widget.frameCount()).toBe(1);
  });
  
  test('respects linespacing', () => {
    const noSpacingNode = createWrappedTextNode('A B', 10, undefined, undefined, undefined, 0);
    const withSpacingNode = createWrappedTextNode('A B', 10, undefined, undefined, undefined, 5);
    
    const noSpacingWidget = buildWidget(noSpacingNode);
    const withSpacingWidget = buildWidget(withSpacingNode);
    
    const noSpacingBounds = noSpacingWidget.paintBounds({ x: 0, y: 0, width: 10, height: 100 }, 0);
    const withSpacingBounds = withSpacingWidget.paintBounds({ x: 0, y: 0, width: 10, height: 100 }, 0);
    
    // With spacing should be taller
    expect(withSpacingBounds.height).toBeGreaterThan(noSpacingBounds.height);
  });
});
