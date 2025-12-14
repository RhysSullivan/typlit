/**
 * API routes for the Typlit dev server
 */
import Elysia from 'elysia';
import { render } from '../../index';
import { discoverExamples, getExampleById, slugify } from '../discovery';
import { encodeGIF, encodeWebP, TIDBYT_MAX_SIZE_BYTES } from '../encoding';

// Tidbyt credentials from env
const TIDBYT_API_TOKEN = process.env.TIDBYT_API_TOKEN;
const TIDBYT_DEVICE_ID = process.env.TIDBYT_DEVICE_ID;

export const apiRoutes = new Elysia({ prefix: '/api' })
  // List available examples
  .get('/examples', async () => {
    const examples = await discoverExamples();
    return examples.map(({ id, displayName, delay, schema }) => ({
      id,
      displayName,
      delay,
      tidbytEnabled: !!(TIDBYT_API_TOKEN && TIDBYT_DEVICE_ID),
      schema: schema ?? null,
    }));
  }, {
    detail: {
      summary: 'List examples',
      description: 'Returns all available widget examples with their metadata',
      tags: ['examples'],
    },
  })

  // Render an example and return frames as base64 image data
  .get('/render/:id', async ({ params, query }): Promise<any> => {
    const example = await getExampleById(params.id);

    if (!example) {
      return new Response(JSON.stringify({ error: 'Example not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      // Parse config from query params if example has a strict factory
      // strictFactory validates required fields and throws if missing
      let element = example.element;
      if (example.strictFactory && example.zodSchema) {
        const config: Record<string, any> = {};
        for (const [key, value] of Object.entries(query)) {
          config[key] = value;
        }
        // Use strictFactory to create element with config (validates required fields)
        element = example.strictFactory(config);
      }

      const frames = await render(element);
      const frameData = frames.map((f) => ({
        width: f.width,
        height: f.height,
        data: f.data,
      }));

      // Encode to GIF to get the actual payload size for Tidbyt
      const gifBuffer =
        frames.length > 1
          ? await encodeGIF(frameData, example.delay)
          : await encodeWebP(frameData[0]);
      const payloadSizeBytes = gifBuffer.length;

      // Convert frames to base64 RGBA data for preview
      const frameDataBase64 = frames.map((frame) => {
        const base64 = Buffer.from(frame.data).toString('base64');
        return {
          width: frame.width,
          height: frame.height,
          data: base64,
        };
      });

      return {
        frames: frameDataBase64,
        delay: example.delay,
        payloadSizeBytes,
        maxPayloadSizeBytes: TIDBYT_MAX_SIZE_BYTES,
      };
    } catch (e) {
      console.error('Render error:', e);
      return new Response(JSON.stringify({ error: String(e) }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }, {
    detail: {
      summary: 'Render example',
      description: 'Renders a widget example and returns frames as base64 RGBA data',
      tags: ['render'],
    },
  })

  // Push an example to Tidbyt device
  .post('/push/:id', async ({ params }): Promise<any> => {
    const example = await getExampleById(params.id);

    if (!example) {
      return new Response(JSON.stringify({ error: 'Example not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!TIDBYT_API_TOKEN || !TIDBYT_DEVICE_ID) {
      return new Response(JSON.stringify({ error: 'Tidbyt not configured' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      // Render frames
      const frames = await render(example.element);
      const frameData = frames.map((f) => ({
        width: f.width,
        height: f.height,
        data: f.data,
      }));

      // Encode to animated GIF
      const imageBuffer =
        frames.length > 1
          ? await encodeGIF(frameData, example.delay)
          : await encodeWebP(frameData[0]);

      // Push to Tidbyt API (matching pixlet's push format)
      const response = await fetch(
        `https://api.tidbyt.com/v0/devices/${TIDBYT_DEVICE_ID}/push`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${TIDBYT_API_TOKEN}`,
          },
          body: JSON.stringify({
            deviceID: TIDBYT_DEVICE_ID,
            image: imageBuffer.toString('base64'),
            installationID: slugify(example.displayName),
            background: false,
          }),
        }
      );

      if (!response.ok) {
        const text = await response.text();
        console.error('Tidbyt API error:', response.status, text);
        return new Response(
          JSON.stringify({ error: `Tidbyt API error: ${response.status}` }),
          {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      }

      return {
        success: true,
        message: `Pushed "${example.displayName}" to Tidbyt!`,
      };
    } catch (e) {
      console.error('Push error:', e);
      return new Response(JSON.stringify({ error: String(e) }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }, {
    detail: {
      summary: 'Push to Tidbyt',
      description: 'Renders a widget and pushes it to the configured Tidbyt device',
      tags: ['tidbyt'],
    },
  });
