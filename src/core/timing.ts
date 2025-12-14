/**
 * Time-based animation system for Typlit.
 * 
 * Instead of thinking in frames, developers work in seconds/milliseconds.
 * The system converts time values to frames based on the configured fps.
 */

/**
 * Duration type - can be specified as:
 * - "2s" - 2 seconds
 * - "500ms" - 500 milliseconds  
 * - "1.5s" - 1.5 seconds
 * - number - raw frames (for backward compatibility)
 */
export type Duration = `${number}s` | `${number}ms` | number;

/**
 * Default frames per second for animations.
 * 20 fps = 50ms per frame, matches Tidbyt's typical playback.
 */
export const DEFAULT_FPS = 20;

/**
 * Timing configuration passed through the widget tree.
 */
export interface TimingConfig {
  fps: number;
}

/**
 * Parse a Duration string/number into milliseconds.
 */
export function parseDuration(duration: Duration): number {
  if (typeof duration === 'number') {
    // Raw frame count - can't convert without fps, return as-is
    // This path is for backward compatibility
    return duration;
  }
  
  const match = duration.match(/^(\d+(?:\.\d+)?)(s|ms)$/);
  if (!match) {
    throw new Error(`Invalid duration format: ${duration}. Expected "Xs", "Xms", or a number.`);
  }
  
  const value = parseFloat(match[1]);
  const unit = match[2];
  
  if (unit === 's') {
    return value * 1000; // seconds to ms
  } else {
    return value; // already ms
  }
}

/**
 * Convert a Duration to frame count.
 * 
 * @param duration - Duration string ("2s", "500ms") or raw frame count
 * @param fps - Frames per second
 * @returns Number of frames
 */
export function toFrames(duration: Duration, fps: number = DEFAULT_FPS): number {
  if (typeof duration === 'number') {
    // Raw frame count (backward compatibility)
    return duration;
  }
  
  const ms = parseDuration(duration);
  return Math.round((ms / 1000) * fps);
}

/**
 * Convert frames to seconds.
 * 
 * @param frames - Number of frames
 * @param fps - Frames per second
 * @returns Duration in seconds
 */
export function framesToSeconds(frames: number, fps: number = DEFAULT_FPS): number {
  return frames / fps;
}

/**
 * Convert frames to milliseconds.
 * 
 * @param frames - Number of frames
 * @param fps - Frames per second
 * @returns Duration in milliseconds
 */
export function framesToMs(frames: number, fps: number = DEFAULT_FPS): number {
  return (frames / fps) * 1000;
}

/**
 * Format a frame count as a human-readable time string.
 * 
 * @param frames - Number of frames
 * @param fps - Frames per second
 * @returns Formatted string like "1.5s" or "2.0s"
 */
export function formatTime(frames: number, fps: number = DEFAULT_FPS): string {
  const seconds = framesToSeconds(frames, fps);
  if (seconds < 1) {
    return `${Math.round(seconds * 1000)}ms`;
  }
  return `${seconds.toFixed(1)}s`;
}

/**
 * Calculate the delay between frames in milliseconds.
 * 
 * @param fps - Frames per second
 * @returns Milliseconds between frames
 */
export function fpsToDelay(fps: number): number {
  return 1000 / fps;
}

/**
 * Convert a legacy delay (ms between frames) to fps.
 * 
 * @param delay - Milliseconds between frames
 * @returns Frames per second
 */
export function delayToFps(delay: number): number {
  return 1000 / delay;
}
