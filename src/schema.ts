import { z } from 'zod';

/**
 * Schema field types for Typlit app configuration.
 * These map to Tidbyt's configuration UI elements.
 */

// Text input field
export const text = (opts: { name: string; desc?: string; icon?: string; default?: string }) =>
  z.string().default(opts.default ?? '').describe(JSON.stringify({ type: 'text', ...opts }));

// Toggle (boolean) field
export const toggle = (opts: { name: string; desc?: string; icon?: string; default?: boolean }) =>
  z.boolean().default(opts.default ?? false).describe(JSON.stringify({ type: 'toggle', ...opts }));

// Dropdown selection field
export const dropdown = <T extends string>(opts: {
  name: string;
  desc?: string;
  icon?: string;
  options: readonly { display: string; value: T }[];
  default: T;
}) => {
  const values = opts.options.map(o => o.value) as [T, ...T[]];
  return z.enum(values).default(opts.default).describe(JSON.stringify({ type: 'dropdown', ...opts }));
};

// Color picker field
export const color = (opts: {
  name: string;
  desc?: string;
  icon?: string;
  default?: string;
  palette?: string[];
}) =>
  z.string().regex(/^#[0-9A-Fa-f]{6}$/).default(opts.default ?? '#FFFFFF').describe(JSON.stringify({ type: 'color', ...opts }));

// DateTime picker field
export const datetime = (opts: { name: string; desc?: string; icon?: string }) =>
  z.string().datetime().optional().describe(JSON.stringify({ type: 'datetime', ...opts }));

// Location picker field - returns structured location data
export const location = (opts: { name: string; desc?: string; icon?: string }) =>
  z.object({
    lat: z.string(),
    lng: z.string(),
    description: z.string(),
    locality: z.string(),
    timezone: z.string(),
  }).optional().describe(JSON.stringify({ type: 'location', ...opts }));

// Photo select field - returns base64 encoded PNG
export const photo = (opts: { name: string; desc?: string; icon?: string }) =>
  z.string().optional().describe(JSON.stringify({ type: 'photo', ...opts }));

// Duration picker field - for time-based values like hold durations
// Returns strings like "2s", "500ms"
export const duration = (opts: {
  name: string;
  desc?: string;
  icon?: string;
  /** Default duration (e.g., "2s", "500ms") */
  default?: string;
  /** Minimum duration (e.g., "100ms") */
  min?: string;
  /** Maximum duration (e.g., "10s") */
  max?: string;
  /** Step size for slider (e.g., "100ms") */
  step?: string;
}) =>
  z.string()
    .regex(/^\d+(\.\d+)?(s|ms)$/, 'Duration must be in format like "2s" or "500ms"')
    .default(opts.default ?? '1s')
    .describe(JSON.stringify({ type: 'duration', ...opts }));

/**
 * Define a schema for your Typlit app.
 * 
 * @example
 * ```tsx
 * import { schema, text, toggle, dropdown, color } from 'typlit';
 * 
 * export const configSchema = schema({
 *   message: text({ name: 'Message', default: 'Hello!' }),
 *   speed: dropdown({
 *     name: 'Speed',
 *     options: [
 *       { display: 'Slow', value: 'slow' },
 *       { display: 'Fast', value: 'fast' },
 *     ] as const,
 *     default: 'fast',
 *   }),
 *   showSeconds: toggle({ name: 'Show Seconds', default: true }),
 *   textColor: color({ name: 'Text Color', default: '#FFFFFF' }),
 * });
 * 
 * // Type-safe config inference
 * type Config = z.infer<typeof configSchema>;
 * 
 * export function MyApp({ config }: { config: Config }) {
 *   return <Root>...</Root>;
 * }
 * ```
 */
export function schema<T extends Record<string, z.ZodTypeAny>>(fields: T): z.ZodObject<T> {
  return z.object(fields);
}

/**
 * Extract schema metadata for frontend display.
 * Returns an array of field definitions suitable for rendering a config UI.
 */
export function extractSchemaMetadata(zodSchema: z.ZodObject<any>): SchemaField[] {
  const fields: SchemaField[] = [];
  const shape = zodSchema.shape;
  
  for (const [id, field] of Object.entries(shape)) {
    const zodField = field as z.ZodTypeAny;
    const description = zodField.description;
    
    if (description) {
      try {
        const meta = JSON.parse(description);
        fields.push({
          id,
          ...meta,
          default: getDefaultValue(zodField),
        });
      } catch {
        // Skip fields without valid metadata
      }
    }
  }
  
  return fields;
}

function getDefaultValue(field: z.ZodTypeAny): any {
  // In Zod v4, we need to check the _zod property for default values
  const def = (field as any)._zod;
  if (def?.def?.defaultValue !== undefined) {
    const defaultVal = def.def.defaultValue;
    return typeof defaultVal === 'function' ? defaultVal() : defaultVal;
  }
  return undefined;
}

/**
 * Schema field definition for frontend rendering
 */
export interface SchemaField {
  id: string;
  type: 'text' | 'toggle' | 'dropdown' | 'color' | 'datetime' | 'location' | 'photo' | 'duration';
  name: string;
  desc?: string;
  icon?: string;
  default?: any;
  options?: { display: string; value: string }[];
  palette?: string[];
  /** For duration fields: minimum value */
  min?: string;
  /** For duration fields: maximum value */
  max?: string;
  /** For duration fields: step size */
  step?: string;
}

// Re-export z for convenience
export { z };
