/**
 * Desk Notifications - Event displays for your desk Tidbyt
 * 
 * A collection of notification displays for:
 * - GitHub star events
 * - Answer Overflow new server additions
 * - Page helpful feedback
 * - Visitor dashboards
 */
import { Root, Box, Row, Column, Text, Marquee, Padding, Stack, Animation, Plot } from '../src';
import type { ColorString } from '../src';

// Colors
const GOLD = "#FFD700" as ColorString;
const GITHUB_GREEN = "#6cc644" as ColorString;
const DISCORD_BLURPLE = "#5865F2" as ColorString;
const GREEN = "#22c55e" as ColorString;
const EMERALD = "#10b981" as ColorString;
const WHITE = "#ffffff" as ColorString;
const GRAY = "#888888" as ColorString;
const DIM_GRAY = "#666666" as ColorString;
const BLUE = "#3b82f6" as ColorString;
const CYAN = "#06b6d4" as ColorString;
const ORANGE = "#f97316" as ColorString;

// ============================================================================
// GitHub Star Notification
// ============================================================================

interface GitHubStarProps {
  username: string;
  repo: string;
  totalStars?: number;
}

/**
 * GitHub Star Event - Someone starred your repo!
 * Shows the star with a subtle glow effect and the username
 */
export function GitHubStar({ username, repo, totalStars }: GitHubStarProps) {
  const repoDisplay = repo.length > 10 ? repo.slice(0, 9) + "…" : repo;
  
  return (
    <Root>
      <Column expanded mainAlign="space_evenly" crossAlign="center">
        {/* Star icon row with glow effect */}
        <Row mainAlign="center" crossAlign="center">
          <Text content="★" color={GOLD} font="6x13" />
          <Padding pad={[0, 0, 0, 2]}>
            <Text content="NEW STAR" color={WHITE} font="tom-thumb" />
          </Padding>
        </Row>
        
        {/* Username who starred */}
        <Row expanded mainAlign="center">
          {username.length > 12 ? (
            <Marquee width={64}>
              <Text content={username} color={GITHUB_GREEN} font="tom-thumb" />
            </Marquee>
          ) : (
            <Text content={username} color={GITHUB_GREEN} font="tom-thumb" />
          )}
        </Row>
        
        {/* Repo and count */}
        <Row expanded mainAlign="center" crossAlign="center">
          <Text content={repoDisplay} color={DIM_GRAY} font="tom-thumb" />
          {totalStars !== undefined && (
            <Padding pad={[0, 0, 0, 2]}>
              <Text content={`(${formatCompact(totalStars)})`} color={GRAY} font="tom-thumb" />
            </Padding>
          )}
        </Row>
      </Column>
    </Root>
  );
}

// ============================================================================
// Answer Overflow - New Server Added
// ============================================================================

interface NewServerProps {
  serverName: string;
  memberCount?: number;
}

/**
 * Answer Overflow New Server - Someone added their server!
 * Discord-themed celebration
 */
export function AnswerOverflowNewServer({ serverName, memberCount }: NewServerProps) {
  return (
    <Root>
      <Column expanded mainAlign="space_evenly" crossAlign="center">
        {/* Header with icon */}
        <Row mainAlign="center" crossAlign="center">
          <Text content="+" color={GREEN} font="6x13" />
          <Padding pad={[0, 0, 0, 1]}>
            <Text content="SERVER" color={DISCORD_BLURPLE} font="tom-thumb" />
          </Padding>
        </Row>
        
        {/* Server name - marquee if long */}
        <Row expanded mainAlign="center">
          {serverName.length > 12 ? (
            <Marquee width={60}>
              <Text content={serverName} color={WHITE} font="CG-pixel-4x5-mono" />
            </Marquee>
          ) : (
            <Text content={serverName} color={WHITE} font="CG-pixel-4x5-mono" />
          )}
        </Row>
        
        {/* Member count if provided */}
        {memberCount !== undefined ? (
          <Row mainAlign="center" crossAlign="center">
            <Text content={formatCompact(memberCount)} color={EMERALD} font="tom-thumb" />
            <Padding pad={[0, 0, 0, 2]}>
              <Text content="members" color={DIM_GRAY} font="tom-thumb" />
            </Padding>
          </Row>
        ) : (
          <Text content="Answer Overflow" color={DIM_GRAY} font="tom-thumb" />
        )}
      </Column>
    </Root>
  );
}

// ============================================================================
// Page Helpful Feedback
// ============================================================================

interface PageHelpfulProps {
  pageName: string;
  helpfulCount?: number;
}

/**
 * Page Helpful - Someone found your content helpful!
 * Shows thumbs up with page name
 */
export function PageHelpful({ pageName, helpfulCount }: PageHelpfulProps) {
  // Truncate page name for display
  const displayName = pageName.length > 18 ? pageName.slice(0, 16) + "…" : pageName;
  
  return (
    <Root>
      <Column expanded mainAlign="space_evenly" crossAlign="center">
        {/* Header */}
        <Row mainAlign="center" crossAlign="center">
          <Text content="👍" font="tom-thumb" />
          <Padding pad={[0, 0, 0, 1]}>
            <Text content="HELPFUL" color={GREEN} font="tom-thumb" />
          </Padding>
        </Row>
        
        {/* Page name */}
        <Row expanded mainAlign="center">
          {displayName.length > 12 ? (
            <Marquee width={60}>
              <Text content={displayName} color={WHITE} font="tom-thumb" />
            </Marquee>
          ) : (
            <Text content={displayName} color={WHITE} font="tom-thumb" />
          )}
        </Row>
        
        {/* Count */}
        {helpfulCount !== undefined && (
          <Row mainAlign="center">
            <Text content={formatCompact(helpfulCount)} color={EMERALD} font="6x13" />
            <Padding pad={[0, 0, 0, 2]}>
              <Text content="total" color={DIM_GRAY} font="tom-thumb" />
            </Padding>
          </Row>
        )}
      </Column>
    </Root>
  );
}

// ============================================================================
// Visitor Dashboard - Beautiful multi-timeframe display
// ============================================================================

interface VisitorDashboardProps {
  visitors24h: number;
  visitors1h: number;
  visitors10m: number;
  /** Optional sparkline data for 24h (hourly points) */
  sparkline?: number[];
}

/**
 * Visitor Dashboard - Shows visitors across multiple timeframes
 * Compact, beautiful display with optional sparkline
 */
export function VisitorDashboard({ visitors24h, visitors1h, visitors10m }: VisitorDashboardProps) {
  return (
    <Root>
      <Column expanded>
        {/* Header */}
        <Row expanded mainAlign="space_between" crossAlign="center">
          <Text content="VISITORS" color={DIM_GRAY} font="tom-thumb" />
          <Text content="●" color={GREEN} font="tom-thumb" />
        </Row>
        
        {/* Main stat - 24h */}
        <Row expanded mainAlign="center" crossAlign="center">
          <Text content={formatCompact(visitors24h)} color={WHITE} font="6x13" />
          <Padding pad={[0, 0, 0, 2]}>
            <Text content="24h" color={BLUE} font="tom-thumb" />
          </Padding>
        </Row>
        
        {/* Secondary stats row */}
        <Row expanded mainAlign="space_around" crossAlign="center">
          <Column crossAlign="center">
            <Text content={formatCompact(visitors1h)} color={CYAN} font="tom-thumb" />
            <Text content="1h" color={DIM_GRAY} font="tom-thumb" />
          </Column>
          <Column crossAlign="center">
            <Text content={formatCompact(visitors10m)} color={ORANGE} font="tom-thumb" />
            <Text content="10m" color={DIM_GRAY} font="tom-thumb" />
          </Column>
        </Row>
      </Column>
    </Root>
  );
}

/**
 * Visitor Dashboard with Sparkline - Full-featured version
 */
export function VisitorDashboardWithChart({ 
  visitors24h, 
  visitors1h, 
  visitors10m, 
  hourlyData 
}: { 
  visitors24h: number; 
  visitors1h: number; 
  visitors10m: number;
  hourlyData: number[];
}) {
  const chartData: [number, number][] = hourlyData.map((v, i) => [i, v]);
  const maxY = Math.max(...hourlyData, 1) * 1.1;
  
  return (
    <Root>
      <Stack>
        {/* Background chart */}
        <Padding pad={[8, 0, 0, 0]}>
          <Plot
            data={chartData}
            width={64}
            height={24}
            color={"#3b82f644" as ColorString}
            fill={true}
            fillColor={"#1e3a5f33" as ColorString}
            xLim={[0, hourlyData.length - 1]}
            yLim={[0, maxY]}
          />
        </Padding>
        
        {/* Overlay stats */}
        <Column expanded>
          {/* Header */}
          <Row expanded mainAlign="space_between" crossAlign="center">
            <Text content="VISITORS" color={DIM_GRAY} font="tom-thumb" />
            <Text content="●" color={GREEN} font="tom-thumb" />
          </Row>
          
          {/* Main numbers */}
          <Row expanded mainAlign="space_evenly" crossAlign="center">
            <Column crossAlign="center">
              <Text content={formatCompact(visitors24h)} color={WHITE} font="CG-pixel-4x5-mono" />
              <Text content="24h" color={BLUE} font="tom-thumb" />
            </Column>
            <Column crossAlign="center">
              <Text content={formatCompact(visitors1h)} color={CYAN} font="tom-thumb" />
              <Text content="1h" color={DIM_GRAY} font="tom-thumb" />
            </Column>
            <Column crossAlign="center">
              <Text content={formatCompact(visitors10m)} color={ORANGE} font="tom-thumb" />
              <Text content="10m" color={DIM_GRAY} font="tom-thumb" />
            </Column>
          </Row>
        </Column>
      </Stack>
    </Root>
  );
}

/**
 * Animated Visitor Dashboard - Cycles through timeframes
 */
export function VisitorDashboardAnimated({ 
  visitors24h, 
  visitors1h, 
  visitors10m 
}: { 
  visitors24h: number; 
  visitors1h: number; 
  visitors10m: number;
}) {
  return (
    <Root delay={2000}>
      <Animation>
        {/* Frame 1: 24h focus */}
        <Box>
          <Column expanded mainAlign="center" crossAlign="center">
            <Text content="VISITORS" color={DIM_GRAY} font="tom-thumb" />
            <Text content={formatCompact(visitors24h)} color={WHITE} font="6x13" />
            <Text content="past 24 hours" color={BLUE} font="tom-thumb" />
          </Column>
        </Box>
        
        {/* Frame 2: 1h focus */}
        <Box>
          <Column expanded mainAlign="center" crossAlign="center">
            <Text content="VISITORS" color={DIM_GRAY} font="tom-thumb" />
            <Text content={formatCompact(visitors1h)} color={CYAN} font="6x13" />
            <Text content="past hour" color={CYAN} font="tom-thumb" />
          </Column>
        </Box>
        
        {/* Frame 3: 10m focus */}
        <Box>
          <Column expanded mainAlign="center" crossAlign="center">
            <Text content="VISITORS" color={DIM_GRAY} font="tom-thumb" />
            <Text content={formatCompact(visitors10m)} color={ORANGE} font="6x13" />
            <Text content="past 10 min" color={ORANGE} font="tom-thumb" />
          </Column>
        </Box>
        
        {/* Frame 4: All together */}
        <Box>
          <Column expanded mainAlign="space_evenly">
            <Row expanded mainAlign="center">
              <Text content="VISITORS" color={DIM_GRAY} font="tom-thumb" />
            </Row>
            <Row expanded mainAlign="space_around">
              <Column crossAlign="center">
                <Text content={formatCompact(visitors24h)} color={WHITE} font="tom-thumb" />
                <Text content="24h" color={BLUE} font="tom-thumb" />
              </Column>
              <Column crossAlign="center">
                <Text content={formatCompact(visitors1h)} color={CYAN} font="tom-thumb" />
                <Text content="1h" color={CYAN} font="tom-thumb" />
              </Column>
              <Column crossAlign="center">
                <Text content={formatCompact(visitors10m)} color={ORANGE} font="tom-thumb" />
                <Text content="10m" color={ORANGE} font="tom-thumb" />
              </Column>
            </Row>
          </Column>
        </Box>
      </Animation>
    </Root>
  );
}

// ============================================================================
// Helpers
// ============================================================================

function formatCompact(n: number): string {
  if (n >= 1000000) {
    return `${(n / 1000000).toFixed(1)}M`;
  }
  if (n >= 10000) {
    return `${Math.round(n / 1000)}k`;
  }
  if (n >= 1000) {
    return `${(n / 1000).toFixed(1)}k`;
  }
  return n.toString();
}

// ============================================================================
// Demos
// ============================================================================

export function GitHubStarDemo() {
  return <GitHubStar username="awesome_dev_123" repo="typlit" totalStars={1337} />;
}

export function AnswerOverflowNewServerDemo() {
  return <AnswerOverflowNewServer serverName="Next.js Discord" memberCount={45000} />;
}

export function PageHelpfulDemo() {
  return <PageHelpful pageName="Getting Started Guide" helpfulCount={142} />;
}

export function VisitorDashboardDemo() {
  return <VisitorDashboard visitors24h={2847} visitors1h={156} visitors10m={23} />;
}

export function VisitorDashboardChartDemo() {
  // Sample hourly data showing traffic pattern
  const hourlyData = [45, 38, 22, 15, 12, 18, 42, 89, 134, 156, 178, 165, 142, 138, 145, 152, 148, 135, 112, 98, 76, 58, 52, 48];
  return (
    <VisitorDashboardWithChart 
      visitors24h={2103} 
      visitors1h={148} 
      visitors10m={23}
      hourlyData={hourlyData}
    />
  );
}

export function VisitorDashboardAnimatedDemo() {
  return <VisitorDashboardAnimated visitors24h={2847} visitors1h={156} visitors10m={23} />;
}
