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
import { Root, Box, Row, Column, Stack, Animation, Text, schema, text, toggle, z } from '../src';
import type { JSXElement } from '../src/jsx-runtime';
import type { ColorString } from '../src/core/color';

/**
 * Schema for configuring the OpenCode Complete animation
 */
export const openCodeCompleteSchema = schema({
  taskName: text({ name: 'Task Name', desc: 'Name of the completed task', default: 'Refactor' }),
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
const FRAME_DELAY = 150; // ms per frame (slowed down for readability)

// Page durations (in frames) - halved for smaller GIF size
const INTRO_FRAMES = 20;       // 2 seconds - text logo types in
const TASK_INFO_FRAMES = 30;   // 3 seconds - task name, duration, files
const CODE_STATS_FRAMES = 30;  // 3 seconds - lines added/removed
const TOKEN_STATS_FRAMES = 30; // 3 seconds - tokens in/out
const COST_FRAMES = 20;        // 2 seconds - cost
const OUTRO_FRAMES = 20;       // 2 seconds - icon animates out
const TOTAL_FRAMES = INTRO_FRAMES + TASK_INFO_FRAMES + CODE_STATS_FRAMES + TOKEN_STATS_FRAMES + COST_FRAMES + OUTRO_FRAMES;

// OpenCode brand colors (from their SVG)
export const COLORS = {
  background: '#0a0a0a' as ColorString,
  shadow: '#4B4646' as ColorString,        // Inner shadow color
  logoMuted: '#B7B1B1' as ColorString,     // "open" letters - muted
  logoStrong: '#F1ECEC' as ColorString,    // "code" letters - bright
  textDim: '#6B6666' as ColorString,       // Dimmed text
};

export function setPixel(grid: (ColorString | null)[][], x: number, y: number, color: ColorString) {
  if (x >= 0 && x < 64 && y >= 0 && y < 32) {
    grid[y][x] = color;
  }
}

export function drawRect(
  grid: (ColorString | null)[][],
  x: number,
  y: number,
  w: number,
  h: number,
  color: ColorString
) {
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      setPixel(grid, x + dx, y + dy, color);
    }
  }
}

export function createGrid(): (ColorString | null)[][] {
  const grid: (ColorString | null)[][] = [];
  for (let y = 0; y < 32; y++) {
    grid.push(new Array(64).fill(null));
  }
  return grid;
}

export function gridToRows(grid: (ColorString | null)[][]): JSXElement[] {
  const rows: JSXElement[] = [];
  
  for (let y = 0; y < grid.length; y++) {
    const boxes: JSXElement[] = [];
    let runColor: ColorString | null = grid[y][0];
    let runLength = 1;
    
    for (let x = 1; x < grid[y].length; x++) {
      if (grid[y][x] === runColor) {
        runLength++;
      } else {
        boxes.push(<Box width={runLength} height={1} color={runColor ?? undefined} />);
        runColor = grid[y][x];
        runLength = 1;
      }
    }
    boxes.push(<Box width={runLength} height={1} color={runColor ?? undefined} />);
    rows.push(<Row>{boxes}</Row>);
  }
  
  return rows;
}

/**
 * OpenCode Logo Mark - The stylized "O" with inner shadow
 * Exported for use in other components
 */
export function renderLogoMark(
  grid: (ColorString | null)[][],
  startX: number,
  startY: number,
  frameColor: ColorString,
  shadowColor: ColorString,
  size: 'tiny' | 'small' | 'large' = 'small'
): void {
  if (size === 'large') {
    // Large version: 16x20 pixels (centered nicely on 64x32)
    const w = 16;
    const h = 20;
    
    // Outer frame - 3px thick
    for (let t = 0; t < 3; t++) {
      // Top & bottom
      for (let x = 0; x < w; x++) {
        setPixel(grid, startX + x, startY + t, frameColor);
        setPixel(grid, startX + x, startY + h - 1 - t, frameColor);
      }
      // Left & right
      for (let y = 0; y < h; y++) {
        setPixel(grid, startX + t, startY + y, frameColor);
        setPixel(grid, startX + w - 1 - t, startY + y, frameColor);
      }
    }
    
    // Inner shadow box (lower portion of interior)
    for (let y = 10; y < 17; y++) {
      for (let x = 3; x < 13; x++) {
        setPixel(grid, startX + x, startY + y, shadowColor);
      }
    }
  } else if (size === 'small') {
    // Small version: 10x12 pixels
    const w = 10;
    const h = 12;
    
    // Outer frame - 2px thick
    for (let t = 0; t < 2; t++) {
      for (let x = 0; x < w; x++) {
        setPixel(grid, startX + x, startY + t, frameColor);
        setPixel(grid, startX + x, startY + h - 1 - t, frameColor);
      }
      for (let y = 0; y < h; y++) {
        setPixel(grid, startX + t, startY + y, frameColor);
        setPixel(grid, startX + w - 1 - t, startY + y, frameColor);
      }
    }
    
    // Inner shadow box
    for (let y = 5; y < 10; y++) {
      for (let x = 2; x < 8; x++) {
        setPixel(grid, startX + x, startY + y, shadowColor);
      }
    }
  } else {
    // Tiny version: 5x6 pixels - for corner placement
    const w = 5;
    const h = 6;
    
    // Outer frame - 1px thick
    for (let x = 0; x < w; x++) {
      setPixel(grid, startX + x, startY, frameColor);
      setPixel(grid, startX + x, startY + h - 1, frameColor);
    }
    for (let y = 0; y < h; y++) {
      setPixel(grid, startX, startY + y, frameColor);
      setPixel(grid, startX + w - 1, startY + y, frameColor);
    }
    
    // Inner shadow - just bottom half of interior
    for (let y = 3; y < 5; y++) {
      for (let x = 1; x < 4; x++) {
        setPixel(grid, startX + x, startY + y, shadowColor);
      }
    }
  }
}

/**
 * Render "opencode" text with proper shading
 * Each letter is 6px wide, 8px tall with 1px spacing
 */
function renderTextLogo(
  grid: (ColorString | null)[][],
  startX: number,
  startY: number,
  progress: number,
  mutedColor: ColorString,
  strongColor: ColorString,
  shadowColor: ColorString
): void {
  const letterWidth = 6;
  const letterHeight = 8;
  const spacing = 1;
  
  const letters: Array<{
    draw: (x: number, y: number, main: ColorString, shadow: ColorString) => void;
  }> = [
    // O
    {
      draw: (x, y, main, shadow) => {
        drawRect(grid, x, y, letterWidth, 2, main);
        drawRect(grid, x, y + letterHeight - 2, letterWidth, 2, main);
        drawRect(grid, x, y, 2, letterHeight, main);
        drawRect(grid, x + letterWidth - 2, y, 2, letterHeight, main);
        drawRect(grid, x + 2, y + 4, 2, 2, shadow);
      }
    },
    // P
    {
      draw: (x, y, main, shadow) => {
        drawRect(grid, x, y, 2, letterHeight, main);
        drawRect(grid, x, y, letterWidth, 2, main);
        drawRect(grid, x + letterWidth - 2, y, 2, 4, main);
        drawRect(grid, x, y + 3, letterWidth, 2, main);
        drawRect(grid, x + 2, y + 2, 2, 1, shadow);
      }
    },
    // E
    {
      draw: (x, y, main, shadow) => {
        drawRect(grid, x, y, 2, letterHeight, main);
        drawRect(grid, x, y, letterWidth, 2, main);
        drawRect(grid, x, y + 3, letterWidth - 1, 2, main);
        drawRect(grid, x, y + letterHeight - 2, letterWidth, 2, main);
        drawRect(grid, x + 2, y + 5, letterWidth - 2, 1, shadow);
      }
    },
    // N
    {
      draw: (x, y, main, shadow) => {
        drawRect(grid, x, y, 2, letterHeight, main);
        drawRect(grid, x, y, letterWidth, 2, main);
        drawRect(grid, x + letterWidth - 2, y, 2, 2, main);
        drawRect(grid, x + letterWidth - 2, y + 2, 2, letterHeight - 2, shadow);
      }
    },
    // C
    {
      draw: (x, y, main, shadow) => {
        drawRect(grid, x, y, 2, letterHeight, main);
        drawRect(grid, x, y, letterWidth, 2, main);
        drawRect(grid, x, y + letterHeight - 2, letterWidth, 2, main);
        drawRect(grid, x + 2, y + 4, 2, 2, shadow);
      }
    },
    // O (second)
    {
      draw: (x, y, main, shadow) => {
        drawRect(grid, x, y, letterWidth, 2, main);
        drawRect(grid, x, y + letterHeight - 2, letterWidth, 2, main);
        drawRect(grid, x, y, 2, letterHeight, main);
        drawRect(grid, x + letterWidth - 2, y, 2, letterHeight, main);
        drawRect(grid, x + 2, y + 4, 2, 2, shadow);
      }
    },
    // D
    {
      draw: (x, y, main, shadow) => {
        drawRect(grid, x + letterWidth - 2, y - 2, 2, 2, main);
        drawRect(grid, x, y, letterWidth, 2, main);
        drawRect(grid, x, y + letterHeight - 2, letterWidth, 2, main);
        drawRect(grid, x, y, 2, letterHeight, main);
        drawRect(grid, x + letterWidth - 2, y, 2, letterHeight, main);
        drawRect(grid, x + 2, y + 4, 2, 2, shadow);
      }
    },
    // E (second)
    {
      draw: (x, y, main, shadow) => {
        drawRect(grid, x, y, 2, letterHeight, main);
        drawRect(grid, x, y, letterWidth, 2, main);
        drawRect(grid, x, y + 3, letterWidth - 1, 2, main);
        drawRect(grid, x, y + letterHeight - 2, letterWidth, 2, main);
        drawRect(grid, x + 2, y + 5, letterWidth - 2, 1, shadow);
      }
    },
  ];
  
  const totalLetters = letters.length;
  const revealedLetters = Math.floor(progress * (totalLetters + 1));
  
  let x = startX;
  for (let i = 0; i < letters.length; i++) {
    if (i < revealedLetters) {
      const mainColor = i < 4 ? mutedColor : strongColor;
      letters[i].draw(x, startY, mainColor, shadowColor);
    }
    x += letterWidth + spacing;
  }
}

/**
 * Task completion info props
 */
export interface TaskInfo {
  taskName?: string;
  duration?: string;
  filesChanged?: number;
  linesAdded?: number;
  linesRemoved?: number;
  tokensIn?: number;
  tokensOut?: number;
  cost?: number; // in cents
}

/**
 * Render the intro page - "opencode" text types in letter by letter
 */
function renderIntroPage(frameIdx: number): JSXElement {
  const grid = createGrid();
  
  // Type in effect over first 12 frames, then hold
  const typeProgress = Math.min(1, frameIdx / 12);
  
  // Center the text: 8 letters * 7px = 56px, so start at (64-56)/2 = 4
  renderTextLogo(grid, 4, 12, typeProgress, COLORS.logoMuted, COLORS.logoStrong, COLORS.shadow);
  
  const rows = gridToRows(grid);
  
  return (
    <Stack>
      <Box width={64} height={32} color={COLORS.background} />
      <Column>{rows}</Column>
    </Stack>
  );
}

/**
 * Truncate text to fit display (tom-thumb is ~4px per char, 64px width = ~16 chars max)
 */
function truncateText(text: string, maxChars: number = 15): string {
  if (text.length <= maxChars) return text;
  return text.slice(0, maxChars - 1) + '~';
}

/**
 * Format a number compactly (1234 -> 1.2k)
 */
function formatNumber(n: number): string {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'm';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'k';
  return n.toString();
}

/**
 * Render a small progress/stat bar
 */
function renderStatBar(
  grid: (ColorString | null)[][],
  x: number,
  y: number,
  width: number,
  fillColor: ColorString,
  bgColor: ColorString,
  fillPercent: number
): void {
  const fillWidth = Math.floor(width * Math.min(1, fillPercent));
  // Background
  for (let i = 0; i < width; i++) {
    setPixel(grid, x + i, y, bgColor);
  }
  // Fill
  for (let i = 0; i < fillWidth; i++) {
    setPixel(grid, x + i, y, fillColor);
  }
}

/**
 * Render tiny OpenCode logo in the top-left corner
 */
function renderCornerLogo(grid: (ColorString | null)[][]): void {
  // Tiny logo (5x6) in top-left corner with 1px padding
  // Use brighter color (logoMuted) for visibility
  renderLogoMark(grid, 1, 1, COLORS.logoMuted, COLORS.shadow, 'tiny');
}

/**
 * Render page 2: Task info (name, duration, files)
 */
function renderTaskInfoPage(frameIdx: number, taskInfo: TaskInfo): JSXElement {
  const localFrame = frameIdx - INTRO_FRAMES;
  const grid = createGrid();
  
  // Draw tiny logo in corner
  renderCornerLogo(grid);
  
  const { taskName = 'Done', duration, filesChanged } = taskInfo;
  
  const line1 = truncateText(taskName, 14);
  const line2 = duration ?? '';
  const line3 = filesChanged !== undefined ? `${filesChanged} file${filesChanged !== 1 ? 's' : ''}` : '';
  
  // Fade in effect (opacity simulation via color)
  const fadeIn = Math.min(1, localFrame / 5);
  const line1Color = fadeIn >= 0.5 ? COLORS.logoStrong : COLORS.textDim;
  const line2Color = fadeIn >= 0.5 ? COLORS.logoMuted : COLORS.textDim;
  const line3Color = COLORS.textDim;
  
  const rows = gridToRows(grid);
  
  return (
    <Stack>
      <Box width={64} height={32} color={COLORS.background} />
      <Column>{rows}</Column>
      <Box width={64} height={32}>
        <Column mainAlign="center" crossAlign="center" expanded>
          <Text content={line1} color={line1Color} font="tom-thumb" />
          <Box height={2} />
          <Text content={line2 || ' '} color={line2Color} font="tom-thumb" />
          <Box height={2} />
          <Text content={line3 || ' '} color={line3Color} font="tom-thumb" />
        </Column>
      </Box>
    </Stack>
  );
}

/**
 * Render page 3: Code stats (lines added/removed)
 */
function renderCodeStatsPage(frameIdx: number, taskInfo: TaskInfo): JSXElement {
  const localFrame = frameIdx - INTRO_FRAMES - TASK_INFO_FRAMES;
  const grid = createGrid();
  
  renderCornerLogo(grid);
  
  const { linesAdded, linesRemoved } = taskInfo;
  
  const addedStr = linesAdded !== undefined ? `+${formatNumber(linesAdded)}` : '+0';
  const removedStr = linesRemoved !== undefined ? `-${formatNumber(linesRemoved)}` : '-0';
  
  // Fade in effect
  const fadeIn = Math.min(1, localFrame / 5);
  const titleColor = COLORS.textDim;
  const addedColor = fadeIn >= 0.5 ? '#6B9B5B' as ColorString : COLORS.textDim;
  const removedColor = fadeIn >= 0.5 ? '#9B5B5B' as ColorString : COLORS.textDim;
  
  const rows = gridToRows(grid);
  
  return (
    <Stack>
      <Box width={64} height={32} color={COLORS.background} />
      <Column>{rows}</Column>
      <Box width={64} height={32}>
        <Column mainAlign="center" crossAlign="center" expanded>
          <Row mainAlign="center">
            <Text content={addedStr} color={addedColor} font="tom-thumb" />
            <Box width={4} height={1} />
            <Text content={removedStr} color={removedColor} font="tom-thumb" />
          </Row>
          <Box height={2} />
          <Text content="lines changed" color={titleColor} font="tom-thumb" />
        </Column>
      </Box>
    </Stack>
  );
}

/**
 * Render page 4: Token stats (in/out)
 */
function renderTokenStatsPage(frameIdx: number, taskInfo: TaskInfo): JSXElement {
  const localFrame = frameIdx - INTRO_FRAMES - TASK_INFO_FRAMES - CODE_STATS_FRAMES;
  const grid = createGrid();
  
  renderCornerLogo(grid);
  
  const { tokensIn, tokensOut } = taskInfo;
  
  const totalTokens = (tokensIn ?? 0) + (tokensOut ?? 0);
  const tokensStr = totalTokens > 0 ? `${formatNumber(totalTokens)} tokens` : 'tokens';
  const inStr = tokensIn !== undefined ? `in: ${formatNumber(tokensIn)}` : 'in: 0';
  const outStr = tokensOut !== undefined ? `out: ${formatNumber(tokensOut)}` : 'out: 0';
  
  // Fade in effect
  const fadeIn = Math.min(1, localFrame / 5);
  const titleColor = fadeIn >= 0.5 ? COLORS.logoStrong : COLORS.textDim;
  const detailColor = fadeIn >= 0.5 ? COLORS.logoMuted : COLORS.textDim;
  
  const rows = gridToRows(grid);
  
  return (
    <Stack>
      <Box width={64} height={32} color={COLORS.background} />
      <Column>{rows}</Column>
      <Box width={64} height={32}>
        <Column mainAlign="center" crossAlign="center" expanded>
          <Text content={tokensStr} color={titleColor} font="tom-thumb" />
          <Box height={2} />
          <Text content={inStr} color={detailColor} font="tom-thumb" />
          <Box height={2} />
          <Text content={outStr} color={detailColor} font="tom-thumb" />
        </Column>
      </Box>
    </Stack>
  );
}

/**
 * Render page 5: Cost
 * Shows cost with $ and duration with clock icon
 */
function renderCostPage(frameIdx: number, taskInfo: TaskInfo): JSXElement {
  const localFrame = frameIdx - INTRO_FRAMES - TASK_INFO_FRAMES - CODE_STATS_FRAMES - TOKEN_STATS_FRAMES;
  const grid = createGrid();
  
  renderCornerLogo(grid);
  
  const { cost, duration } = taskInfo;
  
  // Format cost: always show with $ prefix
  const costStr = cost !== undefined 
    ? (cost < 100 ? `$0.${cost.toString().padStart(2, '0')}` : `$${(cost / 100).toFixed(2)}`) 
    : '$0.00';
  
  // Fade in effect
  const fadeIn = Math.min(1, localFrame / 5);
  const costColor = fadeIn >= 0.5 ? COLORS.logoStrong : COLORS.textDim;
  const durationColor = fadeIn >= 0.5 ? COLORS.logoMuted : COLORS.textDim;
  
  // Calculate clock icon position based on centered content
  // Content: cost(~28px) + gap(2px) + duration(~24px) = ~16px height centered
  // Duration row starts at y = 16 + (32-16)/2 = 16 + 8 = row starts at y ~17-18
  // For a row with clock(5px) + gap(2px) + text(~24px) = 31px centered = starts at x ~16
  if (duration) {
    // Calculate where the clock should go to be left of centered duration text
    const durationWidth = duration.length * 4; // rough estimate
    const rowWidth = 5 + 2 + durationWidth; // clock + gap + text
    const clockX = Math.floor((64 - rowWidth) / 2);
    const clockY = 17; // vertical position for second line
    drawClockIcon(grid, clockX, clockY, durationColor);
  }
  
  const rows = gridToRows(grid);
  
  return (
    <Stack>
      <Box width={64} height={32} color={COLORS.background} />
      <Column>{rows}</Column>
      <Box width={64} height={32}>
        <Column mainAlign="center" crossAlign="center" expanded>
          <Text content={costStr} color={costColor} font="tom-thumb" />
          <Box height={2} />
          <Row mainAlign="center">
            {duration && <Box width={7} height={1} />}
            <Text content={duration || ' '} color={durationColor} font="tom-thumb" />
          </Row>
        </Column>
      </Box>
    </Stack>
  );
}

/**
 * Draw a tiny clock icon (5x5 pixels)
 */
function drawClockIcon(
  grid: (ColorString | null)[][],
  x: number,
  y: number,
  color: ColorString
): void {
  // Clock face outline (5x5 circle-ish)
  //   ###
  //  #   #
  //  # | #
  //  #   #
  //   ###
  setPixel(grid, x + 1, y, color);
  setPixel(grid, x + 2, y, color);
  setPixel(grid, x + 3, y, color);
  setPixel(grid, x, y + 1, color);
  setPixel(grid, x + 4, y + 1, color);
  setPixel(grid, x, y + 2, color);
  setPixel(grid, x + 4, y + 2, color);
  setPixel(grid, x, y + 3, color);
  setPixel(grid, x + 4, y + 3, color);
  setPixel(grid, x + 1, y + 4, color);
  setPixel(grid, x + 2, y + 4, color);
  setPixel(grid, x + 3, y + 4, color);
  // Clock hands - center dot and hour hand pointing up
  setPixel(grid, x + 2, y + 2, color);
  setPixel(grid, x + 2, y + 1, color);
}

/**
 * Render the outro page - Logo mark animates out (shrinks and fades)
 */
function renderOutroPage(frameIdx: number): JSXElement {
  const localFrame = frameIdx - INTRO_FRAMES - TASK_INFO_FRAMES - CODE_STATS_FRAMES - TOKEN_STATS_FRAMES - COST_FRAMES;
  const grid = createGrid();
  
  // Animate out: start full, then shrink/fade
  // First 5 frames: hold at full
  // Next 10 frames: animate out
  // Last 5 frames: empty
  
  if (localFrame < 15) {
    // Calculate fade/shrink progress (0 = full, 1 = gone)
    const outProgress = localFrame < 5 ? 0 : (localFrame - 5) / 10;
    
    if (outProgress < 0.3) {
      // Full size logo, fading
      const color = outProgress < 0.15 ? COLORS.logoStrong : COLORS.logoMuted;
      renderLogoMark(grid, 24, 6, color, COLORS.shadow, 'large');
    } else if (outProgress < 0.6) {
      // Transition to small logo, centered
      // Small logo is 10x12, center at (64-10)/2=27, (32-12)/2=10
      renderLogoMark(grid, 27, 10, COLORS.logoMuted, COLORS.shadow, 'small');
    } else if (outProgress < 0.9) {
      // Small logo fading to shadow color
      renderLogoMark(grid, 27, 10, COLORS.shadow, COLORS.shadow, 'small');
    }
    // else: fully faded out
  }
  
  const rows = gridToRows(grid);
  
  return (
    <Stack>
      <Box width={64} height={32} color={COLORS.background} />
      <Column>{rows}</Column>
    </Stack>
  );
}

/**
 * Main OpenCode Complete Animation
 * 
 * Multi-page animation:
 * 1. Intro - "opencode" text types in letter by letter
 * 2. Task Info - Task name, duration, files changed
 * 3. Code Stats - Lines added/removed with visual bars
 * 4. Token Stats - Tokens in/out
 * 5. Cost - Total cost
 * 6. Outro - Logo mark animates out (shrinks and fades)
 */
export function OpenCodeComplete(props: TaskInfo = {}) {
  const frames: JSXElement[] = [];
  
  // Check which pages have content to show
  const hasCodeStats = props.linesAdded !== undefined || props.linesRemoved !== undefined;
  const hasTokenStats = props.tokensIn !== undefined || props.tokensOut !== undefined;
  const hasCost = props.cost !== undefined;
  
  for (let frameIdx = 0; frameIdx < TOTAL_FRAMES; frameIdx++) {
    if (frameIdx < INTRO_FRAMES) {
      // Page 1: Intro (text types in)
      frames.push(renderIntroPage(frameIdx));
    } else if (frameIdx < INTRO_FRAMES + TASK_INFO_FRAMES) {
      // Page 2: Task Info
      frames.push(renderTaskInfoPage(frameIdx, props));
    } else if (frameIdx < INTRO_FRAMES + TASK_INFO_FRAMES + CODE_STATS_FRAMES) {
      // Page 3: Code Stats (skip if no data)
      if (hasCodeStats) {
        frames.push(renderCodeStatsPage(frameIdx, props));
      } else {
        frames.push(renderTaskInfoPage(frameIdx - CODE_STATS_FRAMES, props));
      }
    } else if (frameIdx < INTRO_FRAMES + TASK_INFO_FRAMES + CODE_STATS_FRAMES + TOKEN_STATS_FRAMES) {
      // Page 4: Token Stats (skip if no data)
      if (hasTokenStats) {
        frames.push(renderTokenStatsPage(frameIdx, props));
      } else if (hasCodeStats) {
        frames.push(renderCodeStatsPage(frameIdx - TOKEN_STATS_FRAMES, props));
      } else {
        frames.push(renderTaskInfoPage(frameIdx - CODE_STATS_FRAMES - TOKEN_STATS_FRAMES, props));
      }
    } else if (frameIdx < INTRO_FRAMES + TASK_INFO_FRAMES + CODE_STATS_FRAMES + TOKEN_STATS_FRAMES + COST_FRAMES) {
      // Page 5: Cost (skip if no data)
      if (hasCost) {
        frames.push(renderCostPage(frameIdx, props));
      } else if (hasTokenStats) {
        frames.push(renderTokenStatsPage(frameIdx - COST_FRAMES, props));
      } else if (hasCodeStats) {
        frames.push(renderCodeStatsPage(frameIdx - TOKEN_STATS_FRAMES - COST_FRAMES, props));
      } else {
        frames.push(renderTaskInfoPage(frameIdx - CODE_STATS_FRAMES - TOKEN_STATS_FRAMES - COST_FRAMES, props));
      }
    } else {
      // Page 6: Outro
      frames.push(renderOutroPage(frameIdx));
    }
  }
  
  return (
    <Root delay={FRAME_DELAY}>
      <Animation>{frames}</Animation>
    </Root>
  );
}

/**
 * Shorter version - text types in, then icon animates out
 */
export function OpenCodeLogoAnimation() {
  const frames: JSXElement[] = [];
  const introFrames = 20;
  const outroFrames = 20;
  const total = introFrames + outroFrames;
  
  for (let frameIdx = 0; frameIdx < total; frameIdx++) {
    if (frameIdx < introFrames) {
      frames.push(renderIntroPage(frameIdx));
    } else {
      // Outro: logo animates out
      const grid = createGrid();
      const localFrame = frameIdx - introFrames;
      
      if (localFrame < 15) {
        const outProgress = localFrame < 5 ? 0 : (localFrame - 5) / 10;
        
        if (outProgress < 0.3) {
          const color = outProgress < 0.15 ? COLORS.logoStrong : COLORS.logoMuted;
          renderLogoMark(grid, 24, 6, color, COLORS.shadow, 'large');
        } else if (outProgress < 0.6) {
          renderLogoMark(grid, 27, 10, COLORS.logoMuted, COLORS.shadow, 'small');
        } else if (outProgress < 0.9) {
          renderLogoMark(grid, 27, 10, COLORS.shadow, COLORS.shadow, 'small');
        }
      }
      
      const rows = gridToRows(grid);
      frames.push(
        <Stack>
          <Box width={64} height={32} color={COLORS.background} />
          <Column>{rows}</Column>
        </Stack>
      );
    }
  }
  
  return (
    <Root delay={FRAME_DELAY}>
      <Animation>{frames}</Animation>
    </Root>
  );
}

/**
 * Just the intro page - "opencode" text types in
 */
export function OpenCodeIntro() {
  const frames: JSXElement[] = [];
  
  for (let frameIdx = 0; frameIdx < INTRO_FRAMES; frameIdx++) {
    frames.push(renderIntroPage(frameIdx));
  }
  
  return (
    <Root delay={FRAME_DELAY}>
      <Animation>{frames}</Animation>
    </Root>
  );
}

/**
 * Just the outro page - logo mark animates out
 */
export function OpenCodeOutro() {
  const frames: JSXElement[] = [];
  
  for (let frameIdx = 0; frameIdx < OUTRO_FRAMES; frameIdx++) {
    const grid = createGrid();
    
    if (frameIdx < 30) {
      const outProgress = frameIdx < 10 ? 0 : (frameIdx - 10) / 20;
      
      if (outProgress < 0.3) {
        const color = outProgress < 0.15 ? COLORS.logoStrong : COLORS.logoMuted;
        renderLogoMark(grid, 24, 6, color, COLORS.shadow, 'large');
      } else if (outProgress < 0.6) {
        renderLogoMark(grid, 27, 10, COLORS.logoMuted, COLORS.shadow, 'small');
      } else if (outProgress < 0.9) {
        renderLogoMark(grid, 27, 10, COLORS.shadow, COLORS.shadow, 'small');
      }
    }
    
    const rows = gridToRows(grid);
    frames.push(
      <Stack>
        <Box width={64} height={32} color={COLORS.background} />
        <Column>{rows}</Column>
      </Stack>
    );
  }
  
  return (
    <Root delay={FRAME_DELAY}>
      <Animation>{frames}</Animation>
    </Root>
  );
}

/**
 * Configurable demo that uses the schema system.
 * Config values are parsed from schema with defaults.
 */
export function OpenCodeCompleteConfigurable({ config }: { config: OpenCodeCompleteConfig }) {
  // Convert string config values to the TaskInfo format
  const taskInfo: TaskInfo = {
    taskName: config.taskName || undefined,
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

// Default export
export default OpenCodeComplete;
