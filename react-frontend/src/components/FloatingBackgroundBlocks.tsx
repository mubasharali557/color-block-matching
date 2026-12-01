import type { CSSProperties } from 'react';
import { BLOCK_META, type BlockColor } from '../theme/palette';

interface ClusterSpec {
  id: string;
  color: BlockColor;
  cells: Array<[number, number]>;
  className: string;
  baseRotate: number;
  floatY: number;
  duration: number;
  delay: number;
  cellSizeClass: string;
}

const FLOATING_CLUSTERS: ClusterSpec[] = [
  {
    id: 'top-left-gold-t',
    color: 'yellow',
    cells: [
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 1],
    ],
    className: 'top-[20%] -left-1 sm:left-3',
    baseRotate: -12,
    floatY: -9,
    duration: 4.8,
    delay: 0,
    cellSizeClass: 'w-6 h-6 min-[390px]:w-7 min-[390px]:h-7 sm:w-9 sm:h-9',
  },
  {
    id: 'top-right-blue-i',
    color: 'blue',
    cells: [
      [0, 0],
      [1, 0],
      [2, 0],
    ],
    className: 'top-[24%] right-1 sm:right-5',
    baseRotate: 14,
    floatY: -8,
    duration: 4.9,
    delay: 0.4,
    cellSizeClass: 'w-6 h-6 min-[390px]:w-7 min-[390px]:h-7 sm:w-9 sm:h-9',
  },
  {
    id: 'bottom-left-green-l',
    color: 'green',
    cells: [
      [0, 0],
      [1, 0],
      [2, 0],
      [2, 1],
    ],
    className: 'bottom-[21%] left-1 sm:left-6',
    baseRotate: -10,
    floatY: -10,
    duration: 5.2,
    delay: 0.5,
    cellSizeClass: 'w-6 h-6 min-[390px]:w-7 min-[390px]:h-7 sm:w-9 sm:h-9',
  },
  {
    id: 'bottom-right-red-j',
    color: 'red',
    cells: [
      [0, 1],
      [1, 1],
      [1, 0],
    ],
    className: 'bottom-[22%] right-2 sm:right-7',
    baseRotate: 12,
    floatY: 9,
    duration: 5.0,
    delay: 0.8,
    cellSizeClass: 'w-6 h-6 min-[390px]:w-7 min-[390px]:h-7 sm:w-9 sm:h-9',
  },
];

export function FloatingBackgroundBlocks() {
  return (
    <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-full max-w-[940px] overflow-hidden pointer-events-none z-10">
      {FLOATING_CLUSTERS.map((cluster) => {
        const meta = BLOCK_META[cluster.color];
        const maxR = Math.max(...cluster.cells.map(([r]) => r)) + 1;
        const maxC = Math.max(...cluster.cells.map(([, c]) => c)) + 1;

        const style = {
          '--base-rot': `${cluster.baseRotate}deg`,
          '--float-y': `${cluster.floatY}px`,
          '--dur': `${cluster.duration}s`,
          '--delay': `${cluster.delay}s`,
          gridTemplateColumns: `repeat(${maxC}, auto)`,
          gridTemplateRows: `repeat(${maxR}, auto)`,
        } as CSSProperties;

        return (
          <div
            key={cluster.id}
            style={style}
            className={`absolute grid gap-[2px] opacity-90 animate-float-cluster ${cluster.className}`}
          >
            {cluster.cells.map(([r, c], idx) => (
              <img
                key={idx}
                src={meta.sprite}
                alt=""
                aria-hidden="true"
                draggable={false}
                decoding="async"
                style={{ gridRowStart: r + 1, gridColumnStart: c + 1 }}
                className={`${cluster.cellSizeClass} object-cover rounded-[2px] shadow`}
              />
            ))}
          </div>
        );
      })}
    </div>
  );
}
