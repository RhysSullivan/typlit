/**
 * Conway's Game of Life - Typlit port
 * 
 * Original: https://github.com/tidbyt/community/blob/main/apps/life/life.star
 * Author: dinosaursrarr
 * 
 * This port showcases TypeScript/JSX advantages over Starlark:
 * - Type-safe state management with Set<string> instead of dict hacks
 * - Clean functional transformations with map/filter
 * - Class-based encapsulation for the game logic
 * - Efficient neighbor counting with typed coordinates
 * - JSX makes the render tree much more readable
 */
import { Root, Row, Column, Box, Animation } from '../src';
import type { ColorString } from '../src/core/color';

// ============ TYPES ============
// TypeScript's type system catches coordinate bugs at compile time
type Coord = [x: number, y: number];

// Serialize coord for Set membership (JS Sets use reference equality)
const coordKey = (x: number, y: number) => `${x},${y}`;
const parseCoord = (key: string): Coord => {
  const [x, y] = key.split(',').map(Number);
  return [x, y];
};

// ============ CONSTANTS ============
const WIDTH = 64;
const HEIGHT = 32;
const REFRESH_MS = 75;
const DURATION_MS = 15_000;
const FRAME_COUNT = Math.floor(DURATION_MS / REFRESH_MS);

// Neighbor offsets - type-safe tuples
const NEIGHBOR_OFFSETS: readonly Coord[] = [
  [-1, -1], [0, -1], [1, -1],
  [-1,  0],         [1,  0],
  [-1,  1], [0,  1], [1,  1],
];

// ============ GAME LOGIC ============
// This class encapsulates the game state - impossible to do cleanly in Starlark
class GameOfLife {
  // Using Set<string> for O(1) lookups - Starlark uses dict with True values
  private living: Set<string>;
  
  constructor(living?: Set<string>) {
    this.living = living ?? this.randomize();
  }
  
  private randomize(): Set<string> {
    const cells = new Set<string>();
    for (let y = 0; y < HEIGHT; y++) {
      for (let x = 0; x < WIDTH; x++) {
        if (Math.random() > 0.5) {
          cells.add(coordKey(x, y));
        }
      }
    }
    return cells;
  }
  
  // Wrap coordinates toroidally (edges connect)
  private wrap(x: number, y: number): Coord {
    return [
      ((x % WIDTH) + WIDTH) % WIDTH,
      ((y % HEIGHT) + HEIGHT) % HEIGHT,
    ];
  }
  
  // Count living neighbors - clean functional style
  private countNeighbors(x: number, y: number): number {
    return NEIGHBOR_OFFSETS.reduce((count, [dx, dy]) => {
      const [nx, ny] = this.wrap(x + dx, y + dy);
      return count + (this.living.has(coordKey(nx, ny)) ? 1 : 0);
    }, 0);
  }
  
  // Apply Conway's rules
  private nextState(x: number, y: number): boolean {
    const alive = this.living.has(coordKey(x, y));
    const neighbors = this.countNeighbors(x, y);
    
    // Classic rules:
    // - Live cell with 2-3 neighbors survives
    // - Dead cell with exactly 3 neighbors becomes alive
    if (alive) return neighbors === 2 || neighbors === 3;
    return neighbors === 3;
  }
  
  // Compute next generation - returns new instance (immutable pattern)
  next(): GameOfLife {
    const nextLiving = new Set<string>();
    
    // Check all cells that might change (living cells + their neighbors)
    const candidates = new Set<string>();
    
    for (const key of this.living) {
      candidates.add(key);
      const [x, y] = parseCoord(key);
      for (const [dx, dy] of NEIGHBOR_OFFSETS) {
        const [nx, ny] = this.wrap(x + dx, y + dy);
        candidates.add(coordKey(nx, ny));
      }
    }
    
    // Apply rules to candidates
    for (const key of candidates) {
      const [x, y] = parseCoord(key);
      if (this.nextState(x, y)) {
        nextLiving.add(key);
      }
    }

    return new GameOfLife(nextLiving);
  }
  
  // Check if a cell is alive
  isAlive(x: number, y: number): boolean {
    return this.living.has(coordKey(x, y));
  }
}

// ============ RENDERING ============
interface LifeProps {
  aliveColor?: ColorString;
  deadColor?: ColorString;
}

// Single cell - we reuse these for efficiency (like the original)
function Cell({ alive, aliveColor, deadColor }: { 
  alive: boolean; 
  aliveColor: ColorString; 
  deadColor: ColorString; 
}) {
  return <Box width={1} height={1} color={alive ? aliveColor : deadColor} />;
}

// Render one frame of the simulation
function LifeFrame({ game, aliveColor, deadColor }: { 
  game: GameOfLife; 
  aliveColor: ColorString; 
  deadColor: ColorString;
}) {
  // Build the grid - JSX makes this SO much cleaner than Starlark
  const rows = [];
  for (let y = 0; y < HEIGHT; y++) {
    const cells = [];
    for (let x = 0; x < WIDTH; x++) {
      cells.push(
        <Cell 
          alive={game.isAlive(x, y)} 
          aliveColor={aliveColor} 
          deadColor={deadColor} 
        />
      );
    }
    rows.push(<Row>{cells}</Row>);
  }
  return <Column>{rows}</Column>;
}

/**
 * Conway's Game of Life
 * 
 * TypeScript advantages over Starlark shown here:
 * 1. Type-safe coordinates and state
 * 2. Clean Set operations instead of dict[key]=True hacks
 * 3. Immutable state transitions with class methods
 * 4. Array.map/filter/reduce for transformations
 * 5. JSX composition is much more readable
 */
export function Life({ 
  aliveColor = "#ffffff" as ColorString, 
  deadColor = "#000000" as ColorString,
}: LifeProps = {}) {
  // Generate all frames upfront (like the original for caching)
  const frames: any[] = [];
  let game = new GameOfLife();
  
  // Pre-compute all generations
  // In TypeScript we could also use a generator, but this matches the original
  for (let i = 0; i < FRAME_COUNT; i++) {
    frames.push(
      <LifeFrame 
        game={game} 
        aliveColor={aliveColor} 
        deadColor={deadColor} 
      />
    );
    game = game.next();
  }
  
  return (
    <Root delay={REFRESH_MS}>
      <Animation>{frames}</Animation>
    </Root>
  );
}

// Demo with default colors
export function LifeDemo() {
  return <Life />;
}

// Green on black variant
export function LifeGreen() {
  return <Life aliveColor="#00ff00" deadColor="#000000" />;
}

// Matrix-style cyan
export function LifeCyan() {
  return <Life aliveColor="#00ffff" deadColor="#001111" />;
}
