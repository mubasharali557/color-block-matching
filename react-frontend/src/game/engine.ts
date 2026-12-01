import type { BlockColor } from '../theme/palette';
import { TETROMINO_DEFS, TETROMINO_KINDS } from './tetrominoes';
import type { BoardGrid, CellCoord, TetrominoKind, TetrominoPiece } from './types';

export const BOARD_COLS = 8;
export const BOARD_ROWS = 12;

let pieceSeq = 0;

export function createEmptyBoard(): BoardGrid {
  return Array.from({ length: BOARD_ROWS }, () =>
    Array.from({ length: BOARD_COLS }, () => null),
  );
}

export function cloneBoard(board: BoardGrid): BoardGrid {
  return board.map((row) => [...row]);
}

export function createPiece(kind: TetrominoKind): TetrominoPiece {
  const def = TETROMINO_DEFS[kind];
  let maxR = 0;
  let maxC = 0;
  for (const [r, c] of def.cells) {
    if (r > maxR) maxR = r;
    if (c > maxC) maxC = c;
  }
  pieceSeq += 1;
  return {
    uid: `tet_${Date.now()}_${pieceSeq}`,
    kind: def.kind,
    name: def.name,
    cells: def.cells,
    color: def.color,
    rows: maxR + 1,
    cols: maxC + 1,
    rotation: 0,
  };
}

/**
 * Standard 7-Bag shuffled Tetromino generator so players never get unfair droughts.
 */
export function createShuffledBag(): TetrominoPiece[] {
  const kinds = [...TETROMINO_KINDS];
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  return kinds.map((k) => createPiece(k));
}

export function drawNextFromBag(bag: TetrominoPiece[]): {
  piece: TetrominoPiece;
  nextBag: TetrominoPiece[];
} {
  const working = bag.length > 0 ? [...bag] : createShuffledBag();
  const piece = working.shift()!;
  if (working.length < 4) {
    working.push(...createShuffledBag());
  }
  return { piece, nextBag: working };
}

export interface StageConfig {
  stage: number;
  title: string;
  targetLines: number;
  winPointsReward: number;
  winCoinsReward: number;
}

const STAGE_TITLES = [
  'Sapphire Entry',
  'Twin Prism',
  'Emerald Rush',
  'Ruby Storm',
  'Golden Crown',
  'Neon Cascade',
  'Cosmic Grid',
];

export function getStageConfig(stage: number): StageConfig {
  const s = Math.max(1, Math.floor(stage));
  const title = STAGE_TITLES[s - 1] ?? `Prism Master ${s}`;
  if (s === 1) {
    return { stage: 1, title, targetLines: 5, winPointsReward: 500, winCoinsReward: 35 };
  }
  if (s === 2) {
    return { stage: 2, title, targetLines: 8, winPointsReward: 800, winCoinsReward: 50 };
  }
  if (s === 3) {
    return { stage: 3, title, targetLines: 10, winPointsReward: 1200, winCoinsReward: 70 };
  }
  return {
    stage: s,
    title,
    targetLines: Math.min(24, 10 + (s - 3) * 2),
    winPointsReward: 1200 + (s - 3) * 450,
    winCoinsReward: 70 + (s - 3) * 20,
  };
}

export function isStageCompleted(stage: number, stageLinesCleared: number): boolean {
  return stageLinesCleared >= getStageConfig(stage).targetLines;
}

/**
 * Gravity drop speed in rows per second, scaling smoothly with player level and active stage.
 */
export function getFallSpeedForLevel(level: number, stage = 1): number {
  return Math.min(6.0, 1.45 + Math.max(0, level - 1) * 0.24 + Math.max(0, stage - 1) * 0.26);
}

export function canPlacePiece(
  board: BoardGrid,
  piece: TetrominoPiece,
  anchorRow: number,
  anchorCol: number,
): boolean {
  for (const [dr, dc] of piece.cells) {
    const r = anchorRow + dr;
    const c = anchorCol + dc;
    if (r < 0 || r >= BOARD_ROWS || c < 0 || c >= BOARD_COLS) return false;
    if (board[r][c] !== null) return false;
  }
  return true;
}

export function computeLandingRow(
  board: BoardGrid,
  piece: TetrominoPiece,
  startRow: number,
  anchorCol: number,
): number {
  if (!canPlacePiece(board, piece, startRow, anchorCol)) return -1;
  let r = startRow;
  while (canPlacePiece(board, piece, r + 1, anchorCol)) {
    r += 1;
  }
  return r;
}

export function findSpawnCol(board: BoardGrid, piece: TetrominoPiece): number {
  const center = Math.max(
    0,
    Math.min(BOARD_COLS - piece.cols, Math.floor((BOARD_COLS - piece.cols) / 2)),
  );
  if (canPlacePiece(board, piece, 0, center)) return center;
  for (let off = 1; off < BOARD_COLS; off++) {
    if (center - off >= 0 && canPlacePiece(board, piece, 0, center - off)) {
      return center - off;
    }
    if (center + off <= BOARD_COLS - piece.cols && canPlacePiece(board, piece, 0, center + off)) {
      return center + off;
    }
  }
  return -1;
}

export function hasStackReachedTop(board: BoardGrid): boolean {
  return board[0].some((cell) => cell !== null);
}

export function rotatePieceMatrix(
  piece: TetrominoPiece,
  direction: 1 | -1 = 1,
): TetrominoPiece {
  if (piece.kind === 'O') return piece;

  const raw = piece.cells.map(([r, c]) =>
    direction === 1
      ? ([c, piece.rows - 1 - r] as const)
      : ([piece.cols - 1 - c, r] as const),
  );

  let minR = Infinity;
  let minC = Infinity;
  for (const [r, c] of raw) {
    if (r < minR) minR = r;
    if (c < minC) minC = c;
  }

  let maxR = 0;
  let maxC = 0;
  const normalized: CellCoord[] = raw.map(([r, c]) => {
    const nr = r - minR;
    const nc = c - minC;
    if (nr > maxR) maxR = nr;
    if (nc > maxC) maxC = nc;
    return [nr, nc];
  });

  return {
    ...piece,
    cells: normalized,
    rows: maxR + 1,
    cols: maxC + 1,
    rotation: (((piece.rotation + direction) % 4 + 4) % 4) as 0 | 1 | 2 | 3,
  };
}

export function tryRotateWithKicks(
  board: BoardGrid,
  piece: TetrominoPiece,
  row: number,
  col: number,
  direction: 1 | -1 = 1,
): { piece: TetrominoPiece; row: number; col: number } | null {
  const rotated = rotatePieceMatrix(piece, direction);
  const offsets: Array<[number, number]> = [
    [0, 0],
    [0, -1],
    [0, 1],
    [0, -2],
    [0, 2],
    [0, -3],
    [0, 3],
    [-1, 0],
    [-1, -1],
    [-1, 1],
  ];
  for (const [dr, dc] of offsets) {
    const testR = row + dr;
    const testC = col + dc;
    if (canPlacePiece(board, rotated, testR, testC)) {
      return { piece: rotated, row: testR, col: testC };
    }
  }
  return null;
}

export function findFullRows(board: BoardGrid): number[] {
  const fullRows: number[] = [];
  for (let r = 0; r < BOARD_ROWS; r++) {
    if (board[r].every((cell) => cell !== null)) {
      fullRows.push(r);
    }
  }
  return fullRows;
}

export function previewGhostAndClear(
  board: BoardGrid,
  piece: TetrominoPiece,
  currentRow: number,
  currentCol: number,
): { valid: boolean; dropRow: number; willClearRows: number[] } {
  const dropRow = computeLandingRow(board, piece, currentRow, currentCol);
  if (dropRow < 0) return { valid: false, dropRow: -1, willClearRows: [] };

  const sim = cloneBoard(board);
  for (const [dr, dc] of piece.cells) {
    sim[dropRow + dr][currentCol + dc] = piece.color;
  }
  return {
    valid: true,
    dropRow,
    willClearRows: findFullRows(sim),
  };
}

export function lockPieceOntoBoard(
  board: BoardGrid,
  piece: TetrominoPiece,
  lockRow: number,
  lockCol: number,
): { nextBoard: BoardGrid; fullRows: number[]; placePoints: number } {
  const nextBoard = cloneBoard(board);
  for (const [dr, dc] of piece.cells) {
    nextBoard[lockRow + dr][lockCol + dc] = piece.color;
  }
  return {
    nextBoard,
    fullRows: findFullRows(nextBoard),
    placePoints: piece.cells.length * 10,
  };
}

export interface ClearRowsOutcome {
  nextBoard: BoardGrid;
  rowDropOffsets: Record<number, number>;
  clearedCells: Array<{ row: number; col: number; color: BlockColor }>;
  clearedRowCount: number;
  pointsEarned: number;
  coinsEarned: number;
  nextCombo: number;
}

const LINE_CLEAR_BASE_POINTS = [0, 100, 300, 500, 800];

/**
 * Clears completed horizontal rows and shifts all upper rows cleanly downward
 * preserving row geometry (classic Tetromino line-collapse physics).
 */
export function clearFullRowsAndCollapse(
  board: BoardGrid,
  fullRows: number[],
  level: number,
  currentCombo: number,
): ClearRowsOutcome {
  if (fullRows.length === 0) {
    return {
      nextBoard: board,
      rowDropOffsets: {},
      clearedCells: [],
      clearedRowCount: 0,
      pointsEarned: 0,
      coinsEarned: 0,
      nextCombo: 0,
    };
  }

  const rowSet = new Set(fullRows);
  const clearedCells: Array<{ row: number; col: number; color: BlockColor }> = [];
  for (const r of fullRows) {
    for (let c = 0; c < BOARD_COLS; c++) {
      const color = board[r][c];
      if (color) clearedCells.push({ row: r, col: c, color });
    }
  }

  const rowDropOffsets: Record<number, number> = {};
  const survivingRows: BoardGrid = [];
  for (let r = 0; r < BOARD_ROWS; r++) {
    if (rowSet.has(r)) continue;
    let belowCleared = 0;
    for (const cr of fullRows) {
      if (cr > r) belowCleared += 1;
    }
    const destRow = r + belowCleared;
    if (belowCleared > 0) {
      rowDropOffsets[destRow] = belowCleared;
    }
    survivingRows.push([...board[r]]);
  }

  const missingCount = BOARD_ROWS - survivingRows.length;
  const freshEmpty = Array.from({ length: missingCount }, () =>
    Array.from({ length: BOARD_COLS }, () => null as BlockColor | null),
  );

  const count = Math.min(4, fullRows.length);
  const nextCombo = currentCombo + 1;
  const basePts = (LINE_CLEAR_BASE_POINTS[count] ?? count * 250) * Math.max(1, level);
  const comboBonus = nextCombo > 1 ? (nextCombo - 1) * 75 : 0;
  const coinsEarned = fullRows.length * 6 + (fullRows.length >= 2 ? fullRows.length * 3 : 0) + (nextCombo > 1 ? 5 : 0);

  return {
    nextBoard: [...freshEmpty, ...survivingRows],
    rowDropOffsets,
    clearedCells,
    clearedRowCount: fullRows.length,
    pointsEarned: basePts + comboBonus,
    coinsEarned,
    nextCombo,
  };
}

/**
 * Blast Hammer booster: clears a 3x3 zone around the tapped cell (and compacts rows cleanly).
 */
export function applyBlastHammer(
  board: BoardGrid,
  centerRow: number,
  centerCol: number,
): {
  nextBoard: BoardGrid;
  smashedCells: Array<{ row: number; col: number; color: BlockColor }>;
} {
  const nextBoard = cloneBoard(board);
  const smashedCells: Array<{ row: number; col: number; color: BlockColor }> = [];

  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const r = centerRow + dr;
      const c = centerCol + dc;
      if (r >= 0 && r < BOARD_ROWS && c >= 0 && c < BOARD_COLS) {
        const val = nextBoard[r][c];
        if (val !== null) {
          smashedCells.push({ row: r, col: c, color: val });
          nextBoard[r][c] = null;
        }
      }
    }
  }

  return { nextBoard, smashedCells };
}

export function xpRequiredForLevel(level: number): number {
  return 600 + (level - 1) * 250;
}
