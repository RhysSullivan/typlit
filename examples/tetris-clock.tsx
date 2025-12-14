/**
 * Tetris Clock - A clock where digits are composed of falling tetris pieces
 *
 * Port of the Tidbyt community app by MarkGamed7794
 * Each digit is built from actual Tetris pieces (T, I, O, L, J, S, Z) that
 * fall from the top and stack to form the number.
 */
import { Root, Box, Row, Column, Stack, Animation } from '../src';
import type { JSXElement } from '../src/jsx-runtime';
import type { ColorString } from '../src/core/color';

// Configuration
const FRAME_RATE = 14;
const FRAME_COUNT = FRAME_RATE * 15; // ~15 seconds of animation
const GRID_WIDTH = 6;
const GRID_HEIGHT = 12;
const FINAL_GRID_WIDTH = 32;
const DIGIT_LENGTH = 60;
const INITIAL_DELAY = 12;
const DIGIT_OFFSETS = [1, 8, 18, 25];
const COLON_OFFSET = 15;

// Color scheme (standard dark theme)
const COLORS: ColorString[] = [
  '#bb44ff', // T - purple
  '#44ffff', // I - cyan
  '#ffff44', // O - yellow
  '#ffbb44', // L - orange
  '#4488ff', // J - blue
  '#44ff44', // S - green
  '#ff4444', // Z - red
];
const BACKGROUND_COLOR: ColorString = '#161616';
const BAR_COLOR: ColorString = '#ffffff';

// Tetris piece definitions: [x, y] offsets from center
// Y+ goes down, X+ goes right
type PieceShape = [number, number][];
const PIECES: Record<string, PieceShape> = {
  T0: [[0, -1], [-1, 0], [0, 0], [1, 0]],
  TR: [[0, -1], [0, 0], [1, 0], [0, 1]],
  T2: [[-1, 0], [0, 0], [1, 0], [0, 1]],
  TL: [[0, -1], [-1, 0], [0, 0], [0, 1]],
  I0: [[-1, 0], [0, 0], [1, 0], [2, 0]],
  IR: [[1, -1], [1, 0], [1, 1], [1, 2]],
  I2: [[-1, 1], [0, 1], [1, 1], [2, 1]],
  IL: [[0, -1], [0, 0], [0, 1], [0, 2]],
  O0: [[0, -1], [1, -1], [0, 0], [1, 0]],
  OR: [[0, -1], [1, -1], [0, 0], [1, 0]],
  O2: [[0, -1], [1, -1], [0, 0], [1, 0]],
  OL: [[0, -1], [1, -1], [0, 0], [1, 0]],
  L0: [[1, -1], [-1, 0], [0, 0], [1, 0]],
  LR: [[0, -1], [0, 0], [0, 1], [1, 1]],
  L2: [[-1, 0], [0, 0], [1, 0], [-1, 1]],
  LL: [[-1, -1], [0, -1], [0, 0], [0, 1]],
  J0: [[-1, -1], [-1, 0], [0, 0], [1, 0]],
  JR: [[0, -1], [1, -1], [0, 0], [0, 1]],
  J2: [[-1, 0], [0, 0], [1, 0], [1, 1]],
  JL: [[0, -1], [0, 0], [-1, 1], [0, 1]],
  S0: [[0, -1], [1, -1], [-1, 0], [0, 0]],
  SR: [[0, -1], [0, 0], [1, 0], [1, 1]],
  S2: [[0, 0], [1, 0], [-1, -1], [0, -1]],
  SL: [[-1, -1], [-1, 0], [0, 0], [0, 1]],
  Z0: [[-1, -1], [0, -1], [0, 0], [1, 0]],
  ZR: [[1, -1], [0, 0], [1, 0], [0, 1]],
  Z2: [[-1, 0], [0, 0], [0, -1], [1, -1]],
  ZL: [[0, -1], [-1, 0], [0, 0], [-1, 1]],
};

// Color index for each piece type
const PIECE_COLORS: Record<string, number> = {
  T0: 0, TR: 0, T2: 0, TL: 0,
  I0: 1, IR: 1, I2: 1, IL: 1,
  O0: 2, OR: 2, O2: 2, OL: 2,
  L0: 3, LR: 3, L2: 3, LL: 3,
  J0: 4, JR: 4, J2: 4, JL: 4,
  S0: 5, SR: 5, S2: 5, SL: 5,
  Z0: 6, ZR: 6, Z2: 6, ZL: 6,
};

// Rotation mappings (clockwise)
const ROTATE_CW: Record<string, string> = {
  T0: 'TR', TR: 'T2', T2: 'TL', TL: 'T0',
  I0: 'IR', IR: 'I2', I2: 'IL', IL: 'I0',
  O0: 'OR', OR: 'O2', O2: 'OL', OL: 'O0',
  L0: 'LR', LR: 'L2', L2: 'LL', LL: 'L0',
  J0: 'JR', JR: 'J2', J2: 'JL', JL: 'J0',
  S0: 'SR', SR: 'S2', S2: 'SL', SL: 'S0',
  Z0: 'ZR', ZR: 'Z2', Z2: 'ZL', ZL: 'Z0',
};

// Subshapes - building blocks for digits
// Each variant fills the SAME space but with different piece combinations
type SubshapeDef = [string, number][];
const SUBSHAPES: Record<string, SubshapeDef[]> = {
  // 2 wide x 4 tall column
  TWO_BY_FOUR: [
    [['O0', 0], ['O0', 0]],           // Two yellow squares stacked
    [['LR', 0], ['LL', 1]],           // Orange L pieces
    [['JL', 1], ['JR', 0]],           // Blue J pieces  
    [['IL', 0], ['IR', 0]],           // Cyan I pieces (vertical)
  ],
  // 2 wide x 6 tall column
  TWO_BY_SIX: [
    [['TWO_BY_FOUR', 0], ['O0', 0]],  // Reuse TWO_BY_FOUR + square
    [['O0', 0], ['TWO_BY_FOUR', 0]],  // Square + TWO_BY_FOUR
    [['JL', 1], ['IL', 0], ['LL', 1]], // Blue J + Cyan I + Orange L
    [['LR', 0], ['IL', 1], ['JR', 0]], // Orange L + Cyan I + Blue J
  ],
  // 2 wide x 8 tall column (for digit 1)
  TWO_BY_EIGHT: [
    [['TWO_BY_SIX', 0], ['O0', 0]],       // Reuse TWO_BY_SIX + square
    [['O0', 0], ['TWO_BY_SIX', 0]],       // Square + TWO_BY_SIX
    [['TWO_BY_FOUR', 0], ['TWO_BY_FOUR', 0]], // Two TWO_BY_FOURs
  ],
  // 4 wide x 2 tall row
  FOUR_BY_TWO: [
    [['O0', -1], ['O0', 1]],          // Two yellow squares side by side
    [['L0', 1], ['L2', 0]],           // Orange L pieces
    [['J0', 0], ['J2', 1]],           // Blue J pieces
    [['I0', 0], ['T0', 0]],           // Cyan I + Purple T
  ],
  // 6 wide x 2 tall row
  SIX_BY_TWO: [
    [['O0', -2], ['FOUR_BY_TWO', 1]],
    [['O0', 2], ['FOUR_BY_TWO', -1]],
    [['L0', 2], ['J0', -1], ['I0', 0]],   // Orange L + Blue J + Cyan I
    [['I0', 0], ['L2', -1], ['J2', 2]],   // Cyan I + Orange L + Blue J
    [['I0', -1], ['I0', 1], ['O0', 2]],   // Two Cyan I + Yellow O
    [['T0', -1], ['T0', 1], ['O0', 2]],   // Two Purple T + Yellow O
  ],
  // Hook shapes for 3, etc.
  SQUARE_HOOK_DOWN: [
    [['JL', 2], ['J2', 0]],           // Blue J pieces
    [['O0', 1], ['I0', 0]],           // Yellow O + Cyan I
    [['LL', 2], ['L2', 0]],           // Orange L pieces (mirrored)
  ],
  SQUARE_HOOK_UP: [
    [['L0', 0], ['LL', 2]],           // Orange L pieces
    [['I0', 0], ['O0', 1]],           // Cyan I + Yellow O
    [['J0', 0], ['JR', 2]],           // Blue J pieces
  ],
  // Horizontal slanted row (for top/bottom of digits)
  HORIZONTAL_SLANT: [
    [['Z0', -1], ['Z0', 1]],          // Red Z pieces
    [['I0', 0], ['I0', -1]],          // Cyan I pieces
    [['T0', 1], ['T2', -1]],          // Purple T pieces
    [['S0', -1], ['S0', 1]],          // Green S pieces
  ],
  // Vertical slanted column (right side)
  VERTICAL_SLANT_RIGHT: [
    [['ZR', 0], ['ZR', 0]],           // Red Z pieces
    [['TR', 0], ['TL', 1]],           // Purple T pieces
    [['IR', 0], ['IL', 0]],           // Cyan I pieces
    [['LR', 0], ['LL', 1]],           // Orange L pieces
  ],
  // Vertical slanted column (left side)
  VERTICAL_SLANT_LEFT: [
    [['SR', 0], ['SR', 0]],           // Green S pieces
    [['TL', 1], ['TR', 0]],           // Purple T pieces
    [['IR', 0], ['IL', 0]],           // Cyan I pieces
    [['JL', 1], ['JR', 0]],           // Blue J pieces
  ],
  // Bowl shape for 0, 6, 8
  BOWL: [
    [['O0', 0], ['SL', -1], ['ZR', 2]],   // Yellow O + Green S + Red Z
    [['O0', 0], ['ZR', 2], ['SL', -1]],   // Yellow O + Red Z + Green S
    [['I0', 0], ['L0', 2], ['J0', -1]],   // Cyan I + Orange L + Blue J
    [['I0', 0], ['J0', -1], ['L0', 2]],   // Cyan I + Blue J + Orange L
    [['T0', 0], ['L0', 2], ['J0', -1]],   // Purple T + Orange L + Blue J
  ],
  // Middle section for 6
  SIX_MIDDLE: [
    [['T2', -1], ['T2', 2], ['I0', 0], ['TR', -2]],
    [['T2', 2], ['L2', 1], ['VERTICAL_SLANT_LEFT', -2]],
    [['I0', 0], ['J2', 2], ['VERTICAL_SLANT_LEFT', -2]],
  ],
};

// Digit definitions - each digit is built from subshapes
// The variety comes from the subshapes themselves having multiple variants
const DIGIT_SHAPES: Record<number, SubshapeDef> = {
  0: [['BOWL', 0], ['VERTICAL_SLANT_LEFT', -2], ['VERTICAL_SLANT_RIGHT', 2], ['FOUR_BY_TWO', 0]],
  1: [['TWO_BY_EIGHT', 0]],
  2: [['SIX_BY_TWO', 0], ['O0', -2], ['Z0', 0], ['T2', 2], ['O0', 2], ['S0', 1], ['S0', -1]],
  3: [['HORIZONTAL_SLANT', 0], ['SQUARE_HOOK_DOWN', 1], ['SQUARE_HOOK_UP', 1], ['S0', 1], ['S0', -1]],
  4: [['O0', 1], ['I0', -1], ['O0', 2], ['L0', 0], ['VERTICAL_SLANT_RIGHT', -2], ['TL', 2]],
  5: [['HORIZONTAL_SLANT', 0], ['O0', 2], ['T0', 2], ['S0', 0], ['O0', -2], ['I0', 0], ['L2', -1], ['J2', 2]],
  6: [['BOWL', 0], ['SIX_MIDDLE', 0], ['I0', 0], ['I0', 0]],
  7: [['LR', 0], ['JR', 1], ['S0', 2], ['I0', 0], ['L2', -1], ['J2', 2]],
  8: [['BOWL', 0], ['TR', -1], ['T2', 2], ['IL', -2], ['I0', 1], ['O0', 2], ['S0', 1], ['JR', -1]],
  9: [['FOUR_BY_TWO', 0], ['TL', 3], ['I0', 0], ['T0', -1], ['T0', 2], ['J2', 2], ['L2', -1], ['I0', 0]],
};

// Simple seeded random for deterministic results
let seed = 12345;
function random(min: number, max: number): number {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return min + (seed % (max - min + 1));
}

function resetRandom(s: number) {
  seed = s;
}

// Grid cell type
type Cell = { filled: boolean; color: number };

function newGrid(): Cell[][] {
  const grid: Cell[][] = [];
  for (let y = 0; y < GRID_HEIGHT; y++) {
    grid.push([]);
    for (let x = 0; x < GRID_WIDTH; x++) {
      grid[y].push({ filled: false, color: -1 });
    }
  }
  return grid;
}

// Piece state: [shapeName, x, y]
type PieceState = [string, number, number];

function collides(grid: Cell[][], piece: PieceState): boolean {
  const shape = PIECES[piece[0]];
  if (!shape) return true;
  
  for (const [dx, dy] of shape) {
    const cx = dx + piece[1];
    const cy = dy + piece[2];
    if (cx >= 0 && cx < GRID_WIDTH && cy >= 0 && cy < GRID_HEIGHT) {
      if (grid[cy][cx].filled) return true;
    } else if (cy >= GRID_HEIGHT) {
      return true;
    }
  }
  return false;
}

function place(grid: Cell[][], piece: PieceState): void {
  const shape = PIECES[piece[0]];
  if (!shape) return;
  const colorIdx = PIECE_COLORS[piece[0]] ?? 0;
  
  for (const [dx, dy] of shape) {
    const cx = dx + piece[1];
    const cy = dy + piece[2];
    if (cx >= 0 && cx < GRID_WIDTH && cy >= 0 && cy < GRID_HEIGHT) {
      grid[cy][cx] = { filled: true, color: colorIdx };
    }
  }
}

function unplace(grid: Cell[][], piece: PieceState): void {
  const shape = PIECES[piece[0]];
  if (!shape) return;
  
  for (const [dx, dy] of shape) {
    const cx = dx + piece[1];
    const cy = dy + piece[2];
    if (cx >= 0 && cx < GRID_WIDTH && cy >= 0 && cy < GRID_HEIGHT) {
      grid[cy][cx] = { filled: false, color: -1 };
    }
  }
}

// Generate final piece positions for a digit
function generateFinalPieces(subshape: SubshapeDef, offset: number, grid: Cell[][]): PieceState[] {
  const finalPieces: PieceState[] = [];
  
  for (const [name, xOff] of subshape) {
    if (PIECES[name]) {
      // This is a basic piece - drop it
      const piece: PieceState = [name, xOff + offset, 0];
      
      // Drop until collision
      for (let i = 0; i < GRID_HEIGHT + 4; i++) {
        if (!collides(grid, piece)) {
          piece[2]++;
        } else {
          break;
        }
      }
      piece[2]--;
      
      finalPieces.push([...piece] as PieceState);
      place(grid, piece);
    } else if (SUBSHAPES[name]) {
      // This is a subshape - recurse
      const variants = SUBSHAPES[name];
      const variant = variants[random(0, variants.length - 1)];
      finalPieces.push(...generateFinalPieces(variant, offset + xOff, grid));
    }
  }
  
  return finalPieces;
}

// Piece sequence for animation
interface PieceSequence {
  piece: PieceState;
  movements: number[]; // 0=none, 1=left, 2=right, 3=ccw, 4=cw
  placed: boolean;
  movementIdx: number;
  age: number;
}

function generatePieceSequence(digit: number, dropOffset: number): PieceSequence[] {
  const shape = DIGIT_SHAPES[digit];
  if (!shape || shape.length === 0) return [];
  
  const tempGrid = newGrid();
  const finalPieces = generateFinalPieces(shape, 2, tempGrid);
  
  // Reset grid and generate movement sequences
  const grid = newGrid();
  for (const piece of finalPieces) {
    place(grid, piece);
  }
  
  const sequences: PieceSequence[] = [];
  
  for (let idx = 0; idx < finalPieces.length; idx++) {
    const i = finalPieces.length - idx - 1;
    const piece = [...finalPieces[i]] as PieceState;
    const bias = random(1, 2);
    const movements: number[] = [];
    
    unplace(grid, piece);
    
    const totalMovements = (i + 1) * Math.floor(DIGIT_LENGTH / finalPieces.length) + dropOffset + INITIAL_DELAY;
    
    for (let m = 0; m < totalMovements; m++) {
      if (random(0, 99) < 15) { // ~15% chance of movement
        let movement = 0;
        const moveType = random(0, 1);
        
        if (moveType === 0) {
          movement = random(0, 3) !== 0 ? bias : (3 - bias);
        } else {
          movement = random(3, 4);
        }
        
        // Try the movement (we're going backwards)
        const originalPiece = [...piece] as PieceState;
        
        if (movement === 1) piece[1]++;
        else if (movement === 2) piece[1]--;
        else if (movement === 3) piece[0] = ROTATE_CW[piece[0]];
        else if (movement === 4) {
          piece[0] = ROTATE_CW[ROTATE_CW[ROTATE_CW[piece[0]]]];
        }
        
        if (!collides(grid, piece)) {
          movements.unshift(movement);
        } else {
          // Revert
          piece[0] = originalPiece[0];
          piece[1] = originalPiece[1];
          piece[2] = originalPiece[2];
          movements.unshift(0);
        }
      } else {
        movements.unshift(0);
      }
      piece[2]--;
    }
    
    sequences.unshift({
      piece: piece,
      movements,
      placed: false,
      movementIdx: 0,
      age: 0,
    });
  }
  
  return sequences;
}

// Render a single frame
function renderFrame(
  sequences: PieceSequence[][],
  showColon: boolean
): JSXElement {
  // Create color grid for entire display
  const colorGrid: (number | null)[][] = [];
  for (let y = 0; y < GRID_HEIGHT; y++) {
    colorGrid.push([]);
    for (let x = 0; x < FINAL_GRID_WIDTH; x++) {
      colorGrid[y].push(null);
    }
  }
  
  // Update and render each digit's pieces
  for (let seqIdx = 0; seqIdx < sequences.length; seqIdx++) {
    const sequence = sequences[seqIdx];
    const digitOffset = DIGIT_OFFSETS[seqIdx];
    
    for (const ps of sequence) {
      if (ps.movementIdx >= ps.movements.length) {
        if (!ps.placed) {
          ps.placed = true;
        }
        ps.age++;
      } else {
        const movement = ps.movements[ps.movementIdx];
        ps.movementIdx++;
        ps.piece[2]++;
        
        if (movement === 1) ps.piece[1]--;
        else if (movement === 2) ps.piece[1]++;
        else if (movement === 3) {
          ps.piece[0] = ROTATE_CW[ROTATE_CW[ROTATE_CW[ps.piece[0]]]];
        } else if (movement === 4) {
          ps.piece[0] = ROTATE_CW[ps.piece[0]];
        }
      }
      
      // Render piece to grid
      const shape = PIECES[ps.piece[0]];
      if (shape) {
        const colorIdx = PIECE_COLORS[ps.piece[0]];
        for (const [dx, dy] of shape) {
          const cx = dx + ps.piece[1] + digitOffset;
          const cy = dy + ps.piece[2];
          if (cx >= 0 && cx < FINAL_GRID_WIDTH && cy >= 0 && cy < GRID_HEIGHT) {
            colorGrid[cy][cx] = colorIdx;
          }
        }
      }
    }
  }
  
  // Render colon (blinking)
  if (showColon) {
    const colonColor = 2; // Yellow like O piece
    colorGrid[GRID_HEIGHT - 2][COLON_OFFSET] = colonColor;
    colorGrid[GRID_HEIGHT - 2][COLON_OFFSET + 1] = colonColor;
    colorGrid[GRID_HEIGHT - 3][COLON_OFFSET] = colonColor;
    colorGrid[GRID_HEIGHT - 3][COLON_OFFSET + 1] = colonColor;
    colorGrid[GRID_HEIGHT - 6][COLON_OFFSET] = colonColor;
    colorGrid[GRID_HEIGHT - 6][COLON_OFFSET + 1] = colonColor;
    colorGrid[GRID_HEIGHT - 7][COLON_OFFSET] = colonColor;
    colorGrid[GRID_HEIGHT - 7][COLON_OFFSET + 1] = colonColor;
  }
  
  // Convert grid to JSX rows
  const rows: JSXElement[] = [];
  for (let y = 0; y < GRID_HEIGHT; y++) {
    const rowBoxes: JSXElement[] = [];
    let runColor: number | null = colorGrid[y][0];
    let runLength = 1;
    
    for (let x = 1; x < FINAL_GRID_WIDTH; x++) {
      const col = colorGrid[y][x];
      if (col === runColor) {
        runLength++;
      } else {
        // Emit previous run
        const color = runColor !== null ? COLORS[runColor] : undefined;
        rowBoxes.push(<Box width={runLength * 2} height={2} color={color} />);
        runColor = col;
        runLength = 1;
      }
    }
    // Emit final run
    const color = runColor !== null ? COLORS[runColor] : undefined;
    rowBoxes.push(<Box width={runLength * 2} height={2} color={color} />);
    
    rows.push(<Row>{rowBoxes}</Row>);
  }
  
  return <Column>{rows}</Column>;
}

export interface TetrisClockProps {
  use24Hour?: boolean;
}

/**
 * TetrisClock - Displays the current time using falling tetris pieces
 */
export function TetrisClock({ use24Hour = false }: TetrisClockProps = {}) {
  const now = new Date();
  let hours = now.getHours();
  if (!use24Hour) {
    hours = ((hours - 1) % 12) + 1;
    if (hours === 0) hours = 12;
  }
  const minutes = now.getMinutes();
  
  const digits = [
    Math.floor(hours / 10),
    hours % 10,
    Math.floor(minutes / 10),
    minutes % 10,
  ];
  
  // Generate piece sequences for each digit with deterministic random
  resetRandom(hours * 100 + minutes); // Seed based on time for variety
  
  const sequences: PieceSequence[][] = [
    generatePieceSequence(digits[0], Math.floor(DIGIT_LENGTH * 3 / 20)),
    generatePieceSequence(digits[1], Math.floor(DIGIT_LENGTH * 1 / 20)),
    generatePieceSequence(digits[2], 0),
    generatePieceSequence(digits[3], Math.floor(DIGIT_LENGTH * 2 / 20)),
  ];
  
  // Generate all frames
  const frames: JSXElement[] = [];
  for (let frame = 0; frame < FRAME_COUNT; frame++) {
    const showColon = (frame % FRAME_RATE) < (FRAME_RATE / 2);
    frames.push(renderFrame(sequences, showColon));
  }
  
  const delay = Math.floor(1000 / FRAME_RATE);
  
  return (
    <Root delay={delay}>
      <Stack>
        <Box width={64} height={32} color={BACKGROUND_COLOR} />
        <Column>
          <Animation>{frames}</Animation>
          <Box width={64} height={8} color={BAR_COLOR}>
            {/* Date bar would go here */}
          </Box>
        </Column>
      </Stack>
    </Root>
  );
}

/**
 * Demo version for testing
 */
export function TetrisClockDemo() {
  return <TetrisClock use24Hour={false} />;
}
