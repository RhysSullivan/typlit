import { Root, Box, Row, Column, Text, Animation } from '../src';

export const delay = 500;

export default function BlinkingClock() {
  const now = new Date();
  const hours = (now.getHours() % 12 || 12).toString();
  const minutes = now.getMinutes().toString().padStart(2, '0');
  
  return (
    <Root delay={delay}>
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
