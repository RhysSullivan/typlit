import { Root, Box, Row, Column, Text, Animation, Marquee, Stack } from '../src';

export function HelloWorld() {
  return (
    <Root delay={500}>
      <Box color="#111">
        <Column mainAlign="center" crossAlign="center" expanded>
          <Text content="Hello" color="#0ff" />
          <Text content="World!" color="#f80" />
        </Column>
      </Box>
    </Root>
  );
}

export function BlinkingClock() {
  const now = new Date();
  const hours = (now.getHours() % 12 || 12).toString();
  const minutes = now.getMinutes().toString().padStart(2, '0');
  
  return (
    <Root delay={500}>
      <Box color="#000">
        <Column mainAlign="center" crossAlign="center" expanded>
          <Row>
            <Text content={hours} color="#fff" />
            <Animation>
              <Text content=":" color="#fff" />
              <Text content=":" color="#000" />
            </Animation>
            <Text content={minutes} color="#fff" />
          </Row>
        </Column>
      </Box>
    </Root>
  );
}

export function ColorBoxes() {
  return (
    <Root>
      <Row expanded mainAlign="space_evenly" crossAlign="center">
        <Box width={12} height={12} color="#f00" />
        <Box width={12} height={12} color="#0f0" />
        <Box width={12} height={12} color="#00f" />
        <Box width={12} height={12} color="#ff0" />
      </Row>
    </Root>
  );
}

export function ScrollingText() {
  return (
    <Root delay={50}>
      <Box color="#111">
        <Marquee width={64} offsetStart={64} offsetEnd={32}>
          <Text content="This is a long scrolling message that won't fit!" color="#0ff" />
        </Marquee>
      </Box>
    </Root>
  );
}

// Example showing vertical scrolling
export function VerticalScroll() {
  return (
    <Root delay={50}>
      <Box color="#000">
        <Marquee height={32} scrollDirection="vertical" offsetStart={32} offsetEnd={0}>
          <Column>
            <Text content="Line 1" color="#f00" />
            <Text content="Line 2" color="#0f0" />
            <Text content="Line 3" color="#00f" />
            <Text content="Line 4" color="#ff0" />
            <Text content="Line 5" color="#f0f" />
            <Text content="Line 6" color="#0ff" />
          </Column>
        </Marquee>
      </Box>
    </Root>
  );
}

// Example showing stack layering
export function StackedLayers() {
  return (
    <Root>
      <Stack>
        <Box color="#300" width={64} height={32} />
        <Row mainAlign="center" crossAlign="center" expanded>
          <Box color="#060" width={40} height={20} />
        </Row>
        <Row mainAlign="center" crossAlign="center" expanded>
          <Text content="TYPLIT" color="#fff" />
        </Row>
      </Stack>
    </Root>
  );
}

// Example showing async data (simulated)
export async function AsyncWeather() {
  // Simulate fetching weather data
  await new Promise(resolve => setTimeout(resolve, 100));
  
  const temp = Math.floor(Math.random() * 30) + 50; // 50-80°F
  const conditions = ['Sunny', 'Cloudy', 'Rainy'][Math.floor(Math.random() * 3)];
  
  return (
    <Root>
      <Box color="#003">
        <Column mainAlign="center" crossAlign="center" expanded>
          <Text content={`${temp}°F`} color="#ff0" />
          <Text content={conditions} color="#aaa" font="tom-thumb" />
        </Column>
      </Box>
    </Root>
  );
}

// Example using the tiny tom-thumb font
export function TinyText() {
  return (
    <Root>
      <Box color="#000">
        <Column mainAlign="space_evenly" crossAlign="center" expanded>
          <Text content="TINY FONT" color="#f80" font="tom-thumb" />
          <Text content="More text fits" color="#0f8" font="tom-thumb" />
          <Text content="on the display!" color="#08f" font="tom-thumb" />
        </Column>
      </Box>
    </Root>
  );
}
