import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronsDown,
  ChevronDown,
  Coins,
  Gauge,
  Home,
  Lock,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Repeat2,
  RotateCcw,
  RotateCw,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { type CSSProperties, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import {
  applyBlastHammer,
  BOARD_COLS,
  BOARD_ROWS,
  canPlacePiece,
  clearFullRowsAndCollapse,
  createEmptyBoard,
  createShuffledBag,
  drawNextFromBag,
  findSpawnCol,
  getFallSpeedForLevel,
  getStageConfig,
  hasStackReachedTop,
  isStageCompleted,
  lockPieceOntoBoard,
  previewGhostAndClear,
  tryRotateWithKicks,
  xpRequiredForLevel,
} from '../game/engine';
import {
  SPEED_OPTIONS,
  type BoardGrid,
  type BoltId,
  type FloatingCallout,
  type GameSettings,
  type NutId,
  type ParticleBurstRequest,
  type PlayerProgress,
  type SpeedMultiplier,
  type TetrominoPiece,
  type UserAccount,
} from '../game/types';
import { ASSETS, BLOCK_META, type BlockColor } from '../theme/palette';
import { AvatarBadge } from './AvatarBadge';
import { HammerIcon } from './NavIcons';
import { ParticleCanvas } from './ParticleCanvas';

const NUT_COLORS: Record<NutId, string> = {
  steel_hex: '#9EB6DB',
  gold_hex: '#FBCF38',
  titanium: '#80F2FC',
  plasma_nut: '#D896F8',
};

const BOLT_COLORS: Record<BoltId, string> = {
  chrome_bolt: '#C6D9F5',
  brass_bolt: '#F59E0B',
  cyber_bolt: '#26C6FF',
  ruby_bolt: '#E61C4E',
};

const SPEED_DESCRIPTIONS: Record<SpeedMultiplier, string> = {
  1: 'Relaxed',
  1.5: 'Smooth+',
  2: 'Fast',
  2.5: 'Turbo',
  3: 'Hyper',
};

function CornerBracket({
  positionClass,
  nutColor,
  boltColor,
}: {
  positionClass: string;
  nutColor: string;
  boltColor: string;
}) {
  return (
    <svg
      viewBox="0 0 28 28"
      aria-hidden="true"
      className={`absolute ${positionClass} z-30 w-5 h-5 sm:w-6 sm:h-6 pointer-events-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.75)]`}
    >
      <circle cx="14" cy="14" r="12" fill="#0B122E" stroke="#7DA8F8" strokeOpacity="0.55" strokeWidth="1.5" />
      <polygon
        points="14,3.5 23,8.7 23,19.3 14,24.5 5,19.3 5,8.7"
        fill={nutColor}
        stroke="#0A1026"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="14" cy="14" r="5" fill={boltColor} stroke="#0A1026" strokeWidth="1.4" />
      <path d="M11.6 14h4.8M14 11.6v4.8" stroke="#0B112B" strokeOpacity="0.7" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

function SpeedMenuPopover({
  selectedSpeed,
  onSelect,
  className = '',
}: {
  selectedSpeed: SpeedMultiplier;
  onSelect: (speed: SpeedMultiplier) => void;
  className?: string;
}) {
  return (
    <div
      role="menu"
      aria-label="Game Speed Selection"
      onClick={(e) => e.stopPropagation()}
      className={`z-50 rounded-2xl border-2 border-[#38BDF8]/60 bg-[#091233]/96 backdrop-blur-xl p-2 shadow-[0_20px_50px_rgba(0,0,0,0.85)] space-y-1 animate-modal-pop ${className}`}
    >
      <div className="px-2 py-1 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[#80F2FC] border-b border-white/10">
        <Gauge className="w-3.5 h-3.5" /> Select Game Speed
      </div>
      {SPEED_OPTIONS.map((spd) => {
        const active = spd === selectedSpeed;
        return (
          <button
            key={spd}
            type="button"
            role="menuitemradio"
            aria-checked={active}
            onClick={() => onSelect(spd)}
            className={`w-full px-2.5 py-1.5 rounded-xl flex items-center justify-between gap-2 text-xs font-extrabold transition cursor-pointer ${
              active
                ? 'bg-gradient-to-r from-[#22D3EE] to-[#0284C7] text-white border border-[#9CEEFF] shadow-[0_0_14px_rgba(34,211,238,0.45)]'
                : 'text-[#C4D6FA] hover:bg-white/10 hover:text-white border border-transparent'
            }`}
          >
            <span className="flex items-center gap-2">
              <span className="font-display font-bold text-sm tabular-nums">{spd}x</span>
              <span className={`text-[10px] font-bold ${active ? 'text-white/95' : 'text-[#89A5DF]'}`}>
                {SPEED_DESCRIPTIONS[spd]}
              </span>
            </span>
            {active && <Check className="w-3.5 h-3.5 shrink-0 stroke-[3]" />}
          </button>
        );
      })}
    </div>
  );
}

function getPieceTransform(col: number, cols: number, rowPos: number, rows: number): string {
  return `translate3d(${(col / cols) * 100}%, ${(rowPos / rows) * 100}%, 0)`;
}

function MiniPiecePreview({ piece, maxCellPx = 11 }: { piece: TetrominoPiece | null; maxCellPx?: number }) {
  if (!piece) {
    return <span className="text-[10px] font-bold text-white/30">—</span>;
  }
  const size = Math.max(piece.rows, piece.cols) >= 4 ? Math.max(8, maxCellPx - 2) : maxCellPx;
  return (
    <div
      style={{
        gridTemplateColumns: `repeat(${piece.cols}, ${size}px)`,
        gridTemplateRows: `repeat(${piece.rows}, ${size}px)`,
      }}
      className="grid gap-[1px]"
    >
      {piece.cells.map(([r, c], idx) => (
        <img
          key={idx}
          src={BLOCK_META[piece.color].sprite}
          alt=""
          draggable={false}
          decoding="async"
          style={{ gridRowStart: r + 1, gridColumnStart: c + 1 }}
          className="w-full h-full object-cover rounded-[1px]"
        />
      ))}
    </div>
  );
}

interface BevelBoardGridProps {
  board: BoardGrid;
  ghostCellSet: Set<string>;
  ghostColor: BlockColor | null;
  clearRowSet: Set<number>;
  lockedRowSet: Set<number>;
  rowDropOffsets: Record<number, number>;
  collapseGen: number;
  landedPulseKeys: Set<string>;
  isTopDanger: boolean;
  hammerMode: boolean;
  hammerHover: [number, number] | null;
  onHammerHover: (pos: [number, number]) => void;
  onHammerCellClick: (row: number, col: number) => void;
}

const BevelBoardGrid = memo(function BevelBoardGrid({
  board,
  ghostCellSet,
  ghostColor,
  clearRowSet,
  lockedRowSet,
  rowDropOffsets,
  collapseGen,
  landedPulseKeys,
  isTopDanger,
  hammerMode,
  hammerHover,
  onHammerHover,
  onHammerCellClick,
}: BevelBoardGridProps) {
  return (
    <>
      {board.map((rowArr, r) => {
        const isLockedRow = lockedRowSet.has(r);
        const isWillClearRow = clearRowSet.has(r);
        const isTopRow = r === 0;
        const dropRows = rowDropOffsets[r] ?? 0;

        return rowArr.map((cellColor, c) => {
          const key = `${r},${c}`;
          const isGhost = ghostCellSet.has(key);
          const isLandedPulse = landedPulseKeys.has(key);
          const isHammerTarget =
            hammerMode &&
            hammerHover !== null &&
            Math.abs(hammerHover[0] - r) <= 1 &&
            Math.abs(hammerHover[1] - c) <= 1;

          const activeGhost = isGhost ? ghostColor : null;
          const animClass =
            dropRows > 0
              ? 'animate-cascade-drop'
              : isLandedPulse
                ? 'animate-land-pop'
                : '';

          const dropStyle =
            dropRows > 0
              ? ({
                  '--drop-y': `${-dropRows * 104}%`,
                  '--drop-dur': `${Math.min(220, 100 + dropRows * 32)}ms`,
                } as CSSProperties)
              : undefined;

          return (
            <div
              key={key}
              onPointerEnter={hammerMode ? () => onHammerHover([r, c]) : undefined}
              onClick={hammerMode ? () => onHammerCellClick(r, c) : undefined}
              className={`relative min-w-0 min-h-0 flex items-center justify-center transition-colors duration-75 ${
                hammerMode ? 'cursor-crosshair' : ''
              } ${
                isLockedRow
                  ? 'bg-[#F9D43A]/45 ring-2 ring-[#FFF6B0] z-10'
                  : isHammerTarget
                    ? 'bg-amber-400/35 ring-2 ring-amber-300 z-10'
                    : isWillClearRow
                      ? 'bg-[#F9D43A]/22 ring-1 ring-[#F9D43A]/70'
                      : isTopRow && isTopDanger
                        ? 'bg-[#331345] animate-pulse'
                        : 'bg-[#09103F] shadow-[inset_0_1px_0_rgba(140,180,255,0.08)]'
              }`}
            >
              {cellColor && (
                <img
                  key={`${key}_${cellColor}_${dropRows > 0 ? collapseGen : 's'}`}
                  style={dropStyle}
                  src={BLOCK_META[cellColor].sprite}
                  alt=""
                  draggable={false}
                  decoding="async"
                  className={`w-full h-full object-cover pointer-events-none ${animClass} ${
                    isLockedRow || isWillClearRow ? 'brightness-125' : ''
                  }`}
                />
              )}

              {isLockedRow && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <Lock className="w-3.5 h-3.5 text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]" />
                </div>
              )}

              {!cellColor && activeGhost && (
                <div
                  className="w-full h-full pointer-events-none border-2"
                  style={{
                    borderColor: BLOCK_META[activeGhost].bevelTop,
                    backgroundColor: `${BLOCK_META[activeGhost].hex}26`,
                  }}
                />
              )}
            </div>
          );
        });
      })}
    </>
  );
});

interface ActiveFallingState {
  piece: TetrominoPiece;
  row: number;
  col: number;
  subRow: number;
}

interface SimState {
  board: BoardGrid;
  bag: TetrominoPiece[];
  nextPiece: TetrominoPiece;
  heldPiece: TetrominoPiece | null;
  usedHoldThisTurn: boolean;
  active: ActiveFallingState | null;
  score: number;
  stageScore: number;
  lines: number;
  stage: number;
  stageLines: number;
  isStageWon: boolean;
  combo: number;
  maxCombo: number;
  level: number;
  isResolving: boolean;
  softDropping: boolean;
  lockElapsed: number;
  lockResets: number;
}

interface StageWinSummary {
  stage: number;
  title: string;
  stageScore: number;
  targetScore: number;
  coinsEarned: number;
  totalScore: number;
  nextStage: number;
  nextTitle: string;
  nextTargetScore: number;
  linesInStage: number;
  isNewUnlock: boolean;
}

interface BevelArenaProps {
  user: UserAccount;
  settings: GameSettings;
  progress: PlayerProgress;
  initialStage?: number;
  unlockedStage?: number;
  onStageUnlocked?: (nextUnlockedStage: number) => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onRecordProgress: (delta: {
    score: number;
    xpEarned: number;
    coinsEarned: number;
    linesClearedDelta?: number;
    hammersDelta?: number;
    refreshesDelta?: number;
    gameEnded?: boolean;
  }) => { leveledUp: boolean; newLevel: number };
  onPurchaseConsumable: (itemId: 'hammer' | 'single_refresh') => Promise<boolean>;
  onExitHome: () => void;
  onOpenShop: () => void;
  onOpenWallet: () => void;
  onOpenProfile: () => void;
}

export function BevelArena({
  user,
  settings,
  progress,
  initialStage = 1,
  unlockedStage = 1,
  onStageUnlocked,
  onUpdateSettings,
  onRecordProgress,
  onPurchaseConsumable,
  onExitHome,
  onOpenShop,
  onOpenWallet,
  onOpenProfile,
}: BevelArenaProps) {
  const initialSetup = useMemo(() => {
    const empty = createEmptyBoard();
    const firstDraw = drawNextFromBag(createShuffledBag());
    const secondDraw = drawNextFromBag(firstDraw.nextBag);
    const col = findSpawnCol(empty, firstDraw.piece);
    return {
      board: empty,
      first: firstDraw.piece,
      next: secondDraw.piece,
      bag: secondDraw.nextBag,
      col,
    };
  }, []);

  const [board, setBoard] = useState<BoardGrid>(initialSetup.board);
  const [nextPiece, setNextPiece] = useState<TetrominoPiece>(initialSetup.next);
  const [heldPiece, setHeldPiece] = useState<TetrominoPiece | null>(null);
  const [activePiece, setActivePiece] = useState<ActiveFallingState | null>(() =>
    initialSetup.col >= 0
      ? { piece: initialSetup.first, row: 0, col: initialSetup.col, subRow: 0 }
      : null,
  );

  const [score, setScore] = useState(0);
  const [stageScore, setStageScore] = useState(0);
  const [linesCount, setLinesCount] = useState(0);
  const [stage, setStage] = useState(() => Math.max(1, initialStage));
  const [stageWin, setStageWin] = useState<StageWinSummary | null>(null);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [freeSwapLeft, setFreeSwapLeft] = useState(2);
  const [paused, setPaused] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [isNewHighScore, setIsNewHighScore] = useState(false);
  const [hammerMode, setHammerMode] = useState(false);
  const [hammerHover, setHammerHover] = useState<[number, number] | null>(null);
  const [boardShake, setBoardShake] = useState(false);
  const [burst, setBurst] = useState<ParticleBurstRequest | null>(null);
  const [callouts, setCallouts] = useState<FloatingCallout[]>([]);
  const [levelBanner, setLevelBanner] = useState<number | null>(null);
  const [lockedRowSet, setLockedRowSet] = useState<Set<number>>(() => new Set());
  const [rowDropOffsets, setRowDropOffsets] = useState<Record<number, number>>({});
  const [collapseGen, setCollapseGen] = useState(0);
  const [landedPulseKeys, setLandedPulseKeys] = useState<Set<string>>(() => new Set());
  const [softDropActive, setSoftDropActive] = useState(false);
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);

  const selectedSpeed: SpeedMultiplier = SPEED_OPTIONS.includes(settings.speedMultiplier)
    ? settings.speedMultiplier
    : 1;

  const gridRef = useRef<HTMLDivElement | null>(null);
  const fallingNodeRef = useRef<HTMLDivElement | null>(null);
  const unlockedStageRef = useRef(unlockedStage);
  const onStageUnlockedRef = useRef(onStageUnlocked);
  const speedMultiplierRef = useRef<SpeedMultiplier>(selectedSpeed);
  useEffect(() => {
    unlockedStageRef.current = unlockedStage;
    onStageUnlockedRef.current = onStageUnlocked;
    speedMultiplierRef.current = selectedSpeed;
  }, [unlockedStage, onStageUnlocked, selectedSpeed]);
  const timersRef = useRef<number[]>([]);
  const repeatTimerRef = useRef<number | null>(null);
  const swipeStateRef = useRef<{
    startX: number;
    startY: number;
    lastStepX: number;
    startTime: number;
    moved: boolean;
  } | null>(null);

  const simRef = useRef<SimState>({
    board: initialSetup.board,
    bag: initialSetup.bag,
    nextPiece: initialSetup.next,
    heldPiece: null,
    usedHoldThisTurn: false,
    active: activePiece,
    score: 0,
    stageScore: 0,
    lines: 0,
    stage: Math.max(1, initialStage),
    stageLines: 0,
    isStageWon: false,
    combo: 0,
    maxCombo: 0,
    level: progress.level,
    isResolving: false,
    softDropping: false,
    lockElapsed: 0,
    lockResets: 0,
  });

  useEffect(() => {
    simRef.current.level = progress.level;
  }, [progress.level]);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
    if (repeatTimerRef.current !== null) {
      window.clearInterval(repeatTimerRef.current);
      repeatTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  const pushCallout = useCallback(
    (text: string, color: string, subtext?: string) => {
      const id = `${Date.now()}_${Math.random()}`;
      setCallouts((prev) => [
        ...prev.slice(-2),
        { id, text, subtext, color, xPercent: 50, yPercent: 38 },
      ]);
      scheduleTimer(() => {
        setCallouts((prev) => prev.filter((item) => item.id !== id));
      }, 900);
    },
    [scheduleTimer],
  );

  const triggerShake = useCallback(() => {
    if (!settings.hapticsEnabled) return;
    setBoardShake(true);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(18);
    }
    scheduleTimer(() => setBoardShake(false), 240);
  }, [settings.hapticsEnabled, scheduleTimer]);

  const syncStats = useCallback(
    (
      nextScore: number,
      xpEarned: number,
      coinsEarned: number,
      linesClearedDelta = 0,
      gameEnded = false,
    ) => {
      if (nextScore > progress.highScore) setIsNewHighScore(true);
      const { leveledUp, newLevel } = onRecordProgress({
        score: nextScore,
        xpEarned,
        coinsEarned,
        linesClearedDelta,
        gameEnded,
      });
      if (leveledUp) {
        soundEngine.playLevelUp();
        simRef.current.level = newLevel;
        setLevelBanner(newLevel);
        scheduleTimer(() => setLevelBanner(null), 2000);
      }
    },
    [progress.highScore, onRecordProgress, scheduleTimer],
  );

  const triggerGameOver = useCallback(() => {
    clearAllTimers();
    const sim = simRef.current;
    sim.active = null;
    sim.softDropping = false;
    sim.isResolving = false;
    swipeStateRef.current = null;
    setActivePiece(null);
    setSoftDropActive(false);
    triggerShake();
    soundEngine.playGameOver();
    setGameOver(true);
    onRecordProgress({
      score: sim.score,
      xpEarned: 0,
      coinsEarned: 0,
      gameEnded: true,
    });
  }, [clearAllTimers, triggerShake, onRecordProgress]);

  const spawnPieceFromNext = useCallback(
    (targetBoard: BoardGrid) => {
      if (hasStackReachedTop(targetBoard)) {
        triggerGameOver();
        return;
      }

      const sim = simRef.current;
      const candidate = sim.nextPiece;
      const spawnCol = findSpawnCol(targetBoard, candidate);
      if (spawnCol < 0) {
        triggerGameOver();
        return;
      }

      const drawn = drawNextFromBag(sim.bag);
      const spawned: ActiveFallingState = {
        piece: candidate,
        row: 0,
        col: spawnCol,
        subRow: 0,
      };
      sim.bag = drawn.nextBag;
      sim.nextPiece = drawn.piece;
      sim.usedHoldThisTurn = false;
      sim.active = spawned;
      sim.lockElapsed = 0;
      sim.lockResets = 0;

      setNextPiece(drawn.piece);
      setActivePiece(spawned);
    },
    [triggerGameOver],
  );

  const lockActivePieceAt = useCallback(
    (piece: TetrominoPiece, lockRow: number, lockCol: number) => {
      const sim = simRef.current;
      sim.active = null;
      setActivePiece(null);

      const locked = lockPieceOntoBoard(sim.board, piece, lockRow, lockCol);
      sim.board = locked.nextBoard;
      setBoard(locked.nextBoard);
      soundEngine.playPlace();

      const pulseSet = new Set<string>();
      for (const [dr, dc] of piece.cells) {
        pulseSet.add(`${lockRow + dr},${lockCol + dc}`);
      }
      setLandedPulseKeys(pulseSet);
      scheduleTimer(() => setLandedPulseKeys(new Set()), 150);

      if (locked.fullRows.length > 0) {
        sim.isResolving = true;
        setLockedRowSet(new Set(locked.fullRows));
        soundEngine.playPickup();

        scheduleTimer(() => {
          const cleared = clearFullRowsAndCollapse(
            locked.nextBoard,
            locked.fullRows,
            sim.level,
            sim.combo,
          );
          setLockedRowSet(new Set());
          setBurst({ id: `burst_${Date.now()}`, cells: cleared.clearedCells });
          soundEngine.playClear(cleared.nextCombo);
          triggerShake();

          const stageCfg = getStageConfig(sim.stage);
          const nextStageScore = sim.stageScore + cleared.pointsEarned;
          const totalScore = sim.score + cleared.pointsEarned;
          const totalLines = sim.lines + cleared.clearedRowCount;
          const nextStageLines = sim.stageLines + cleared.clearedRowCount;
          const completedStageNow =
            !sim.isStageWon && isStageCompleted(sim.stage, nextStageScore);
          const winBonusCoins = completedStageNow ? stageCfg.winCoinsReward : 0;
          const bestCombo = Math.max(sim.maxCombo, cleared.nextCombo);

          sim.score = totalScore;
          sim.stageScore = nextStageScore;
          sim.lines = totalLines;
          sim.stageLines = nextStageLines;
          sim.combo = cleared.nextCombo;
          sim.maxCombo = bestCombo;
          sim.board = cleared.nextBoard;
          if (completedStageNow) {
            sim.isStageWon = true;
            sim.active = null;
            sim.softDropping = false;
          }

          setScore(totalScore);
          setStageScore(nextStageScore);
          setLinesCount(totalLines);
          setCombo(cleared.nextCombo);
          setMaxCombo(bestCombo);
          setRowDropOffsets(cleared.rowDropOffsets);
          setCollapseGen((g) => g + 1);
          setBoard(cleared.nextBoard);

          const clearTitle =
            cleared.clearedRowCount >= 4
              ? 'PRISM QUAD!'
              : cleared.clearedRowCount === 3
                ? 'TRIPLE!'
                : cleared.clearedRowCount === 2
                  ? 'DOUBLE!'
                  : cleared.nextCombo > 1
                    ? `COMBO ×${cleared.nextCombo}!`
                    : 'LINE CLEAR!';
          pushCallout(`+${cleared.pointsEarned}`, '#F9D43A', clearTitle);

          syncStats(
            totalScore,
            cleared.pointsEarned,
            cleared.coinsEarned + winBonusCoins,
            cleared.clearedRowCount,
          );

          if (completedStageNow) {
            onStageUnlockedRef.current?.(sim.stage + 1);
            pushCallout('YOU WIN!', '#FFD84D', 'STAGE COMPLETED!');
            const nextCfg = getStageConfig(sim.stage + 1);
            const summary: StageWinSummary = {
              stage: sim.stage,
              title: stageCfg.title,
              stageScore: nextStageScore,
              targetScore: stageCfg.targetScore,
              coinsEarned: stageCfg.winCoinsReward,
              totalScore,
              nextStage: nextCfg.stage,
              nextTitle: nextCfg.title,
              nextTargetScore: nextCfg.targetScore,
              linesInStage: nextStageLines,
              isNewUnlock: sim.stage + 1 > unlockedStageRef.current,
            };
            scheduleTimer(() => {
              setRowDropOffsets({});
              setLockedRowSet(new Set());
              setSoftDropActive(false);
              setActivePiece(null);
              sim.isResolving = false;
              soundEngine.playReward();
              setStageWin(summary);
            }, 320);
          } else {
            scheduleTimer(() => {
              setRowDropOffsets({});
              sim.isResolving = false;
              spawnPieceFromNext(cleared.nextBoard);
            }, 190);
          }
        }, 170);
      } else {
        sim.combo = 0;
        setCombo(0);
        spawnPieceFromNext(locked.nextBoard);
      }
    },
    [pushCallout, scheduleTimer, spawnPieceFromNext, syncStats, triggerShake],
  );

  const moveHorizontal = useCallback(
    (deltaCol: number) => {
      if (paused || gameOver || hammerMode) return;
      const sim = simRef.current;
      if (!sim.active || sim.isResolving || sim.isStageWon) return;

      const nextCol = sim.active.col + deltaCol;
      if (!canPlacePiece(sim.board, sim.active.piece, sim.active.row, nextCol)) return;

      if (
        sim.active.subRow > 0.25 &&
        !canPlacePiece(sim.board, sim.active.piece, sim.active.row + 1, nextCol)
      ) {
        sim.active.subRow = 0;
      }

      sim.active = { ...sim.active, col: nextCol };
      if (sim.lockResets < 10) {
        sim.lockElapsed = 0;
        sim.lockResets += 1;
      }
      soundEngine.playPickup();
      if (fallingNodeRef.current) {
        fallingNodeRef.current.style.transform = getPieceTransform(
          nextCol,
          sim.active.piece.cols,
          sim.active.row + sim.active.subRow,
          sim.active.piece.rows,
        );
      }
      setActivePiece(sim.active);
    },
    [paused, gameOver, hammerMode],
  );

  const rotateActive = useCallback(
    (direction: 1 | -1 = 1) => {
      if (paused || gameOver || hammerMode) return;
      const sim = simRef.current;
      if (!sim.active || sim.isResolving || sim.isStageWon) return;

      const kick = tryRotateWithKicks(
        sim.board,
        sim.active.piece,
        sim.active.row,
        sim.active.col,
        direction,
      );
      if (!kick) return;

      const nextSub =
        sim.active.subRow > 0.25 &&
        !canPlacePiece(sim.board, kick.piece, kick.row + 1, kick.col)
          ? 0
          : sim.active.subRow;

      sim.active = {
        piece: kick.piece,
        row: kick.row,
        col: kick.col,
        subRow: nextSub,
      };
      if (sim.lockResets < 10) {
        sim.lockElapsed = 0;
        sim.lockResets += 1;
      }
      soundEngine.playClick();
      setActivePiece(sim.active);
    },
    [paused, gameOver, hammerMode],
  );

  const hardDrop = useCallback(() => {
    if (paused || gameOver || hammerMode) return;
    const sim = simRef.current;
    if (!sim.active || sim.isResolving || sim.isStageWon) return;

    const preview = previewGhostAndClear(
      sim.board,
      sim.active.piece,
      sim.active.row,
      sim.active.col,
    );
    if (!preview.valid) return;

    lockActivePieceAt(sim.active.piece, preview.dropRow, sim.active.col);
  }, [paused, gameOver, hammerMode, lockActivePieceAt]);

  const handleHoldPiece = useCallback(() => {
    if (paused || gameOver || hammerMode) return;
    const sim = simRef.current;
    if (!sim.active || sim.isResolving || sim.isStageWon || sim.usedHoldThisTurn) return;

    const currentPiece = sim.active.piece;
    if (sim.heldPiece) {
      const swapPiece = sim.heldPiece;
      const col = findSpawnCol(sim.board, swapPiece);
      if (col < 0) return;
      sim.heldPiece = currentPiece;
      sim.active = { piece: swapPiece, row: 0, col, subRow: 0 };
      setHeldPiece(currentPiece);
      setActivePiece(sim.active);
    } else {
      const upcoming = sim.nextPiece;
      const col = findSpawnCol(sim.board, upcoming);
      if (col < 0) return;
      const drawn = drawNextFromBag(sim.bag);
      sim.heldPiece = currentPiece;
      sim.bag = drawn.nextBag;
      sim.nextPiece = drawn.piece;
      sim.active = { piece: upcoming, row: 0, col, subRow: 0 };
      setHeldPiece(currentPiece);
      setNextPiece(drawn.piece);
      setActivePiece(sim.active);
    }

    sim.usedHoldThisTurn = true;
    sim.lockElapsed = 0;
    sim.lockResets = 0;
    soundEngine.playClick();
  }, [paused, gameOver, hammerMode]);

  const setSoftDrop = useCallback((enabled: boolean) => {
    simRef.current.softDropping = enabled;
    setSoftDropActive(enabled);
  }, []);

  const handleNextStage = useCallback(() => {
    clearAllTimers();
    soundEngine.playClick();
    const nextStageNum = stageWin ? stageWin.nextStage : simRef.current.stage + 1;
    const freshBoard = createEmptyBoard();
    const first = drawNextFromBag(createShuffledBag());
    const second = drawNextFromBag(first.nextBag);
    const col = findSpawnCol(freshBoard, first.piece);
    const spawned = col >= 0 ? { piece: first.piece, row: 0, col, subRow: 0 } : null;

    const prevSim = simRef.current;
    simRef.current = {
      board: freshBoard,
      bag: second.nextBag,
      nextPiece: second.piece,
      heldPiece: null,
      usedHoldThisTurn: false,
      active: spawned,
      score: prevSim.score,
      stageScore: 0,
      lines: prevSim.lines,
      stage: nextStageNum,
      stageLines: 0,
      isStageWon: false,
      combo: 0,
      maxCombo: prevSim.maxCombo,
      level: prevSim.level,
      isResolving: false,
      softDropping: false,
      lockElapsed: 0,
      lockResets: 0,
    };

    setBoard(freshBoard);
    setNextPiece(second.piece);
    setHeldPiece(null);
    setActivePiece(spawned);
    setCombo(0);
    setStage(nextStageNum);
    setStageScore(0);
    setStageWin(null);
    setFreeSwapLeft(2);
    setPaused(false);
    setGameOver(false);
    setHammerMode(false);
    setLockedRowSet(new Set());
    setRowDropOffsets({});
    setLandedPulseKeys(new Set());
    setSoftDropActive(false);

    const nextCfg = getStageConfig(nextStageNum);
    pushCallout(
      `STAGE ${nextStageNum}`,
      '#80F2FC',
      `TARGET: ${nextCfg.targetScore.toLocaleString()} PTS`,
    );
  }, [clearAllTimers, pushCallout, stageWin]);

  // 60 FPS GPU-composited falling loop
  useEffect(() => {
    if (paused || gameOver || hammerMode || stageWin !== null) return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const sim = simRef.current;
      if (sim.active && !sim.isResolving) {
        const cur = sim.active;
        const canFallOne = canPlacePiece(sim.board, cur.piece, cur.row + 1, cur.col);

        if (!canFallOne) {
          cur.subRow = 0;
          sim.lockElapsed += dt;
          if (fallingNodeRef.current) {
            fallingNodeRef.current.style.transform = getPieceTransform(
              cur.col,
              cur.piece.cols,
              cur.row,
              cur.piece.rows,
            );
          }
          if (sim.lockElapsed >= (sim.softDropping ? 0.14 : 0.48)) {
            lockActivePieceAt(cur.piece, cur.row, cur.col);
          }
        } else {
          sim.lockElapsed = 0;
          const baseSpeed =
            getFallSpeedForLevel(sim.level, sim.stage) * speedMultiplierRef.current;
          const speed = sim.softDropping ? Math.max(9.5, baseSpeed * 3.8) : baseSpeed;
          cur.subRow += dt * speed;

          let rowChanged = false;
          while (
            cur.subRow >= 1 &&
            canPlacePiece(sim.board, cur.piece, cur.row + 1, cur.col)
          ) {
            cur.row += 1;
            cur.subRow -= 1;
            rowChanged = true;
          }

          if (!canPlacePiece(sim.board, cur.piece, cur.row + 1, cur.col)) {
            cur.subRow = 0;
          }

          if (fallingNodeRef.current) {
            fallingNodeRef.current.style.transform = getPieceTransform(
              cur.col,
              cur.piece.cols,
              cur.row + cur.subRow,
              cur.piece.rows,
            );
          }

          if (rowChanged) {
            sim.active = { ...cur };
            setActivePiece(sim.active);
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [paused, gameOver, hammerMode, stageWin, lockActivePieceAt]);

  // Desktop Keyboard Controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (stageWin) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleNextStage();
        }
        return;
      }
      if (e.key === 'Escape' && speedMenuOpen) {
        setSpeedMenuOpen(false);
        return;
      }
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (!gameOver) setPaused((v) => !v);
        return;
      }
      if (paused || gameOver || hammerMode) return;

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        moveHorizontal(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        moveHorizontal(1);
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        rotateActive(1);
      } else if (e.key === 'q' || e.key === 'Q' || e.key === 'z' || e.key === 'Z') {
        e.preventDefault();
        rotateActive(-1);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setSoftDrop(true);
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        hardDrop();
      } else if (e.key === 'c' || e.key === 'C' || e.key === 'Shift') {
        e.preventDefault();
        handleHoldPiece();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        setSoftDrop(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    paused,
    gameOver,
    hammerMode,
    stageWin,
    speedMenuOpen,
    handleNextStage,
    moveHorizontal,
    rotateActive,
    hardDrop,
    handleHoldPiece,
    setSoftDrop,
  ]);

  useEffect(() => {
    if (!speedMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-speed-menu="true"]')) return;
      setSpeedMenuOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [speedMenuOpen]);

  const stopRepeatControl = useCallback(() => {
    if (repeatTimerRef.current !== null) {
      window.clearInterval(repeatTimerRef.current);
      repeatTimerRef.current = null;
    }
  }, []);

  const startRepeatHorizontal = useCallback(
    (delta: number) => {
      moveHorizontal(delta);
      stopRepeatControl();
      repeatTimerRef.current = window.setInterval(() => {
        moveHorizontal(delta);
      }, 120);
    },
    [moveHorizontal, stopRepeatControl],
  );

  // Landing ghost preview & clearable rows prediction
  const landingPreview = useMemo(() => {
    if (!activePiece || hammerMode) return null;
    return previewGhostAndClear(board, activePiece.piece, activePiece.row, activePiece.col);
  }, [board, activePiece, hammerMode]);

  const ghostCellSet = useMemo(() => {
    const set = new Set<string>();
    if (!activePiece || !landingPreview?.valid || !settings.ghostPreview) return set;
    for (const [dr, dc] of activePiece.piece.cells) {
      set.add(`${landingPreview.dropRow + dr},${activePiece.col + dc}`);
    }
    return set;
  }, [activePiece, landingPreview, settings.ghostPreview]);

  const clearRowSet = useMemo(() => {
    const set = new Set<number>();
    if (!landingPreview?.valid || !settings.ghostPreview) return set;
    for (const r of landingPreview.willClearRows) set.add(r);
    return set;
  }, [landingPreview, settings.ghostPreview]);

  const handleRestart = () => {
    clearAllTimers();
    soundEngine.playClick();
    const resetStage = Math.max(1, simRef.current.stage);
    const freshBoard = createEmptyBoard();
    const first = drawNextFromBag(createShuffledBag());
    const second = drawNextFromBag(first.nextBag);
    const col = findSpawnCol(freshBoard, first.piece);
    const spawned = col >= 0 ? { piece: first.piece, row: 0, col, subRow: 0 } : null;

    simRef.current = {
      board: freshBoard,
      bag: second.nextBag,
      nextPiece: second.piece,
      heldPiece: null,
      usedHoldThisTurn: false,
      active: spawned,
      score: 0,
      stageScore: 0,
      lines: 0,
      stage: resetStage,
      stageLines: 0,
      isStageWon: false,
      combo: 0,
      maxCombo: 0,
      level: progress.level,
      isResolving: false,
      softDropping: false,
      lockElapsed: 0,
      lockResets: 0,
    };

    setBoard(freshBoard);
    setNextPiece(second.piece);
    setHeldPiece(null);
    setActivePiece(spawned);
    setScore(0);
    setStageScore(0);
    setLinesCount(0);
    setStage(resetStage);
    setStageWin(null);
    setCombo(0);
    setMaxCombo(0);
    setFreeSwapLeft(2);
    setPaused(false);
    setGameOver(false);
    setIsNewHighScore(false);
    setHammerMode(false);
    setLockedRowSet(new Set());
    setRowDropOffsets({});
    setLandedPulseKeys(new Set());
    setSoftDropActive(false);
  };

  const handleHammerCellClick = (row: number, col: number) => {
    if (!hammerMode || paused || gameOver || stageWin !== null) return;
    const smashed = applyBlastHammer(simRef.current.board, row, col);
    if (smashed.smashedCells.length === 0) return;

    soundEngine.playHammer();
    triggerShake();
    simRef.current.board = smashed.nextBoard;
    setBoard(smashed.nextBoard);
    setBurst({ id: `hammer_${Date.now()}`, cells: smashed.smashedCells });
    pushCallout('BLAST!', '#80F2FC', `${smashed.smashedCells.length} BLOCKS`);
    onRecordProgress({
      score: simRef.current.score,
      xpEarned: 0,
      coinsEarned: 0,
      hammersDelta: -1,
    });
    setHammerMode(false);
    setHammerHover(null);
  };

  const handleHammerToggle = async () => {
    soundEngine.playClick();
    if (progress.hammers <= 0) {
      if (progress.coins >= 100) {
        const ok = await onPurchaseConsumable('hammer');
        if (ok) {
          setHammerMode(true);
          pushCallout('+1 HAMMER', '#F9D43A');
        }
      } else {
        onOpenShop();
      }
      return;
    }
    setHammerMode((prev) => !prev);
  };

  const handleSwapNextPiece = async () => {
    if (paused || gameOver || stageWin !== null || simRef.current.isResolving) return;
    soundEngine.playClick();

    if (freeSwapLeft > 0) {
      setFreeSwapLeft((v) => v - 1);
    } else if (progress.refreshes > 0) {
      onRecordProgress({ score, xpEarned: 0, coinsEarned: 0, refreshesDelta: -1 });
    } else if (progress.coins >= 40) {
      const ok = await onPurchaseConsumable('single_refresh');
      if (!ok || paused || gameOver || simRef.current.isResolving) return;
    } else {
      onOpenShop();
      return;
    }

    const drawn = drawNextFromBag(simRef.current.bag);
    simRef.current.bag = drawn.nextBag;
    simRef.current.nextPiece = drawn.piece;
    setNextPiece(drawn.piece);
    pushCallout('NEXT SWAPPED!', '#80F2FC');
  };

  const handleSelectSpeed = (spd: SpeedMultiplier) => {
    onUpdateSettings({ speedMultiplier: spd });
    speedMultiplierRef.current = spd;
    setSpeedMenuOpen(false);
    pushCallout(`${spd}x SPEED`, '#80F2FC');
  };

  const frameClass = `board-frame-${progress.boardTheme}`;
  const xpTarget = xpRequiredForLevel(progress.level);
  const xpPercent = Math.min(100, Math.round((progress.xp / xpTarget) * 100));
  const displayHighScore = Math.max(progress.highScore, score);
  const stageCfg = getStageConfig(stage);
  const stageRemainingPoints = Math.max(0, stageCfg.targetScore - stageScore);
  const stageProgressPercent = Math.min(
    100,
    Math.round((stageScore / stageCfg.targetScore) * 100),
  );
  const isTopDanger = board[1].some((cell) => cell !== null);

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden flex flex-col items-center justify-center select-none bg-[#04081A]">
      {/* Dedicated Cyber-Arcade Arena Backdrop */}
      <img
        src={ASSETS.bgGameplay}
        alt=""
        aria-hidden="true"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none opacity-95"
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(6,16,42,0.16) 0%, rgba(2,5,16,0.74) 100%)',
        }}
      />
      <div
        className="absolute inset-x-0 top-0 h-28 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(34,211,238,0.1) 0%, transparent 100%)',
        }}
      />

      {/* Responsive Tactical Arcade Arena Cockpit */}
      <div className="relative z-10 w-full max-w-[440px] md:max-w-[960px] h-full flex flex-col md:grid md:grid-cols-[224px_minmax(0,1fr)_224px] lg:grid-cols-[248px_minmax(0,1fr)_248px] md:items-stretch gap-1.5 sm:gap-2 md:gap-5 px-2.5 sm:px-4 pt-2 pb-[max(10px,env(safe-area-inset-bottom))] md:py-4">
        {/* DESKTOP LEFT WING: Hold Chamber, Stage Mission Score & Telemetry */}
        <aside className="hidden md:flex flex-col justify-between gap-3 py-1 min-h-0">
          <div className="flex flex-col gap-3">
            {/* Hold Bay */}
            <button
              type="button"
              onClick={handleHoldPiece}
              title="Hold / Swap active piece (C or Shift)"
              className="w-full rounded-2xl bg-[#091233]/92 backdrop-blur-md border border-[#38BDF8]/35 p-3.5 shadow-[0_14px_30px_rgba(2,5,18,0.55)] hover:border-[#80F2FC]/75 transition cursor-pointer active:scale-[0.98] flex flex-col items-center gap-2"
            >
              <div className="w-full flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-[#9BB4E8]">
                <span className="flex items-center gap-1 text-[#80F2FC]">
                  <Repeat2 className="w-3.5 h-3.5" /> HOLD CHAMBER
                </span>
                <span className="px-1.5 py-0.5 rounded bg-white/10 text-[9px] text-white/80">
                  C / SHIFT
                </span>
              </div>
              <div className="w-full h-[76px] rounded-xl bg-[#050A21]/90 border border-white/10 flex items-center justify-center">
                {heldPiece ? (
                  <MiniPiecePreview piece={heldPiece} maxCellPx={16} />
                ) : (
                  <span className="text-[11px] font-bold text-[#6E86BF]">EMPTY</span>
                )}
              </div>
            </button>

            {/* Stage Mission & Live Score Card */}
            <div className="rounded-2xl bg-[#091233]/92 backdrop-blur-md border border-[#38BDF8]/35 p-3.5 shadow-[0_14px_30px_rgba(2,5,18,0.55)] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-[#15286B] border border-[#80F2FC]/55 text-[10px] font-black uppercase tracking-wider text-[#80F2FC]">
                  STAGE {stage}
                </span>
                <span className="text-[11px] font-bold text-[#BFD2FF] truncate">
                  {stageCfg.title}
                </span>
              </div>

              <div className="rounded-xl bg-[#050A21]/90 border border-white/10 p-3 text-center">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#9BB4E8]">
                  STAGE SCORE TARGET
                </div>
                <div className="font-display font-bold text-2xl text-white tabular-nums mt-0.5">
                  {stageScore.toLocaleString()}{' '}
                  <span className="text-[#80F2FC]">/ {stageCfg.targetScore.toLocaleString()}</span>
                </div>
                <div className="mt-2 w-full h-2.5 rounded-full bg-[#0B1234] border border-white/15 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#34D399] via-[#80F2FC] to-[#FFD84D] transition-all duration-300"
                    style={{ width: `${stageProgressPercent}%` }}
                  />
                </div>
                <div className="mt-1 text-[10px] font-bold text-[#90B0E8]">
                  {stageRemainingPoints > 0
                    ? `${stageRemainingPoints.toLocaleString()} pts to unlock Stage ${stage + 1}`
                    : 'Target reached!'}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-center">
                <div className="rounded-xl bg-[#0D1742]/80 border border-white/10 py-1.5 px-1">
                  <div className="text-[9px] font-extrabold uppercase text-[#9BB4E8]">RUN</div>
                  <div className="font-display font-bold text-sm text-white tabular-nums">
                    {score.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-xl bg-[#0D1742]/80 border border-white/10 py-1.5 px-1">
                  <div className="text-[9px] font-extrabold uppercase text-[#80F2FC]">LINES</div>
                  <div className="font-display font-bold text-sm text-[#80F2FC] tabular-nums">
                    {linesCount}
                  </div>
                </div>
                <div className="rounded-xl bg-[#0D1742]/80 border border-white/10 py-1.5 px-1">
                  <div className="text-[9px] font-extrabold uppercase text-[#F9D43A]">BEST</div>
                  <div className="font-display font-bold text-sm text-[#F9D43A] tabular-nums">
                    {displayHighScore.toLocaleString()}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Level & Speed Telemetry + Shortcuts */}
          <div className="relative z-40 rounded-2xl bg-[#091233]/92 backdrop-blur-md border border-[#38BDF8]/30 p-3 shadow-lg space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-[10px] font-black">
              <span className="text-[#80F2FC]">LEVEL {progress.level}</span>

              <div className="relative" data-speed-menu="true">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setSpeedMenuOpen((v) => !v);
                  }}
                  aria-expanded={speedMenuOpen}
                  aria-label={`Game speed ${selectedSpeed}x, click to change`}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-black transition cursor-pointer ${
                    speedMenuOpen
                      ? 'bg-[#17367A] border-[#80F2FC] text-white shadow-[0_0_12px_rgba(128,242,252,0.4)]'
                      : 'bg-[#111E52] border-[#38BDF8]/45 text-[#80F2FC] hover:border-[#80F2FC] hover:text-white'
                  }`}
                >
                  <Gauge className="w-3.5 h-3.5 shrink-0" />
                  <span className="tabular-nums">{selectedSpeed}x SPEED</span>
                  <ChevronDown
                    className={`w-3 h-3 transition-transform ${speedMenuOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {speedMenuOpen && (
                  <SpeedMenuPopover
                    selectedSpeed={selectedSpeed}
                    onSelect={handleSelectSpeed}
                    className="hidden md:block absolute bottom-full right-0 mb-2 w-52"
                  />
                )}
              </div>
            </div>
            <div className="w-full h-2 rounded-full bg-[#050A21] border border-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#2E9BF5] via-[#22D3EE] to-[#F9D43A] transition-all duration-300"
                style={{ width: `${xpPercent}%` }}
              />
            </div>
            {combo > 1 ? (
              <div className="text-center py-1 rounded-lg bg-[#F9D43A]/15 border border-[#F9D43A]/55 text-[10px] font-black text-[#F9D43A]">
                COMBO STREAK &times;{combo}
              </div>
            ) : (
              <div className="text-[10px] text-[#8EA6DF] font-semibold leading-snug text-center">
                &larr; &rarr; Move &bull; &uarr; Rotate &bull; &darr; Soft &bull; Space Slam
              </div>
            )}
          </div>
        </aside>

        {/* CENTER ARENA PLAYFIELD COLUMN */}
        <div className="flex-1 min-h-0 md:h-full flex flex-col items-center justify-between gap-1.5 sm:gap-2 w-full">
          {/* Mobile-only Top Profile + Wallet + Pause Bar */}
          <div className="w-full flex md:hidden items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenProfile}
              aria-label="Open Profile"
              className="flex items-center gap-2 pr-2.5 pl-1 py-0.5 rounded-full bg-[#091233]/92 border border-[#38BDF8]/40 shadow cursor-pointer min-w-0 max-w-[54%] active:scale-95"
            >
              <AvatarBadge avatarId={user.avatarId} sizeClass="w-7 h-7 shrink-0" />
              <div className="text-left leading-tight min-w-0">
                <div className="text-[11px] font-extrabold text-white truncate">{user.name}</div>
                <div className="text-[9px] font-bold text-[#80F2FC] truncate">@{user.username}</div>
              </div>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onOpenWallet}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#091233]/92 border border-[#FBCF38]/45 text-[#FBCF38] font-bold text-xs cursor-pointer shadow active:scale-95"
              >
                <Coins className="w-3.5 h-3.5" />
                <span className="tabular-nums text-white">{progress.coins.toLocaleString()}</span>
                <span className="w-3.5 h-3.5 rounded-full bg-[#20BF49] flex items-center justify-center text-white">
                  <Plus className="w-2.5 h-2.5 stroke-[3]" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setPaused(true);
                }}
                aria-label="Pause game"
                className="w-9 h-9 rounded-xl slate-btn-bevel flex items-center justify-center text-white cursor-pointer active:scale-90"
              >
                <Pause className="w-4 h-4 fill-current" />
              </button>
            </div>
          </div>

          {/* Mobile-only Hold + Score / Best + Next Strip */}
          <header className="w-full flex md:hidden items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={handleHoldPiece}
              title="Hold / Swap active piece (C or Shift)"
              className="w-[62px] sm:w-[70px] h-[50px] sm:h-[54px] rounded-xl bg-[#091233]/95 border border-[#38BDF8]/40 flex flex-col items-center justify-center gap-0.5 cursor-pointer hover:border-[#80F2FC]/80 active:scale-95 shrink-0 shadow"
            >
              <span className="text-[8px] font-black uppercase tracking-wider text-[#9BB4E8] flex items-center gap-0.5">
                <Repeat2 className="w-2.5 h-2.5 text-[#80F2FC]" /> HOLD
              </span>
              <MiniPiecePreview piece={heldPiece} maxCellPx={9} />
            </button>

            <div className="flex-1 flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-[#091233]/92 border border-[#38BDF8]/35 shadow min-w-0">
              <div className="flex flex-col leading-none">
                <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#9BB4E8]">
                  SCORE
                </span>
                <span className="font-display font-bold text-base text-white tabular-nums whitespace-nowrap">
                  {stageScore.toLocaleString()} / {stageCfg.targetScore.toLocaleString()}
                </span>
                {score > stageScore && (
                  <span className="text-[9px] font-bold text-[#8FA8E6] tabular-nums mt-0.5">
                    Run: {score.toLocaleString()}
                  </span>
                )}
              </div>

              <div className="flex flex-col items-center leading-none">
                <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#80F2FC]">
                  LINES
                </span>
                <span className="font-display font-bold text-base text-[#80F2FC] tabular-nums">
                  {linesCount}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <div className="flex flex-col items-end leading-none">
                  <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#F9D43A]">
                    BEST
                  </span>
                  <span className="font-display font-bold text-base text-[#F9D43A] tabular-nums">
                    {displayHighScore.toLocaleString()}
                  </span>
                </div>
                <img
                  src={ASSETS.iconCrown}
                  alt="Best"
                  decoding="async"
                  className="w-5 h-5 object-contain"
                />
              </div>
            </div>

            <div className="w-[62px] sm:w-[70px] h-[50px] sm:h-[54px] rounded-xl bg-[#091233]/95 border border-[#F9D43A]/45 flex flex-col items-center justify-center gap-0.5 shrink-0 shadow">
              <span className="text-[8px] font-black uppercase tracking-wider text-[#F9D43A]">
                NEXT
              </span>
              <MiniPiecePreview piece={nextPiece} maxCellPx={9} />
            </div>
          </header>

          {/* Mobile-only Stage Target Progress & Level Strip */}
          <div className="relative z-40 w-full flex md:hidden flex-col gap-1 px-0.5 shrink-0">
            <div className="w-full flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-1 min-w-0">
                <span className="px-2 py-0.5 rounded-full bg-[#15246B]/95 border border-[#80F2FC]/55 text-[10px] font-extrabold text-[#80F2FC] shrink-0">
                  STAGE {stage}
                </span>
                <div className="flex-1 min-w-[44px] h-2 rounded-full bg-[#0A0F3B] border border-white/15 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#34D399] via-[#80F2FC] to-[#FFD84D] transition-all duration-300"
                    style={{ width: `${stageProgressPercent}%` }}
                  />
                </div>
              </div>

              <span
                title={`${stageRemainingPoints.toLocaleString()} points needed to complete Stage ${stage}`}
                className="px-2 py-0.5 rounded-full bg-[#F9D43A]/15 border border-[#F9D43A]/55 text-[10px] font-black text-[#FFD84D] flex items-center gap-1 tabular-nums shrink-0 whitespace-nowrap"
              >
                <Trophy className="w-2.5 h-2.5" /> Score: {stageScore.toLocaleString()} /{' '}
                {stageCfg.targetScore.toLocaleString()}
              </span>
            </div>

            <div className="w-full flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-1">
                <span className="px-2 py-0.5 rounded-full bg-[#131C5E]/95 border border-[#80F2FC]/35 text-[9.5px] font-extrabold text-[#80F2FC]">
                  LVL {progress.level}
                </span>
                <div className="flex-1 h-1.5 rounded-full bg-[#0A0F3B] border border-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#2E9BF5] via-[#22D3EE] to-[#F9D43A] transition-all duration-300"
                    style={{ width: `${xpPercent}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <div className="relative" data-speed-menu="true">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setSpeedMenuOpen((v) => !v);
                    }}
                    aria-expanded={speedMenuOpen}
                    aria-label={`Game speed ${selectedSpeed}x, tap to change`}
                    className={`px-2 py-0.5 rounded-full border text-[9.5px] font-black flex items-center gap-1 cursor-pointer transition ${
                      speedMenuOpen
                        ? 'bg-[#17367A] border-[#80F2FC] text-white'
                        : 'bg-[#131C5E]/95 border-[#38BDF8]/45 text-[#80F2FC]'
                    }`}
                  >
                    <Gauge className="w-3 h-3" />
                    <span className="tabular-nums">{selectedSpeed}x</span>
                    <ChevronDown
                      className={`w-2.5 h-2.5 transition-transform ${speedMenuOpen ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {speedMenuOpen && (
                    <SpeedMenuPopover
                      selectedSpeed={selectedSpeed}
                      onSelect={handleSelectSpeed}
                      className="md:hidden absolute top-full right-0 mt-1.5 w-48"
                    />
                  )}
                </div>
                {hammerMode ? (
                  <button
                    type="button"
                    onClick={() => setHammerMode(false)}
                    className="px-2 py-0.5 rounded-full bg-amber-400 text-[#1B1200] text-[9.5px] font-black animate-pulse cursor-pointer"
                  >
                    TAP BLOCK (CANCEL)
                  </button>
                ) : combo > 1 ? (
                  <span className="px-2 py-0.5 rounded-full bg-[#F9D43A]/20 border border-[#F9D43A]/60 text-[9.5px] font-black text-[#F9D43A]">
                    STREAK &times;{combo}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          {/* Desktop Top Arena Header Strip above Playfield */}
          <div className="hidden md:flex items-center justify-between w-full max-w-[430px] px-3.5 py-2 rounded-2xl bg-[#091233]/92 backdrop-blur-md border border-[#38BDF8]/35 shadow-lg shrink-0">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#15286B] border border-[#80F2FC]/55 text-[10px] font-black text-[#80F2FC]">
                STAGE {stage}
              </span>
              <span className="text-xs font-bold text-[#BFD2FF]">{stageCfg.title}</span>
            </div>

            {hammerMode ? (
              <button
                type="button"
                onClick={() => setHammerMode(false)}
                className="px-3 py-1 rounded-full bg-amber-400 text-[#1B1200] text-xs font-black animate-pulse cursor-pointer"
              >
                TAP BLOCK TO BLAST (CANCEL)
              </button>
            ) : (
              <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#FFD84D] tabular-nums">
                <Trophy className="w-3.5 h-3.5" />
                Score: {stageScore.toLocaleString()} / {stageCfg.targetScore.toLocaleString()}
              </span>
            )}
          </div>

        {/* 8x12 Midnight Navy Chiseled Bevel Playfield */}
        <div className="flex-1 min-h-0 w-full flex items-center justify-center [container-type:size]">
          <div
            style={{
              width: 'min(100cqw, calc(100cqh * 8 / 12))',
              height: 'min(100cqh, calc(100cqw * 12 / 8))',
            }}
            className={`relative rounded-[14px] sm:rounded-[18px] p-1.5 sm:p-2 ring-1 ring-inset ring-white/15 ${frameClass} ${
              boardShake ? 'animate-board-shake' : ''
            }`}
          >
            {/* Corner Equipped Nut & Bolt Hardware Brackets */}
            {[
              'top-1 left-1',
              'top-1 right-1',
              'bottom-1 left-1',
              'bottom-1 right-1',
            ].map((pos, idx) => (
              <CornerBracket
                key={idx}
                positionClass={pos}
                nutColor={NUT_COLORS[progress.equippedNut]}
                boltColor={BOLT_COLORS[progress.equippedBolt]}
              />
            ))}

            <div
              className="relative w-full h-full rounded-[10px] bg-[#1A226E] overflow-hidden shadow-[inset_0_3px_12px_rgba(3,5,24,0.85)]"
              style={{ touchAction: 'none' }}
              onPointerDown={(e) => {
                if (paused || gameOver || hammerMode) return;
                swipeStateRef.current = {
                  startX: e.clientX,
                  startY: e.clientY,
                  lastStepX: e.clientX,
                  startTime: performance.now(),
                  moved: false,
                };
              }}
              onPointerMove={(e) => {
                const sw = swipeStateRef.current;
                if (!sw || !gridRef.current) return;
                const cellW = gridRef.current.getBoundingClientRect().width / BOARD_COLS;
                const dx = e.clientX - sw.lastStepX;
                if (Math.abs(dx) >= cellW * 0.72) {
                  moveHorizontal(dx > 0 ? 1 : -1);
                  sw.lastStepX = e.clientX;
                  sw.moved = true;
                }
              }}
              onPointerUp={(e) => {
                const sw = swipeStateRef.current;
                swipeStateRef.current = null;
                if (!sw || paused || gameOver || hammerMode || !gridRef.current) return;
                const dy = e.clientY - sw.startY;
                const elapsed = performance.now() - sw.startTime;
                const cellW = gridRef.current.getBoundingClientRect().width / BOARD_COLS;

                if (dy >= cellW * 1.4 && elapsed < 360) {
                  hardDrop();
                } else if (!sw.moved && Math.abs(e.clientX - sw.startX) < 10 && Math.abs(dy) < 10) {
                  const rect = gridRef.current.getBoundingClientRect();
                  const tappedCol = Math.floor((e.clientX - rect.left) / cellW);
                  const active = simRef.current.active;
                  if (active) {
                    if (tappedCol < active.col) moveHorizontal(-1);
                    else if (tappedCol >= active.col + active.piece.cols) moveHorizontal(1);
                    else rotateActive(1);
                  }
                }
              }}
            >
              {/* Subtle top ceiling limit seam */}
              <div
                className={`absolute inset-x-0 top-[8.333%] border-b border-dashed pointer-events-none z-20 ${
                  isTopDanger ? 'border-rose-400/80' : 'border-rose-400/20'
                }`}
              />

              <div
                ref={gridRef}
                onPointerLeave={() => setHammerHover(null)}
                className="relative w-full h-full grid grid-cols-8 grid-rows-12 gap-[2px] p-[2px]"
              >
                <BevelBoardGrid
                  board={board}
                  ghostCellSet={ghostCellSet}
                  ghostColor={activePiece?.piece.color ?? null}
                  clearRowSet={clearRowSet}
                  lockedRowSet={lockedRowSet}
                  rowDropOffsets={rowDropOffsets}
                  collapseGen={collapseGen}
                  landedPulseKeys={landedPulseKeys}
                  isTopDanger={isTopDanger}
                  hammerMode={hammerMode}
                  hammerHover={hammerHover}
                  onHammerHover={setHammerHover}
                  onHammerCellClick={handleHammerCellClick}
                />

                {/* GPU-Composited Active Falling Tetromino */}
                {activePiece && !hammerMode && (
                  <div
                    ref={fallingNodeRef}
                    style={{
                      top: 0,
                      left: 0,
                      width: `${(activePiece.piece.cols / BOARD_COLS) * 100}%`,
                      height: `${(activePiece.piece.rows / BOARD_ROWS) * 100}%`,
                      transform: getPieceTransform(
                        activePiece.col,
                        activePiece.piece.cols,
                        activePiece.row + activePiece.subRow,
                        activePiece.piece.rows,
                      ),
                      willChange: 'transform',
                    }}
                    className="absolute z-25 pointer-events-none"
                  >
                    {/* Chiseled Square Tiles of the Falling Tetromino */}
                    <div
                      style={{
                        gridTemplateColumns: `repeat(${activePiece.piece.cols}, 1fr)`,
                        gridTemplateRows: `repeat(${activePiece.piece.rows}, 1fr)`,
                      }}
                      className="w-full h-full grid gap-[2px]"
                    >
                      {activePiece.piece.cells.map(([r, c], idx) => (
                        <img
                          key={idx}
                          src={BLOCK_META[activePiece.piece.color].sprite}
                          alt=""
                          draggable={false}
                          decoding="async"
                          style={{ gridRowStart: r + 1, gridColumnStart: c + 1 }}
                          className="w-full h-full object-cover"
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Line Clear Diamond/Square Stardust Canvas */}
              <ParticleCanvas burst={burst} />

              {/* Floating Score Callouts */}
              {callouts.map((c) => (
                <div
                  key={c.id}
                  style={{ left: `${c.xPercent}%`, top: `${c.yPercent}%` }}
                  className="absolute z-40 pointer-events-none text-center animate-float-callout"
                >
                  {c.subtext && (
                    <div className="font-display font-bold text-sm sm:text-base tracking-wider text-[#80F2FC] text-outline-dark whitespace-nowrap">
                      {c.subtext}
                    </div>
                  )}
                  <div
                    className="font-display font-bold text-2xl sm:text-3xl text-outline-dark"
                    style={{ color: c.color }}
                  >
                    {c.text}
                  </div>
                </div>
              ))}

              {/* Level Up Toast Banner */}
              {levelBanner !== null && (
                <div className="absolute inset-x-5 top-1/2 -translate-y-1/2 z-40 py-3 px-4 rounded-2xl bg-gradient-to-r from-[#2AC948]/95 via-[#2E9BF5]/95 to-[#A855F7]/95 border-2 border-[#F9D43A] shadow-[0_12px_28px_rgba(0,0,0,0.6)] text-center pointer-events-none animate-modal-pop">
                  <div className="font-display font-bold text-xl sm:text-2xl text-white text-outline-dark">
                    LEVEL {levelBanner} UNLOCKED!
                  </div>
                  <div className="text-[11px] font-extrabold text-[#FFF79A]">
                    FASTER DROP • +50 BONUS COINS
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile-only Ergonomic Controls + Boosters */}
        <div className="w-full flex md:hidden items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="flex-1 grid grid-cols-5 gap-1.5 sm:gap-2">
            <button
              type="button"
              style={{ touchAction: 'none' }}
              onPointerDown={(e) => {
                e.preventDefault();
                startRepeatHorizontal(-1);
              }}
              onPointerUp={stopRepeatControl}
              onPointerLeave={stopRepeatControl}
              onPointerCancel={stopRepeatControl}
              aria-label="Move Left"
              className="h-11 rounded-xl sm:rounded-2xl slate-btn-bevel flex items-center justify-center text-white cursor-pointer active:scale-95 hover:brightness-110"
            >
              <ArrowLeft className="w-5 h-5 stroke-[2.6]" />
            </button>

            <button
              type="button"
              onClick={() => rotateActive(1)}
              aria-label="Rotate Piece"
              className="h-11 rounded-xl sm:rounded-2xl slate-btn-bevel flex items-center justify-center text-[#80F2FC] cursor-pointer active:scale-95 hover:brightness-110"
            >
              <RotateCw className="w-5 h-5 stroke-[2.5]" />
            </button>

            <button
              type="button"
              style={{ touchAction: 'none' }}
              onPointerDown={(e) => {
                e.preventDefault();
                setSoftDrop(true);
              }}
              onPointerUp={() => setSoftDrop(false)}
              onPointerLeave={() => setSoftDrop(false)}
              onPointerCancel={() => setSoftDrop(false)}
              aria-label="Soft Drop"
              className={`h-11 rounded-xl sm:rounded-2xl slate-btn-bevel flex items-center justify-center cursor-pointer active:scale-95 ${
                softDropActive ? 'ring-2 ring-[#F9D43A] text-[#F9D43A]' : 'text-white hover:brightness-110'
              }`}
            >
              <ArrowDown className="w-5 h-5 stroke-[2.6]" />
            </button>

            <button
              type="button"
              onClick={hardDrop}
              aria-label="Hard Drop Slam"
              className="h-11 rounded-xl sm:rounded-2xl bg-gradient-to-b from-[#FFE25E] to-[#E5920A] border-2 border-[#FFF7B2] shadow-[0_5px_14px_rgba(249,212,58,0.38)] flex items-center justify-center text-[#1B1200] cursor-pointer active:scale-95 hover:brightness-105"
            >
              <ChevronsDown className="w-5 h-5 stroke-[2.8]" />
            </button>

            <button
              type="button"
              style={{ touchAction: 'none' }}
              onPointerDown={(e) => {
                e.preventDefault();
                startRepeatHorizontal(1);
              }}
              onPointerUp={stopRepeatControl}
              onPointerLeave={stopRepeatControl}
              onPointerCancel={stopRepeatControl}
              aria-label="Move Right"
              className="h-11 rounded-xl sm:rounded-2xl slate-btn-bevel flex items-center justify-center text-white cursor-pointer active:scale-95 hover:brightness-110"
            >
              <ArrowRight className="w-5 h-5 stroke-[2.6]" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleHammerToggle}
              aria-label="Blast Hammer Booster"
              className={`relative w-11 h-11 rounded-xl sm:rounded-2xl slate-btn-bevel flex items-center justify-center cursor-pointer active:scale-90 ${
                hammerMode ? 'ring-2 ring-[#F9D43A] brightness-125' : 'hover:brightness-110'
              }`}
            >
              <HammerIcon />
              <span
                className={`absolute -bottom-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full border-2 border-[#0B1038] flex items-center justify-center text-[9px] font-black text-white ${
                  progress.hammers > 0 ? 'bg-[#2E9BF5]' : 'bg-[#2AC948]'
                }`}
              >
                {progress.hammers > 0 ? progress.hammers : <Plus className="w-2.5 h-2.5 stroke-[3]" />}
              </span>
            </button>

            <button
              type="button"
              onClick={handleSwapNextPiece}
              aria-label="Swap Next Piece"
              className="relative w-11 h-11 rounded-xl sm:rounded-2xl slate-btn-bevel flex items-center justify-center text-white cursor-pointer hover:brightness-110 active:scale-90"
            >
              <RefreshCw className="w-4 h-4 text-[#EAF2FF] stroke-[2.5]" />
              <span className="absolute -bottom-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#2E9BF5] border-2 border-[#0B1038] flex items-center justify-center text-[9px] font-black text-white">
                {freeSwapLeft > 0
                  ? 'FREE'
                  : progress.refreshes > 0
                    ? progress.refreshes
                    : '40'}
              </span>
            </button>
          </div>
        </div>
        </div>

        {/* DESKTOP RIGHT WING: Player Pod, Next Queue & Tactical Boosters */}
        <aside className="hidden md:flex flex-col justify-between gap-3 py-1 min-h-0">
          <div className="flex flex-col gap-3">
            {/* Integrated Player + Wallet + Audio/Pause Pod */}
            <div className="rounded-2xl bg-[#091233]/92 backdrop-blur-md border border-[#38BDF8]/35 p-3 shadow-[0_14px_30px_rgba(2,5,18,0.55)] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={onOpenProfile}
                  className="flex items-center gap-2 min-w-0 text-left cursor-pointer hover:opacity-90"
                >
                  <AvatarBadge avatarId={user.avatarId} sizeClass="w-8 h-8 shrink-0" />
                  <div className="min-w-0 leading-tight">
                    <div className="text-xs font-extrabold text-white truncate">{user.name}</div>
                    <div className="text-[10px] font-bold text-[#80F2FC] truncate">
                      @{user.username}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={onOpenWallet}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0E1A48] border border-[#FBCF38]/50 text-[#FBCF38] text-xs font-extrabold cursor-pointer hover:border-[#FBCF38] shrink-0"
                >
                  <Coins className="w-3.5 h-3.5" />
                  <span className="text-white tabular-nums">{progress.coins.toLocaleString()}</span>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
                  aria-label="Toggle Sound"
                  className="py-1.5 rounded-xl slate-btn-bevel text-[10px] font-bold text-white flex items-center justify-center gap-1 cursor-pointer hover:brightness-110"
                >
                  {settings.soundEnabled ? (
                    <Volume2 className="w-3.5 h-3.5 text-[#80F2FC]" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                  )}
                  Sound
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setPaused(true);
                  }}
                  className="py-1.5 rounded-xl slate-btn-bevel text-[10px] font-bold text-white flex items-center justify-center gap-1 cursor-pointer hover:brightness-110"
                >
                  <Pause className="w-3.5 h-3.5 fill-current text-[#F9D43A]" /> Pause
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onExitHome();
                  }}
                  className="py-1.5 rounded-xl slate-btn-bevel text-[10px] font-bold text-white flex items-center justify-center gap-1 cursor-pointer hover:brightness-110"
                >
                  <Home className="w-3.5 h-3.5 text-[#8CF7A6]" /> Lobby
                </button>
              </div>
            </div>

            {/* Next Piece Queue Chamber */}
            <div className="rounded-2xl bg-[#091233]/92 backdrop-blur-md border border-[#F9D43A]/40 p-3.5 shadow-[0_14px_30px_rgba(2,5,18,0.55)] flex flex-col items-center gap-2">
              <div className="w-full flex items-center justify-between text-[10px] font-black uppercase tracking-widest">
                <span className="text-[#F9D43A]">NEXT QUEUE</span>
                <span className="text-[#9BB4E8]">INCOMING</span>
              </div>
              <div className="w-full h-[92px] rounded-xl bg-[#050A21]/90 border border-white/10 flex items-center justify-center">
                <MiniPiecePreview piece={nextPiece} maxCellPx={18} />
              </div>
            </div>
          </div>

          {/* Tactical Boosters Panel */}
          <div className="rounded-2xl bg-[#091233]/92 backdrop-blur-md border border-[#38BDF8]/35 p-3.5 shadow-[0_14px_30px_rgba(2,5,18,0.55)] space-y-2.5">
            <div className="text-[10px] font-black uppercase tracking-widest text-[#9BB4E8]">
              ARENA BOOSTERS
            </div>

            <button
              type="button"
              onClick={handleHammerToggle}
              className={`w-full px-3 py-2.5 rounded-xl slate-btn-bevel flex items-center justify-between gap-2 cursor-pointer active:scale-[0.98] ${
                hammerMode ? 'ring-2 ring-[#F9D43A] brightness-125' : 'hover:brightness-110'
              }`}
            >
              <span className="flex items-center gap-2">
                <HammerIcon />
                <span className="text-left leading-tight">
                  <span className="block text-xs font-extrabold text-white">Blast Hammer</span>
                  <span className="block text-[9.5px] text-[#9DC1FF]">Clear 3&times;3 grid area</span>
                </span>
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-black text-white ${
                  progress.hammers > 0 ? 'bg-[#2E9BF5]' : 'bg-[#2AC948]'
                }`}
              >
                {progress.hammers > 0 ? progress.hammers : '100c'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleSwapNextPiece}
              className="w-full px-3 py-2.5 rounded-xl slate-btn-bevel flex items-center justify-between gap-2 cursor-pointer hover:brightness-110 active:scale-[0.98]"
            >
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-[#0D1A48] border border-white/15 flex items-center justify-center">
                  <RefreshCw className="w-4 h-4 text-[#80F2FC] stroke-[2.5]" />
                </span>
                <span className="text-left leading-tight">
                  <span className="block text-xs font-extrabold text-white">Swap Next</span>
                  <span className="block text-[9.5px] text-[#9DC1FF]">Cycle upcoming block</span>
                </span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#2E9BF5] text-[10px] font-black text-white">
                {freeSwapLeft > 0
                  ? `${freeSwapLeft} FREE`
                  : progress.refreshes > 0
                    ? progress.refreshes
                    : '40c'}
              </span>
            </button>
          </div>
        </aside>
      </div>

      {/* Pause Modal */}
      {paused && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#040714]/84 sm:backdrop-blur-sm animate-modal-fade">
          <div className="w-full max-w-[340px] max-h-[90dvh] overflow-y-auto custom-scroll rounded-[24px] sm:rounded-[28px] border-2 border-[#8AB4F8]/55 ring-1 ring-inset ring-white/15 bg-gradient-to-b from-[#1B265C] to-[#0D1336] p-5 sm:p-6 text-center space-y-3.5 sm:space-y-4 shadow-2xl animate-modal-pop">
            <h2 className="font-display font-bold text-3xl text-white text-outline-dark">
              PAUSED
            </h2>

            <p className="text-xs text-[#9BB4E8]">
              ← / → Move • ↑ Rotate • ↓ Soft Drop • Space Slam • C Hold
            </p>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setPaused(false);
                }}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-b from-[#78EB48] to-[#1DA93B] border-2 border-[#FCE278] font-display font-bold text-xl text-white flex items-center justify-center gap-2 cursor-pointer hover:brightness-105 active:scale-95"
              >
                <Play className="w-5 h-5 fill-current" /> RESUME
              </button>

              <button
                type="button"
                onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
                className="w-full py-3 rounded-2xl slate-btn-bevel font-bold text-white flex items-center justify-center gap-2 cursor-pointer hover:brightness-110"
              >
                {settings.soundEnabled ? (
                  <Volume2 className="w-5 h-5 text-[#80F2FC]" />
                ) : (
                  <VolumeX className="w-5 h-5 text-slate-400" />
                )}
                Sound: {settings.soundEnabled ? 'ON' : 'OFF'}
              </button>

              <button
                type="button"
                onClick={handleRestart}
                className="w-full py-3 rounded-2xl slate-btn-bevel font-bold text-white flex items-center justify-center gap-2 cursor-pointer hover:brightness-110"
              >
                <RotateCcw className="w-5 h-5 text-[#F9D43A]" /> Restart Run
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onExitHome();
                }}
                className="w-full py-3 rounded-2xl bg-rose-600/80 border border-rose-300/40 font-bold text-white flex items-center justify-center gap-2 cursor-pointer hover:bg-rose-600"
              >
                <Home className="w-5 h-5" /> Front Page
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stage Win Celebration Modal */}
      {stageWin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#040714]/86 sm:backdrop-blur-sm animate-modal-fade">
          <div className="w-full max-w-[376px] max-h-[90dvh] overflow-y-auto custom-scroll rounded-[24px] sm:rounded-[28px] border-2 border-[#78EB48]/80 ring-1 ring-inset ring-white/20 bg-gradient-to-b from-[#1E346E] to-[#0C1338] p-5 sm:p-6 text-center space-y-3.5 sm:space-y-4 shadow-[0_24px_60px_rgba(0,0,0,0.65)] animate-modal-pop">
            <div className="flex flex-col items-center">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-[#FFE668] to-[#F59E0B] border-2 border-[#FFF4B8] shadow-[0_8px_24px_rgba(249,212,58,0.45)] flex items-center justify-center mb-2.5">
                <Trophy className="w-8 h-8 text-[#1E1400]" />
              </div>

              <div className="inline-block px-3 py-1 rounded-full bg-[#78EB48] text-[#092205] text-[11px] font-black uppercase tracking-wider mb-1.5">
                {stageWin.isNewUnlock
                  ? `Stage ${stageWin.nextStage} Unlocked!`
                  : `Stage ${stageWin.stage} Cleared!`}
              </div>

              <h2 className="font-display font-bold text-2xl sm:text-[26px] leading-tight text-white text-outline-dark">
                You Win! Stage Completed!
              </h2>
              <p className="text-xs font-semibold text-[#C4D7FF] mt-1">
                Stage {stageWin.stage}: {stageWin.title} &bull; {stageWin.linesInStage} Lines Cleared
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 rounded-2xl bg-[#090F33]/90 border border-white/15 p-3.5">
              <div className="rounded-xl bg-white/5 px-2.5 py-2">
                <div className="text-[10px] font-extrabold uppercase text-[#98B4EE]">
                  Stage Score
                </div>
                <div className="font-display font-bold text-lg text-[#84F044] tabular-nums">
                  {stageWin.stageScore.toLocaleString()} / {stageWin.targetScore.toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl bg-white/5 px-2.5 py-2">
                <div className="text-[10px] font-extrabold uppercase text-[#F9D43A]">
                  Stage Coins
                </div>
                <div className="font-display font-bold text-xl text-[#FFD84D] flex items-center justify-center gap-1">
                  <Coins className="w-4 h-4" /> +{stageWin.coinsEarned}
                </div>
              </div>
              <div className="rounded-xl bg-white/5 px-2.5 py-2">
                <div className="text-[10px] font-extrabold uppercase text-[#98B4EE]">
                  Run Score
                </div>
                <div className="font-display font-bold text-lg text-white tabular-nums">
                  {stageWin.totalScore.toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl bg-white/5 px-2.5 py-2">
                <div className="text-[10px] font-extrabold uppercase text-[#80F2FC]">
                  Next Target
                </div>
                <div className="font-display font-bold text-sm text-[#80F2FC] truncate">
                  Stage {stageWin.nextStage} &middot; {stageWin.nextTargetScore.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={handleNextStage}
                className="flex-1 py-3.5 rounded-2xl bg-gradient-to-b from-[#78EB48] to-[#1DA93B] border-2 border-[#FCE278] font-display font-bold text-base sm:text-lg text-white flex items-center justify-center gap-2 cursor-pointer hover:brightness-105 active:scale-95 shadow-lg"
              >
                NEXT STAGE <ArrowRight className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onExitHome();
                }}
                aria-label="Home"
                className="px-4 py-3.5 rounded-2xl slate-btn-bevel font-display font-bold text-base text-white flex items-center justify-center gap-1.5 cursor-pointer hover:brightness-110"
              >
                <Home className="w-5 h-5" /> HOME
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {gameOver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#040714]/86 sm:backdrop-blur-sm animate-modal-fade">
          <div className="w-full max-w-[360px] max-h-[90dvh] overflow-y-auto custom-scroll rounded-[24px] sm:rounded-[28px] border-2 border-[#F9D43A]/70 ring-1 ring-inset ring-white/15 bg-gradient-to-b from-[#1D2A66] to-[#0C1234] p-5 sm:p-6 text-center space-y-3.5 sm:space-y-4 shadow-2xl animate-modal-pop">
            <div>
              {isNewHighScore && (
                <div className="inline-block px-3 py-1 rounded-full bg-[#F9D43A] text-[#1A1302] text-xs font-black uppercase tracking-wider mb-2">
                  New High Score!
                </div>
              )}
              <h2 className="font-display font-bold text-3xl text-white text-outline-dark">
                GAME OVER
              </h2>
              <p className="text-xs font-semibold text-[#B4C6F0] mt-1">
                Stage {stage} &bull; Score: {stageScore.toLocaleString()} /{' '}
                {stageCfg.targetScore.toLocaleString()} &bull; Lines: {linesCount} &bull; Max Streak: &times;{maxCombo}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#090E30]/85 border border-white/10 p-4">
              <div>
                <div className="text-[11px] font-extrabold uppercase text-[#98B0E8]">
                  Final Score
                </div>
                <div className="font-display font-bold text-2xl text-white">
                  {score.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-extrabold uppercase text-[#F9D43A]">
                  High Score
                </div>
                <div className="font-display font-bold text-2xl text-[#F9D43A]">
                  {displayHighScore.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={handleRestart}
                className="flex-1 py-3.5 rounded-2xl bg-gradient-to-b from-[#78EB48] to-[#1DA93B] border-2 border-[#FCE278] font-display font-bold text-lg text-white flex items-center justify-center gap-2 cursor-pointer hover:brightness-105 active:scale-95"
              >
                <RotateCcw className="w-5 h-5" /> RESTART
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onExitHome();
                }}
                aria-label="Home"
                className="px-4 py-3.5 rounded-2xl slate-btn-bevel font-display font-bold text-base text-white flex items-center justify-center gap-1.5 cursor-pointer hover:brightness-110"
              >
                <Home className="w-5 h-5" /> HOME
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
