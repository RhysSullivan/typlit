/**
 * Static file serving routes
 */
import Elysia from 'elysia';
import { join } from 'path';

export const staticRoutes = new Elysia()
  // Serve index.html at root
  .get('/', () => {
    const htmlPath = join(import.meta.dir, '../../../index.html');
    return new Response(Bun.file(htmlPath), {
      headers: { 'Content-Type': 'text/html' },
    });
  })

  // Serve font files from src/fonts/data/
  .get('/fonts/:name', async ({ params }) => {
    const fontPath = join(import.meta.dir, '../../fonts/data', params.name);
    const file = Bun.file(fontPath);
    
    if (await file.exists()) {
      return new Response(file, {
        headers: { 'Content-Type': 'text/plain' },
      });
    }
    
    return new Response('Font not found', { status: 404 });
  })

  // Serve frontend TypeScript files (Bun handles transpilation)
  .get('/src/frontend/*', async ({ params }) => {
    const filePath = join(import.meta.dir, '../../frontend', params['*']);
    const file = Bun.file(filePath);
    
    if (await file.exists()) {
      // Transpile TypeScript to JavaScript
      const transpiler = new Bun.Transpiler({ loader: 'ts' });
      const code = await file.text();
      const js = transpiler.transformSync(code);
      
      return new Response(js, {
        headers: { 'Content-Type': 'application/javascript' },
      });
    }
    
    return new Response('File not found', { status: 404 });
  });
