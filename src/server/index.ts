/**
 * Typlit Dev Server - Elysia-based
 *
 * Main entry point for the development server.
 * Serves the frontend, API routes, and hot reload functionality.
 */
import Elysia from 'elysia';
import { openapi } from '@elysiajs/openapi';
import { join } from 'path';
import { loadBuiltinFonts } from '../index';
import { createTypedApiRoutes } from './routes/typed-api';
import { watchRoutes, startWatching } from './routes/watch';

const port = process.env.PORT ? parseInt(process.env.PORT) : 3456;

// Tidbyt credentials from env
const TIDBYT_API_TOKEN = process.env.TIDBYT_API_TOKEN;
const TIDBYT_DEVICE_ID = process.env.TIDBYT_DEVICE_ID;

// Load fonts on startup
await loadBuiltinFonts();
console.log('Fonts loaded');

if (TIDBYT_API_TOKEN && TIDBYT_DEVICE_ID) {
  console.log(`Tidbyt configured for device: ${TIDBYT_DEVICE_ID}`);
} else {
  console.log(
    'Tidbyt not configured (set TIDBYT_API_TOKEN and TIDBYT_DEVICE_ID in .env)'
  );
}

// Start file watching for hot reload
startWatching();

// Project root directory
const projectRoot = join(import.meta.dir, '../..');

// Create Elysia app for API routes
const typedApiRoutes = await createTypedApiRoutes();

const api = new Elysia()
  .use(openapi({
    documentation: {
      info: {
        title: 'Typlit API',
        version: '0.1.0',
        description: 'API for rendering and managing Tidbyt pixel display widgets',
      },
      tags: [
        { name: 'examples', description: 'Widget example management' },
        { name: 'render', description: 'Widget rendering' },
        { name: 'tidbyt', description: 'Tidbyt device integration' },
      ],
    },
  }))
  .use(watchRoutes)
  .use(typedApiRoutes);

// Use Bun.serve for native static file handling + Elysia for API
Bun.serve({
  port,
  async fetch(req) {
    const url = new URL(req.url);
    
    // API routes handled by Elysia
    if (url.pathname.startsWith('/api') || url.pathname.startsWith('/openapi')) {
      return api.handle(req);
    }
    
    // Serve index.html at root
    if (url.pathname === '/') {
      return new Response(Bun.file(join(projectRoot, 'index.html')));
    }
    
    // Serve font files
    if (url.pathname.startsWith('/fonts/')) {
      const fontName = url.pathname.replace('/fonts/', '');
      const fontPath = join(projectRoot, 'src/fonts/data', fontName);
      const file = Bun.file(fontPath);
      if (await file.exists()) {
        return new Response(file, {
          headers: { 'Content-Type': 'text/plain' },
        });
      }
      return new Response('Font not found', { status: 404 });
    }
    
    // Serve src/ files (TypeScript transpiled by Bun)
    if (url.pathname.startsWith('/src/')) {
      // Try with and without extension
      let filePath = join(projectRoot, url.pathname);
      let file = Bun.file(filePath);
      
      // If no extension, try .ts
      if (!await file.exists() && !url.pathname.match(/\.\w+$/)) {
        filePath = filePath + '.ts';
        file = Bun.file(filePath);
      }
      
      if (await file.exists()) {
        const ext = filePath.split('.').pop();
        if (ext === 'ts' || ext === 'tsx') {
          // Transpile TypeScript
          const code = await file.text();
          const transpiler = new Bun.Transpiler({ loader: ext as 'ts' | 'tsx' });
          let js = transpiler.transformSync(code);
          
          // Rewrite relative imports to add .ts extension for browser
          js = js.replace(
            /from\s+["'](\.[^"']+)["']/g,
            (match, path) => {
              // If path doesn't have extension, add .ts
              if (!path.match(/\.\w+$/)) {
                return `from "${path}.ts"`;
              }
              return match;
            }
          );
          
          return new Response(js, {
            headers: { 'Content-Type': 'application/javascript' },
          });
        }
        return new Response(file);
      }
      return new Response('File not found', { status: 404 });
    }
    
    // 404 for everything else
    return new Response('Not found', { status: 404 });
  },
  development: true,
});

console.log(`Typlit dev server running at http://localhost:${port}`);
