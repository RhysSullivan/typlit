import index from "./index.html";
import { join } from "path";
import { render, loadBuiltinFonts } from "./src";
import { GitHubStargazerDemo } from "./examples/github-stargazer";
import { HelloWorld, BlinkingClock, ColorBoxes, ScrollingText, VerticalScroll, StackedLayers, TinyText } from "./examples/hello";
import { BeatTimeDemo } from "./examples/beat-time";

const port = process.env.PORT ? parseInt(process.env.PORT) : 3456;

// Load fonts on startup
await loadBuiltinFonts();
console.log("Fonts loaded");

// Pre-defined examples for server-side rendering
const examples: Record<string, { element: any; delay: number }> = {
  "github-stargazer": { element: <GitHubStargazerDemo />, delay: 50 },
  "beat-time": { element: <BeatTimeDemo />, delay: 864 },
  "hello-world": { element: <HelloWorld />, delay: 50 },
  "blinking-clock": { element: <BlinkingClock />, delay: 500 },
  "color-boxes": { element: <ColorBoxes />, delay: 50 },
  "scrolling-text": { element: <ScrollingText />, delay: 50 },
  "vertical-scroll": { element: <VerticalScroll />, delay: 50 },
  "stacked-layers": { element: <StackedLayers />, delay: 50 },
  "tiny-text": { element: <TinyText />, delay: 50 },
};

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
    
    // List available examples
    "/api/examples": () => {
      return Response.json(
        Object.entries(examples).map(([id, { delay }]) => ({ id, delay }))
      );
    },
    
    // Render an example and return frames as base64 image data
    "/api/render/:name": async (req) => {
      const name = req.params.name;
      const example = examples[name];
      
      if (!example) {
        return Response.json({ error: "Example not found" }, { status: 404 });
      }
      
      try {
        const frames = await render(example.element);
        
        // Convert frames to base64 RGBA data
        const frameData = frames.map((frame) => {
          // Convert Uint8ClampedArray to base64
          const base64 = Buffer.from(frame.data).toString("base64");
          return {
            width: frame.width,
            height: frame.height,
            data: base64,
          };
        });
        
        return Response.json({
          frames: frameData,
          delay: example.delay,
        });
      } catch (e) {
        console.error("Render error:", e);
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
