import { Root, Box, Text, Marquee } from '../src';

export const delay = 50;

export default function ScrollingText() {
  return (
    <Root delay={delay}>
      <Box color="#111">
        <Marquee width={64} offsetStart={64} offsetEnd={32}>
          <Text content="This is a long scrolling message that won't fit!" color="#0ff" />
        </Marquee>
      </Box>
    </Root>
  );
}
