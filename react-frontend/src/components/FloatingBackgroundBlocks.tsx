import { motion } from 'framer-motion';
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
    id: 'top-left-red',
    color: 'red',
    cells: [
      [0, 0],
      [1, 0],
      [2, 0],
    ],
    className: 'top-[22%] -left-2 sm:left-3',
    baseRotate: -30,
    floatY: -9,
    duration: 4.8,
    delay: 0,
    cellSizeClass: 'w-6 h-6 min-[390px]:w-8 min-[390px]:h-8 sm:w-10 sm:h-10',
  },
  {
    id: 'top-left-blue',
    color: 'blue',
    cells: [
      [0, 0],
      [1, 0],
    ],
    className: 'top-[36%] left-2 sm:left-10',
    baseRotate: 18,
    floatY: 8,
    duration: 5.2,
    delay: 0.6,
    cellSizeClass: 'w-6 h-6 min-[390px]:w-8 min-[390px]:h-8 sm:w-10 sm:h-10',
  },
  {
    id: 'top-right-green',
    color: 'green',
    cells: [
      [0, 1],
      [1, 0],
      [1, 1],
    ],
    className: 'top-[26%] right-0.5 sm:right-4',
    baseRotate: 22,
    floatY: -8,
    duration: 4.6,
    delay: 0.3,
    cellSizeClass: 'w-6 h-6 min-[390px]:w-8 min-[390px]:h-8 sm:w-10 sm:h-10',
  },
  {
    id: 'top-right-yellow',
    color: 'yellow',
    cells: [
      [0, 0],
      [1, 0],
    ],
    className: 'top-[39%] right-3 sm:right-11',
    baseRotate: -24,
    floatY: 8,
    duration: 5.4,
    delay: 0.9,
    cellSizeClass: 'w-5 h-5 min-[390px]:w-7 min-[390px]:h-7 sm:w-9 sm:h-9',
  },
  {
    id: 'bottom-left-green',
    color: 'green',
    cells: [
      [0, 0],
      [1, 0],
    ],
    className: 'bottom-[21%] left-2 sm:left-8',
    baseRotate: -26,
    floatY: -10,
    duration: 5.0,
    delay: 0.4,
    cellSizeClass: 'w-6 h-6 min-[390px]:w-8 min-[390px]:h-8 sm:w-10 sm:h-10',
  },
  {
    id: 'bottom-right-orange',
    color: 'orange',
    cells: [
      [0, 0],
      [1, 0],
    ],
    className: 'bottom-[22%] right-2 sm:right-8',
    baseRotate: 24,
    floatY: 9,
    duration: 4.9,
    delay: 0.7,
    cellSizeClass: 'w-6 h-6 min-[390px]:w-8 min-[390px]:h-8 sm:w-10 sm:h-10',
  },
];

export function FloatingBackgroundBlocks() {
  return (
    <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-full max-w-[660px] overflow-hidden pointer-events-none z-10">
      {FLOATING_CLUSTERS.map((cluster) => {
        const meta = BLOCK_META[cluster.color];
        const maxR = Math.max(...cluster.cells.map(([r]) => r)) + 1;
        const maxC = Math.max(...cluster.cells.map(([, c]) => c)) + 1;

        return (
          <motion.div
            key={cluster.id}
            initial={{ opacity: 0, scale: 0.8, rotate: cluster.baseRotate }}
            animate={{
              opacity: 0.95,
              scale: 1,
              y: [0, cluster.floatY, 0],
              rotate: [cluster.baseRotate, cluster.baseRotate + 2.5, cluster.baseRotate],
            }}
            transition={{
              opacity: { duration: 0.55, delay: cluster.delay * 0.35 },
              scale: { duration: 0.6, delay: cluster.delay * 0.35 },
              y: {
                duration: cluster.duration,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: cluster.delay,
              },
              rotate: {
                duration: cluster.duration * 1.25,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: cluster.delay,
              },
            }}
            style={{
              filter: `drop-shadow(0 0 14px ${meta.glow})`,
              gridTemplateColumns: `repeat(${maxC}, auto)`,
              gridTemplateRows: `repeat(${maxR}, auto)`,
            }}
            className={`absolute grid gap-0.5 ${cluster.className}`}
          >
            {cluster.cells.map(([r, c], idx) => (
              <img
                key={idx}
                src={meta.sprite}
                alt=""
                aria-hidden="true"
                style={{ gridRowStart: r + 1, gridColumnStart: c + 1 }}
                className={`${cluster.cellSizeClass} object-contain`}
              />
            ))}
          </motion.div>
        );
      })}
    </div>
  );
}
