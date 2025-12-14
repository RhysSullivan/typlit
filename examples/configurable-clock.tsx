import { Root, Box, Column, Row, Text, Animation, schema, text, toggle, dropdown, color, z } from '../src';
import type { ColorString } from '../src';

/**
 * Example app demonstrating the schema/config system.
 * 
 * The schema is exported and picked up by the frontend to generate
 * a configuration UI. The config values are passed to the component
 * as typed props.
 */

export const clockSchema = schema({
  title: text({ 
    name: 'Title', 
    desc: 'Text to display above the clock',
    default: 'TIME' 
  }),
  showSeconds: toggle({ 
    name: 'Show Seconds', 
    desc: 'Display seconds in the clock',
    default: false 
  }),
  format: dropdown({
    name: 'Format',
    desc: 'Time format',
    options: [
      { display: '12 Hour', value: '12h' },
      { display: '24 Hour', value: '24h' },
    ] as const,
    default: '12h',
  }),
  textColor: color({ 
    name: 'Text Color', 
    default: '#FFFFFF',
    palette: ['#FFFFFF', '#00FFFF', '#FF8800', '#00FF00'],
  }),
  backgroundColor: color({ 
    name: 'Background', 
    default: '#000033',
    palette: ['#000033', '#330000', '#003300', '#000000'],
  }),
});

// Infer the config type from the schema
export type ClockConfig = z.infer<typeof clockSchema>;

export interface ConfigurableClockProps {
  config: ClockConfig;
}

export function ConfigurableClock({ config }: ConfigurableClockProps) {
  const now = new Date();
  
  let hours: number;
  if (config.format === '12h') {
    hours = now.getHours() % 12 || 12;
  } else {
    hours = now.getHours();
  }
  
  const hoursStr = hours.toString().padStart(2, '0');
  const minutes = now.getMinutes().toString().padStart(2, '0');
  const seconds = now.getSeconds().toString().padStart(2, '0');
  
  // Cast to ColorString since schema returns string but we validate hex format
  const textColor = config.textColor as ColorString;
  const bgColor = config.backgroundColor as ColorString;
  
  return (
    <Root delay={config.showSeconds ? 1000 : 500}>
      <Box color={bgColor}>
        <Column mainAlign="center" crossAlign="center" expanded>
          <Text content={config.title} color={textColor} font="tom-thumb" />
          <Row crossAlign="center">
            <Text content={hoursStr} color={textColor} />
            <Animation>
              <Text content=":" color={textColor} />
              <Text content=":" color={bgColor} />
            </Animation>
            <Text content={minutes} color={textColor} />
            {config.showSeconds && (
              <>
                <Text content=":" color={textColor} />
                <Text content={seconds} color={textColor} font="tom-thumb" />
              </>
            )}
          </Row>
        </Column>
      </Box>
    </Root>
  );
}

// Demo with default config values
export function ConfigurableClockDemo() {
  // Parse with defaults applied
  const config = clockSchema.parse({});
  return <ConfigurableClock config={config} />;
}

// Demo showing custom config
export function ConfigurableClockCustom() {
  const config = clockSchema.parse({
    title: 'NYC',
    showSeconds: true,
    format: '24h',
    textColor: '#00FFFF',
    backgroundColor: '#003333',
  });
  return <ConfigurableClock config={config} />;
}
