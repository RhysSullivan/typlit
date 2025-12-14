/**
 * GitHub Stargazers - Typlit port of the official Tidbyt app
 * 
 * Original: https://github.com/tidbyt/community/blob/main/apps/githubstargazers/github_stargazers.star
 * Author: fulghum
 * 
 * This is a 1:1 port showing how to convert Pixlet Starlark apps to Typlit JSX.
 */
import { Root, Box, Row, Column, Text, Marquee, Padding, Image, WrappedText } from '../src';

// The GitHub logo (16x16 PNG, blue #4078c0) - exact same base64 from the original
const GITHUB_IMAGE = "iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAMAAAAoLQ9TAAAABGdBTUEAALGPC/xhBQAAACBjSFJNAAB6JgAAgIQAAPoAAACA6AAAdTAAAOpgAAA6mAAAF3CculE8AAAAz1BMVEVAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMBAeMD///8e3z+UAAAAQ3RSTlMALZHU9JAsB5b9lQa+vZfPZ9Ht7NVoyZSZAxAPBPwrnZOOJhzT8ur1+wUC10lB3Cklki6FrbI2M7D6NLwVFNBLAf6AQ5ZiAAAAAAFiS0dERPm0mMEAAAAHdElNRQfmDAMUOiNHbbR3AAAArklEQVQY0z2P1xaCQAxEB0FhsVewVwR77535/39yQfC+bGayyZkAEiWhapqaTOGHbgiGCDMd6gz/ZAMnx3yhyFKZlWqNlpwXtFFvAM0WEmx3kCS70TL0yD4q5CA2huQIDjX8GdOBS28S66kruzNyHhsLUoVJLlc/vZbNDbZit/cOR+B0vsiwHcC4XO3bHXgEUa0w+vO1eMtCXnTTw2NMwZZ8P8LSo+2KH/zwlaD+AhuBGQTkgvNPAAAAJXRFWHRkYXRlOmNyZWF0ZQAyMDIyLTEyLTAzVDIwOjQxOjQ2KzAwOjAwQzjB5gAAACV0RVh0ZGF0ZTptb2RpZnkAMjAyMi0xMi0wM1QyMDozMjoxNiswMDowMLiJ2b4AAAAodEVYdGRhdGU6dGltZXN0YW1wADIwMjItMTItMDNUMjA6NTg6MzUrMDA6MDBjxr8LAAAAAElFTkSuQmCC";

interface GitHubStargazerProps {
  orgName?: string;
  repoName?: string;
  stargazersCount: number;
}

/**
 * Format number with commas (like humanize.comma in Starlark)
 */
function formatWithCommas(n: number): string {
  return n.toLocaleString('en-US');
}

/**
 * GitHubStargazer component - matches the original Pixlet app exactly
 */
export function GitHubStargazer({ 
  orgName = "tidbyt", 
  repoName = "community",
  stargazersCount 
}: GitHubStargazerProps) {
  const imageSize = 16;
  const msg = `${formatWithCommas(stargazersCount)} stars`;
  const displayName = `${orgName}/${repoName}`;
  
  // Create the username display - use Marquee if name is too long
  const usernameChild = displayName.length > 12 ? (
    <Marquee width={64} hold="100ms" speed={0.5}>
      <Text content={displayName} color="#6cc644" />
    </Marquee>
  ) : (
    <Text content={displayName} color="#6cc644" />
  );
  
  return (
    <Root>
      <Box>
        <Column expanded mainAlign="space_evenly" crossAlign="center">
          <Row 
            expanded 
            mainAlign={msg.length > 5 ? "space_evenly" : "center"} 
            crossAlign="center"
          >
            <Padding pad={[1, 1, 1, 1]}>
              <Image src={GITHUB_IMAGE} height={imageSize} />
            </Padding>
            <WrappedText 
              content={msg} 
              font={msg.length > 7 ? "tb-8" : "6x13"} 
            />
          </Row>
          {usernameChild}
        </Column>
      </Box>
    </Root>
  );
}

/**
 * Live version that fetches real data from GitHub API
 */
export async function GitHubStargazerLive({ 
  orgName = "tidbyt", 
  repoName = "community" 
}: { orgName?: string; repoName?: string } = {}) {
  try {
    const response = await fetch(`https://api.github.com/repos/${orgName}/${repoName}`);
    if (!response.ok) {
      throw new Error(`GitHub API error: ${response.status}`);
    }
    const data = await response.json();
    const stargazersCount = data.stargazers_count;
    
    return (
      <GitHubStargazer 
        orgName={orgName} 
        repoName={repoName} 
        stargazersCount={stargazersCount} 
      />
    );
  } catch (error) {
    // Show error state
    return (
      <Root>
        <Box>
          <Column mainAlign="center" crossAlign="center" expanded>
            <Text content="Error loading" color="#f00" font="tom-thumb" />
            <Text content={`${orgName}/${repoName}`} color="#666" font="tom-thumb" />
          </Column>
        </Box>
      </Root>
    );
  }
}

// Demo matching the screenshot: tidbyt/community with 151 stars
export function GitHubStargazerDemo() {
  return <GitHubStargazer orgName="tidbyt" repoName="community" stargazersCount={1391} />;
}
