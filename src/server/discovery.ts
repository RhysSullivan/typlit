/**
 * Example discovery and management
 * Scans examples/ directory for .tsx files and extracts metadata
 */
import { join } from 'path';
import { extractSchemaMetadata, applySchemaDefaults, validateRequiredFields, type SchemaField } from '../schema';
import type { z } from 'zod';

export interface ExampleMetadata {
  id: string;
  displayName: string;
  filename: string;
  delay: number;
  schema: SchemaField[] | null;
  hasFactory: boolean;
}

export interface DiscoveredExample extends ExampleMetadata {
  element: any;
  /** Factory that applies default values - use for viewer/preview */
  factory?: (config: Record<string, any>) => any;
  /** Factory that requires all non-optional fields - use for API calls */
  strictFactory?: (config: Record<string, any>) => any;
  zodSchema?: z.ZodObject<any>;
}

// Cache of discovered examples
let cachedExamples: DiscoveredExample[] | null = null;
let cacheTimestamp = 0;

/**
 * Convert filename to display name
 * my-clock.tsx -> My Clock
 */
export function filenameToDisplayName(filename: string): string {
  return filename
    .replace(/\.tsx?$/, '')
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Slugify a display name to create an installation ID
 * Tidbyt installation IDs must be alphanumeric (a-z, A-Z, 0-9)
 */
export function slugify(displayName: string): string {
  return displayName.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

/**
 * Discover all examples in the examples/ directory
 */
export async function discoverExamples(force = false): Promise<DiscoveredExample[]> {
  // Return cache if valid and not forced
  if (cachedExamples && !force) {
    return cachedExamples;
  }

  const examples: DiscoveredExample[] = [];
  const examplesDir = join(import.meta.dir, '../..', 'examples');

  // Use Bun's glob to find all .tsx files
  const glob = new Bun.Glob('*.tsx');
  const files = await Array.fromAsync(glob.scan({ cwd: examplesDir }));

  for (const filename of files.sort()) {
    try {
      const filePath = join(examplesDir, filename);

      // Add cache-busting query param for ESM hot reload
      // ESM imports are cached separately from require.cache
      const cacheBuster = `?t=${Date.now()}`;
      const module = await import(filePath + cacheBuster);

      // Extract metadata from module exports
      const defaultExport = module.default;
      const delay = module.delay ?? 50;
      const displayName = module.displayName ?? filenameToDisplayName(filename);

      // Check for schema export (can be named 'schema', '*Schema', or 'config')
      let zodSchema: z.ZodObject<any> | undefined;
      let schemaFields: SchemaField[] | null = null;

      // Look for schema exports
      for (const [key, value] of Object.entries(module)) {
        if (
          key === 'schema' ||
          key.endsWith('Schema') ||
          key === 'config'
        ) {
          // Check if it looks like a zod schema (has .shape property)
          if (value && typeof value === 'object' && 'shape' in value) {
            zodSchema = value as z.ZodObject<any>;
            schemaFields = extractSchemaMetadata(zodSchema);
            break;
          }
        }
      }

      // Look for factory function (a function that takes config and returns element)
      let factory: ((config: Record<string, any>) => any) | undefined;
      let strictFactory: ((config: Record<string, any>) => any) | undefined;

      // Check for common factory patterns
      for (const [key, value] of Object.entries(module)) {
        if (
          typeof value === 'function' &&
          !key.endsWith('Demo') &&
          !key.startsWith('render') &&
          key !== 'default'
        ) {
          // If there's a schema and a function with matching name, use it as factory
          if (zodSchema && (key === displayName.replace(/\s/g, '') || key.includes('Configurable'))) {
            const componentFn = value as (props: { config: any }) => any;
            
            // Factory with defaults - for viewer/preview
            factory = (userConfig: Record<string, any>) => {
              // Apply defaults from schema metadata before parsing
              const configWithDefaults = applySchemaDefaults(zodSchema!, userConfig);
              const parsed = zodSchema!.parse(configWithDefaults);
              return componentFn({ config: parsed });
            };
            
            // Strict factory - for API calls, requires all non-optional fields
            strictFactory = (userConfig: Record<string, any>) => {
              // Validate required fields are present (throws if missing)
              validateRequiredFields(zodSchema!, userConfig);
              // Apply defaults only for optional fields that have defaults
              const configWithDefaults = applySchemaDefaults(zodSchema!, userConfig);
              const parsed = zodSchema!.parse(configWithDefaults);
              return componentFn({ config: parsed });
            };
            
            break;
          }
        }
      }

      // If no default export but there's a *Demo export, use that
      let element = defaultExport;
      if (!element) {
        for (const [key, value] of Object.entries(module)) {
          if (key.endsWith('Demo') && typeof value === 'function') {
            element = value;
            break;
          }
        }
      }

      // Create element instance if it's a function component
      if (typeof element === 'function') {
        try {
          element = element();
        } catch {
          // May need props, skip
          element = null;
        }
      }

      if (!element && !factory) {
        console.warn(`Skipping ${filename}: no default export or factory found`);
        continue;
      }

      const id = slugify(displayName);

      examples.push({
        id,
        displayName,
        filename,
        delay,
        schema: schemaFields,
        hasFactory: !!factory,
        element,
        factory,
        strictFactory,
        zodSchema,
      });
    } catch (error) {
      console.error(`Error loading example ${filename}:`, error);
    }
  }

  // Update cache
  cachedExamples = examples;
  cacheTimestamp = Date.now();

  console.log(`Discovered ${examples.length} examples`);
  return examples;
}

/**
 * Get example by ID
 */
export async function getExampleById(id: string): Promise<DiscoveredExample | undefined> {
  const examples = await discoverExamples();
  return examples.find((ex) => ex.id === id);
}

/**
 * Invalidate the cache (call on file changes)
 */
export function invalidateCache(): void {
  cachedExamples = null;
  cacheTimestamp = 0;
}

/**
 * Get cache age in milliseconds
 */
export function getCacheAge(): number {
  return cacheTimestamp ? Date.now() - cacheTimestamp : Infinity;
}
