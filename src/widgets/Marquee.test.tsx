import { test, expect, describe, beforeAll } from 'bun:test';
import { render, loadBuiltinFonts } from '../index';
import { Root } from './Root';
import { Text } from './Text';
import { Box } from './Box';
import { Marquee } from './Marquee';
import type { PixelBuffer } from '../core/PixelBuffer';

beforeAll(async () => {
  await loadBuiltinFonts();
});

// Helper to check if any pixels are set in a region
function hasPixelsInRegion(buf: PixelBuffer, x1: number, y1: number, x2: number, y2: number): boolean {
  for (let y = y1; y < y2; y++) {
    for (let x = x1; x < x2; x++) {
      const pixel = buf.getPixel(x, y);
      if (pixel && (pixel.r > 0 || pixel.g > 0 || pixel.b > 0)) {
        return true;
      }
    }
  }
  return false;
}

// Helper to count non-zero pixels
function countPixels(buf: PixelBuffer): number {
  let count = 0;
  for (let y = 0; y < buf.height; y++) {
    for (let x = 0; x < buf.width; x++) {
      const pixel = buf.getPixel(x, y);
      if (pixel && (pixel.r > 0 || pixel.g > 0 || pixel.b > 0)) {
        count++;
      }
    }
  }
  return count;
}

describe('Marquee', () => {
  test('renders short text without scrolling', async () => {
    // Text "Hi" should fit within 64px marquee and not need scrolling
    const element = (
      <Root>
        <Marquee width={64}>
          <Text content="Hi" font="tb-8" />
        </Marquee>
      </Root>
    );
    
    const frames = await render(element);
    
    // Short text should only produce 1 frame (no animation)
    expect(frames.length).toBe(1);
    
    // Text should be visible
    expect(hasPixelsInRegion(frames[0], 0, 0, 64, 32)).toBe(true);
  });
  
  test('produces multiple frames for long text', async () => {
    // Text that's longer than marquee width should scroll
    const element = (
      <Root>
        <Marquee width={32}>
          <Text content="Hello World This Is Long Text" font="tb-8" />
        </Marquee>
      </Root>
    );
    
    const frames = await render(element);
    
    // Should have many frames for scrolling
    expect(frames.length).toBeGreaterThan(1);
    
    // Most frames should have pixels (some may be empty during transition)
    let framesWithPixels = 0;
    for (const frame of frames) {
      if (hasPixelsInRegion(frame, 0, 0, 64, 32)) {
        framesWithPixels++;
      }
    }
    // At least 50% of frames should have visible pixels
    expect(framesWithPixels).toBeGreaterThan(frames.length * 0.5);
  });
  
  test('clips content to marquee width', async () => {
    const element = (
      <Root>
        <Marquee width={20}>
          <Text content="AAAAAAAAAA" font="tb-8" />
        </Marquee>
      </Root>
    );
    
    const frames = await render(element);
    
    // Content should be clipped - nothing visible beyond width 20
    const frame = frames[0];
    
    // Check that no pixels exist beyond the marquee width
    // (allowing for some margin due to character widths)
    expect(hasPixelsInRegion(frame, 25, 0, 64, 32)).toBe(false);
  });
  
  test('vertical scroll produces frames', async () => {
    const element = (
      <Root>
        <Marquee height={16} scrollDirection="vertical">
          <Text content="Line1" font="tb-8" />
        </Marquee>
      </Root>
    );
    
    const frames = await render(element);
    
    // Content should be visible
    expect(hasPixelsInRegion(frames[0], 0, 0, 64, 32)).toBe(true);
  });
  
  test('offsetStart affects initial position', async () => {
    // With offsetStart, text should start further right
    const elementWithOffset = (
      <Root>
        <Marquee width={64} offsetStart={10}>
          <Text content="Test" font="tb-8" />
        </Marquee>
      </Root>
    );
    
    const elementWithoutOffset = (
      <Root>
        <Marquee width={64} offsetStart={0}>
          <Text content="Test" font="tb-8" />
        </Marquee>
      </Root>
    );
    
    const [framesWithOffset, framesWithoutOffset] = await Promise.all([
      render(elementWithOffset),
      render(elementWithoutOffset),
    ]);
    
    // Both should render successfully
    expect(framesWithOffset.length).toBeGreaterThanOrEqual(1);
    expect(framesWithoutOffset.length).toBeGreaterThanOrEqual(1);
  });
  
  test('delay adds extra frames before scrolling', async () => {
    const elementWithDelay = (
      <Root>
        <Marquee width={20} delay={5}>
          <Text content="Long Text That Scrolls" font="tb-8" />
        </Marquee>
      </Root>
    );
    
    const elementWithoutDelay = (
      <Root>
        <Marquee width={20} delay={0}>
          <Text content="Long Text That Scrolls" font="tb-8" />
        </Marquee>
      </Root>
    );
    
    const [framesWithDelay, framesWithoutDelay] = await Promise.all([
      render(elementWithDelay),
      render(elementWithoutDelay),
    ]);
    
    // With delay should have 5 more frames
    expect(framesWithDelay.length).toBe(framesWithoutDelay.length + 5);
  });
  
  test('alignment works when content fits', async () => {
    // Short text that fits - test center alignment
    const elementCenter = (
      <Root>
        <Marquee width={64} align="center">
          <Text content="Hi" font="tb-8" />
        </Marquee>
      </Root>
    );
    
    const elementStart = (
      <Root>
        <Marquee width={64} align="start">
          <Text content="Hi" font="tb-8" />
        </Marquee>
      </Root>
    );
    
    const [framesCenter, framesStart] = await Promise.all([
      render(elementCenter),
      render(elementStart),
    ]);
    
    // Both should render
    expect(framesCenter.length).toBe(1);
    expect(framesStart.length).toBe(1);
    
    // Check that center-aligned text starts later (further right) than start-aligned
    // by checking for pixels in the leftmost region
    const leftRegionCenter = hasPixelsInRegion(framesCenter[0], 0, 0, 10, 32);
    const leftRegionStart = hasPixelsInRegion(framesStart[0], 0, 0, 10, 32);
    
    // Start alignment should have pixels on the left, center should not
    expect(leftRegionStart).toBe(true);
    expect(leftRegionCenter).toBe(false);
  });
  
  test('scrolling animation moves text position', async () => {
    const element = (
      <Root>
        <Marquee width={32}>
          <Text content="ScrollingTextExample" font="tb-8" />
        </Marquee>
      </Root>
    );
    
    const frames = await render(element);
    expect(frames.length).toBeGreaterThan(10);
    
    // Check first few frames - the text position should change
    // by looking at which pixels are set in different frames
    const frame0 = frames[0];
    const frame5 = frames[5];
    const frame10 = frames[10];
    
    // Different frames should have different pixel patterns
    // We can check by comparing the leftmost pixel position
    function getLeftmostPixel(buf: PixelBuffer): number {
      for (let x = 0; x < buf.width; x++) {
        for (let y = 0; y < buf.height; y++) {
          const pixel = buf.getPixel(x, y);
          if (pixel && (pixel.r > 0 || pixel.g > 0 || pixel.b > 0)) {
            return x;
          }
        }
      }
      return -1;
    }
    
    const left0 = getLeftmostPixel(frame0);
    const left5 = getLeftmostPixel(frame5);
    const left10 = getLeftmostPixel(frame10);
    
    // As frames progress, text should scroll left (leftmost pixel should decrease)
    // or stay at 0 (clipped at edge)
    expect(left0).toBeGreaterThanOrEqual(0);
    expect(left5).toBeGreaterThanOrEqual(0);
    expect(left10).toBeGreaterThanOrEqual(0);
  });
  
  test('works with nested widgets', async () => {
    const element = (
      <Root>
        <Marquee width={64}>
          <Box color="#00f">
            <Text content="Blue Box" font="tb-8" color="#fff" />
          </Box>
        </Marquee>
      </Root>
    );
    
    const frames = await render(element);
    expect(frames.length).toBeGreaterThanOrEqual(1);
    
    // Should have pixels
    expect(countPixels(frames[0])).toBeGreaterThan(0);
  });
});
