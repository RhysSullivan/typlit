import { describe, expect, test } from 'bun:test';
import { schema, text, toggle, dropdown, color, extractSchemaMetadata, z } from './schema';

describe('Schema System', () => {
  test('text field creates string schema with default', () => {
    const s = schema({
      message: text({ name: 'Message', default: 'Hello' }),
    });
    
    const result = s.parse({});
    expect(result.message).toBe('Hello');
  });
  
  test('toggle field creates boolean schema with default', () => {
    const s = schema({
      enabled: toggle({ name: 'Enabled', default: true }),
    });
    
    const result = s.parse({});
    expect(result.enabled).toBe(true);
  });
  
  test('dropdown field creates enum schema', () => {
    const s = schema({
      speed: dropdown({
        name: 'Speed',
        options: [
          { display: 'Slow', value: 'slow' },
          { display: 'Fast', value: 'fast' },
        ] as const,
        default: 'fast',
      }),
    });
    
    const result = s.parse({});
    expect(result.speed).toBe('fast');
    
    // Should accept valid values
    const custom = s.parse({ speed: 'slow' });
    expect(custom.speed).toBe('slow');
  });
  
  test('color field validates hex format', () => {
    const s = schema({
      textColor: color({ name: 'Color', default: '#FF0000' }),
    });
    
    const result = s.parse({});
    expect(result.textColor).toBe('#FF0000');
    
    // Should accept valid hex
    const custom = s.parse({ textColor: '#00FF00' });
    expect(custom.textColor).toBe('#00FF00');
  });
  
  test('complex schema with multiple fields', () => {
    const s = schema({
      title: text({ name: 'Title', default: 'Clock' }),
      showSeconds: toggle({ name: 'Show Seconds', default: false }),
      format: dropdown({
        name: 'Format',
        options: [
          { display: '12 Hour', value: '12h' },
          { display: '24 Hour', value: '24h' },
        ] as const,
        default: '12h',
      }),
      textColor: color({ name: 'Text Color', default: '#FFFFFF' }),
    });
    
    // Parse with all defaults
    const defaults = s.parse({});
    expect(defaults.title).toBe('Clock');
    expect(defaults.showSeconds).toBe(false);
    expect(defaults.format).toBe('12h');
    expect(defaults.textColor).toBe('#FFFFFF');
    
    // Parse with custom values
    const custom = s.parse({
      title: 'NYC Time',
      showSeconds: true,
      format: '24h',
      textColor: '#00FFFF',
    });
    expect(custom.title).toBe('NYC Time');
    expect(custom.showSeconds).toBe(true);
    expect(custom.format).toBe('24h');
    expect(custom.textColor).toBe('#00FFFF');
  });
  
  test('extractSchemaMetadata returns field definitions', () => {
    const s = schema({
      title: text({ name: 'Title', desc: 'The title', default: 'Hello' }),
      enabled: toggle({ name: 'Enabled', default: true }),
      speed: dropdown({
        name: 'Speed',
        options: [
          { display: 'Slow', value: 'slow' },
          { display: 'Fast', value: 'fast' },
        ] as const,
        default: 'fast',
      }),
    });
    
    const fields = extractSchemaMetadata(s);
    
    expect(fields.length).toBe(3);
    
    const titleField = fields.find(f => f.id === 'title');
    expect(titleField?.type).toBe('text');
    expect(titleField?.name).toBe('Title');
    expect(titleField?.desc).toBe('The title');
    
    const enabledField = fields.find(f => f.id === 'enabled');
    expect(enabledField?.type).toBe('toggle');
    expect(enabledField?.name).toBe('Enabled');
    
    const speedField = fields.find(f => f.id === 'speed');
    expect(speedField?.type).toBe('dropdown');
    expect(speedField?.options?.length).toBe(2);
  });
  
  test('type inference works correctly', () => {
    const s = schema({
      name: text({ name: 'Name', default: 'World' }),
      count: toggle({ name: 'Count', default: false }),
    });
    
    type Config = z.infer<typeof s>;
    
    // This should compile - proving type inference works
    const config: Config = { name: 'Test', count: true };
    expect(config.name).toBe('Test');
    expect(config.count).toBe(true);
  });
});
