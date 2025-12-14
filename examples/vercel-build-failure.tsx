/**
 * Vercel Build Failure Widget
 * 
 * A multi-page animation displaying Vercel deployment failure details.
 * 
 * Pages:
 * 1. Alert - Big "FAILED" with Vercel logo
 * 2. Project - Project name and branch  
 * 3. Error - What went wrong
 * 4. Stats - Duration and time
 * 5. Commit - What triggered the build
 */
import { 
  Root, Box, Row, Column, Stack, Text, Animation, Marquee,
  Sequence, Page, PixelCanvas,
  schema, text, z,
  type CanvasContext,
} from '../src';
import type { JSXElement } from '../src/jsx-runtime';
import type { ColorString } from '../src/core/color';

// ============================================================================
// Schema Configuration
// ============================================================================

export const vercelBuildFailureSchema = schema({
  projectName: text({ name: 'Project', desc: 'Project name', default: 'my-app' }),
  branch: text({ name: 'Branch', desc: 'Git branch', default: 'main' }),
  errorType: text({ name: 'Error Type', desc: 'Type of build error', default: 'Type Error' }),
  failedStep: text({ name: 'Failed Step', desc: 'Build step that failed', default: 'Build' }),
  duration: text({ name: 'Duration', desc: 'Build duration before failure', default: '45s' }),
  timestamp: text({ name: 'Timestamp', desc: 'When the build failed', default: '2m ago' }),
  commitMessage: text({ name: 'Commit', desc: 'Commit message', default: 'fix: update deps' }),
  commitAuthor: text({ name: 'Author', desc: 'Commit author', default: 'dev' }),
});

export type VercelBuildFailureConfig = z.infer<typeof vercelBuildFailureSchema>;

// ============================================================================
// Animation Configuration
// ============================================================================

const FRAME_DELAY = 50;
const HOLD_FRAMES = 50;
const INTRO_FRAMES = 40;
const PAGE_FRAMES = HOLD_FRAMES;
const OUTRO_FRAMES = 25;

// ============================================================================
// Colors - Vercel inspired with error accents
// ============================================================================

const C = {
  bg: '#000000' as ColorString,
  white: '#ffffff' as ColorString,
  gray: '#666666' as ColorString,
  dimGray: '#444444' as ColorString,
  red: '#ff4444' as ColorString,
  redDim: '#aa2222' as ColorString,
  redBright: '#ff6666' as ColorString,
  orange: '#ff9500' as ColorString,
  cyan: '#00d4ff' as ColorString,
  blue: '#0070f3' as ColorString,
};

// ============================================================================
// Build Failure Data
// ============================================================================

export interface BuildFailureInfo {
  projectName: string;
  branch: string;
  errorType: string;
  failedStep: string;
  duration: string;
  timestamp: string;
  commitMessage?: string;
  commitAuthor?: string;
}

const DEFAULTS: BuildFailureInfo = {
  projectName: 'my-app',
  branch: 'main',
  errorType: 'Error',
  failedStep: 'Build',
  duration: '--',
  timestamp: 'now',
};

// ============================================================================
// Drawing Helpers
// ============================================================================

function drawTriangle(ctx: CanvasContext, x: number, y: number, color: ColorString): void {
  // Clean 7x6 Vercel triangle
  ctx.setPixel(x + 3, y, color);
  ctx.hLine(x + 2, y + 1, 3, color);
  ctx.hLine(x + 1, y + 2, 5, color);
  ctx.hLine(x + 1, y + 3, 5, color);
  ctx.hLine(x, y + 4, 7, color);
  ctx.hLine(x, y + 5, 7, color);
}

function drawX(ctx: CanvasContext, x: number, y: number, size: number, color: ColorString): void {
  for (let i = 0; i < size; i++) {
    ctx.setPixel(x + i, y + i, color);
    ctx.setPixel(x + size - 1 - i, y + i, color);
  }
}

// ============================================================================
// Page Components
// ============================================================================

/**
 * Page 1: Alert - Big attention-grabbing failure notice
 */
function AlertPage({ frameIdx }: { frameIdx: number }) {
  const pulse = Math.floor(frameIdx / 5) % 2 === 0;
  const showContent = frameIdx > 5;
  const xColor = pulse ? C.redBright : C.red;
  
  return (
    <Stack>
      <Box width={64} height={32} color={C.bg} />
      <PixelCanvas width={64} height={32} draw={(ctx) => {
        // Vercel logo top-left
        if (showContent) {
          drawTriangle(ctx, 2, 2, C.white);
        }
        // Big X on right side
        if (frameIdx > 10) {
          drawX(ctx, 52, 3, 9, xColor);
        }
      }} />
      {showContent && (
        <Column expanded mainAlign="end" crossAlign="center">
          <Text content="BUILD FAILED" color={xColor} font="6x13" />
          <Box height={6} />
        </Column>
      )}
    </Stack>
  );
}

/**
 * Page 2: Project info
 */
function ProjectPage({ info }: { info: BuildFailureInfo }) {
  const project = info.projectName;
  const branch = info.branch;
  const needsScroll = project.length > 11;
  
  return (
    <Stack>
      <Box width={64} height={32} color={C.bg} />
      <PixelCanvas width={64} height={32} draw={(ctx) => {
        drawTriangle(ctx, 1, 1, C.dimGray);
      }} />
      <Column expanded mainAlign="center" crossAlign="center">
        {needsScroll ? (
          <Marquee width={62}>
            <Text content={project} color={C.white} font="6x13" />
          </Marquee>
        ) : (
          <Text content={project} color={C.white} font="6x13" />
        )}
        <Box height={3} />
        <Row mainAlign="center" crossAlign="center">
          <Text content={branch} color={C.cyan} font="tom-thumb" />
        </Row>
      </Column>
    </Stack>
  );
}

/**
 * Page 3: Error details
 */
function ErrorPage({ info, frameIdx }: { info: BuildFailureInfo; frameIdx: number }) {
  const pulse = Math.floor(frameIdx / 6) % 2 === 0;
  const errorColor = pulse ? C.redBright : C.red;
  
  return (
    <Stack>
      <Box width={64} height={32} color={C.bg} />
      <PixelCanvas width={64} height={32} draw={(ctx) => {
        // Small X indicator
        drawX(ctx, 58, 2, 5, errorColor);
      }} />
      <Column expanded mainAlign="center" crossAlign="center">
        <Row mainAlign="center" crossAlign="center">
          <Text content={info.errorType} color={errorColor} font="6x13" />
        </Row>
        <Box height={4} />
        <Text content={`in ${info.failedStep}`} color={C.gray} font="tom-thumb" />
      </Column>
    </Stack>
  );
}

/**
 * Page 4: Timing stats
 */
function StatsPage({ info }: { info: BuildFailureInfo }) {
  return (
    <Stack>
      <Box width={64} height={32} color={C.bg} />
      <PixelCanvas width={64} height={32} draw={(ctx) => {
        drawX(ctx, 58, 2, 5, C.redDim);
      }} />
      <Column expanded mainAlign="space_evenly" crossAlign="center">
        <Row expanded mainAlign="space_evenly">
          <Column crossAlign="center">
            <Text content={info.duration} color={C.white} font="6x13" />
            <Text content="time" color={C.gray} font="tom-thumb" />
          </Column>
          <Column crossAlign="center">
            <Text content={info.timestamp} color={C.orange} font="6x13" />
            <Text content="ago" color={C.gray} font="tom-thumb" />
          </Column>
        </Row>
      </Column>
    </Stack>
  );
}

/**
 * Page 5: Commit info
 */
function CommitPage({ info }: { info: BuildFailureInfo }) {
  const message = info.commitMessage || '';
  const author = info.commitAuthor || '';
  const needsScroll = message.length > 14;
  
  return (
    <Stack>
      <Box width={64} height={32} color={C.bg} />
      <PixelCanvas width={64} height={32} draw={(ctx) => {
        drawX(ctx, 58, 2, 5, C.redDim);
      }} />
      <Column expanded mainAlign="center" crossAlign="center">
        <Text content="commit" color={C.gray} font="tom-thumb" />
        <Box height={2} />
        {needsScroll ? (
          <Marquee width={62}>
            <Text content={message} color={C.white} font="tom-thumb" />
          </Marquee>
        ) : (
          <Text content={message} color={C.white} font="tom-thumb" />
        )}
        <Box height={4} />
        <Text content={author} color={C.blue} font="tom-thumb" />
      </Column>
    </Stack>
  );
}

/**
 * Outro: Fade to X
 */
function OutroPage({ frameIdx }: { frameIdx: number }) {
  const pulse = Math.floor(frameIdx / 4) % 2 === 0;
  const fade = Math.min(1, frameIdx / 15);
  const xColor = pulse ? C.redBright : C.red;
  const logoColor = fade < 0.5 ? C.white : C.dimGray;
  
  return (
    <Stack>
      <Box width={64} height={32} color={C.bg} />
      <PixelCanvas width={64} height={32} draw={(ctx) => {
        if (fade < 0.8) {
          drawTriangle(ctx, 10, 13, logoColor);
        }
        drawX(ctx, 44, 11, 9, xColor);
      }} />
      {fade < 0.6 && (
        <Column expanded mainAlign="center" crossAlign="center">
          <Box height={10} />
          <Row>
            <Box width={22} />
            <Text content="FAILED" color={xColor} font="tom-thumb" />
          </Row>
        </Column>
      )}
    </Stack>
  );
}

// ============================================================================
// Animation Generators
// ============================================================================

function generateFrames(
  render: (frameIdx: number) => JSXElement,
  count: number
): JSXElement[] {
  const frames: JSXElement[] = [];
  for (let i = 0; i < count; i++) {
    frames.push(render(i));
  }
  return frames;
}

// ============================================================================
// Main Export
// ============================================================================

export function VercelBuildFailure(props: Partial<BuildFailureInfo> = {}) {
  const info: BuildFailureInfo = { ...DEFAULTS, ...props };
  const hasCommit = props.commitMessage !== undefined || props.commitAuthor !== undefined;
  
  return (
    <Root delay={FRAME_DELAY}>
      <Sequence>
        <Page frames={INTRO_FRAMES}>
          <Animation>
            {generateFrames((i) => <AlertPage frameIdx={i} />, INTRO_FRAMES)}
          </Animation>
        </Page>
        
        <Page frames={PAGE_FRAMES}>
          <Animation>
            {generateFrames(() => <ProjectPage info={info} />, PAGE_FRAMES)}
          </Animation>
        </Page>
        
        <Page frames={PAGE_FRAMES}>
          <Animation>
            {generateFrames((i) => <ErrorPage info={info} frameIdx={i} />, PAGE_FRAMES)}
          </Animation>
        </Page>
        
        <Page frames={PAGE_FRAMES}>
          <Animation>
            {generateFrames(() => <StatsPage info={info} />, PAGE_FRAMES)}
          </Animation>
        </Page>
        
        <Page frames={PAGE_FRAMES} skip={!hasCommit}>
          <Animation>
            {generateFrames(() => <CommitPage info={info} />, PAGE_FRAMES)}
          </Animation>
        </Page>
        
        <Page frames={OUTRO_FRAMES}>
          <Animation>
            {generateFrames((i) => <OutroPage frameIdx={i} />, OUTRO_FRAMES)}
          </Animation>
        </Page>
      </Sequence>
    </Root>
  );
}

/**
 * Configurable version using schema
 */
export function VercelBuildFailureConfigurable({ config }: { config: VercelBuildFailureConfig }) {
  return (
    <VercelBuildFailure
      projectName={config.projectName}
      branch={config.branch}
      errorType={config.errorType}
      failedStep={config.failedStep}
      duration={config.duration}
      timestamp={config.timestamp}
      commitMessage={config.commitMessage}
      commitAuthor={config.commitAuthor}
    />
  );
}

/**
 * Demo with realistic failure data
 */
export function VercelBuildFailureDemo() {
  return (
    <VercelBuildFailure
      projectName="acme-store"
      branch="feat/cart"
      errorType="TypeError"
      failedStep="Build"
      duration="1:23"
      timestamp="2m"
      commitMessage="fix: cart state"
      commitAuthor="rhys"
    />
  );
}

export default VercelBuildFailure;
