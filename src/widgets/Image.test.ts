import { test, expect, describe } from 'bun:test';
import { PixelBuffer } from '../core/PixelBuffer';
import { buildWidget, type WidgetNode } from '../core/render';

// Import to register widgets
import '../index';

// The GitHub logo from the original app (16x16 PNG, blue #4078c0)
const GITHUB_IMAGE_BASE64 = "iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAMAAAAoLQ9TAAAABGdBTUEAALGPC/xhBQAAACBjSFJNAAB6JgAAgIQAAPoAAACA6AAAdTAAAOpgAAA6mAAAF3CculE8AAAAz1BMVEVAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMD///8e3z+UAAAAQ3RSTlMALZHU9JAsB5b9lQa+vZfPZ9Ht7NVoyZSZAxAPBPwrnZOOJhzT8ur1+wUC10lB3Cklki6FrbI2M7D6NLwVFNBLAf6AQ5ZiAAAAAAFiS0dERPm0mMEAAAAHdElNRQfmDAMUOiNHbbR3AAAArklEQVQY0z2P1xaCQAxEB0FhsVewVwR77535/39yQfC+bGayyZkAEiWhapqaTOGHbgiGCDMd6gz/ZAMnx3yhyFKZlWqNlpwXtFFvAM0WEmx3kCS70TL0yD4q5CA2huQIDjX8GdOBS28S66kruzNyHhsLUoVJLlc/vZbNDbZit/cOR+B0vsiwHcC4XO3bHXgEUa0w+vO1eMtCXnTTw2NMwZZ8P8LSo+2KH/zwlaD+AhuBGQTkgvNPAAAAJXRFWHRkYXRlOmNyZWF0ZQAyMDIyLTEyLTAzVDIwOjQxOjQ2KzAwOjAwQzjB5gAAACV0RVh0ZGF0ZTptb2RpZnkAMjAyMi0xMi0wM1QyMDozMjoxNiswMDowMLiJ2b4AAAAodEVYdGRhdGU6dGltZXN0YW1wADIwMjItMTItMDNUMjA6NTg6MzUrMDA6MDBjxr8LAAAAAElFTkSuQmCC";

// Helper to create a WidgetNode for Image
function createImageNode(src: string, width?: number, height?: number): WidgetNode {
  return {
    type: 'Image',
    props: { src, width, height },
    children: [],
  };
}

describe('Image widget', () => {
  test('decodes and renders a PNG image', () => {
    const node = createImageNode(GITHUB_IMAGE_BASE64);
    const widget = buildWidget(node);
    
    // GitHub logo is 16x16
    const buf = new PixelBuffer(64, 32);
    const bounds = widget.paintBounds({ x: 0, y: 0, width: 64, height: 32 }, 0);
    
    expect(bounds.width).toBe(16);
    expect(bounds.height).toBe(16);
    
    widget.paint(buf, { x: 0, y: 0, width: 64, height: 32 }, 0);
    
    // Check that some blue pixels were rendered (GitHub logo is blue #4078c0)
    // #4078c0 = RGB(64, 120, 192)
    let bluePixelCount = 0;
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const pixel = buf.getPixel(x, y);
        if (pixel && pixel.r === 64 && pixel.g === 120 && pixel.b === 192) {
          bluePixelCount++;
        }
      }
    }
    
    // Should have many blue pixels (the logo is mostly blue)
    expect(bluePixelCount).toBeGreaterThan(50);
  });
  
  test('scales image to specified height', () => {
    const node = createImageNode(GITHUB_IMAGE_BASE64, undefined, 8);
    const widget = buildWidget(node);
    
    const bounds = widget.paintBounds({ x: 0, y: 0, width: 64, height: 32 }, 0);
    
    // Height should be 8, width should scale proportionally (8 for a 16x16 image)
    expect(bounds.height).toBe(8);
    expect(bounds.width).toBe(8);
  });
  
  test('scales image to specified width', () => {
    const node = createImageNode(GITHUB_IMAGE_BASE64, 32, undefined);
    const widget = buildWidget(node);
    
    const bounds = widget.paintBounds({ x: 0, y: 0, width: 64, height: 32 }, 0);
    
    // Width should be 32, height should scale proportionally
    expect(bounds.width).toBe(32);
    expect(bounds.height).toBe(32);
  });
  
  test('scales image to both width and height', () => {
    const node = createImageNode(GITHUB_IMAGE_BASE64, 20, 10);
    const widget = buildWidget(node);
    
    const bounds = widget.paintBounds({ x: 0, y: 0, width: 64, height: 32 }, 0);
    
    expect(bounds.width).toBe(20);
    expect(bounds.height).toBe(10);
  });
  
  test('handles empty src gracefully', () => {
    const node = createImageNode("");
    const widget = buildWidget(node);
    
    const bounds = widget.paintBounds({ x: 0, y: 0, width: 64, height: 32 }, 0);
    
    expect(bounds.width).toBe(0);
    expect(bounds.height).toBe(0);
  });
  
  test('has single frame', () => {
    const node = createImageNode(GITHUB_IMAGE_BASE64);
    const widget = buildWidget(node);
    
    expect(widget.frameCount()).toBe(1);
  });
  
  test('renders non-transparent pixels', () => {
    const node = createImageNode(GITHUB_IMAGE_BASE64);
    const widget = buildWidget(node);
    
    const buf = new PixelBuffer(64, 32);
    widget.paint(buf, { x: 0, y: 0, width: 64, height: 32 }, 0);
    
    // Count any non-transparent pixels in the 16x16 area
    let nonTransparentCount = 0;
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const pixel = buf.getPixel(x, y);
        if (pixel && pixel.a > 0) {
          nonTransparentCount++;
        }
      }
    }
    
    // The GitHub logo should have at least some visible pixels
    expect(nonTransparentCount).toBeGreaterThan(30);
  });
});
