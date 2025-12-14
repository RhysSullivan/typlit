/**
 * PostHog Analytics - Daily Visitors (Past 7 Days)
 * 
 * Displays an area chart showing daily unique visitors from PostHog.
 * Designed for the 64x32 pixel Tidbyt display.
 */
import { Root, Column, Row, Text, Plot } from '../src';
import type { ColorString } from '../src';

interface PostHogAnalyticsProps {
  /** Daily visitor counts for past 7 days (oldest to newest) */
  visitors: number[];
  /** Optional title (default: "Visitors") */
  title?: string;
}

// Colors
const BLUE = "#4A9EFF" as ColorString;
const BLUE_FILL = "#0A2A4A" as ColorString;
const GRAY = "#666" as ColorString;
const WHITE = "#fff" as ColorString;

/**
 * Format a number compactly (e.g., 1.2k, 15k, 1.5M)
 */
function formatCompact(n: number): string {
  if (n >= 1000000) {
    return `${(n / 1000000).toFixed(1)}M`;
  }
  if (n >= 1000) {
    return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k`;
  }
  return n.toString();
}

/**
 * PostHog Analytics component showing daily visitors as an area chart
 */
export function PostHogAnalytics({ 
  visitors, 
  title = "VISITORS",
}: PostHogAnalyticsProps) {
  // Convert visitors array to [x, y] data points
  const data: [number, number][] = visitors.map((count, i) => [i, count]);
  
  // Calculate today's count
  const latest = visitors[visitors.length - 1] ?? 0;
  
  // Chart dimensions - maximize chart area
  const chartWidth = 64;
  const chartHeight = 24;
  
  // Y limits: add a bit of padding at top
  const maxY = Math.max(...visitors, 1) * 1.1;
  
  return (
    <Root>
      <Column expanded>
        {/* Header row */}
        <Row expanded mainAlign="space_between" crossAlign="center">
          <Text content={title} font="tom-thumb" color={GRAY} />
          <Text content={formatCompact(latest)} font="tom-thumb" color={WHITE} />
        </Row>
        {/* Area chart - takes most of the space */}
        <Plot
          data={data}
          width={chartWidth}
          height={chartHeight}
          color={BLUE}
          fill={true}
          fillColor={BLUE_FILL}
          xLim={[0, 6]}
          yLim={[0, maxY]}
        />
      </Column>
    </Root>
  );
}

/**
 * Demo with sample data showing a typical week's traffic pattern
 */
export function PostHogAnalyticsDemo() {
  // Sample data: typical week with weekend dip
  const sampleVisitors = [1247, 1389, 1456, 1521, 1298, 892, 1103];
  
  return <PostHogAnalytics visitors={sampleVisitors} />;
}

/**
 * Demo with larger numbers
 */
export function PostHogAnalyticsDemoLarge() {
  const sampleVisitors = [12470, 13890, 14560, 15210, 12980, 8920, 11030];
  
  return <PostHogAnalytics visitors={sampleVisitors} title="USERS" />;
}

/**
 * Demo with smaller numbers (indie project)
 */
export function PostHogAnalyticsDemoSmall() {
  const sampleVisitors = [45, 52, 38, 67, 72, 31, 58];
  
  return <PostHogAnalytics visitors={sampleVisitors} />;
}
