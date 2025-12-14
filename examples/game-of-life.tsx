/**
 * Conway's Game of Life - Typlit port
 * 
 * Original: https://github.com/tidbyt/community/blob/main/apps/life/life.star
 * Author: dinosaursrarr
 */
import { Root, Row, Column, Box, Animation } from '../src';
import type { ColorString } from '../src/core/color';

export const delay = 75;

type Coord = [x: number, y: number];

const coordKey = (x: number, y: number) => `${x},${y}`;
const parseCoord = (key: string): Coord => {
  const [x, y] = key.split(',').map(Number);
  return [x, y];
};

const WIDTH = 64;
const HEIGHT = 32;
const REFRESH_MS = 75;
const DURATION_MS = 15_000;
const FRAME_COUNT = Math.floor(DURATION_MS / REFRESH_MS);

const NEIGHBOR_OFFSETS: readonly Coord[] = [
  [-1, -1], [0, -1], [1, -1],
  [-1,  0],         [1,  0],
  [-1,  1], [0,  1], [1,  1],
];

class GameOfLife {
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
  
  private wrap(x: number, y: number): Coord {
    return [
      ((x % WIDTH) + WIDTH) % WIDTH,
      ((y % HEIGHT) + HEIGHT) % HEIGHT,
    ];
  }
  
  private countNeighbors(x: number, y: number): number {
    return NEIGHBOR_OFFSETS.reduce((count, [dx, dy]) => {
      const [nx, ny] = this.wrap(x + dx, y + dy);
      return count + (this.living.has(coordKey(nx, ny)) ? 1 : 0);
    }, 0);
  }
  
  private nextState(x: number, y: number): boolean {
    const alive = this.living.has(coordKey(x, y));
    const neighbors = this.countNeighbors(x, y);
    
    if (alive) return neighbors === 2 || neighbors === 3;
    return neighbors === 3;
  }
  
  next(): GameOfLife {
    const nextLiving = new Set<string>();
    const candidates = new Set<string>();
    
    for (const key of this.living) {
      candidates.add(key);
      const [x, y] = parseCoord(key);
      for (const [dx, dy] of NEIGHBOR_OFFSETS) {
        const [nx, ny] = this.wrap(x + dx, y + dy);
        candidates.add(coordKey(nx, ny));
      }
    }
    
    for (const key of candidates) {
      const [x, y] = parseCoord(key);
      if (this.nextState(x, y)) {
        nextLiving.add(key);
      }
    }

    return new GameOfLife(nextLiving);
  }
  
  isAlive(x: number, y: number): boolean {
    return this.living.has(coordKey(x, y));
  }
}

function Cell({ alive, aliveColor, deadColor }: { 
  alive: boolean; 
  aliveColor: ColorString; 
  deadColor: ColorString; 
}) {
  return <Box width={1} height={1} color={alive ? aliveColor : deadColor} />;
}

function LifeFrame({ game, aliveColor, deadColor }: { 
  game: GameOfLife; 
  aliveColor: ColorString; 
  deadColor: ColorString;
}) {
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

export default function GameOfLifeDemo() {
  const aliveColor = "#ffffff" as ColorString;
  const deadColor = "#000000" as ColorString;
  
  const frames: any[] = [];
  let game = new GameOfLife();
  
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
