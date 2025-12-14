import { describe, expect, test } from 'bun:test';
import { schema, text, toggle, dropdown, color, extractSchemaMetadata, getSchemaDefaults, applySchemaDefaults, validateRequiredFields, z } from './schema';

describe('Schema System', () => {
  test('text field creates string schema', () => {
    const s = schema({
      message: text({ name: 'Message', default: 'Hello' }),
    });
    
    // Schema requires the value - defaults are for UI only
    const result = s.parse({ message: 'World' });
    expect(result.message).toBe('World');
  });
  
  test('toggle field creates boolean schema', () => {
    const s = schema({
      enabled: toggle({ name: 'Enabled', default: true }),
    });
    
    // Schema requires the value - defaults are for UI only
    const result = s.parse({ enabled: false });
    expect(result.enabled).toBe(false);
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
    
    // Should accept valid values
    const result = s.parse({ speed: 'slow' });
    expect(result.speed).toBe('slow');
    
    const fast = s.parse({ speed: 'fast' });
    expect(fast.speed).toBe('fast');
  });
  
  test('color field validates hex format', () => {
    const s = schema({
      textColor: color({ name: 'Color', default: '#FF0000' }),
    });
    
    // Should accept valid hex
    const result = s.parse({ textColor: '#00FF00' });
    expect(result.textColor).toBe('#00FF00');
    
    // Should reject invalid hex
    expect(() => s.parse({ textColor: 'red' })).toThrow();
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
  
  test('extractSchemaMetadata returns field definitions with defaults', () => {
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
    expect(titleField?.default).toBe('Hello');
    
    const enabledField = fields.find(f => f.id === 'enabled');
    expect(enabledField?.type).toBe('toggle');
    expect(enabledField?.name).toBe('Enabled');
    expect(enabledField?.default).toBe(true);
    
    const speedField = fields.find(f => f.id === 'speed');
    expect(speedField?.type).toBe('dropdown');
    expect(speedField?.options?.length).toBe(2);
    expect(speedField?.default).toBe('fast');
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
  
  test('getSchemaDefaults extracts default values', () => {
    const s = schema({
      title: text({ name: 'Title', default: 'Hello' }),
      enabled: toggle({ name: 'Enabled', default: true }),
      speed: dropdown({
        name: 'Speed',
        options: [
          { display: 'Slow', value: 'slow' },
          { display: 'Fast', value: 'fast' },
        ] as const,
        default: 'fast',
      }),
      textColor: color({ name: 'Color', default: '#FF0000' }),
    });
    
    const defaults = getSchemaDefaults(s);
    
    expect(defaults.title).toBe('Hello');
    expect(defaults.enabled).toBe(true);
    expect(defaults.speed).toBe('fast');
    expect(defaults.textColor).toBe('#FF0000');
  });
  
  test('applySchemaDefaults merges user config with defaults', () => {
    const s = schema({
      title: text({ name: 'Title', default: 'Hello' }),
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
    
    // User only provides title, defaults fill in the rest
    const config = applySchemaDefaults(s, { title: 'Custom Title' });
    
    expect(config.title).toBe('Custom Title');
    expect(config.enabled).toBe(true);
    expect(config.speed).toBe('fast');
  });
  
  test('applySchemaDefaults allows parsing with partial config', () => {
    const s = schema({
      title: text({ name: 'Title', default: 'Hello' }),
      enabled: toggle({ name: 'Enabled', default: true }),
    });
    
    // Without defaults, this would fail
    const configWithDefaults = applySchemaDefaults(s, {});
    const result = s.parse(configWithDefaults);
    
    expect(result.title).toBe('Hello');
    expect(result.enabled).toBe(true);
  });
  
  test('extractSchemaMetadata marks fields with defaults as not required', () => {
    const s = schema({
      titleWithDefault: text({ name: 'Title', default: 'Hello' }),
      titleRequired: text({ name: 'Required Title' }),
    });
    
    const fields = extractSchemaMetadata(s);
    
    const withDefault = fields.find(f => f.id === 'titleWithDefault');
    expect(withDefault?.required).toBe(false);
    expect(withDefault?.default).toBe('Hello');
    
    const required = fields.find(f => f.id === 'titleRequired');
    expect(required?.required).toBe(true);
    expect(required?.default).toBeUndefined();
  });
  
  test('validateRequiredFields throws for missing required fields', () => {
    const s = schema({
      requiredField: text({ name: 'Required' }),
      optionalField: text({ name: 'Optional', default: 'default value' }),
    });
    
    // Should throw when required field is missing
    expect(() => validateRequiredFields(s, {})).toThrow('Missing required fields: requiredField');
    expect(() => validateRequiredFields(s, { optionalField: 'test' })).toThrow('Missing required fields: requiredField');
    
    // Should not throw when required field is provided
    expect(() => validateRequiredFields(s, { requiredField: 'value' })).not.toThrow();
    
    // Should not throw when both are provided
    expect(() => validateRequiredFields(s, { requiredField: 'value', optionalField: 'other' })).not.toThrow();
  });
  
  test('validateRequiredFields treats empty string as missing', () => {
    const s = schema({
      requiredField: text({ name: 'Required' }),
    });
    
    expect(() => validateRequiredFields(s, { requiredField: '' })).toThrow('Missing required fields: requiredField');
  });
  
  test('validateRequiredFields lists all missing fields', () => {
    const s = schema({
      field1: text({ name: 'Field 1' }),
      field2: text({ name: 'Field 2' }),
      field3: text({ name: 'Field 3', default: 'has default' }),
    });
    
    expect(() => validateRequiredFields(s, {})).toThrow('Missing required fields: field1, field2');
  });
});
