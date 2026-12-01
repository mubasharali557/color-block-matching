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

// 2. Empty 8x12 board gravity lands at bottom rows cleanly
const empty = createEmptyBoard();
assert.equal(empty.length, BOARD_ROWS);
assert.equal(empty[0].length, BOARD_COLS);

const goldT = createPiece('T');
assert.equal(goldT.color, 'yellow');
assert.equal(computeLandingRow(empty, goldT, 0, 2), BOARD_ROWS - 2);

// 3. Reference image T-cavity scenario: double line clear!
const cavityBoard = createEmptyBoard();
// Bottom row 11: [green, red, red, red, blue, green, blue, blue] -> already full example, fill row 10 & 9 leaving exact T cavity at cols 2..4!
for (let c = 0; c < BOARD_COLS; c++) {
  if (c !== 3) cavityBoard[11][c] = 'red';
  if (c < 2 || c > 4) cavityBoard[10][c] = 'green';
}
cavityBoard[11][3] = null; // T tip hole at (11, 3), T bar holes at (10, 2..4)

const landingRow = computeLandingRow(cavityBoard, goldT, 0, 2);
assert.equal(landingRow, 10);
const preview = previewGhostAndClear(cavityBoard, goldT, 0, 2);
assert.equal(preview.valid, true);
assert.deepEqual(preview.willClearRows, [10, 11]);

const locked = lockPieceOntoBoard(cavityBoard, goldT, landingRow, 2);
assert.deepEqual(locked.fullRows, [10, 11]);

// Place an overhang marker in row 8 so we verify classic rigid row-collapse (row 8 shifts down by 2 to row 10)
locked.nextBoard[8][0] = 'blue';
const cleared = clearFullRowsAndCollapse(locked.nextBoard, locked.fullRows, 1, 0);
assert.equal(cleared.clearedRowCount, 2);
assert.equal(cleared.nextCombo, 1);
assert.ok(cleared.pointsEarned >= 300);
assert.ok(cleared.coinsEarned > 0);
assert.equal(cleared.nextBoard[10][0], 'blue');
assert.equal(cleared.nextBoard[8][0], null);
assert.equal(cleared.rowDropOffsets[10], 2);

// 4. Rotation & horizontal wall kick near right border
const blueI = createPiece('I'); // 1x4 horizontal
assert.equal(blueI.color, 'blue');
const vertI = rotatePieceMatrix(blueI, 1);
assert.equal(vertI.rows, 4);
assert.equal(vertI.cols, 1);

const kickRes = tryRotateWithKicks(empty, vertI, 3, BOARD_COLS - 1, 1);
assert.ok(kickRes !== null);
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
blastBoard[10][3] = 'red';
blastBoard[11][3] = 'green';
blastBoard[11][4] = 'blue';
const blast = applyBlastHammer(blastBoard, 11, 3);
assert.equal(blast.smashedCells.length, 3);
assert.equal(findFullRows(blast.nextBoard).length, 0);

// 8. Stage progression, winning points rewards, and next-stage speed scaling
const s1 = getStageConfig(1);
const s2 = getStageConfig(2);
assert.equal(s1.stage, 1);
assert.equal(s1.targetLines, 5);
assert.equal(s1.winPointsReward, 500);
assert.ok(s2.winPointsReward > s1.winPointsReward);
assert.equal(isStageCompleted(1, 4), false);
assert.equal(isStageCompleted(1, 5), true);
assert.ok(getFallSpeedForLevel(1, 3) > getFallSpeedForLevel(1, 1));

console.log('ALL_NEW_BEVEL_TETROMINO_ENGINE_TESTS_PASSED');
