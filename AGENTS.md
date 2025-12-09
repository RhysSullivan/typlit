# Typlit Development Notes

## Project Overview

**Typlit** is a TypeScript/JSX library that replicates [Pixlet's](https://github.com/tidbyt/pixlet) widget system for 64x32 pixel LED displays (Tidbyt), replacing Starlark with JSX syntax.

### Goals
- 1:1 API compatibility with Pixlet's render widgets
- Pure TypeScript implementation (no Canvas dependency for rendering)
- JSX syntax for defining layouts
- Server-side rendering with Bun

### Architecture

```
src/
├── core/
│   ├── PixelBuffer.ts    # RGBA pixel buffer (no Canvas)
│   ├── render.ts         # JSX tree resolution & widget rendering
│   ├── color.ts          # Color parsing & types
│   └── types.ts          # Shared types (Widget, Bounds, etc.)
├── fonts/
│   ├── parser.ts         # BDF font parser
│   ├── builtin.ts        # Built-in font loading
│   └── data/             # BDF font files
├── widgets/
│   ├── Root.ts           # Root container (64x32, delay)
│   ├── Box.ts            # Centered container with background
│   ├── Row.ts            # Horizontal layout
│   ├── Column.ts         # Vertical layout
│   ├── Stack.ts          # Z-axis stacking
│   ├── Text.ts           # Single-line text
│   ├── WrappedText.ts    # Multi-line wrapped text
│   ├── Image.ts          # PNG image decoder
│   ├── Marquee.ts        # Scrolling animation
│   ├── Padding.ts        # Padding wrapper
│   └── Animation.ts      # Frame-based animation
├── jsx-runtime.ts        # JSX runtime
└── index.ts              # Main exports
```

### Key Concepts

1. **Widget Interface**: All widgets implement `Widget` with:
   - `paintBounds(bounds, frameIdx)` - Returns actual size
   - `paint(buf, bounds, frameIdx)` - Renders to PixelBuffer
   - `frameCount()` - Animation frame count

2. **PixelBuffer**: Pure TypeScript RGBA buffer with:
   - Clipping regions
   - Transform stack (push/pop/translate)
   - Alpha blending

3. **BDF Fonts**: Bitmap fonts parsed from BDF format
   - Baseline positioning: `y = height - descent - offset`

### Running

```bash
bun run dev      # Start dev server at http://localhost:3456
bun test         # Run all tests
```

---

## Session Notes

> **Instructions**: Add notes below during development sessions. Include what was worked on, decisions made, and any issues encountered.

### 2024-12-09

**Completed:**
- Verified font rendering is correct (matches Pixlet's formula)
- Ported Beat Time app (`examples/beat-time.tsx`) - Swatch Internet Time
- Added Marquee tests (9 tests in `src/widgets/Marquee.test.tsx`)

**Current State:**
- 85 tests passing across 12 files
- 2 example apps: GitHub Stargazer, Beat Time
- All core widgets implemented

**Known Issues:**
- None currently

**Next Steps:**
- Port more Tidbyt community apps
- Add more widget tests
- Consider adding Circle, Plot, or other missing widgets
