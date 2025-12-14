// Core
export { PixelBuffer } from './core/PixelBuffer';
export { render, renderToImageData, renderWithTimeline } from './core/render';
export type { Widget, Bounds, Color, MainAlign, CrossAlign, TimelineSegment, TimelineSegmentType } from './core/types';
export type { RenderOptions, RenderResult } from './core/render';
export { parseColor, Colors } from './core/color';
export type { ColorString, ColorName, HexColor } from './core/color';

// Utilities
export {
  formatCompact,
  formatWithCommas,
  truncate,
  clamp,
  lerp,
  easeOutQuad,
  easeInQuad,
  easeInOutQuad,
} from './core/utils';

// Timing system
export {
  DEFAULT_FPS,
  toFrames,
  framesToSeconds,
  framesToMs,
  formatTime,
  fpsToDelay,
  delayToFps,
  parseDuration,
} from './core/timing';
export type { Duration, TimingConfig } from './core/timing';

// ASCII rendering (for debugging and CLI visualization)
export { toAscii, toBlocks, printBuffer, printBlocks } from './core/ascii';
export type { AsciiOptions } from './core/ascii';

// Fonts
export { registerFont, getFont, parseBDF } from './fonts/parser';
export { loadBuiltinFonts, registerBuiltinFont, BUILTIN_FONTS, areFontsLoaded } from './fonts/builtin';
export type { BuiltinFont } from './fonts/builtin';

// Widgets - import to register them
import './widgets/Root';
import './widgets/Box';
import './widgets/Row';
import './widgets/Column';
import './widgets/Stack';
import './widgets/Padding';
import './widgets/Animation';
import './widgets/Text';
import './widgets/Marquee';
import './widgets/Image';
import './widgets/WrappedText';
import './widgets/Plot';
import './widgets/Circle';
import './widgets/Hold';
import './widgets/Sequence';
import './widgets/PixelCanvas';

// Widget exports for JSX
export { Root } from './widgets/Root';
export { Box } from './widgets/Box';
export { Row } from './widgets/Row';
export { Column } from './widgets/Column';
export { Stack } from './widgets/Stack';
export { Padding } from './widgets/Padding';
export { Animation } from './widgets/Animation';
export { Text } from './widgets/Text';
export { Marquee } from './widgets/Marquee';
export { Image } from './widgets/Image';
export { WrappedText } from './widgets/WrappedText';
export { Plot } from './widgets/Plot';
export { Circle } from './widgets/Circle';
export { Hold } from './widgets/Hold';
export { Sequence, Page } from './widgets/Sequence';
export { PixelCanvas } from './widgets/PixelCanvas';
export type { CanvasContext, PixelCanvasProps } from './widgets/PixelCanvas';
export type { SequenceProps, PageProps, PageConfig } from './widgets/Sequence';

// Preview (for browser)
export { renderToCanvas, createPreview } from './preview/Preview';
export type { PreviewOptions, PreviewResult, FrameInfo } from './preview/Preview';

// Re-export JSX types
export type { JSXElement } from './jsx-runtime';

// Schema system
export {
  schema,
  text,
  toggle,
  dropdown,
  color,
  datetime,
  location,
  photo,
  duration,
  extractSchemaMetadata,
  getSchemaDefaults,
  applySchemaDefaults,
  z,
} from './schema';
export type { SchemaField } from './schema';
