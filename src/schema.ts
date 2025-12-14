import { z } from 'zod';

/**
 * Schema field types for Typlit app configuration.
 * These map to Tidbyt's configuration UI elements.
 */

// Text input field
export const text = (opts: { name: string; desc?: string; icon?: string; default?: string }) =>
  z.string().describe(JSON.stringify({ type: 'text', ...opts }));

// Toggle (boolean) field
export const toggle = (opts: { name: string; desc?: string; icon?: string; default?: boolean }) =>
  z.boolean().describe(JSON.stringify({ type: 'toggle', ...opts }));

// Dropdown selection field
export const dropdown = <T extends string>(opts: {
  name: string;
  desc?: string;
  icon?: string;
  options: readonly { display: string; value: T }[];
  default?: T;
}) => {
  const values = opts.options.map(o => o.value) as [T, ...T[]];
  return z.enum(values).describe(JSON.stringify({ type: 'dropdown', ...opts }));
};

// Color picker field
export const color = (opts: {
  name: string;
  desc?: string;
  icon?: string;
  default?: string;
  palette?: string[];
}) =>
  z.string().regex(/^#[0-9A-Fa-f]{6}$/).describe(JSON.stringify({ type: 'color', ...opts }));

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
 * Default values come from the field options, not from Zod schema defaults.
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
        // A field is required if it has no default value
        const required = meta.default === undefined;
        fields.push({
          id,
          ...meta,
          required,
        });
      } catch {
        // Skip fields without valid metadata
      }
    }
  }
  
  return fields;
}

/**
 * Get default values from schema metadata as a config object.
 * Use this to populate initial config before parsing.
 */
export function getSchemaDefaults(zodSchema: z.ZodObject<any>): Record<string, any> {
  const fields = extractSchemaMetadata(zodSchema);
  const defaults: Record<string, any> = {};
  
  for (const field of fields) {
    if (field.default !== undefined) {
      defaults[field.id] = field.default;
    }
  }
  
  return defaults;
}

/**
 * Apply default values to a config object.
 * Fills in missing fields with their defaults from schema metadata.
 */
export function applySchemaDefaults(
  zodSchema: z.ZodObject<any>,
  config: Record<string, any>
): Record<string, any> {
  const defaults = getSchemaDefaults(zodSchema);
  return { ...defaults, ...config };
}

/**
 * Validate that all required fields (those without defaults) are provided.
 * Throws an error listing missing required fields.
 */
export function validateRequiredFields(
  zodSchema: z.ZodObject<any>,
  config: Record<string, any>
): void {
  const fields = extractSchemaMetadata(zodSchema);
  const missingFields: string[] = [];
  
  for (const field of fields) {
    if (field.required && (config[field.id] === undefined || config[field.id] === '')) {
      missingFields.push(field.id);
    }
  }
  
  if (missingFields.length > 0) {
    throw new Error(`Missing required fields: ${missingFields.join(', ')}`);
  }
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
  /** Whether this field is required (has no default value) */
  required: boolean;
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
