import index from "./index.html";
import { join } from "path";
import { watch } from "fs";
import { render, loadBuiltinFonts } from "./src";
import { GitHubStargazerDemo } from "./examples/github-stargazer";
import { HelloWorld, BlinkingClock, ColorBoxes, ScrollingText, VerticalScroll, StackedLayers, TinyText } from "./examples/hello";
import { BeatTimeDemo } from "./examples/beat-time";
import { PostHogAnalyticsDemo, PostHogAnalyticsDemoLarge, PostHogAnalyticsDemoSmall } from "./examples/posthog-analytics";
import { LifeDemo, LifeGreen, LifeCyan } from "./examples/life";
import { 
  GitHubStarDemo, 
  AnswerOverflowNewServerDemo, 
  PageHelpfulDemo, 
  VisitorDashboardDemo,
  VisitorDashboardChartDemo,
  VisitorDashboardAnimatedDemo 
} from "./examples/desk-notifications";
import { TetrisClockDemo } from "./examples/tetris-clock";
import { OpenCodeComplete, OpenCodeLogoAnimation, OpenCodeIntro, OpenCodeCompleteDemo, openCodeCompleteSchema } from "./examples/opencode-complete";
import { ConfigurableClockDemo, ConfigurableClockCustom, clockSchema } from "./examples/configurable-clock";
import sharp from "sharp";
import GIFEncoder from "gif-encoder-2";
import { extractSchemaMetadata, type SchemaField } from "./src/schema";

// SSE clients for hot reload
const sseClients = new Set<ReadableStreamDefaultController>();

// File watcher for examples directory
const examplesDir = join(import.meta.dir, "examples");
const srcDir = join(import.meta.dir, "src");

function notifyClients(filename: string) {
  const message = `data: ${JSON.stringify({ type: "change", file: filename })}\n\n`;
  for (const controller of sseClients) {
    try {
      controller.enqueue(new TextEncoder().encode(message));
    } catch {
      sseClients.delete(controller);
    }
  }
}

// Watch examples and src directories for changes
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
function handleFileChange(filename: string) {
  // Debounce rapid changes
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    console.log(`File changed: ${filename}`);
    notifyClients(filename);
  }, 100);
}

watch(examplesDir, { recursive: true }, (event, filename) => {
  if (filename && (filename.endsWith(".tsx") || filename.endsWith(".ts"))) {
    handleFileChange(filename);
  }
});

watch(srcDir, { recursive: true }, (event, filename) => {
  if (filename && (filename.endsWith(".tsx") || filename.endsWith(".ts"))) {
    handleFileChange(filename);
  }
});

const port = process.env.PORT ? parseInt(process.env.PORT) : 3456;

// Tidbyt credentials from env
const TIDBYT_API_TOKEN = process.env.TIDBYT_API_TOKEN;
const TIDBYT_DEVICE_ID = process.env.TIDBYT_DEVICE_ID;

// Load fonts on startup
await loadBuiltinFonts();
console.log("Fonts loaded");

if (TIDBYT_API_TOKEN && TIDBYT_DEVICE_ID) {
  console.log(`Tidbyt configured for device: ${TIDBYT_DEVICE_ID}`);
} else {
  console.log("Tidbyt not configured (set TIDBYT_API_TOKEN and TIDBYT_DEVICE_ID in .env)");
}

/**
 * Slugify a display name to create an installation ID
 * Tidbyt installation IDs must be alphanumeric (a-z, A-Z, 0-9)
 */
function slugify(displayName: string): string {
  return displayName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '') // Remove all non-alphanumeric characters
}

interface Example {
  displayName: string;
  element: any;  // Pre-rendered element (for non-configurable examples)
  factory?: (config: Record<string, any>) => any;  // Factory function for configurable examples
  delay: number;
  schema?: SchemaField[];
  zodSchema?: any;  // The actual zod schema for validation
}

// Tidbyt limits GIFs to ~128KB, but in practice slightly larger works
const TIDBYT_MAX_SIZE_BYTES = 150 * 1024;

// Pre-defined examples for server-side rendering
// displayName is human-readable, installationId is derived via slugify()
const examples: Example[] = [
  { displayName: "GitHub Stargazer", element: <GitHubStargazerDemo />, delay: 50 },
  { displayName: "Beat Time", element: <BeatTimeDemo />, delay: 864 },
  { displayName: "Hello World", element: <HelloWorld />, delay: 50 },
  { displayName: "Blinking Clock", element: <BlinkingClock />, delay: 500 },
  { displayName: "Color Boxes", element: <ColorBoxes />, delay: 50 },
  { displayName: "Scrolling Text", element: <ScrollingText />, delay: 50 },
  { displayName: "Vertical Scroll", element: <VerticalScroll />, delay: 50 },
  { displayName: "Stacked Layers", element: <StackedLayers />, delay: 50 },
  { displayName: "Tiny Text", element: <TinyText />, delay: 50 },
  { displayName: "PostHog Analytics", element: <PostHogAnalyticsDemo />, delay: 50 },
  { displayName: "PostHog Large", element: <PostHogAnalyticsDemoLarge />, delay: 50 },
  { displayName: "PostHog Small", element: <PostHogAnalyticsDemoSmall />, delay: 50 },
  { displayName: "Game of Life", element: <LifeDemo />, delay: 75 },
  { displayName: "Life Green", element: <LifeGreen />, delay: 75 },
  { displayName: "Life Cyan", element: <LifeCyan />, delay: 75 },
  // Desk Notifications
  { displayName: "GitHub Star", element: <GitHubStarDemo />, delay: 50 },
  { displayName: "New Server", element: <AnswerOverflowNewServerDemo />, delay: 50 },
  { displayName: "Page Helpful", element: <PageHelpfulDemo />, delay: 50 },
  { displayName: "Visitors", element: <VisitorDashboardDemo />, delay: 50 },
  { displayName: "Visitors Chart", element: <VisitorDashboardChartDemo />, delay: 50 },
  { displayName: "Visitors Animated", element: <VisitorDashboardAnimatedDemo />, delay: 2000 },
  // Tetris Clock
  { displayName: "Tetris Clock", element: <TetrisClockDemo />, delay: 50 },
  // OpenCode
  { 
    displayName: "OpenCode Complete", 
    element: <OpenCodeCompleteDemo />, 
    factory: (config) => {
      const parsed = openCodeCompleteSchema.parse(config);
      return <OpenCodeComplete 
        duration={parsed.duration || undefined}
        filesChanged={parsed.filesChanged ? parseInt(parsed.filesChanged, 10) : undefined}
        linesAdded={parsed.linesAdded ? parseInt(parsed.linesAdded, 10) : undefined}
        linesRemoved={parsed.linesRemoved ? parseInt(parsed.linesRemoved, 10) : undefined}
        tokensIn={parsed.tokensIn ? parseInt(parsed.tokensIn, 10) : undefined}
        tokensOut={parsed.tokensOut ? parseInt(parsed.tokensOut, 10) : undefined}
        cost={parsed.cost ? parseInt(parsed.cost, 10) : undefined}
      />;
    },
    delay: 50, 
    schema: extractSchemaMetadata(openCodeCompleteSchema),
    zodSchema: openCodeCompleteSchema,
  },
  { displayName: "OpenCode Logo", element: <OpenCodeLogoAnimation />, delay: 50 },
  { displayName: "OpenCode Intro", element: <OpenCodeIntro />, delay: 50 },
  // Configurable examples with schema
  { displayName: "Configurable Clock", element: <ConfigurableClockDemo />, delay: 500, schema: extractSchemaMetadata(clockSchema) },
];

// Create a map for quick lookup by installation ID
const examplesByInstallationId = new Map(
  examples.map(ex => [slugify(ex.displayName), ex])
);

/**
 * Check if two frames are identical
 */
function framesEqual(a: Uint8ClampedArray, b: Uint8ClampedArray): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/**
 * Deduplicate consecutive identical frames, returning frames with per-frame delays
 */
function dedupeFrames(
  frames: { width: number; height: number; data: Uint8ClampedArray }[],
  baseDelay: number
): { frame: { width: number; height: number; data: Uint8ClampedArray }; delay: number }[] {
  if (frames.length === 0) return [];
  
  const result: { frame: typeof frames[0]; delay: number }[] = [];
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
 * Encode frames to animated GIF for Tidbyt
 * GIF is well-supported and handles animation properly
 * Deduplicates consecutive identical frames to reduce file size
 */
async function encodeGIF(frames: { width: number; height: number; data: Uint8ClampedArray }[], delay: number): Promise<Buffer> {
  const { width, height } = frames[0];
  
  // Deduplicate consecutive identical frames
  const dedupedFrames = dedupeFrames(frames, delay);
  
  // Use octree algorithm with per-frame palette for better colors
  const encoder = new GIFEncoder(width, height, 'octree', false);
  encoder.setRepeat(0); // 0 = loop forever
  encoder.start();
  
  for (const { frame, delay: frameDelay } of dedupedFrames) {
    encoder.setDelay(frameDelay);
    encoder.addFrame(frame.data);
  }
  
  encoder.finish();
  const gif = encoder.out.getData();
  
  console.log(`GIF: ${frames.length} frames -> ${dedupedFrames.length} unique, ${(gif.length / 1024).toFixed(1)}KB`);
  
  return gif;
}

/**
 * Encode single frame to WebP for Tidbyt
 */
async function encodeWebP(frame: { width: number; height: number; data: Uint8ClampedArray }): Promise<Buffer> {
  return await sharp(Buffer.from(frame.data), {
    raw: { width: frame.width, height: frame.height, channels: 4 }
  }).webp({ lossless: true }).toBuffer();
}

/**
 * Encode frames to animated GIF using sharp
 * Sharp produces better GIFs than gif-encoder-2 for Tidbyt
 */
async function encodeAnimatedGIF(frames: { width: number; height: number; data: Uint8ClampedArray }[], delay: number): Promise<Buffer> {
  const { width, height } = frames[0];
  
  // Stack all frames vertically into one tall image, then use sharp's animation support
  const totalHeight = height * frames.length;
  const stackedData = new Uint8Array(width * totalHeight * 4);
  
  for (let i = 0; i < frames.length; i++) {
    stackedData.set(frames[i].data, i * width * height * 4);
  }
  
  const result = await sharp(Buffer.from(stackedData), {
    raw: { width, height: totalHeight, channels: 4 }
  })
    .gif({
      loop: 0,
      delay: Array(frames.length).fill(delay),
    })
    .toBuffer();
  
  console.log(`GIF: ${frames.length} frames, ${(result.length / 1024).toFixed(1)}KB`);
  
  return result;
}

Bun.serve({
  port,
  routes: {
    "/": index,
    
    // Serve font files
    "/fonts/:name": async (req) => {
      const name = req.params.name;
      const fontPath = join(import.meta.dir, "src/fonts/data", name);
      const file = Bun.file(fontPath);
      if (await file.exists()) {
        return new Response(file, {
          headers: { "Content-Type": "text/plain" },
        });
      }
      return new Response("Font not found", { status: 404 });
    },
    
    // SSE endpoint for hot reload
    "/api/watch": () => {
      const stream = new ReadableStream({
        start(controller) {
          sseClients.add(controller);
          // Send initial connection message
          controller.enqueue(new TextEncoder().encode("data: {\"type\":\"connected\"}\n\n"));
        },
        cancel(controller) {
          sseClients.delete(controller);
        },
      });
      
      return new Response(stream, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          "Connection": "keep-alive",
        },
      });
    },
    
    // List available examples
    "/api/examples": () => {
      return Response.json(
        examples.map(({ displayName, delay, schema }) => ({ 
          id: slugify(displayName),
          displayName,
          delay,
          tidbytEnabled: !!(TIDBYT_API_TOKEN && TIDBYT_DEVICE_ID),
          schema: schema ?? null,
        }))
      );
    },
    
    // Render an example and return frames as base64 image data
    // Accepts optional config query params for configurable examples
    "/api/render/:installationId": async (req) => {
      const installationId = req.params.installationId;
      const example = examplesByInstallationId.get(installationId);
      
      if (!example) {
        return Response.json({ error: "Example not found" }, { status: 404 });
      }
      
      try {
        // Parse config from query params if example has a factory
        let element = example.element;
        if (example.factory) {
          const url = new URL(req.url);
          const config: Record<string, any> = {};
          for (const [key, value] of url.searchParams.entries()) {
            config[key] = value;
          }
          // Use factory to create element with config
          element = example.factory(config);
        }
        
        const frames = await render(element);
        const frameData = frames.map(f => ({ width: f.width, height: f.height, data: f.data }));
        
        // Encode to GIF to get the actual payload size for Tidbyt
        const gifBuffer = frames.length > 1
          ? await encodeGIF(frameData, example.delay)
          : await encodeWebP(frameData[0]);
        const payloadSizeBytes = gifBuffer.length;
        
        // Convert frames to base64 RGBA data for preview
        const frameDataBase64 = frames.map((frame) => {
          const base64 = Buffer.from(frame.data).toString("base64");
          return {
            width: frame.width,
            height: frame.height,
            data: base64,
          };
        });
        
        return Response.json({
          frames: frameDataBase64,
          delay: example.delay,
          payloadSizeBytes,
          maxPayloadSizeBytes: TIDBYT_MAX_SIZE_BYTES,
        });
      } catch (e) {
        console.error("Render error:", e);
        return Response.json({ error: String(e) }, { status: 500 });
      }
    },
    
    // Push an example to Tidbyt device
    "/api/push/:installationId": async (req) => {
      const installationId = req.params.installationId;
      const example = examplesByInstallationId.get(installationId);
      
      if (!example) {
        return Response.json({ error: "Example not found" }, { status: 404 });
      }
      
      if (!TIDBYT_API_TOKEN || !TIDBYT_DEVICE_ID) {
        return Response.json({ error: "Tidbyt not configured" }, { status: 400 });
      }
      
      try {
        // Render frames
        const frames = await render(example.element);
        const frameData = frames.map(f => ({ width: f.width, height: f.height, data: f.data }));
        
        // Encode to animated GIF using sharp
        const imageBuffer = frames.length > 1
          ? await encodeGIF(frameData, example.delay)
          : await encodeWebP(frameData[0]);
        
        // Push to Tidbyt API
        const response = await fetch(
          `https://api.tidbyt.com/v0/devices/${TIDBYT_DEVICE_ID}/push`,
          {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${TIDBYT_API_TOKEN}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              image: imageBuffer.toString("base64"),
              background: false,
            }),
          }
        );
        
        if (!response.ok) {
          const text = await response.text();
          console.error("Tidbyt API error:", response.status, text);
          return Response.json({ error: `Tidbyt API error: ${response.status}` }, { status: 500 });
        }
        
        return Response.json({ success: true, message: `Pushed "${example.displayName}" to Tidbyt!` });
      } catch (e) {
        console.error("Push error:", e);
        return Response.json({ error: String(e) }, { status: 500 });
      }
    },
  },
  development: {
    hmr: true,
    console: true,
  },
});

console.log(`Typlit dev server running at http://localhost:${port}`);
