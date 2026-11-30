import { BLOCK_COLORS, type BlockColor } from '../theme/palette';
import { SHAPE_TEMPLATES, type ShapeTemplate } from './shapes';
import type { BoardGrid, CellCoord, PieceShape, TraySlots } from './types';

export const BOARD_SIZE = 8;

let pieceCounter = 0;

export function createEmptyBoard(): BoardGrid {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => null),
  );
}

export function cloneBoard(board: BoardGrid): BoardGrid {
  return board.map((row) => [...row]);
}

function templateToPiece(template: ShapeTemplate, color: BlockColor): PieceShape {
  let maxRow = 0;
  let maxCol = 0;
  for (const [r, c] of template.cells) {
    if (r > maxRow) maxRow = r;
    if (c > maxCol) maxCol = c;
  }
  pieceCounter += 1;
  return {
    uid: `piece_${Date.now()}_${pieceCounter}`,
    templateId: template.id,
    name: template.name,
    cells: template.cells,
    color,
    rows: maxRow + 1,
    cols: maxCol + 1,
  };
}

function getPoolForLevel(level: number): ShapeTemplate[] {
  if (level <= 1) {
    // Starter friendly shapes so players build momentum cleanly
    return SHAPE_TEMPLATES.filter((t) => t.cells.length <= 4 && !t.id.startsWith('s_') && !t.id.startsWith('z_'));
  }
  if (level === 2) {
    return SHAPE_TEMPLATES.filter((t) => t.cells.length <= 4 || t.id.startsWith('bar4'));
  }
  return SHAPE_TEMPLATES;
}

function pickWeightedTemplate(pool: ShapeTemplate[] = SHAPE_TEMPLATES): ShapeTemplate {
  const total = pool.reduce((sum, item) => sum + item.weight, 0);
  let roll = Math.random() * total;
  for (const item of pool) {
    roll -= item.weight;
    if (roll <= 0) return item;
  }
  return pool[0];
}

function pickRandomColor(exclude?: Set<BlockColor>): BlockColor {
  const candidates = exclude
    ? BLOCK_COLORS.filter((c) => !exclude.has(c))
    : BLOCK_COLORS;
  const list = candidates.length > 0 ? candidates : BLOCK_COLORS;
  return list[Math.floor(Math.random() * list.length)];
}

/**
 * Progressive gravity speed (rows per second) that scales with player level.
 */
export function getFallSpeedForLevel(level: number): number {
  return Math.min(4.6, 1.35 + Math.max(0, level - 1) * 0.28);
}

export function canPlacePiece(
  board: BoardGrid,
  piece: PieceShape,
  anchorRow: number,
  anchorCol: number,
): boolean {
  for (const [dr, dc] of piece.cells) {
    const r = anchorRow + dr;
    const c = anchorCol + dc;
    if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) return false;
    if (board[r][c] !== null) return false;
  }
  return true;
}

/**
 * Computes the lowest valid resting row straight beneath `(startRow, anchorCol)`
 * without overlapping or passing through any existing block.
 */
export function computeLandingRowFrom(
  board: BoardGrid,
  piece: PieceShape,
  startRow: number,
  anchorCol: number,
): number {
  if (!canPlacePiece(board, piece, startRow, anchorCol)) return -1;
  let r = startRow;
  while (
    r + piece.rows < BOARD_SIZE &&
    canPlacePiece(board, piece, r + 1, anchorCol)
  ) {
    r += 1;
  }
  return r;
}

export function computeGravityDropRow(
  board: BoardGrid,
  piece: PieceShape,
  anchorCol: number,
): number {
  return computeLandingRowFrom(board, piece, 0, anchorCol);
}

/**
 * Rotates a piece 90 degrees clockwise and normalizes its cells to `(0, 0)`.
 */
export function rotatePieceCW(piece: PieceShape): PieceShape {
  const rotatedRaw = piece.cells.map(([r, c]) => [c, piece.rows - 1 - r] as const);
  let minR = Infinity;
  let minC = Infinity;
  for (const [r, c] of rotatedRaw) {
    if (r < minR) minR = r;
    if (c < minC) minC = c;
  }

  let maxR = 0;
  let maxC = 0;
  const normalized: CellCoord[] = rotatedRaw.map(([r, c]) => {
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
  };
}

/**
 * Attempts to rotate a falling piece clockwise with gentle horizontal wall-kicks
 * (`0, -1, +1, -2, +2`) so rotations near walls or stacks feel responsive.
 */
export function tryRotateFallingPiece(
  board: BoardGrid,
  piece: PieceShape,
  row: number,
  col: number,
): { piece: PieceShape; col: number } | null {
  const rotated = rotatePieceCW(piece);
  const kicks = [0, -1, 1, -2, 2];
  for (const dc of kicks) {
    const testCol = col + dc;
    if (canPlacePiece(board, rotated, row, testCol)) {
      return { piece: rotated, col: testCol };
    }
  }
  return null;
}

/**
 * Returns true if any locked block on the board touches the top limit row (row 0).
 */
export function hasStackReachedTop(board: BoardGrid): boolean {
  return board[0].some((cell) => cell !== null);
}

/**
 * Finds the best spawn column near top-center for a newly spawned piece,
 * preferring columns with at least 1 row of vertical headroom so spawns aren't unfairly trapped.
 */
export function findSpawnCol(board: BoardGrid, piece: PieceShape): number {
  const center = Math.max(0, Math.min(BOARD_SIZE - piece.cols, Math.floor((BOARD_SIZE - piece.cols) / 2)));

  // Pass 1: prefer columns where row 0 AND row 1 are open (at least 1 row to fall)
  const hasHeadroom = (col: number) =>
    canPlacePiece(board, piece, 0, col) &&
    (piece.rows >= BOARD_SIZE || canPlacePiece(board, piece, 1, col));

  if (hasHeadroom(center)) return center;
  for (let offset = 1; offset < BOARD_SIZE; offset++) {
    if (center - offset >= 0 && hasHeadroom(center - offset)) return center - offset;
    if (center + offset <= BOARD_SIZE - piece.cols && hasHeadroom(center + offset)) {
      return center + offset;
    }
  }

  // Pass 2: fallback to any valid row 0 slot
  if (canPlacePiece(board, piece, 0, center)) return center;
  for (let offset = 1; offset < BOARD_SIZE; offset++) {
    if (center - offset >= 0 && canPlacePiece(board, piece, 0, center - offset)) {
      return center - offset;
    }
    if (center + offset <= BOARD_SIZE - piece.cols && canPlacePiece(board, piece, 0, center + offset)) {
      return center + offset;
    }
  }
  return -1;
}

export function canPieceFitAnywhere(board: BoardGrid, piece: PieceShape): boolean {
  for (let c = 0; c <= BOARD_SIZE - piece.cols; c++) {
    if (computeGravityDropRow(board, piece, c) >= 0) return true;
  }
  return false;
}

export function hasAnyValidMove(board: BoardGrid, tray: TraySlots): boolean {
  return tray.some((piece) => piece !== null && canPieceFitAnywhere(board, piece));
}

export function generateSingleQueuePiece(
  board: BoardGrid,
  level = 1,
  excludeColor?: BlockColor,
): PieceShape {
  const pool = getPoolForLevel(level);
  const used = excludeColor ? new Set([excludeColor]) : undefined;
  const color = pickRandomColor(used);
  const candidate = templateToPiece(pickWeightedTemplate(pool), color);
  if (canPieceFitAnywhere(board, candidate)) return candidate;

  const fitting = pool.filter((t) => canPieceFitAnywhere(board, templateToPiece(t, color)));
  if (fitting.length > 0) {
    return templateToPiece(pickWeightedTemplate(fitting), color);
  }
  return candidate;
}

export function generateTray(board: BoardGrid, level = 1): TraySlots {
  const pool = getPoolForLevel(level);
  const usedColors = new Set<BlockColor>();
  const pieces: PieceShape[] = [];

  for (let i = 0; i < 3; i++) {
    const color = pickRandomColor(usedColors);
    usedColors.add(color);
    const tpl = pickWeightedTemplate(pool);
    pieces.push(templateToPiece(tpl, color));
  }

  if (!canPieceFitAnywhere(board, pieces[0])) {
    const fittingTemplates = pool.filter((t) =>
      canPieceFitAnywhere(board, templateToPiece(t, 'blue')),
    );
    if (fittingTemplates.length > 0) {
      const safeTpl = pickWeightedTemplate(fittingTemplates);
      pieces[0] = templateToPiece(safeTpl, pieces[0].color);
    }
  }

  return [pieces[0], pieces[1], pieces[2]];
}

export interface GravityPlacementPreview {
  valid: boolean;
  dropRow: number;
  clearedRows: number[];
  clearedCols: number[];
  bottomCompleted: boolean;
}

export function previewLandingFrom(
  board: BoardGrid,
  piece: PieceShape,
  currentRow: number,
  anchorCol: number,
): GravityPlacementPreview {
  const clampedCol = Math.max(0, Math.min(BOARD_SIZE - piece.cols, anchorCol));
  const dropRow = computeLandingRowFrom(board, piece, currentRow, clampedCol);
  if (dropRow < 0) {
    return {
      valid: false,
      dropRow: -1,
      clearedRows: [],
      clearedCols: [],
      bottomCompleted: false,
    };
  }

  const simulated = cloneBoard(board);
  for (const [dr, dc] of piece.cells) {
    simulated[dropRow + dr][clampedCol + dc] = piece.color;
  }

  const { fullRows, fullCols } = findCompletedLines(simulated);
  return {
    valid: true,
    dropRow,
    clearedRows: fullRows,
    clearedCols: fullCols,
    bottomCompleted: fullRows.includes(BOARD_SIZE - 1),
  };
}

export function previewGravityPlacement(
  board: BoardGrid,
  piece: PieceShape,
  anchorCol: number,
): GravityPlacementPreview {
  return previewLandingFrom(board, piece, 0, anchorCol);
}

export function findCompletedLines(board: BoardGrid): {
  fullRows: number[];
  fullCols: number[];
} {
  const fullRows: number[] = [];
  const fullCols: number[] = [];

  for (let r = 0; r < BOARD_SIZE; r++) {
    if (board[r].every((cell) => cell !== null)) {
      fullRows.push(r);
    }
  }

  for (let c = 0; c < BOARD_SIZE; c++) {
    let full = true;
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (board[r][c] === null) {
        full = false;
        break;
      }
    }
    if (full) fullCols.push(c);
  }

  return { fullRows, fullCols };
}

export interface CascadeResult {
  nextBoard: BoardGrid;
  droppedOffsets: Record<string, number>;
  didMove: boolean;
}

export function applyGravityCascade(board: BoardGrid): CascadeResult {
  const nextBoard = createEmptyBoard();
  const droppedOffsets: Record<string, number> = {};
  let didMove = false;

  for (let c = 0; c < BOARD_SIZE; c++) {
    let writeRow = BOARD_SIZE - 1;
    for (let r = BOARD_SIZE - 1; r >= 0; r--) {
      const val = board[r][c];
      if (val !== null) {
        nextBoard[writeRow][c] = val;
        const delta = writeRow - r;
        if (delta > 0) {
          droppedOffsets[`${writeRow},${c}`] = delta;
          didMove = true;
        }
        writeRow -= 1;
      }
    }
  }

  return { nextBoard, droppedOffsets, didMove };
}

export interface LandedPieceResult {
  landedBoard: BoardGrid;
  fullRows: number[];
  fullCols: number[];
  bottomCompleted: boolean;
  placePoints: number;
}

export function landPieceAtDropRow(
  board: BoardGrid,
  piece: PieceShape,
  dropRow: number,
  anchorCol: number,
): LandedPieceResult {
  const landedBoard = cloneBoard(board);
  for (const [dr, dc] of piece.cells) {
    landedBoard[dropRow + dr][anchorCol + dc] = piece.color;
  }
  const { fullRows, fullCols } = findCompletedLines(landedBoard);
  return {
    landedBoard,
    fullRows,
    fullCols,
    bottomCompleted: fullRows.includes(BOARD_SIZE - 1),
    placePoints: piece.cells.length * 10,
  };
}

export interface LineClearStepResult {
  clearedBoard: BoardGrid;
  cascadedBoard: BoardGrid;
  droppedOffsets: Record<string, number>;
  clearedCells: Array<{ row: number; col: number; color: BlockColor }>;
  linesCleared: number;
  linePoints: number;
  coinsEarned: number;
  nextCombo: number;
}

export function clearCompletedLinesAndCascade(
  board: BoardGrid,
  fullRows: number[],
  fullCols: number[],
  currentCombo: number,
): LineClearStepResult {
  const clearedBoard = cloneBoard(board);
  const clearedSet = new Set<string>();
  const clearedCells: Array<{ row: number; col: number; color: BlockColor }> = [];

  for (const r of fullRows) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const key = `${r},${c}`;
      if (!clearedSet.has(key)) {
        clearedSet.add(key);
        const col = clearedBoard[r][c];
        if (col) clearedCells.push({ row: r, col: c, color: col });
      }
    }
  }

  for (const c of fullCols) {
    for (let r = 0; r < BOARD_SIZE; r++) {
      const key = `${r},${c}`;
      if (!clearedSet.has(key)) {
        clearedSet.add(key);
        const col = clearedBoard[r][c];
        if (col) clearedCells.push({ row: r, col: c, color: col });
      }
    }
  }

  for (const item of clearedCells) {
    clearedBoard[item.row][item.col] = null;
  }

  const linesCleared = fullRows.length + fullCols.length;
  const nextCombo = linesCleared > 0 ? currentCombo + 1 : 0;
  const lineBonus = linesCleared > 0 ? linesCleared * linesCleared * 100 : 0;
  const comboBonus = linesCleared > 0 && nextCombo > 1 ? (nextCombo - 1) * 75 : 0;
  const coinsEarned = linesCleared > 0 ? linesCleared * 5 + (nextCombo > 1 ? 5 : 0) : 0;

  const { nextBoard: cascadedBoard, droppedOffsets } = applyGravityCascade(clearedBoard);

  return {
    clearedBoard,
    cascadedBoard,
    droppedOffsets,
    clearedCells,
    linesCleared,
    linePoints: lineBonus + comboBonus,
    coinsEarned,
    nextCombo,
  };
}

export function applyHammerSmash(
  board: BoardGrid,
  centerRow: number,
  centerCol: number,
): {
  nextBoard: BoardGrid;
  droppedOffsets: Record<string, number>;
  smashedCells: Array<{ row: number; col: number; color: BlockColor }>;
} {
  const smashedBoard = cloneBoard(board);
  const smashedCells: Array<{ row: number; col: number; color: BlockColor }> = [];

  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const r = centerRow + dr;
      const c = centerCol + dc;
      if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE) {
        const val = smashedBoard[r][c];
        if (val !== null) {
          smashedCells.push({ row: r, col: c, color: val });
          smashedBoard[r][c] = null;
        }
      }
    }
  }

  const { nextBoard, droppedOffsets } = applyGravityCascade(smashedBoard);
  return { nextBoard, droppedOffsets, smashedCells };
}

export function xpRequiredForLevel(level: number): number {
  return 600 + (level - 1) * 250;
}
