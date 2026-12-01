import type { BlockColor } from '../theme/palette';
import type { CellCoord, TetrominoKind } from './types';

export interface TetrominoDef {
  kind: TetrominoKind;
  name: string;
  color: BlockColor;
  cells: CellCoord[];
}

// Color assignments match the reference screenshot:
// T = Gold Yellow, L = Emerald Green, J = Ruby Red, I = Azure Blue
export const TETROMINO_DEFS: Record<TetrominoKind, TetrominoDef> = {
  T: {
    kind: 'T',
    name: 'T-Prism',
    color: 'yellow',
    cells: [
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 1],
    ],
  },
  L: {
    kind: 'L',
    name: 'L-Prism',
    color: 'green',
    cells: [
      [0, 0],
      [1, 0],
      [2, 0],
      [2, 1],
    ],
  },
  J: {
    kind: 'J',
    name: 'J-Prism',
    color: 'red',
    cells: [
      [0, 1],
      [1, 1],
      [2, 0],
      [2, 1],
    ],
  },
  I: {
    kind: 'I',
    name: 'I-Beam',
    color: 'blue',
    cells: [
      [0, 0],
      [0, 1],
      [0, 2],
      [0, 3],
    ],
  },
  O: {
    kind: 'O',
    name: 'O-Cube',
    color: 'cyan',
    cells: [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ],
  },
  S: {
    kind: 'S',
    name: 'S-Step',
    color: 'purple',
    cells: [
      [0, 1],
      [0, 2],
      [1, 0],
      [1, 1],
    ],
  },
  Z: {
    kind: 'Z',
    name: 'Z-Step',
    color: 'orange',
    cells: [
      [0, 0],
      [0, 1],
      [1, 1],
      [1, 2],
    ],
  },
};

export const TETROMINO_KINDS: TetrominoKind[] = ['T', 'L', 'J', 'I', 'O', 'S', 'Z'];

