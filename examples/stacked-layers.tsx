import { Root, Box, Row, Text, Stack } from '../src';

export default function StackedLayers() {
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
