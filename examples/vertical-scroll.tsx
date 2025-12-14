import { Root, Box, Column, Text, Marquee } from '../src';

export const delay = 50;

export default function VerticalScroll() {
  return (
    <Root delay={delay}>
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
