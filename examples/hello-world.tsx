import { Root, Box, Column, Text } from '../src';

export default function HelloWorld() {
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
