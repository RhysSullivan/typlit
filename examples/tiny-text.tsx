import { Root, Box, Column, Text } from '../src';

export default function TinyText() {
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
