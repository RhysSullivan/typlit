import { Root, Box, Row } from '../src';

export default function ColorBoxes() {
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
