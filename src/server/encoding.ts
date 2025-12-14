/**
 * Image encoding utilities for Tidbyt
 * Handles GIF and WebP encoding for the 64x32 LED display
 */
import sharp from 'sharp';
// @ts-ignore - gif-encoder-2 doesn't have type definitions
import GIFEncoder from 'gif-encoder-2';

// Tidbyt limits GIFs to ~150KB
export const TIDBYT_MAX_SIZE_BYTES = 150 * 1024;

export interface FrameData {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

/**
 * Check if two frames are identical
 */
export function framesEqual(a: Uint8ClampedArray, b: Uint8ClampedArray): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/**
 * Deduplicate consecutive identical frames, returning frames with per-frame delays
 */
export function dedupeFrames(
  frames: FrameData[],
  baseDelay: number
): { frame: FrameData; delay: number }[] {
  if (frames.length === 0) return [];

  const result: { frame: FrameData; delay: number }[] = [];
  let currentFrame = frames[0];
  let currentDelay = baseDelay;

  for (let i = 1; i < frames.length; i++) {
    if (framesEqual(currentFrame.data, frames[i].data)) {
      // Same frame, accumulate delay
      currentDelay += baseDelay;
    } else {
      // Different frame, push current and start new
      result.push({ frame: currentFrame, delay: currentDelay });
      currentFrame = frames[i];
      currentDelay = baseDelay;
    }
  }
  // Push last frame
  result.push({ frame: currentFrame, delay: currentDelay });

  return result;
}

/**
 * Encode frames to GIF with a specific frame skip factor
 */
function encodeWithSkip(
  frames: FrameData[],
  delay: number,
  skip: number
): Buffer {
  const { width, height } = frames[0];

  // Sample frames with skip factor
  let sampledFrames: FrameData[];
  if (skip === 1) {
    sampledFrames = frames;
  } else {
    sampledFrames = [];
    for (let i = 0; i < frames.length; i += skip) {
      sampledFrames.push(frames[i]);
    }
    // Always include last frame
    if (sampledFrames[sampledFrames.length - 1] !== frames[frames.length - 1]) {
      sampledFrames.push(frames[frames.length - 1]);
    }
  }

  // Deduplicate with adjusted delay
  const dedupedFrames = dedupeFrames(sampledFrames, delay * skip);

  const encoder = new GIFEncoder(width, height, 'octree', false);
  encoder.setRepeat(0); // 0 = loop forever
  encoder.start();

  for (const { frame, delay: frameDelay } of dedupedFrames) {
    encoder.setDelay(frameDelay);
    encoder.addFrame(frame.data);
  }

  encoder.finish();
  return encoder.out.getData();
}

/**
 * Encode frames to animated GIF for Tidbyt
 * GIF is well-supported and handles animation properly
 * Deduplicates consecutive identical frames to reduce file size
 * Automatically reduces frame rate if GIF exceeds size limit
 */
export async function encodeGIF(frames: FrameData[], delay: number): Promise<Buffer> {
  // Try with no frame skipping first
  let gif = encodeWithSkip(frames, delay, 1);
  let skip = 1;

  // If too large, progressively skip more frames
  while (gif.length > TIDBYT_MAX_SIZE_BYTES && skip < 8) {
    skip++;
    gif = encodeWithSkip(frames, delay, skip);
    console.log(
      `GIF too large, reducing frame rate (skip=${skip}): ${(gif.length / 1024).toFixed(1)}KB`
    );
  }

  // Count unique frames after deduplication
  const sampledCount = skip === 1 ? frames.length : Math.ceil(frames.length / skip) + 1;
  const dedupedCount = dedupeFrames(
    skip === 1 ? frames : frames.filter((_, i) => i % skip === 0 || i === frames.length - 1),
    delay * skip
  ).length;

  console.log(
    `GIF: ${frames.length} frames -> ${dedupedCount} unique (skip=${skip}), ${(gif.length / 1024).toFixed(1)}KB`
  );

  return gif;
}

/**
 * Encode single frame to WebP for Tidbyt
 */
export async function encodeWebP(frame: FrameData): Promise<Buffer> {
  return await sharp(Buffer.from(frame.data), {
    raw: { width: frame.width, height: frame.height, channels: 4 },
  })
    .webp({ lossless: true })
    .toBuffer();
}
