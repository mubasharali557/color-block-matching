import type { CellCoord } from './types';

export interface ShapeTemplate {
  id: string;
  name: string;
  weight: number;
  cells: CellCoord[];
}

export const SHAPE_TEMPLATES: ShapeTemplate[] = [
  // Single & Dominoes
  { id: 'dot1', name: 'Single', weight: 6, cells: [[0, 0]] },
  { id: 'domino_h', name: 'Domino H', weight: 9, cells: [[0, 0], [0, 1]] },
  { id: 'domino_v', name: 'Domino V', weight: 9, cells: [[0, 0], [1, 0]] },

  // Lines 3, 4, 5
  { id: 'bar3_h', name: 'Bar 3H', weight: 10, cells: [[0, 0], [0, 1], [0, 2]] },
  { id: 'bar3_v', name: 'Bar 3V', weight: 10, cells: [[0, 0], [1, 0], [2, 0]] },
  { id: 'bar4_h', name: 'Bar 4H', weight: 7, cells: [[0, 0], [0, 1], [0, 2], [0, 3]] },
  { id: 'bar4_v', name: 'Bar 4V', weight: 7, cells: [[0, 0], [1, 0], [2, 0], [3, 0]] },
  { id: 'bar5_h', name: 'Bar 5H', weight: 4, cells: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]] },
  { id: 'bar5_v', name: 'Bar 5V', weight: 4, cells: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]] },

  // Squares
  { id: 'sq2', name: 'Square 2x2', weight: 11, cells: [[0, 0], [0, 1], [1, 0], [1, 1]] },
  {
    id: 'sq3',
    name: 'Square 3x3',
    weight: 4,
    cells: [
      [0, 0], [0, 1], [0, 2],
      [1, 0], [1, 1], [1, 2],
      [2, 0], [2, 1], [2, 2],
    ],
  },

  // Small 2x2 Corners (3 cells)
  { id: 'corner_tl', name: 'Corner TL', weight: 8, cells: [[0, 0], [0, 1], [1, 0]] },
  { id: 'corner_tr', name: 'Corner TR', weight: 8, cells: [[0, 0], [0, 1], [1, 1]] },
  { id: 'corner_bl', name: 'Corner BL', weight: 8, cells: [[0, 0], [1, 0], [1, 1]] },
  { id: 'corner_br', name: 'Corner BR', weight: 8, cells: [[0, 1], [1, 0], [1, 1]] },

  // Big 3x3 L-Corners (5 cells)
  { id: 'big_l_1', name: 'Big L 1', weight: 5, cells: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]] },
  { id: 'big_l_2', name: 'Big L 2', weight: 5, cells: [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]] },
  { id: 'big_l_3', name: 'Big L 3', weight: 5, cells: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]] },
  { id: 'big_l_4', name: 'Big L 4', weight: 5, cells: [[0, 2], [1, 2], [2, 0], [2, 1], [2, 2]] },

  // T-Tetrominoes (4 cells)
  { id: 't_down', name: 'T Down', weight: 7, cells: [[0, 0], [0, 1], [0, 2], [1, 1]] },
  { id: 't_up', name: 'T Up', weight: 7, cells: [[0, 1], [1, 0], [1, 1], [1, 2]] },
  { id: 't_right', name: 'T Right', weight: 6, cells: [[0, 0], [1, 0], [2, 0], [1, 1]] },
  { id: 't_left', name: 'T Left', weight: 6, cells: [[0, 1], [1, 0], [1, 1], [2, 1]] },

  // L & J Tetrominoes (4 cells)
  { id: 'l_1', name: 'L Shape', weight: 7, cells: [[0, 0], [1, 0], [2, 0], [2, 1]] },
  { id: 'l_2', name: 'J Shape', weight: 7, cells: [[0, 1], [1, 1], [2, 0], [2, 1]] },
  { id: 'l_3', name: 'L Flat 1', weight: 7, cells: [[0, 0], [0, 1], [0, 2], [1, 0]] },
  { id: 'l_4', name: 'L Flat 2', weight: 7, cells: [[0, 2], [1, 0], [1, 1], [1, 2]] },

  // S & Z Tetrominoes
  { id: 's_h', name: 'S Shape', weight: 5, cells: [[0, 1], [0, 2], [1, 0], [1, 1]] },
  { id: 'z_h', name: 'Z Shape', weight: 5, cells: [[0, 0], [0, 1], [1, 1], [1, 2]] },
];

