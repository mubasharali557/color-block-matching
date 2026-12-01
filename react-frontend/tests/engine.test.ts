import assert from 'node:assert/strict';
import {
  applyBlastHammer,
  BOARD_COLS,
  BOARD_ROWS,
  canPlacePiece,
  clearFullRowsAndCollapse,
  computeLandingRow,
  createEmptyBoard,
  createPiece,
  createShuffledBag,
  drawNextFromBag,
  findFullRows,
  findSpawnCol,
  getFallSpeedForLevel,
  getStageConfig,
  hasStackReachedTop,
  isStageCompleted,
  lockPieceOntoBoard,
  previewGhostAndClear,
  rotatePieceMatrix,
  tryRotateWithKicks,
} from '../src/game/engine';

// 1. 7-bag fair randomizer yields all 7 classic Tetromino kinds without repeats inside one bag
const bag = createShuffledBag();
assert.equal(bag.length, 7);
assert.equal(new Set(bag.map((p) => p.kind)).size, 7);

const drawn = drawNextFromBag(bag);
assert.ok(drawn.piece);
assert.ok(drawn.nextBag.length >= 6);

// 2. Empty 12x16 board gravity lands at bottom rows cleanly
const empty = createEmptyBoard();
assert.equal(BOARD_COLS, 12);
assert.equal(BOARD_ROWS, 16);
assert.equal(empty.length, BOARD_ROWS);
assert.equal(empty[0].length, BOARD_COLS);

const goldT = createPiece('T');
assert.equal(goldT.color, 'yellow');
assert.equal(computeLandingRow(empty, goldT, 0, 4), BOARD_ROWS - 2);

// 3. T-cavity scenario: double line clear!
const bottomRow = BOARD_ROWS - 1;
const upperClearRow = BOARD_ROWS - 2;
const overhangRow = BOARD_ROWS - 4;
const cavityBoard = createEmptyBoard();
for (let c = 0; c < BOARD_COLS; c++) {
  if (c !== 5) cavityBoard[bottomRow][c] = 'red';
  if (c < 4 || c > 6) cavityBoard[upperClearRow][c] = 'green';
}
cavityBoard[bottomRow][5] = null; // T tip hole at (bottomRow, 5), T bar holes at (upperClearRow, 4..6)

const landingRow = computeLandingRow(cavityBoard, goldT, 0, 4);
assert.equal(landingRow, upperClearRow);
const preview = previewGhostAndClear(cavityBoard, goldT, 0, 4);
assert.equal(preview.valid, true);
assert.deepEqual(preview.willClearRows, [upperClearRow, bottomRow]);

const locked = lockPieceOntoBoard(cavityBoard, goldT, landingRow, 4);
assert.equal(locked.placePoints, 0);
assert.deepEqual(locked.fullRows, [upperClearRow, bottomRow]);

// Locking a block without forming a full line awards zero points
const noLineLocked = lockPieceOntoBoard(empty, goldT, BOARD_ROWS - 2, 4);
assert.equal(noLineLocked.fullRows.length, 0);
assert.equal(noLineLocked.placePoints, 0);
assert.equal(clearFullRowsAndCollapse(noLineLocked.nextBoard, [], 1, 0).pointsEarned, 0);

// Place an overhang marker so we verify classic rigid row-collapse (shifts down by 2 rows)
locked.nextBoard[overhangRow][0] = 'blue';
const cleared = clearFullRowsAndCollapse(locked.nextBoard, locked.fullRows, 1, 0);
assert.equal(cleared.clearedRowCount, 2);
assert.equal(cleared.nextCombo, 1);
assert.equal(cleared.pointsEarned, 350);
assert.ok(cleared.coinsEarned > 0);
assert.equal(cleared.nextBoard[overhangRow + 2][0], 'blue');
assert.equal(cleared.nextBoard[overhangRow][0], null);
assert.equal(cleared.rowDropOffsets[overhangRow + 2], 2);

// Single complete line awards 150 points
const singleRowBoard = createEmptyBoard();
for (let c = 0; c < BOARD_COLS; c++) singleRowBoard[BOARD_ROWS - 1][c] = 'red';
const singleCleared = clearFullRowsAndCollapse(singleRowBoard, [BOARD_ROWS - 1], 1, 0);
assert.equal(singleCleared.pointsEarned, 150);

// 4. Rotation & horizontal wall kick near right border
const blueI = createPiece('I'); // 1x4 horizontal
assert.equal(blueI.color, 'blue');
const vertI = rotatePieceMatrix(blueI, 1);
assert.equal(vertI.rows, 4);
assert.equal(vertI.cols, 1);

const kickRes = tryRotateWithKicks(empty, vertI, 3, BOARD_COLS - 1, 1);
if (!kickRes) {
  assert.fail('Expected wall kick rotation to succeed');
}
assert.equal(kickRes.piece.cols, 4);
assert.equal(canPlacePiece(empty, kickRes.piece, kickRes.row, kickRes.col), true);

// 5. Spawn col & top limit Game Over detection
assert.equal(findSpawnCol(empty, goldT) >= 0, true);
const topBlocked = createEmptyBoard();
for (let c = 0; c < BOARD_COLS; c++) topBlocked[0][c] = 'red';
assert.equal(hasStackReachedTop(topBlocked), true);
assert.equal(findSpawnCol(topBlocked, goldT), -1);

// 6. Progressive level speed scaling
assert.ok(getFallSpeedForLevel(4) > getFallSpeedForLevel(1));

// 7. Blast Hammer clears 3x3 zone cleanly
const blastBoard = createEmptyBoard();
blastBoard[upperClearRow][5] = 'red';
blastBoard[bottomRow][5] = 'green';
blastBoard[bottomRow][6] = 'blue';
const blast = applyBlastHammer(blastBoard, bottomRow, 5);
assert.equal(blast.smashedCells.length, 3);
assert.equal(findFullRows(blast.nextBoard).length, 0);

// 8. Stage progression (+1,000 points per stage), completion boundary, and speed scaling
const s1 = getStageConfig(1);
const s2 = getStageConfig(2);
const s3 = getStageConfig(3);
const s10 = getStageConfig(10);
assert.equal(s1.stage, 1);
assert.equal(s1.targetScore, 1000);
assert.equal(s2.targetScore, 2000);
assert.equal(s3.targetScore, 3000);
assert.equal(s10.targetScore, 10000);
assert.equal(isStageCompleted(1, 150), false);
assert.equal(isStageCompleted(1, 999), false);
assert.equal(isStageCompleted(1, 1000), true);
assert.equal(isStageCompleted(2, 1999), false);
assert.equal(isStageCompleted(2, 2000), true);
assert.ok(getFallSpeedForLevel(1, 3) > getFallSpeedForLevel(1, 1));

console.log('ALL_NEW_BEVEL_TETROMINO_ENGINE_TESTS_PASSED');
