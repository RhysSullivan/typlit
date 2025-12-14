/**
 * Utility functions for common formatting and operations.
 */

/**
 * Format a number compactly (e.g., 1234 -> "1.2k", 1234567 -> "1.2m")
 * 
 * @param n - The number to format
 * @param precision - Decimal places (default: 1)
 * @returns Formatted string
 * 
 * @example
 * formatCompact(1234)      // "1.2k"
 * formatCompact(1234567)   // "1.2m"
 * formatCompact(999)       // "999"
 * formatCompact(1000, 0)   // "1k"
 */
export function formatCompact(n: number, precision: number = 1): string {
  if (n >= 1_000_000_000) {
    return (n / 1_000_000_000).toFixed(precision).replace(/\.0+$/, '') + 'b';
  }
  if (n >= 1_000_000) {
    return (n / 1_000_000).toFixed(precision).replace(/\.0+$/, '') + 'm';
  }
  if (n >= 1_000) {
    return (n / 1_000).toFixed(precision).replace(/\.0+$/, '') + 'k';
  }
  return n.toString();
}

/**
 * Format a number with locale-specific separators (e.g., 1234 -> "1,234")
 * 
 * @param n - The number to format
 * @param locale - Locale string (default: 'en-US')
 * @returns Formatted string with separators
 * 
 * @example
 * formatWithCommas(1234567) // "1,234,567"
 */
export function formatWithCommas(n: number, locale: string = 'en-US'): string {
  return n.toLocaleString(locale);
}

/**
 * Truncate text to fit a maximum length, adding an ellipsis if needed.
 * 
 * @param text - The text to truncate
 * @param maxLength - Maximum length (default: 15)
 * @param ellipsis - Character to use for truncation (default: '~')
 * @returns Truncated string
 * 
 * @example
 * truncate("Hello World", 8) // "Hello W~"
 * truncate("Hi", 8)          // "Hi"
 */
export function truncate(text: string, maxLength: number = 15, ellipsis: string = '~'): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - ellipsis.length) + ellipsis;
}

/**
 * Clamp a number between min and max values.
 * 
 * @param value - The value to clamp
 * @param min - Minimum value
 * @param max - Maximum value
 * @returns Clamped value
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Linear interpolation between two values.
 * 
 * @param a - Start value
 * @param b - End value
 * @param t - Progress (0-1)
 * @returns Interpolated value
 */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Calculate eased progress using ease-out quad.
 * Useful for smooth animations.
 * 
 * @param t - Linear progress (0-1)
 * @returns Eased progress (0-1)
 */
export function easeOutQuad(t: number): number {
  return 1 - (1 - t) * (1 - t);
}

/**
 * Calculate eased progress using ease-in quad.
 * 
 * @param t - Linear progress (0-1)
 * @returns Eased progress (0-1)
 */
export function easeInQuad(t: number): number {
  return t * t;
}

/**
 * Calculate eased progress using ease-in-out quad.
 * 
 * @param t - Linear progress (0-1)
 * @returns Eased progress (0-1)
 */
export function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}
