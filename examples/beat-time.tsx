/**
 * Beat Time - Typlit port of the official Tidbyt app
 * 
 * Original: https://github.com/tidbyt/community/blob/main/apps/beattime/beat_time.star
 * 
 * Displays Swatch Internet Time (@beats), a decimal time system
 * where the day is divided into 1000 .beats
 */
import { Root, Box, Text, Animation } from '../src';
import type { JSXElement } from '../src/jsx-runtime';

interface BeatTimeProps {
  showCentibeats?: boolean;
}

/**
 * Convert a Date to Swatch Internet Time beats
 * BMT (Biel Mean Time) is UTC+1
 */
function timeInBeats(date: Date): { integral: string; fractional: string } {
  // Get time in UTC, then add 1 hour for BMT
  const utcHours = date.getUTCHours();
  const utcMinutes = date.getUTCMinutes();
  const utcSeconds = date.getUTCSeconds();
  const utcMilliseconds = date.getUTCMilliseconds();
  
  // BMT = UTC+1
  const bmtHours = (utcHours + 1) % 24;
  
  // Calculate total milliseconds in the BMT day
  const timeInMs = utcMilliseconds + 
    (utcSeconds * 1000) + 
    (utcMinutes * 60 * 1000) + 
    (bmtHours * 3600 * 1000);
  
  // 1 beat = 86.4 seconds = 86400 ms
  // 1000 beats = 1 day = 86400000 ms
  const beats = timeInMs / 86400;
  
  // Split into integral and fractional parts
  const integral = Math.floor(beats);
  const fractional = Math.floor((beats - integral) * 100);
  
  // Format integral to be zero-padded to three digits
  const integralStr = integral.toString().padStart(3, '0');
  
  // Format fractional to be two digits
  const fractionalStr = fractional.toString().padStart(2, '0');
  
  return { integral: integralStr, fractional: fractionalStr };
}

/**
 * Generate a single frame with the beat time
 */
function BeatFrame({ beatsIntegral, beatsFractional, showCentibeats }: {
  beatsIntegral: string;
  beatsFractional: string;
  showCentibeats: boolean;
}) {
  const content = showCentibeats 
    ? `@${beatsIntegral}.${beatsFractional}`
    : `@${beatsIntegral}`;
  
  return <Text content={content} font="6x13" />;
}

/**
 * Beat Time component - displays Swatch Internet Time
 */
export function BeatTime({ showCentibeats = true }: BeatTimeProps = {}) {
  const now = new Date();
  const frames: JSXElement[] = [];
  
  // Generate 30 frames, each 1 centibeat (0.864 seconds) apart
  for (let i = 0; i < 30; i++) {
    // Add i centibeats worth of milliseconds
    const frameTime = new Date(now.getTime() + (i * 864));
    const { integral, fractional } = timeInBeats(frameTime);
    
    frames.push(
      <BeatFrame 
        beatsIntegral={integral} 
        beatsFractional={fractional} 
        showCentibeats={showCentibeats} 
      />
    );
  }
  
  return (
    <Root delay={864}>
      <Box>
        <Animation>
          {frames}
        </Animation>
      </Box>
    </Root>
  );
}

/**
 * Demo version for testing
 */
export function BeatTimeDemo() {
  return <BeatTime showCentibeats={true} />;
}
