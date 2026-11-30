import assert from 'node:assert/strict';
import {
  applyGravityCascade,
  applyHammerSmash,
  BOARD_SIZE,
  canPlacePiece,
  clearCompletedLinesAndCascade,
  computeGravityDropRow,
  computeLandingRowFrom,
  createEmptyBoard,
  findCompletedLines,
  findSpawnCol,
  generateTray,
  getFallSpeedForLevel,
  hasAnyValidMove,
  hasStackReachedTop,
  landPieceAtDropRow,
  previewGravityPlacement,
  rotatePieceCW,
  tryRotateFallingPiece,
} from '../src/game/engine';
import type { PieceShape } from '../src/game/types';

const singleDot: PieceShape = {
  uid: 'test_dot',
  templateId: 'dot1',
  name: 'Single',
  cells: [[0, 0]],
  color: 'blue',
  rows: 1,
  cols: 1,
};

const dominoV: PieceShape = {
  uid: 'test_domino_v',
  templateId: 'domino_v',
  name: 'Domino V',
  cells: [[0, 0], [1, 0]],
  color: 'yellow',
  rows: 2,
  cols: 1,
};

const bar3H: PieceShape = {
  uid: 'test_bar3',
  templateId: 'bar3_h',
  name: 'Bar 3H',
  cells: [[0, 0], [0, 1], [0, 2]],
  color: 'green',
  rows: 1,
  cols: 3,
};

// 1. Empty board: pieces fall all the way to the bottom row (row 7)
const empty = createEmptyBoard();
assert.equal(computeGravityDropRow(empty, singleDot, 3), 7);
assert.equal(computeGravityDropRow(empty, dominoV, 3), 6);
assert.equal(computeLandingRowFrom(empty, dominoV, 3, 2), 6);

// 2. Horizontal movement & stacking without overlapping or passing through existing blocks
const board = createEmptyBoard();
board[7][3] = 'red';
assert.equal(computeGravityDropRow(board, singleDot, 3), 6);
assert.equal(canPlacePiece(board, singleDot, 7, 3), false);
assert.equal(canPlacePiece(board, singleDot, 7, 2), true); // move left into open col 2

board[2][1] = 'purple';
assert.equal(computeGravityDropRow(board, singleDot, 1), 1);

board[0][1] = 'orange';
assert.equal(computeGravityDropRow(board, singleDot, 1), -1);

// 3. Rotation and wall-kick near right border
const rotated = rotatePieceCW(bar3H);
assert.equal(rotated.rows, 3);
assert.equal(rotated.cols, 1);

const kickTest = tryRotateFallingPiece(empty, rotated, 2, 7); // 3x1 vertical -> 1x3 horizontal kicked left from col 7 to 5
assert.ok(kickTest !== null);
assert.equal(kickTest.col, 5);
assert.equal(kickTest.piece.cols, 3);

// 4. Spawn column search
assert.equal(findSpawnCol(empty, bar3H), 2);

// 5. Progressive fall speed scaling across levels
assert.ok(getFallSpeedForLevel(3) > getFallSpeedForLevel(1));

// 6. Tray generation guarantees playable first piece
const tray = generateTray(empty, 1);
assert.equal(tray.length, 3);
assert.equal(hasAnyValidMove(empty, tray), true);

// 7. Bottom-row completion + lock/clear + gravity cascade
const bottomTest = createEmptyBoard();
for (let c = 0; c < BOARD_SIZE - 1; c++) {
  bottomTest[7][c] = 'red';
}
bottomTest[6][2] = 'purple';

const preview = previewGravityPlacement(bottomTest, singleDot, 7);
assert.equal(preview.valid, true);
assert.equal(preview.dropRow, 7);
assert.equal(preview.bottomCompleted, true);
assert.deepEqual(preview.clearedRows, [7]);

const landed = landPieceAtDropRow(bottomTest, singleDot, preview.dropRow, 7);
assert.equal(landed.bottomCompleted, true);
assert.deepEqual(landed.fullRows, [7]);

const cleared = clearCompletedLinesAndCascade(
  landed.landedBoard,
  landed.fullRows,
  landed.fullCols,
  0,
);
assert.equal(cleared.clearedCells.length, 8);
assert.equal(cleared.linePoints, 100);
assert.equal(cleared.nextCombo, 1);
assert.equal(cleared.cascadedBoard[7][2], 'purple');
assert.equal(cleared.cascadedBoard[6][2], null);

// 8. Hammer smash cascades upper blocks downward
const hammerBoard = createEmptyBoard();
hammerBoard[7][4] = 'yellow';
hammerBoard[6][4] = 'blue';
hammerBoard[5][4] = 'red';
const smash = applyHammerSmash(hammerBoard, 7, 4);
assert.equal(smash.smashedCells.length, 2);
assert.equal(smash.nextBoard[7][4], 'red');
assert.equal(findCompletedLines(smash.nextBoard).fullRows.length, 0);

// 9. Gravity cascade settles floating blocks
const cascadeBoard = createEmptyBoard();
cascadeBoard[5][0] = 'green';
const cascadeRes = applyGravityCascade(cascadeBoard);
assert.equal(cascadeRes.nextBoard[7][0], 'green');

// 10. Top-limit Game Over detection (row 0 touched) vs cleared column (not premature)
const safeBoard = createEmptyBoard();
safeBoard[1][2] = 'red';
assert.equal(hasStackReachedTop(safeBoard), false);

const topHitBoard = createEmptyBoard();
topHitBoard[0][2] = 'green';
assert.equal(hasStackReachedTop(topHitBoard), true);

// Completing vertical column 2 clears row 0 so Game Over does NOT trigger prematurely
const colClearBoard = createEmptyBoard();
for (let r = 1; r < BOARD_SIZE; r++) {
  colClearBoard[r][2] = 'blue';
}
const topLanded = landPieceAtDropRow(colClearBoard, singleDot, 0, 2);
assert.deepEqual(topLanded.fullCols, [2]);
const topCleared = clearCompletedLinesAndCascade(
  topLanded.landedBoard,
  topLanded.fullRows,
  topLanded.fullCols,
  0,
);
assert.equal(hasStackReachedTop(topCleared.cascadedBoard), false);

console.log('ALL_REACT_ENGINE_TESTS_PASSED');
