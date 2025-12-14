/**
 * Plasma Wave - Super high refresh rate animation test
 * 
 * A smooth plasma effect running at 60fps for testing animation performance.
 */
import { Root, Box, Row, Column, Animation } from '../src';
import type { ColorString } from '../src/core/color';

// Super high refresh rate - 60fps
const FPS = 60;
const DURATION_SECONDS = 3; // Shorter duration to fit in GIF size limit
const FRAME_COUNT = FPS * DURATION_SECONDS;

const WIDTH = 64;
const HEIGHT = 32;

// Convert HSL to RGB hex
function hslToHex(h: number, s: number, l: number): ColorString {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs((h / 60) % 2 - 1));
  const m = l - c / 2;
  
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; b = 0; }
  else if (h < 120) { r = x; g = c; b = 0; }
  else if (h < 180) { r = 0; g = c; b = x; }
  else if (h < 240) { r = 0; g = x; b = c; }
  else if (h < 300) { r = x; g = 0; b = c; }
  else { r = c; g = 0; b = x; }
  
  const toHex = (n: number) => Math.round((n + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}` as ColorString;
}

// Generate plasma value for a pixel
function plasma(x: number, y: number, time: number): number {
  const v1 = Math.sin(x * 0.1 + time);
  const v2 = Math.sin(y * 0.1 + time * 0.7);
  const v3 = Math.sin((x + y) * 0.1 + time * 0.5);
  const v4 = Math.sin(Math.sqrt(x * x + y * y) * 0.15 + time * 1.2);
  
  return (v1 + v2 + v3 + v4) / 4;
}

function PlasmaFrame({ time }: { time: number }) {
  const rows = [];
  
  for (let y = 0; y < HEIGHT; y++) {
    const cells = [];
    for (let x = 0; x < WIDTH; x++) {
      const value = plasma(x, y, time);
      // Map plasma value (-1 to 1) to hue (0 to 360)
      const hue = ((value + 1) / 2) * 360;
      const color = hslToHex(hue, 1, 0.5);
      cells.push(<Box width={1} height={1} color={color} />);
    }
    rows.push(<Row>{cells}</Row>);
  }
  
  return <Column>{rows}</Column>;
}

export default function PlasmaWave() {
  const frames: any[] = [];
  
  for (let i = 0; i < FRAME_COUNT; i++) {
    // Time progresses smoothly
    const time = (i / FPS) * 2; // 2 radians per second for smooth animation
    frames.push(<PlasmaFrame time={time} />);
  }
  
  return (
    <Root fps={FPS}>
      <Animation>{frames}</Animation>
    </Root>
  );
}
