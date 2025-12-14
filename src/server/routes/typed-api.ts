/**
 * Type-safe API routes with OpenAPI documentation
 * 
 * Generates routes dynamically based on discovered examples,
 * with proper TypeBox schemas for OpenAPI documentation.
 */
import Elysia, { t } from 'elysia';
import { render } from '../../index';
import { discoverExamples, type DiscoveredExample } from '../discovery';
import { encodeGIF, encodeWebP, TIDBYT_MAX_SIZE_BYTES } from '../encoding';
import type { SchemaField } from '../../schema';

// Tidbyt credentials from env
const TIDBYT_API_TOKEN = process.env.TIDBYT_API_TOKEN;
const TIDBYT_DEVICE_ID = process.env.TIDBYT_DEVICE_ID;

/**
 * Convert our schema field types to TypeBox schemas for query params.
 * Required fields (those without defaults) are NOT optional.
 * Optional fields (those with defaults) are optional in the API.
 */
function schemaFieldToTypeBox(field: SchemaField) {
  switch (field.type) {
    case 'text': {
      const schema = t.String({ default: field.default });
      return field.required ? schema : t.Optional(schema);
    }
    case 'toggle': {
      const schema = t.BooleanString({ default: field.default });
      return field.required ? schema : t.Optional(schema);
    }
    case 'dropdown': {
      if (field.options && field.options.length > 0) {
        const values = field.options.map(o => o.value) as [string, ...string[]];
        const schema = t.UnionEnum(values, { default: field.default });
        return field.required ? schema : t.Optional(schema);
      }
      const schema = t.String({ default: field.default });
      return field.required ? schema : t.Optional(schema);
    }
    case 'color': {
      const schema = t.String({ 
        pattern: '^#[0-9A-Fa-f]{6}$',
        default: field.default 
      });
      return field.required ? schema : t.Optional(schema);
    }
    case 'duration': {
      const schema = t.String({ 
        pattern: '^\\d+(\\.\\d+)?(s|ms)$',
        default: field.default 
      });
      return field.required ? schema : t.Optional(schema);
    }
    case 'datetime':
      // datetime is always optional (no required concept)
      return t.Optional(t.String({ format: 'date-time' }));
    default: {
      const schema = t.String();
      return field.required ? schema : t.Optional(schema);
    }
  }
}

/**
 * Build query schema from example's schema fields
 */
function buildQuerySchema(schema: SchemaField[] | null) {
  if (!schema || schema.length === 0) {
    return t.Object({});
  }
  
  const properties: Record<string, any> = {};
  for (const field of schema) {
    properties[field.id] = schemaFieldToTypeBox(field);
  }
  return t.Object(properties);
}

// Response schemas
const FrameSchema = t.Object({
  width: t.Number(),
  height: t.Number(),
  data: t.String({ description: 'Base64 encoded RGBA pixel data' }),
});

const RenderResponseSchema = t.Object({
  frames: t.Array(FrameSchema),
  delay: t.Number({ description: 'Frame delay in milliseconds' }),
  payloadSizeBytes: t.Number({ description: 'Size of encoded image' }),
  maxPayloadSizeBytes: t.Number({ description: 'Maximum allowed size for Tidbyt' }),
});

const ErrorResponseSchema = t.Object({
  error: t.String(),
});

const PushResponseSchema = t.Object({
  success: t.Boolean(),
  message: t.String(),
});

const ExampleInfoSchema = t.Object({
  id: t.String(),
  displayName: t.String(),
  delay: t.Number(),
  tidbytEnabled: t.Boolean(),
  schema: t.Nullable(t.Array(t.Any())),
});

/**
 * Create typed API routes based on discovered examples
 */
export async function createTypedApiRoutes() {
  const examples = await discoverExamples();
  
  // Build enum of all example IDs
  const exampleIds = examples.map(e => e.id) as [string, ...string[]];
  const ExampleIdEnum = t.UnionEnum(exampleIds, { 
    description: 'Available example widget IDs' 
  });

  let app = new Elysia({ prefix: '/api' })
    // List all examples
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
        summary: 'List all examples',
        description: 'Returns all available widget examples with their metadata and configuration schemas',
        tags: ['examples'],
      },
      response: {
        200: t.Array(ExampleInfoSchema),
      },
    });

  // Create individual render routes for each example with typed query params
  for (const example of examples) {
    const querySchema = buildQuerySchema(example.schema);
    
    app = app.get(`/render/${example.id}`, async ({ query }) => {
      try {
        // Parse config from query params if example has a strict factory
        // strictFactory validates required fields and throws if missing
        let element = example.element;
        if (example.strictFactory && example.zodSchema) {
          const config: Record<string, any> = {};
          for (const [key, value] of Object.entries(query)) {
            config[key] = value;
          }
          element = example.strictFactory(config);
        }

        const frames = await render(element);
        const frameData = frames.map((f) => ({
          width: f.width,
          height: f.height,
          data: f.data,
        }));

        // Encode to get payload size
        const imageBuffer =
          frames.length > 1
            ? await encodeGIF(frameData, example.delay)
            : await encodeWebP(frameData[0]);
        const payloadSizeBytes = imageBuffer.length;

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
      query: querySchema,
      detail: {
        summary: `Render: ${example.displayName}`,
        description: example.schema 
          ? `Render the ${example.displayName} widget with configurable options`
          : `Render the ${example.displayName} widget`,
        tags: ['render', example.id],
      },
      response: {
        200: RenderResponseSchema,
        500: ErrorResponseSchema,
      },
    });

    // Create push route for each example
    app = app.post(`/push/${example.id}`, async ({ query }) => {
      if (!TIDBYT_API_TOKEN || !TIDBYT_DEVICE_ID) {
        return new Response(JSON.stringify({ error: 'Tidbyt not configured' }), {
          status: 400,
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
          element = example.strictFactory(config);
        }

        const frames = await render(element);
        const frameData = frames.map((f) => ({
          width: f.width,
          height: f.height,
          data: f.data,
        }));

        // Encode to image
        const imageBuffer =
          frames.length > 1
            ? await encodeGIF(frameData, example.delay)
            : await encodeWebP(frameData[0]);

        // Push to Tidbyt API
        const response = await fetch(
          `https://api.tidbyt.com/v0/devices/${TIDBYT_DEVICE_ID}/push`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${TIDBYT_API_TOKEN}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              image: imageBuffer.toString('base64'),
              installationId: example.id,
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
      query: querySchema,
      detail: {
        summary: `Push: ${example.displayName}`,
        description: `Render and push the ${example.displayName} widget to your Tidbyt device`,
        tags: ['tidbyt', example.id],
      },
      response: {
        200: PushResponseSchema,
        400: ErrorResponseSchema,
        500: ErrorResponseSchema,
      },
    });
  }

  // Add a generic render endpoint that accepts any example ID (for backwards compat)
  app = app.get('/render/:id', async ({ params, query }): Promise<any> => {
    const example = examples.find(e => e.id === params.id);
    
    if (!example) {
      return new Response(JSON.stringify({ error: 'Example not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      // Use strictFactory for API calls - validates required fields
      let element = example.element;
      if (example.strictFactory && example.zodSchema) {
        const config: Record<string, any> = {};
        for (const [key, value] of Object.entries(query)) {
          config[key] = value;
        }
        element = example.strictFactory(config);
      }

      const frames = await render(element);
      const frameData = frames.map((f) => ({
        width: f.width,
        height: f.height,
        data: f.data,
      }));

      const imageBuffer =
        frames.length > 1
          ? await encodeGIF(frameData, example.delay)
          : await encodeWebP(frameData[0]);

      const frameDataBase64 = frames.map((frame) => ({
        width: frame.width,
        height: frame.height,
        data: Buffer.from(frame.data).toString('base64'),
      }));

      return {
        frames: frameDataBase64,
        delay: example.delay,
        payloadSizeBytes: imageBuffer.length,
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
    params: t.Object({
      id: ExampleIdEnum,
    }),
    detail: {
      summary: 'Render by ID',
      description: 'Render any example widget by its ID. Use the specific /render/{exampleId} endpoints for typed query parameters.',
      tags: ['render'],
    },
    response: {
      200: RenderResponseSchema,
      404: ErrorResponseSchema,
      500: ErrorResponseSchema,
    },
  });

  return app;
}
