/**
 * Hot reload / file watching routes
 * SSE endpoint for notifying clients of file changes
 */
import Elysia from 'elysia';
import { watch } from 'fs';
import { join } from 'path';
import { invalidateCache } from '../discovery';

// SSE clients for hot reload
const sseClients = new Set<ReadableStreamDefaultController>();

// Debounce timer
let debounceTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Notify all connected SSE clients of a file change
 */
function notifyClients(filename: string) {
  const message = `data: ${JSON.stringify({ type: 'change', file: filename })}\n\n`;
  for (const controller of sseClients) {
    try {
      controller.enqueue(new TextEncoder().encode(message));
    } catch {
      sseClients.delete(controller);
    }
  }
}

/**
 * Handle file change with debouncing
 * We use a longer debounce to ensure the file is fully written before reloading
 */
function handleFileChange(filename: string) {
  // Debounce rapid changes - editors often write files in multiple chunks
  // or trigger multiple events (rename + change)
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(async () => {
    console.log(`File changed: ${filename}`);
    // Invalidate example cache on file changes
    invalidateCache();
    // Small delay to ensure file system has flushed writes
    await new Promise((resolve) => setTimeout(resolve, 50));
    notifyClients(filename);
  }, 150);
}

/**
 * Start watching directories for file changes
 */
export function startWatching() {
  const projectRoot = join(import.meta.dir, '../../..');
  const examplesDir = join(projectRoot, 'examples');
  const srcDir = join(projectRoot, 'src');

  // Watch examples directory
  watch(examplesDir, { recursive: true }, (_event, filename) => {
    if (filename && (filename.endsWith('.tsx') || filename.endsWith('.ts'))) {
      handleFileChange(filename);
    }
  });

  // Watch src directory
  watch(srcDir, { recursive: true }, (_event, filename) => {
    if (filename && (filename.endsWith('.tsx') || filename.endsWith('.ts'))) {
      handleFileChange(filename);
    }
  });

  console.log('Watching for file changes...');
}

export const watchRoutes = new Elysia().get('/api/watch', () => {
  const stream = new ReadableStream({
    start(controller) {
      sseClients.add(controller);
      // Send initial connection message
      controller.enqueue(
        new TextEncoder().encode('data: {"type":"connected"}\n\n')
      );
    },
    cancel(controller) {
      sseClients.delete(controller);
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
});
