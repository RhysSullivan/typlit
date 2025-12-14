/**
 * OpenCode Agent Complete Animation
 * 
 * A multi-page animation for when an OpenCode agent finishes running.
 * 
 * Pages:
 * 1. Intro - "opencode" text types in letter by letter
 * 2. Task Info - Shows task details (name, duration, files changed)
 * 3. Code Stats - Lines added/removed with visual bars
 * 4. Token Stats - Tokens in/out
 * 5. Cost - Total cost
 * 6. Outro - Logo mark (icon) animates out (shrinks and fades)
 */
import { 
  Root, Box, Row, Column, Stack, Text, Animation,
  Sequence, Page, PixelCanvas,
  schema, text, z, formatCompact,
  type CanvasContext,
} from '../src';
import type { JSXElement } from '../src/jsx-runtime';
import type { ColorString } from '../src/core/color';

/**
 * Schema for configuring the OpenCode Complete animation
 */
export const openCodeCompleteSchema = schema({
  duration: text({ name: 'Duration', desc: 'How long the task took', default: '3.2s' }),
  filesChanged: text({ name: 'Files Changed', desc: 'Number of files modified', default: '4' }),
  linesAdded: text({ name: 'Lines Added', desc: 'Lines of code added', default: '127' }),
  linesRemoved: text({ name: 'Lines Removed', desc: 'Lines of code removed', default: '45' }),
  tokensIn: text({ name: 'Tokens In', desc: 'Input tokens used', default: '4200' }),
  tokensOut: text({ name: 'Tokens Out', desc: 'Output tokens generated', default: '1850' }),
  cost: text({ name: 'Cost (cents)', desc: 'Cost in cents', default: '12' }),
});

export type OpenCodeCompleteConfig = z.infer<typeof openCodeCompleteSchema>;

// Animation configuration
const FRAME_DELAY = 50; // ms per frame (fast for smooth animation)

// Animation timing: quick transitions, longer holds
const FADE_FRAMES = 3;         // Quick fade-in (150ms)
const HOLD_FRAMES = 40;        // Hold on content (2 seconds)
const INTRO_HOLD_FRAMES = 15;  // Hold intro for 300ms after typing

// Page durations (in frames)
const INTRO_TYPE_FRAMES = 12;  // Text types in
const INTRO_FRAMES = INTRO_TYPE_FRAMES + INTRO_HOLD_FRAMES;
const PAGE_FRAMES = FADE_FRAMES + HOLD_FRAMES;
const OUTRO_FRAMES = 15;

// OpenCode brand colors (from their SVG)
export const COLORS = {
  background: '#0a0a0a' as ColorString,
  shadow: '#4B4646' as ColorString,
  logoMuted: '#B7B1B1' as ColorString,
  logoStrong: '#F1ECEC' as ColorString,
  textDim: '#6B6666' as ColorString,
  green: '#6B9B5B' as ColorString,
  red: '#9B5B5B' as ColorString,
};

/**
 * Task completion info props
 */
export interface TaskInfo {
  duration?: string;
  filesChanged?: number;
  linesAdded?: number;
  linesRemoved?: number;
  tokensIn?: number;
  tokensOut?: number;
  cost?: number;
}

// ============================================================================
// Logo Mark Drawing (using PixelCanvas)
// ============================================================================

type LogoSize = 'tiny' | 'small' | 'large';

const LOGO_SIZES: Record<LogoSize, { w: number; h: number; thickness: number; shadowY: [number, number]; shadowX: [number, number] }> = {
  tiny: { w: 5, h: 6, thickness: 1, shadowY: [3, 5], shadowX: [1, 4] },
  small: { w: 10, h: 12, thickness: 2, shadowY: [5, 10], shadowX: [2, 8] },
  large: { w: 16, h: 20, thickness: 3, shadowY: [10, 17], shadowX: [3, 13] },
};

function drawLogoMark(
  ctx: CanvasContext,
  x: number,
  y: number,
  frameColor: ColorString,
  shadowColor: ColorString,
  size: LogoSize = 'small'
): void {
  const s = LOGO_SIZES[size];
  
  // Draw frame (border)
  for (let t = 0; t < s.thickness; t++) {
    // Top and bottom
    ctx.hLine(x, y + t, s.w, frameColor);
    ctx.hLine(x, y + s.h - 1 - t, s.w, frameColor);
    // Left and right
    ctx.vLine(x + t, y, s.h, frameColor);
    ctx.vLine(x + s.w - 1 - t, y, s.h, frameColor);
  }
  
  // Draw inner shadow
  for (let sy = s.shadowY[0]; sy < s.shadowY[1]; sy++) {
    for (let sx = s.shadowX[0]; sx < s.shadowX[1]; sx++) {
      ctx.setPixel(x + sx, y + sy, shadowColor);
    }
  }
}

// ============================================================================
// Text Logo Drawing
// ============================================================================

type LetterDraw = (ctx: CanvasContext, x: number, y: number, main: ColorString, shadow: ColorString) => void;

const LETTER_WIDTH = 6;
const LETTER_HEIGHT = 8;
const LETTER_SPACING = 1;

const LETTERS: LetterDraw[] = [
  // O
  (ctx, x, y, main, shadow) => {
    ctx.fillRect(x, y, LETTER_WIDTH, 2, main);
    ctx.fillRect(x, y + LETTER_HEIGHT - 2, LETTER_WIDTH, 2, main);
    ctx.fillRect(x, y, 2, LETTER_HEIGHT, main);
    ctx.fillRect(x + LETTER_WIDTH - 2, y, 2, LETTER_HEIGHT, main);
    ctx.fillRect(x + 2, y + 4, 2, 2, shadow);
  },
  // P
  (ctx, x, y, main, shadow) => {
    ctx.fillRect(x, y, 2, LETTER_HEIGHT, main);
    ctx.fillRect(x, y, LETTER_WIDTH, 2, main);
    ctx.fillRect(x + LETTER_WIDTH - 2, y, 2, 4, main);
    ctx.fillRect(x, y + 3, LETTER_WIDTH, 2, main);
    ctx.fillRect(x + 2, y + 2, 2, 1, shadow);
  },
  // E
  (ctx, x, y, main, shadow) => {
    ctx.fillRect(x, y, 2, LETTER_HEIGHT, main);
    ctx.fillRect(x, y, LETTER_WIDTH, 2, main);
    ctx.fillRect(x, y + 3, LETTER_WIDTH - 1, 2, main);
    ctx.fillRect(x, y + LETTER_HEIGHT - 2, LETTER_WIDTH, 2, main);
    ctx.fillRect(x + 2, y + 5, LETTER_WIDTH - 2, 1, shadow);
  },
  // N
  (ctx, x, y, main, shadow) => {
    ctx.fillRect(x, y, 2, LETTER_HEIGHT, main);
    ctx.fillRect(x, y, LETTER_WIDTH, 2, main);
    ctx.fillRect(x + LETTER_WIDTH - 2, y, 2, 2, main);
    ctx.fillRect(x + LETTER_WIDTH - 2, y + 2, 2, LETTER_HEIGHT - 2, shadow);
  },
  // C
  (ctx, x, y, main, shadow) => {
    ctx.fillRect(x, y, 2, LETTER_HEIGHT, main);
    ctx.fillRect(x, y, LETTER_WIDTH, 2, main);
    ctx.fillRect(x, y + LETTER_HEIGHT - 2, LETTER_WIDTH, 2, main);
    ctx.fillRect(x + 2, y + 4, 2, 2, shadow);
  },
  // O (second)
  (ctx, x, y, main, shadow) => {
    ctx.fillRect(x, y, LETTER_WIDTH, 2, main);
    ctx.fillRect(x, y + LETTER_HEIGHT - 2, LETTER_WIDTH, 2, main);
    ctx.fillRect(x, y, 2, LETTER_HEIGHT, main);
    ctx.fillRect(x + LETTER_WIDTH - 2, y, 2, LETTER_HEIGHT, main);
    ctx.fillRect(x + 2, y + 4, 2, 2, shadow);
  },
  // D
  (ctx, x, y, main, shadow) => {
    ctx.fillRect(x + LETTER_WIDTH - 2, y - 2, 2, 2, main);
    ctx.fillRect(x, y, LETTER_WIDTH, 2, main);
    ctx.fillRect(x, y + LETTER_HEIGHT - 2, LETTER_WIDTH, 2, main);
    ctx.fillRect(x, y, 2, LETTER_HEIGHT, main);
    ctx.fillRect(x + LETTER_WIDTH - 2, y, 2, LETTER_HEIGHT, main);
    ctx.fillRect(x + 2, y + 4, 2, 2, shadow);
  },
  // E (second)
  (ctx, x, y, main, shadow) => {
    ctx.fillRect(x, y, 2, LETTER_HEIGHT, main);
    ctx.fillRect(x, y, LETTER_WIDTH, 2, main);
    ctx.fillRect(x, y + 3, LETTER_WIDTH - 1, 2, main);
    ctx.fillRect(x, y + LETTER_HEIGHT - 2, LETTER_WIDTH, 2, main);
    ctx.fillRect(x + 2, y + 5, LETTER_WIDTH - 2, 1, shadow);
  },
];

function drawTextLogo(ctx: CanvasContext, startX: number, startY: number, progress: number): void {
  const revealedLetters = Math.floor(progress * (LETTERS.length + 1));
  let x = startX;
  
  for (let i = 0; i < LETTERS.length; i++) {
    if (i < revealedLetters) {
      const mainColor = i < 4 ? COLORS.logoMuted : COLORS.logoStrong;
      LETTERS[i](ctx, x, startY, mainColor, COLORS.shadow);
    }
    x += LETTER_WIDTH + LETTER_SPACING;
  }
}

// ============================================================================
// Page Components (simplified with PixelCanvas + standard layout)
// ============================================================================

/**
 * Common page layout with corner logo
 */
function PageLayout({ children, showLogo = true }: { children: JSXElement | JSXElement[]; showLogo?: boolean }) {
  return (
    <Stack>
      <Box width={64} height={32} color={COLORS.background} />
      {showLogo && (
        <PixelCanvas width={64} height={32} draw={(ctx) => {
          drawLogoMark(ctx, 1, 1, COLORS.logoMuted, COLORS.shadow, 'tiny');
        }} />
      )}
      <Box width={64} height={32}>
        <Column mainAlign="center" crossAlign="center" expanded>
          {children}
        </Column>
      </Box>
    </Stack>
  );
}

/**
 * Intro page - "opencode" text types in
 */
function IntroPage({ frameIdx }: { frameIdx: number }) {
  const typeProgress = Math.min(1, frameIdx / INTRO_TYPE_FRAMES);
  
  return (
    <Stack>
      <Box width={64} height={32} color={COLORS.background} />
      <PixelCanvas width={64} height={32} draw={(ctx) => {
        drawTextLogo(ctx, 4, 12, typeProgress);
      }} />
    </Stack>
  );
}

/**
 * Task info page - duration and files changed
 */
function TaskInfoPage({ taskInfo, frameIdx }: { taskInfo: TaskInfo; frameIdx: number }) {
  const fadeComplete = frameIdx >= FADE_FRAMES;
  const { duration, filesChanged } = taskInfo;
  
  const line1Color = fadeComplete ? COLORS.logoStrong : COLORS.textDim;
  const line2Color = fadeComplete ? COLORS.logoMuted : COLORS.textDim;
  const line3Color = COLORS.textDim;
  
  const filesText = filesChanged !== undefined 
    ? `${filesChanged} file${filesChanged !== 1 ? 's' : ''}` 
    : '';
  
  return (
    <PageLayout>
      <Text content="Complete" color={line1Color} font="tom-thumb" />
      <Box height={2} />
      <Text content={duration || ' '} color={line2Color} font="tom-thumb" />
      <Box height={2} />
      <Text content={filesText || ' '} color={line3Color} font="tom-thumb" />
    </PageLayout>
  );
}

/**
 * Code stats page - lines added/removed
 */
function CodeStatsPage({ taskInfo, frameIdx }: { taskInfo: TaskInfo; frameIdx: number }) {
  const fadeComplete = frameIdx >= FADE_FRAMES;
  const { linesAdded, linesRemoved } = taskInfo;
  
  const addedStr = linesAdded !== undefined ? `+${formatCompact(linesAdded)}` : '+0';
  const removedStr = linesRemoved !== undefined ? `-${formatCompact(linesRemoved)}` : '-0';
  
  const addedColor = fadeComplete ? COLORS.green : COLORS.textDim;
  const removedColor = fadeComplete ? COLORS.red : COLORS.textDim;
  
  return (
    <PageLayout>
      <Row mainAlign="center">
        <Text content={addedStr} color={addedColor} font="tom-thumb" />
        <Box width={4} height={1} />
        <Text content={removedStr} color={removedColor} font="tom-thumb" />
      </Row>
      <Box height={2} />
      <Text content="lines changed" color={COLORS.textDim} font="tom-thumb" />
    </PageLayout>
  );
}

/**
 * Token stats page - tokens in/out
 */
function TokenStatsPage({ taskInfo, frameIdx }: { taskInfo: TaskInfo; frameIdx: number }) {
  const fadeComplete = frameIdx >= FADE_FRAMES;
  const { tokensIn, tokensOut } = taskInfo;
  
  const totalTokens = (tokensIn ?? 0) + (tokensOut ?? 0);
  const tokensStr = totalTokens > 0 ? `${formatCompact(totalTokens)} tokens` : 'tokens';
  const inStr = tokensIn !== undefined ? `in: ${formatCompact(tokensIn)}` : 'in: 0';
  const outStr = tokensOut !== undefined ? `out: ${formatCompact(tokensOut)}` : 'out: 0';
  
  const titleColor = fadeComplete ? COLORS.logoStrong : COLORS.textDim;
  const detailColor = fadeComplete ? COLORS.logoMuted : COLORS.textDim;
  
  return (
    <PageLayout>
      <Text content={tokensStr} color={titleColor} font="tom-thumb" />
      <Box height={2} />
      <Text content={inStr} color={detailColor} font="tom-thumb" />
      <Box height={2} />
      <Text content={outStr} color={detailColor} font="tom-thumb" />
    </PageLayout>
  );
}

/**
 * Cost page
 */
function CostPage({ taskInfo, frameIdx }: { taskInfo: TaskInfo; frameIdx: number }) {
  const fadeComplete = frameIdx >= FADE_FRAMES;
  const { cost } = taskInfo;
  
  const costStr = cost !== undefined 
    ? (cost < 100 ? `$0.${cost.toString().padStart(2, '0')}` : `$${(cost / 100).toFixed(2)}`) 
    : '$0.00';
  
  const costColor = fadeComplete ? COLORS.logoStrong : COLORS.textDim;
  const labelColor = fadeComplete ? COLORS.logoMuted : COLORS.textDim;
  
  return (
    <PageLayout>
      <Text content={costStr} color={costColor} font="tom-thumb" />
      <Box height={2} />
      <Text content="cost" color={labelColor} font="tom-thumb" />
    </PageLayout>
  );
}

/**
 * Outro page - logo animates out
 */
function OutroPage({ frameIdx }: { frameIdx: number }) {
  return (
    <Stack>
      <Box width={64} height={32} color={COLORS.background} />
      <PixelCanvas width={64} height={32} draw={(ctx) => {
        const outProgress = frameIdx < 5 ? 0 : (frameIdx - 5) / 10;
        
        if (outProgress < 0.3) {
          const color = outProgress < 0.15 ? COLORS.logoStrong : COLORS.logoMuted;
          drawLogoMark(ctx, 24, 6, color, COLORS.shadow, 'large');
        } else if (outProgress < 0.6) {
          drawLogoMark(ctx, 27, 10, COLORS.logoMuted, COLORS.shadow, 'small');
        } else if (outProgress < 0.9) {
          drawLogoMark(ctx, 27, 10, COLORS.shadow, COLORS.shadow, 'small');
        }
      }} />
    </Stack>
  );
}

// ============================================================================
// Animated Page Wrappers (generate frames for each page)
// ============================================================================

function AnimatedIntro(): JSXElement[] {
  const frames: JSXElement[] = [];
  for (let i = 0; i < INTRO_FRAMES; i++) {
    frames.push(<IntroPage frameIdx={i} />);
  }
  return frames;
}

function AnimatedPage({ 
  Component, 
  taskInfo 
}: { 
  Component: (props: { taskInfo: TaskInfo; frameIdx: number }) => JSXElement; 
  taskInfo: TaskInfo;
}): JSXElement[] {
  const frames: JSXElement[] = [];
  for (let i = 0; i < PAGE_FRAMES; i++) {
    frames.push(<Component taskInfo={taskInfo} frameIdx={i} />);
  }
  return frames;
}

function AnimatedOutro(): JSXElement[] {
  const frames: JSXElement[] = [];
  for (let i = 0; i < OUTRO_FRAMES; i++) {
    frames.push(<OutroPage frameIdx={i} />);
  }
  return frames;
}

// ============================================================================
// Main Export
// ============================================================================

/**
 * Main OpenCode Complete Animation
 * 
 * Uses Sequence + Page for clean multi-page animation with conditional pages.
 */
export function OpenCodeComplete(props: TaskInfo = {}) {
  const hasCodeStats = props.linesAdded !== undefined || props.linesRemoved !== undefined;
  const hasTokenStats = props.tokensIn !== undefined || props.tokensOut !== undefined;
  const hasCost = props.cost !== undefined;
  
  return (
    <Root delay={FRAME_DELAY}>
      <Sequence>
        <Page frames={INTRO_FRAMES}>
          <Animation>{AnimatedIntro()}</Animation>
        </Page>
        
        <Page frames={PAGE_FRAMES}>
          <Animation>{AnimatedPage({ Component: TaskInfoPage, taskInfo: props })}</Animation>
        </Page>
        
        <Page frames={PAGE_FRAMES} skip={!hasCodeStats}>
          <Animation>{AnimatedPage({ Component: CodeStatsPage, taskInfo: props })}</Animation>
        </Page>
        
        <Page frames={PAGE_FRAMES} skip={!hasTokenStats}>
          <Animation>{AnimatedPage({ Component: TokenStatsPage, taskInfo: props })}</Animation>
        </Page>
        
        <Page frames={PAGE_FRAMES} skip={!hasCost}>
          <Animation>{AnimatedPage({ Component: CostPage, taskInfo: props })}</Animation>
        </Page>
        
        <Page frames={OUTRO_FRAMES}>
          <Animation>{AnimatedOutro()}</Animation>
        </Page>
      </Sequence>
    </Root>
  );
}

/**
 * Configurable demo that uses the schema system.
 */
export function OpenCodeCompleteConfigurable({ config }: { config: OpenCodeCompleteConfig }) {
  const taskInfo: TaskInfo = {
    duration: config.duration || undefined,
    filesChanged: config.filesChanged ? parseInt(config.filesChanged, 10) : undefined,
    linesAdded: config.linesAdded ? parseInt(config.linesAdded, 10) : undefined,
    linesRemoved: config.linesRemoved ? parseInt(config.linesRemoved, 10) : undefined,
    tokensIn: config.tokensIn ? parseInt(config.tokensIn, 10) : undefined,
    tokensOut: config.tokensOut ? parseInt(config.tokensOut, 10) : undefined,
    cost: config.cost ? parseInt(config.cost, 10) : undefined,
  };
  
  return <OpenCodeComplete {...taskInfo} />;
}

/**
 * Demo with default config values from schema
 */
export function OpenCodeCompleteDemo() {
  const config = openCodeCompleteSchema.parse({});
  return <OpenCodeCompleteConfigurable config={config} />;
}

export default OpenCodeComplete;
