// Core
export { PixelBuffer } from './core/PixelBuffer';
export { render, renderToImageData } from './core/render';
export type { Widget, Bounds, Color, MainAlign, CrossAlign } from './core/types';
export { parseColor, Colors } from './core/color';
export type { ColorString, ColorName, HexColor } from './core/color';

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

// Preview (for browser)
export { renderToCanvas, createPreview } from './preview/Preview';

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
  extractSchemaMetadata,
  z,
} from './schema';
export type { SchemaField } from './schema';
