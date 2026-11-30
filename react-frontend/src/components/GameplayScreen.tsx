import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ChevronsDown,
  Coins,
  Home,
  Lock,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import {
  applyHammerSmash,
  BOARD_SIZE,
  canPlacePiece,
  clearCompletedLinesAndCascade,
  computeLandingRowFrom,
  createEmptyBoard,
  findCompletedLines,
  findSpawnCol,
  generateSingleQueuePiece,
  generateTray,
  getFallSpeedForLevel,
  hasStackReachedTop,
  landPieceAtDropRow,
  previewLandingFrom,
  tryRotateFallingPiece,
  xpRequiredForLevel,
} from '../game/engine';
import type {
  BoardGrid,
  BoltId,
  FloatingCallout,
  GameSettings,
  NutId,
  ParticleBurstRequest,
  PieceShape,
  PlayerProgress,
  TraySlots,
  UserAccount,
} from '../game/types';
import { ASSETS, BLOCK_META } from '../theme/palette';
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

interface GameplayScreenProps {
  user: UserAccount;
  settings: GameSettings;
  progress: PlayerProgress;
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

interface ActiveFallingPiece {
  piece: PieceShape;
  row: number;
  col: number;
  subRow: number;
}

interface SimState {
  board: BoardGrid;
  queue: TraySlots;
  active: ActiveFallingPiece | null;
  score: number;
  combo: number;
  level: number;
  isResolvingLines: boolean;
  softDropping: boolean;
  lockElapsed: number;
  lockResets: number;
}

export function GameplayScreen({
  user,
  settings,
  progress,
  onUpdateSettings,
  onRecordProgress,
  onPurchaseConsumable,
  onExitHome,
  onOpenShop,
  onOpenWallet,
  onOpenProfile,
}: GameplayScreenProps) {
  const initialBoard = useMemo(() => createEmptyBoard(), []);
  const initialQueue = useMemo(() => generateTray(initialBoard, progress.level), [initialBoard, progress.level]);

  const [board, setBoard] = useState<BoardGrid>(initialBoard);
  const [queue, setQueue] = useState<TraySlots>(initialQueue);
  const [activePiece, setActivePiece] = useState<ActiveFallingPiece | null>(() => {
    const first = initialQueue[0];
    if (!first) return null;
    const spawnCol = findSpawnCol(initialBoard, first);
    return spawnCol >= 0 ? { piece: first, row: 0, col: spawnCol, subRow: 0 } : null;
  });

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [freeRefreshLeft, setFreeRefreshLeft] = useState(1);
  const [paused, setPaused] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [isNewHighScore, setIsNewHighScore] = useState(false);
  const [hammerMode, setHammerMode] = useState(false);
  const [hammerHover, setHammerHover] = useState<[number, number] | null>(null);
  const [boardShake, setBoardShake] = useState(false);
  const [burst, setBurst] = useState<ParticleBurstRequest | null>(null);
  const [callouts, setCallouts] = useState<FloatingCallout[]>([]);
  const [levelBanner, setLevelBanner] = useState<number | null>(null);
  const [lockedLineKeys, setLockedLineKeys] = useState<Set<string>>(() => new Set());
  const [cascadeOffsets, setCascadeOffsets] = useState<Record<string, number>>({});
  const [cascadeGeneration, setCascadeGeneration] = useState(0);
  const [landedPulseKeys, setLandedPulseKeys] = useState<Set<string>>(() => new Set());
  const [softDropActive, setSoftDropActive] = useState(false);

  const gridRef = useRef<HTMLDivElement | null>(null);
  const fallingNodeRef = useRef<HTMLDivElement | null>(null);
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
    board: initialBoard,
    queue: initialQueue,
    active: activePiece,
    score: 0,
    combo: 0,
    level: progress.level,
    isResolvingLines: false,
    softDropping: false,
    lockElapsed: 0,
    lockResets: 0,
  });

  // Shift queue forward on initial spawn so queue displays the NEXT 3 upcoming pieces
  const initializedRef = useRef(false);
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    const nextQueue: TraySlots = [
      initialQueue[1],
      initialQueue[2],
      generateSingleQueuePiece(initialBoard, progress.level, initialQueue[2]?.color),
    ];
    simRef.current.queue = nextQueue;
    setQueue(nextQueue);
  }, [initialBoard, initialQueue, progress.level]);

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
        ...prev.slice(-3),
        { id, text, subtext, color, xPercent: 50, yPercent: 40 },
      ]);
      scheduleTimer(() => {
        setCallouts((prev) => prev.filter((item) => item.id !== id));
      }, 1050);
    },
    [scheduleTimer],
  );

  const triggerShake = useCallback(() => {
    if (!settings.hapticsEnabled) return;
    setBoardShake(true);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(20);
    }
    scheduleTimer(() => setBoardShake(false), 260);
  }, [settings.hapticsEnabled, scheduleTimer]);

  const recordAndNotifyProgress = useCallback(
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
        scheduleTimer(() => setLevelBanner(null), 2200);
      }
    },
    [progress.highScore, onRecordProgress, scheduleTimer],
  );

  const triggerGameOver = useCallback(() => {
    clearAllTimers();
    const sim = simRef.current;
    sim.active = null;
    sim.softDropping = false;
    sim.isResolvingLines = false;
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

  const spawnNextPiece = useCallback(
    (targetBoard: BoardGrid) => {
      if (hasStackReachedTop(targetBoard)) {
        triggerGameOver();
        return;
      }

      const sim = simRef.current;
      const nextPiece = sim.queue[0] ?? generateSingleQueuePiece(targetBoard, sim.level);
      const spawnCol = findSpawnCol(targetBoard, nextPiece);

      if (spawnCol < 0) {
        triggerGameOver();
        return;
      }

      const shiftedQueue: TraySlots = [
        sim.queue[1] ?? generateSingleQueuePiece(targetBoard, sim.level),
        sim.queue[2] ?? generateSingleQueuePiece(targetBoard, sim.level),
        generateSingleQueuePiece(targetBoard, sim.level, sim.queue[2]?.color),
      ];

      const spawned: ActiveFallingPiece = {
        piece: nextPiece,
        row: 0,
        col: spawnCol,
        subRow: 0,
      };
      sim.queue = shiftedQueue;
      sim.active = spawned;
      sim.lockElapsed = 0;
      sim.lockResets = 0;

      setQueue(shiftedQueue);
      setActivePiece(spawned);
    },
    [triggerGameOver],
  );

  const resolveLinesAndSpawn = useCallback(
    (
      initialBoardState: BoardGrid,
      initialRows: number[],
      initialCols: number[],
      initialScore: number,
      initialCombo: number,
    ) => {
      const runStep = (
        workingBoard: BoardGrid,
        fullRows: number[],
        fullCols: number[],
        workingScore: number,
        workingCombo: number,
      ) => {
        if (fullRows.length === 0 && fullCols.length === 0) {
          simRef.current.combo = 0;
          simRef.current.isResolvingLines = false;
          setCombo(0);
          spawnNextPiece(workingBoard);
          return;
        }

        const lockKeys = new Set<string>();
        for (const r of fullRows) {
          for (let c = 0; c < BOARD_SIZE; c++) lockKeys.add(`${r},${c}`);
        }
        for (const c of fullCols) {
          for (let r = 0; r < BOARD_SIZE; r++) lockKeys.add(`${r},${c}`);
        }

        const bottomFull = fullRows.includes(BOARD_SIZE - 1);
        setLockedLineKeys(lockKeys);
        soundEngine.playPickup();
        if (bottomFull) {
          pushCallout('ROW COMPLETE!', '#FBCF38', 'BOTTOM LOCKED');
        }

        scheduleTimer(() => {
          const step = clearCompletedLinesAndCascade(
            workingBoard,
            fullRows,
            fullCols,
            workingCombo,
          );

          setLockedLineKeys(new Set());
          setBurst({ id: `burst_${Date.now()}`, cells: step.clearedCells });
          soundEngine.playClear(step.nextCombo);
          triggerShake();

          const nextScore = workingScore + step.linePoints;
          simRef.current.score = nextScore;
          simRef.current.combo = step.nextCombo;
          simRef.current.board = step.cascadedBoard;
          setScore(nextScore);
          setCombo(step.nextCombo);

          const comboLabel =
            step.nextCombo > 1
              ? `COMBO ×${step.nextCombo}!`
              : step.linesCleared > 1
                ? `${step.linesCleared}× BURST!`
                : 'LINE CLEARED!';
          pushCallout(`+${step.linePoints}`, '#80F2FC', comboLabel);
          recordAndNotifyProgress(
            nextScore,
            step.linePoints,
            step.coinsEarned,
            step.linesCleared,
          );

          setCascadeOffsets(step.droppedOffsets);
          setCascadeGeneration((g) => g + 1);
          setBoard(step.cascadedBoard);

          const maxDrop = Math.max(0, ...Object.values(step.droppedOffsets));
          const cascadeWaitMs = maxDrop > 0 ? Math.min(320, 110 + maxDrop * 38) : 90;

          scheduleTimer(() => {
            setCascadeOffsets({});
            const nextLines = findCompletedLines(step.cascadedBoard);
            if (nextLines.fullRows.length > 0 || nextLines.fullCols.length > 0) {
              runStep(
                step.cascadedBoard,
                nextLines.fullRows,
                nextLines.fullCols,
                nextScore,
                step.nextCombo,
              );
            } else {
              simRef.current.isResolvingLines = false;
              spawnNextPiece(step.cascadedBoard);
            }
          }, cascadeWaitMs);
        }, 230);
      };

      runStep(initialBoardState, initialRows, initialCols, initialScore, initialCombo);
    },
    [pushCallout, recordAndNotifyProgress, scheduleTimer, spawnNextPiece, triggerShake],
  );

  const lockActivePieceAt = useCallback(
    (piece: PieceShape, lockRow: number, lockCol: number) => {
      const sim = simRef.current;
      sim.active = null;
      setActivePiece(null);

      const landed = landPieceAtDropRow(sim.board, piece, lockRow, lockCol);
      sim.board = landed.landedBoard;
      setBoard(landed.landedBoard);
      soundEngine.playPlace();

      const pulseSet = new Set<string>();
      for (const [dr, dc] of piece.cells) {
        pulseSet.add(`${lockRow + dr},${lockCol + dc}`);
      }
      setLandedPulseKeys(pulseSet);
      scheduleTimer(() => setLandedPulseKeys(new Set()), 160);

      const nextScore = sim.score + landed.placePoints;
      sim.score = nextScore;
      setScore(nextScore);
      recordAndNotifyProgress(nextScore, landed.placePoints, 0);

      if (landed.fullRows.length > 0 || landed.fullCols.length > 0) {
        sim.isResolvingLines = true;
        resolveLinesAndSpawn(
          landed.landedBoard,
          landed.fullRows,
          landed.fullCols,
          nextScore,
          sim.combo,
        );
      } else {
        sim.combo = 0;
        setCombo(0);
        spawnNextPiece(landed.landedBoard);
      }
    },
    [recordAndNotifyProgress, resolveLinesAndSpawn, scheduleTimer, spawnNextPiece],
  );

  // Player movement controls: left/right, rotate, soft drop, hard drop
  const moveHorizontal = useCallback(
    (deltaCol: number) => {
      if (paused || gameOver || hammerMode) return;
      const sim = simRef.current;
      if (!sim.active || sim.isResolvingLines) return;

      const nextCol = sim.active.col + deltaCol;
      if (!canPlacePiece(sim.board, sim.active.piece, sim.active.row, nextCol)) return;

      // Prevent clipping horizontally into stack below if subRow > 0.25
      if (
        sim.active.subRow > 0.25 &&
        !canPlacePiece(sim.board, sim.active.piece, sim.active.row + 1, nextCol)
      ) {
        sim.active.subRow = 0;
      }

      sim.active = { ...sim.active, col: nextCol };
      if (sim.lockResets < 6) {
        sim.lockElapsed = 0;
        sim.lockResets += 1;
      }
      soundEngine.playPickup();
      setActivePiece(sim.active);
    },
    [paused, gameOver, hammerMode],
  );

  const rotateActive = useCallback(() => {
    if (paused || gameOver || hammerMode) return;
    const sim = simRef.current;
    if (!sim.active || sim.isResolvingLines) return;

    const rotated = tryRotateFallingPiece(
      sim.board,
      sim.active.piece,
      sim.active.row,
      sim.active.col,
    );
    if (!rotated) return;

    const nextSubRow =
      sim.active.subRow > 0.25 &&
      !canPlacePiece(sim.board, rotated.piece, sim.active.row + 1, rotated.col)
        ? 0
        : sim.active.subRow;

    sim.active = {
      piece: rotated.piece,
      row: sim.active.row,
      col: rotated.col,
      subRow: nextSubRow,
    };
    if (sim.lockResets < 6) {
      sim.lockElapsed = 0;
      sim.lockResets += 1;
    }
    soundEngine.playClick();
    setActivePiece(sim.active);
  }, [paused, gameOver, hammerMode]);

  const hardDrop = useCallback(() => {
    if (paused || gameOver || hammerMode) return;
    const sim = simRef.current;
    if (!sim.active || sim.isResolvingLines) return;

    const dropRow = computeLandingRowFrom(
      sim.board,
      sim.active.piece,
      sim.active.row,
      sim.active.col,
    );
    if (dropRow < 0) return;

    const distance = Math.max(0, dropRow - sim.active.row);
    if (distance > 0) {
      sim.score += distance * 2;
      setScore(sim.score);
    }
    lockActivePieceAt(sim.active.piece, dropRow, sim.active.col);
  }, [paused, gameOver, hammerMode, lockActivePieceAt]);

  const setSoftDrop = useCallback((enabled: boolean) => {
    simRef.current.softDropping = enabled;
    setSoftDropActive(enabled);
  }, []);

  // Real-time 60 FPS continuous gravity falling loop
  useEffect(() => {
    if (paused || gameOver || hammerMode) return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const sim = simRef.current;
      if (sim.active && !sim.isResolvingLines) {
        const cur = sim.active;
        const canFallOne = canPlacePiece(sim.board, cur.piece, cur.row + 1, cur.col);

        if (!canFallOne) {
          cur.subRow = 0;
          sim.lockElapsed += dt;
          if (fallingNodeRef.current) {
            fallingNodeRef.current.style.top = `${(cur.row / BOARD_SIZE) * 100}%`;
          }
          if (sim.lockElapsed >= (sim.softDropping ? 0.08 : 0.24)) {
            lockActivePieceAt(cur.piece, cur.row, cur.col);
          }
        } else {
          sim.lockElapsed = 0;
          const baseSpeed = getFallSpeedForLevel(sim.level);
          const speed = sim.softDropping ? Math.max(8.5, baseSpeed * 3.5) : baseSpeed;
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
            fallingNodeRef.current.style.top = `${((cur.row + cur.subRow) / BOARD_SIZE) * 100}%`;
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
  }, [paused, gameOver, hammerMode, lockActivePieceAt]);

  // Desktop keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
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
        rotateActive();
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setSoftDrop(true);
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        hardDrop();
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
  }, [paused, gameOver, hammerMode, moveHorizontal, rotateActive, hardDrop, setSoftDrop]);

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
      }, 125);
    },
    [moveHorizontal, stopRepeatControl],
  );

  // Landing Ghost Preview & Line-Clear Prediction
  const landingPreview = useMemo(() => {
    if (!activePiece || hammerMode) return null;
    return previewLandingFrom(board, activePiece.piece, activePiece.row, activePiece.col);
  }, [board, activePiece, hammerMode]);

  const ghostCellSet = useMemo(() => {
    const set = new Set<string>();
    if (!activePiece || !landingPreview?.valid || !settings.ghostPreview) return set;
    for (const [dr, dc] of activePiece.piece.cells) {
      set.add(`${landingPreview.dropRow + dr},${activePiece.col + dc}`);
    }
    return set;
  }, [activePiece, landingPreview, settings.ghostPreview]);

  const clearHighlightSet = useMemo(() => {
    const set = new Set<string>();
    if (!landingPreview?.valid || !settings.ghostPreview) return set;
    for (const r of landingPreview.clearedRows) {
      for (let c = 0; c < BOARD_SIZE; c++) set.add(`${r},${c}`);
    }
    for (const c of landingPreview.clearedCols) {
      for (let r = 0; r < BOARD_SIZE; r++) set.add(`${r},${c}`);
    }
    return set;
  }, [landingPreview, settings.ghostPreview]);

  const handleRestart = () => {
    clearAllTimers();
    soundEngine.playClick();
    const freshBoard = createEmptyBoard();
    const freshQueue = generateTray(freshBoard, progress.level);
    const firstPiece = freshQueue[0];
    const spawnCol = firstPiece ? findSpawnCol(freshBoard, firstPiece) : -1;
    const spawned =
      firstPiece && spawnCol >= 0
        ? { piece: firstPiece, row: 0, col: spawnCol, subRow: 0 }
        : null;
    const nextQueue: TraySlots = [
      freshQueue[1],
      freshQueue[2],
      generateSingleQueuePiece(freshBoard, progress.level, freshQueue[2]?.color),
    ];

    simRef.current = {
      board: freshBoard,
      queue: nextQueue,
      active: spawned,
      score: 0,
      combo: 0,
      level: progress.level,
      isResolvingLines: false,
      softDropping: false,
      lockElapsed: 0,
      lockResets: 0,
    };

    setBoard(freshBoard);
    setQueue(nextQueue);
    setActivePiece(spawned);
    setScore(0);
    setCombo(0);
    setFreeRefreshLeft(1);
    setPaused(false);
    setGameOver(false);
    setIsNewHighScore(false);
    setHammerMode(false);
    setLockedLineKeys(new Set());
    setCascadeOffsets({});
    setLandedPulseKeys(new Set());
    setSoftDropActive(false);
  };

  const handleHammerCellClick = (row: number, col: number) => {
    if (!hammerMode || paused || gameOver) return;
    const { nextBoard, droppedOffsets, smashedCells } = applyHammerSmash(
      simRef.current.board,
      row,
      col,
    );
    if (smashedCells.length === 0) return;

    soundEngine.playHammer();
    triggerShake();
    simRef.current.board = nextBoard;
    setCascadeOffsets(droppedOffsets);
    setCascadeGeneration((g) => g + 1);
    setBoard(nextBoard);
    setBurst({ id: `hammer_${Date.now()}`, cells: smashedCells });
    pushCallout('SMASH!', '#80F2FC', `${smashedCells.length} BLOCKS`);
    onRecordProgress({
      score: simRef.current.score,
      xpEarned: smashedCells.length * 15,
      coinsEarned: 0,
      hammersDelta: -1,
    });
    setHammerMode(false);
    setHammerHover(null);

    scheduleTimer(() => {
      setCascadeOffsets({});
      const lines = findCompletedLines(nextBoard);
      if (lines.fullRows.length > 0 || lines.fullCols.length > 0) {
        simRef.current.isResolvingLines = true;
        resolveLinesAndSpawn(
          nextBoard,
          lines.fullRows,
          lines.fullCols,
          simRef.current.score,
          simRef.current.combo,
        );
      }
    }, 240);
  };

  const handleHammerToggle = async () => {
    soundEngine.playClick();
    if (progress.hammers <= 0) {
      if (progress.coins >= 100) {
        const ok = await onPurchaseConsumable('hammer');
        if (ok) {
          setHammerMode(true);
          pushCallout('+1 HAMMER', '#FBCF38');
        }
      } else {
        onOpenShop();
      }
      return;
    }
    setHammerMode((prev) => !prev);
  };

  const handleRefreshQueue = async () => {
    if (paused || gameOver || simRef.current.isResolvingLines) return;
    soundEngine.playClick();

    if (freeRefreshLeft > 0) {
      setFreeRefreshLeft((v) => v - 1);
    } else if (progress.refreshes > 0) {
      onRecordProgress({ score, xpEarned: 0, coinsEarned: 0, refreshesDelta: -1 });
    } else if (progress.coins >= 40) {
      const ok = await onPurchaseConsumable('single_refresh');
      if (!ok || paused || gameOver || simRef.current.isResolvingLines) return;
    } else {
      onOpenShop();
      return;
    }

    const freshQueue = generateTray(simRef.current.board, simRef.current.level);
    simRef.current.queue = freshQueue;
    setQueue(freshQueue);
    pushCallout('QUEUE SWAPPED!', '#80F2FC');
  };

  const frameClass = `board-frame-${progress.boardTheme}`;
  const xpTarget = xpRequiredForLevel(progress.level);
  const xpPercent = Math.min(100, Math.round((progress.xp / xpTarget) * 100));
  const displayHighScore = Math.max(progress.highScore, score);
  const speedMultiplier = (getFallSpeedForLevel(progress.level) / getFallSpeedForLevel(1)).toFixed(1);
  const isTopDangerZone = board[1].some((cell) => cell !== null);

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden flex flex-col items-center justify-between select-none">
      {/* Nano Banana Gameplay Bokeh Blocks Background */}
      <img
        src={ASSETS.bgGameplay}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-center scale-[1.02] blur-[1px] pointer-events-none"
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(10,15,34,0.34) 0%, rgba(5,8,22,0.78) 100%)',
        }}
      />

      {/* Desktop Top-Left Profile Pill */}
      <div className="hidden md:flex fixed top-4 left-5 z-30 items-center">
        <motion.button
          type="button"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.95 }}
          onClick={onOpenProfile}
          className="flex items-center gap-2 pr-3.5 pl-1.5 py-1 rounded-full bg-[#162040]/85 backdrop-blur-md border border-[#8AB4F8]/40 shadow-lg cursor-pointer hover:border-[#80F2FC]/75"
        >
          <AvatarBadge avatarId={user.avatarId} sizeClass="w-8 h-8" />
          <div className="text-left leading-tight">
            <div className="text-xs font-extrabold text-white max-w-[120px] truncate">{user.name}</div>
            <div className="text-[10px] font-bold text-[#80F2FC]">@{user.username}</div>
          </div>
        </motion.button>
      </div>

      {/* Desktop Top-Right Coins Wallet + Pause */}
      <div className="hidden md:flex fixed top-4 right-5 z-30 items-center gap-2.5">
        <motion.button
          type="button"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.94 }}
          onClick={onOpenWallet}
          className="flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-[#162040]/85 backdrop-blur-md border border-[#FBCF38]/45 text-[#FBCF38] font-bold text-xs shadow-lg cursor-pointer hover:border-[#FBCF38]/75"
        >
          <Coins className="w-4 h-4" />
          <span>{progress.coins.toLocaleString()}</span>
        </motion.button>

        <motion.button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setPaused(true);
          }}
          whileHover={{ scale: 1.07 }}
          whileTap={{ scale: 0.9 }}
          aria-label="Pause game"
          className="w-11 h-11 rounded-2xl slate-btn-bevel flex items-center justify-center text-white cursor-pointer hover:brightness-110"
        >
          <Pause className="w-5 h-5 fill-current" />
        </motion.button>
      </div>

      {/* Responsive Centered Gameplay Column */}
      <div className="relative z-10 w-full max-w-[460px] md:w-[min(92vw,450px)] h-full flex flex-col items-center justify-between gap-1.5 sm:gap-2 px-2.5 sm:px-3 pt-2 pb-[max(10px,env(safe-area-inset-bottom))] sm:py-3">
        {/* Mobile-only Top Account & Wallet Row */}
        <div className="w-full flex md:hidden items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenProfile}
            aria-label="Open Profile"
            className="flex items-center gap-2 pr-2.5 pl-1 py-0.5 rounded-full bg-[#162040]/85 backdrop-blur-md border border-[#8AB4F8]/40 shadow cursor-pointer min-w-0 max-w-[54%]"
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
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#162040]/85 border border-[#FBCF38]/45 text-[#FBCF38] font-bold text-xs cursor-pointer shadow"
            >
              <Coins className="w-3.5 h-3.5" />
              <span className="tabular-nums text-white">{progress.coins.toLocaleString()}</span>
              <span className="w-3.5 h-3.5 rounded-full bg-[#20BF49] flex items-center justify-center text-white">
                <Plus className="w-2.5 h-2.5 stroke-[3]" />
              </span>
            </button>

            <motion.button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setPaused(true);
              }}
              whileTap={{ scale: 0.9 }}
              aria-label="Pause game"
              className="w-9 h-9 rounded-xl slate-btn-bevel flex items-center justify-center text-white cursor-pointer"
            >
              <Pause className="w-4 h-4 fill-current" />
            </motion.button>
          </div>
        </div>

        {/* Top Score HUD */}
        <header className="w-full flex items-center justify-between gap-2 px-0.5 shrink-0">
          <div className="flex flex-col leading-none">
            <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-white/95 text-outline-dark">
              SCORE
            </span>
            <motion.span
              key={score}
              initial={{ scale: score > 0 ? 1.1 : 1 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 360, damping: 22 }}
              className="font-display font-bold text-2xl min-[390px]:text-3xl sm:text-[36px] text-white text-outline-dark tabular-nums origin-left"
            >
              {score.toLocaleString()}
            </motion.span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="flex flex-col items-end leading-none">
              <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-[#FBCF38] text-outline-dark">
                HIGH SCORE
              </span>
              <span className="font-display font-bold text-lg min-[390px]:text-xl sm:text-2xl text-[#FBCF38] text-outline-dark tabular-nums">
                {displayHighScore.toLocaleString()}
              </span>
            </div>
            <img
              src={ASSETS.iconCrown}
              alt="Crown"
              className="w-7 h-7 min-[390px]:w-8 min-[390px]:h-8 sm:w-10 sm:h-10 drop-shadow-[0_3px_10px_rgba(251,207,56,0.5)]"
            />
          </div>
        </header>

        {/* Level, Fall Speed & Combo Status Bar */}
        <div className="w-full flex items-center justify-between gap-2 px-0.5 shrink-0">
          <div className="flex items-center gap-2 flex-1">
            <span className="px-2.5 py-0.5 rounded-full bg-[#18244A]/90 border border-[#80F2FC]/45 text-[11px] font-extrabold text-[#80F2FC] shadow-sm">
              LVL {progress.level}
            </span>
            <div className="flex-1 h-2 rounded-full bg-[#0F1733]/90 border border-white/10 overflow-hidden shadow-inner">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#26C6FF] via-[#4FE3A4] to-[#84F044] transition-all duration-300"
                style={{ width: `${xpPercent}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="px-2 py-0.5 rounded-full bg-[#18244A]/85 border border-white/15 text-[10px] font-extrabold text-[#B7CCFA]">
              {speedMultiplier}× SPD
            </span>
            {hammerMode ? (
              <button
                type="button"
                onClick={() => setHammerMode(false)}
                className="px-2.5 py-0.5 rounded-full bg-amber-400 text-[#1B1200] text-[10px] font-black animate-pulse cursor-pointer shadow"
              >
                SMASH (CANCEL)
              </button>
            ) : combo > 1 ? (
              <span className="px-2 py-0.5 rounded-full bg-[#FBCF38]/20 border border-[#FBCF38]/60 text-[10px] font-black text-[#FBCF38]">
                STREAK ×{combo}
              </span>
            ) : null}
          </div>
        </div>

        {/* Center 8x8 Board Slot (Auto-fits remaining height & width without clipping) */}
        <div className="flex-1 min-h-0 w-full flex items-center justify-center [container-type:size]">
          <motion.div
            animate={boardShake ? { x: [-4, 4, -3, 3, 0], y: [2, -2, 1, 0] } : { x: 0, y: 0 }}
            transition={{ duration: 0.25 }}
            style={{ width: 'min(100cqw, 100cqh)', height: 'min(100cqw, 100cqh)' }}
            className={`relative aspect-square rounded-[18px] sm:rounded-[22px] p-1.5 sm:p-2.5 ring-1 ring-inset ring-white/15 ${frameClass}`}
          >
          {/* Equipped Nut & Bolt Hardware Corner Accents */}
          {[
            'top-1 left-1',
            'top-1 right-1',
            'bottom-1 left-1',
            'bottom-1 right-1',
          ].map((pos, idx) => (
            <div
              key={idx}
              className={`absolute ${pos} z-30 w-3 h-3 rounded-sm rotate-12 border border-[#0B1024] flex items-center justify-center pointer-events-none shadow`}
              style={{ backgroundColor: NUT_COLORS[progress.equippedNut] }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full border border-[#0B1024]/70"
                style={{ backgroundColor: BOLT_COLORS[progress.equippedBolt] }}
              />
            </div>
          ))}
          <div
            className="relative w-full h-full rounded-[15px] p-1.5 bg-[#10172E] shadow-[inset_0_3px_10px_rgba(3,6,18,0.85)] overflow-hidden"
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
              const cellW = gridRef.current.getBoundingClientRect().width / BOARD_SIZE;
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
              const cellW = gridRef.current.getBoundingClientRect().width / BOARD_SIZE;

              if (dy >= cellW * 1.4 && elapsed < 360) {
                hardDrop();
              } else if (!sw.moved && Math.abs(e.clientX - sw.startX) < 10 && Math.abs(dy) < 10) {
                // Tap left/right of falling piece steers toward tapped column; tapping directly on piece rotates
                const rect = gridRef.current.getBoundingClientRect();
                const tappedCol = Math.floor((e.clientX - rect.left) / cellW);
                const active = simRef.current.active;
                if (active) {
                  if (tappedCol < active.col) moveHorizontal(-1);
                  else if (tappedCol >= active.col + active.piece.cols) moveHorizontal(1);
                  else rotateActive();
                }
              }
            }}
          >
            <div
              className={`absolute inset-x-2 top-[12.5%] border-b border-dashed pointer-events-none z-20 transition-colors ${
                isTopDangerZone ? 'border-rose-400/75' : 'border-rose-400/25'
              }`}
            />

            <div
              ref={gridRef}
              onPointerLeave={() => setHammerHover(null)}
              className="relative w-full h-full grid grid-cols-8 grid-rows-8 gap-[2px] sm:gap-[3px]"
            >
              {board.map((rowArr, r) =>
                rowArr.map((cellColor, c) => {
                  const key = `${r},${c}`;
                  const isGhost = ghostCellSet.has(key);
                  const isLineClearing = clearHighlightSet.has(key);
                  const isLockedRow = lockedLineKeys.has(key);
                  const isLandedPulse = landedPulseKeys.has(key);
                  const dropRows = cascadeOffsets[key] ?? 0;

                  const isHammerTarget =
                    hammerMode &&
                    hammerHover !== null &&
                    Math.abs(hammerHover[0] - r) <= 1 &&
                    Math.abs(hammerHover[1] - c) <= 1;

                  const ghostColor = isGhost && activePiece ? activePiece.piece.color : null;
                  const isBottomRow = r === BOARD_SIZE - 1;
                  const isTopLimitRow = r === 0;

                  return (
                    <div
                      key={key}
                      onPointerEnter={() => hammerMode && setHammerHover([r, c])}
                      onClick={() => hammerMode && handleHammerCellClick(r, c)}
                      className={`relative min-w-0 min-h-0 aspect-square rounded-[6px] sm:rounded-[8px] flex items-center justify-center transition-colors duration-100 ${
                        hammerMode ? 'cursor-crosshair' : ''
                      } ${
                        isLockedRow
                          ? 'bg-[#FBCF38]/45 ring-2 ring-[#FFF59E] z-10'
                          : isHammerTarget
                            ? 'bg-amber-400/35 ring-2 ring-amber-300'
                            : isLineClearing
                              ? 'bg-[#FBCF38]/30 ring-2 ring-[#FBCF38]'
                              : isTopLimitRow && isTopDangerZone
                                ? 'bg-rose-500/15 border border-rose-400/35 shadow-[inset_0_2px_4px_rgba(3,6,18,0.68)] animate-pulse'
                                : isTopLimitRow
                                  ? 'bg-gradient-to-b from-[#2A264A] to-[#1D2240] border border-rose-400/15 shadow-[inset_0_2px_4px_rgba(3,6,18,0.68)]'
                                  : isBottomRow
                                    ? 'bg-gradient-to-b from-[#25335B] to-[#1B2648] border border-[#80F2FC]/15 shadow-[inset_0_2px_4px_rgba(3,6,18,0.68)]'
                                    : 'bg-gradient-to-b from-[#232F52] to-[#1A2442] border border-white/[0.04] shadow-[inset_0_2px_4px_rgba(3,6,18,0.68)]'
                      }`}
                    >
                      {/* Locked / Stacked Board Blocks */}
                      {cellColor && (
                        <motion.img
                          key={`${key}_${cellColor}_${dropRows > 0 ? cascadeGeneration : 'static'}`}
                          initial={
                            dropRows > 0
                              ? { y: `${-dropRows * 108}%`, scale: 1 }
                              : isLandedPulse
                                ? { scale: 1.08, y: -3 }
                                : { scale: 1, y: 0 }
                          }
                          animate={{ y: 0, scale: isLockedRow ? 1.04 : 1 }}
                          transition={
                            dropRows > 0
                              ? {
                                  duration: Math.min(0.26, 0.1 + dropRows * 0.036),
                                  ease: [0.45, 0, 0.95, 1],
                                }
                              : { type: 'spring', stiffness: 420, damping: 24 }
                          }
                          src={BLOCK_META[cellColor].sprite}
                          alt=""
                          draggable={false}
                          className={`w-full h-full object-contain pointer-events-none ${
                            isLockedRow || isLineClearing ? 'brightness-125' : ''
                          }`}
                        />
                      )}

                      {isLockedRow && (
                        <motion.div
                          initial={{ scale: 0.4, opacity: 0 }}
                          animate={{ scale: 1, opacity: 0.95 }}
                          className="absolute inset-0 flex items-center justify-center pointer-events-none"
                        >
                          <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]" />
                        </motion.div>
                      )}

                      {/* Landing Ghost Preview Shadow */}
                      {!cellColor && ghostColor && (
                        <img
                          src={BLOCK_META[ghostColor].sprite}
                          alt=""
                          draggable={false}
                          className="w-full h-full object-contain opacity-38 pointer-events-none scale-[0.94] ring-1 ring-white/40 rounded-[6px]"
                        />
                      )}
                    </div>
                  );
                }),
              )}

              {/* Live 60 FPS Continuous Falling Player-Controlled Piece */}
              {activePiece && !hammerMode && (
                <div
                  ref={fallingNodeRef}
                  style={{
                    top: `${((activePiece.row + activePiece.subRow) / BOARD_SIZE) * 100}%`,
                    left: `${(activePiece.col / BOARD_SIZE) * 100}%`,
                    width: `${(activePiece.piece.cols / BOARD_SIZE) * 100}%`,
                    height: `${(activePiece.piece.rows / BOARD_SIZE) * 100}%`,
                    gridTemplateColumns: `repeat(${activePiece.piece.cols}, 1fr)`,
                    gridTemplateRows: `repeat(${activePiece.piece.rows}, 1fr)`,
                  }}
                  className="absolute z-25 grid gap-[2px] sm:gap-[3px] pointer-events-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.55)] transition-[left] duration-75 ease-out"
                >
                  {activePiece.piece.cells.map(([r, c], idx) => (
                    <img
                      key={idx}
                      src={BLOCK_META[activePiece.piece.color].sprite}
                      alt=""
                      style={{ gridRowStart: r + 1, gridColumnStart: c + 1 }}
                      className="w-full h-full object-contain"
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Starburst Line-Clear Particle Canvas */}
            <ParticleCanvas burst={burst} />

            {/* Floating Callouts */}
            <AnimatePresence>
              {callouts.map((c) => (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, y: 12, scale: 0.75 }}
                  animate={{ opacity: 1, y: -26, scale: 1.05 }}
                  exit={{ opacity: 0, y: -52, scale: 0.9 }}
                  transition={{ duration: 0.7 }}
                  style={{ left: `${c.xPercent}%`, top: `${c.yPercent}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-40 pointer-events-none text-center"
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
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Level Up Banner */}
            <AnimatePresence>
              {levelBanner !== null && (
                <motion.div
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.85, opacity: 0 }}
                  className="absolute inset-x-6 top-1/2 -translate-y-1/2 z-40 py-3 px-4 rounded-2xl bg-gradient-to-r from-[#20BF49]/95 via-[#1898D8]/95 to-[#9E44EE]/95 border-2 border-[#FBCF38] shadow-[0_12px_32px_rgba(0,0,0,0.6)] text-center pointer-events-none"
                >
                  <div className="font-display font-bold text-2xl text-white text-outline-dark">
                    LEVEL {levelBanner} UNLOCKED!
                  </div>
                  <div className="text-xs font-extrabold text-[#FFF79A]">
                    SPEED INCREASED • +50 BONUS COINS
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          </motion.div>
        </div>

        {/* Responsive Movement Control Bar (Left / Rotate / Soft Drop / Hard Drop / Right) */}
        <div className="w-full grid grid-cols-5 gap-1.5 sm:gap-2 shrink-0">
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
            className="h-10 min-[390px]:h-11 rounded-xl sm:rounded-2xl slate-btn-bevel flex items-center justify-center text-white cursor-pointer active:scale-95 hover:brightness-110"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.6]" />
          </button>

          <button
            type="button"
            onClick={rotateActive}
            aria-label="Rotate Piece"
            className="h-10 min-[390px]:h-11 rounded-xl sm:rounded-2xl slate-btn-bevel flex items-center justify-center text-[#80F2FC] cursor-pointer active:scale-95 hover:brightness-110"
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
            aria-label="Soft Drop Faster"
            className={`h-10 min-[390px]:h-11 rounded-xl sm:rounded-2xl slate-btn-bevel flex items-center justify-center cursor-pointer active:scale-95 ${
              softDropActive ? 'ring-2 ring-[#80F2FC] text-[#80F2FC]' : 'text-white hover:brightness-110'
            }`}
          >
            <ArrowDown className="w-5 h-5 stroke-[2.6]" />
          </button>

          <button
            type="button"
            onClick={hardDrop}
            aria-label="Drop Piece Down"
            className="h-10 min-[390px]:h-11 rounded-xl sm:rounded-2xl bg-gradient-to-b from-[#72E844] to-[#1FA83D] border-2 border-[#FCE278]/85 shadow-[0_5px_14px_rgba(32,191,73,0.4)] flex items-center justify-center text-white cursor-pointer active:scale-95 hover:brightness-105"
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
            className="h-10 min-[390px]:h-11 rounded-xl sm:rounded-2xl slate-btn-bevel flex items-center justify-center text-white cursor-pointer active:scale-95 hover:brightness-110"
          >
            <ArrowRight className="w-5 h-5 stroke-[2.6]" />
          </button>
        </div>

        {/* Upcoming Queue Dock (Next 3 Shapes) + Boosters */}
        <div className="w-full flex items-center justify-center gap-1.5 sm:gap-2.5 shrink-0">
          <div className="flex-1 w-full h-[64px] min-[390px]:h-[72px] sm:h-[82px] rounded-[18px] sm:rounded-[20px] tray-dock-bevel px-1.5 sm:px-3 grid grid-cols-3 items-center justify-items-center gap-1 sm:gap-1.5">
            {queue.map((piece, idx) => (
              <div
                key={piece ? piece.uid : `q_${idx}`}
                className={`relative w-full h-[50px] min-[390px]:h-[56px] sm:h-[66px] rounded-xl border flex items-center justify-center ${
                  idx === 0
                    ? 'bg-[#80F2FC]/12 border-[#80F2FC]/45'
                    : 'bg-[#1B2649]/50 border-white/[0.06]'
                }`}
              >
                {idx === 0 && (
                  <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-1.5 sm:px-2 py-[1px] rounded-full bg-[#198CE8] border border-[#80F2FC]/70 text-[8px] sm:text-[9px] font-black tracking-wider text-white">
                    NEXT
                  </span>
                )}
                {piece && (
                  <div
                    style={{
                      gridTemplateColumns: `repeat(${piece.cols}, auto)`,
                      gridTemplateRows: `repeat(${piece.rows}, auto)`,
                    }}
                    className="grid gap-[1.5px] drop-shadow-[0_3px_5px_rgba(0,0,0,0.45)]"
                  >
                    {piece.cells.map(([r, c], cIdx) => {
                      const maxDim = Math.max(piece.rows, piece.cols);
                      const miniSize =
                        maxDim >= 5 ? 8 : maxDim === 4 ? 10 : maxDim === 3 ? 13 : maxDim === 2 ? 17 : 20;
                      return (
                        <img
                          key={cIdx}
                          src={BLOCK_META[piece.color].sprite}
                          alt=""
                          draggable={false}
                          style={{
                            gridRowStart: r + 1,
                            gridColumnStart: c + 1,
                            width: `${miniSize}px`,
                            height: `${miniSize}px`,
                          }}
                          className="object-contain pointer-events-none"
                        />
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-row md:fixed md:bottom-5 md:right-6 items-center gap-1.5 sm:gap-2 z-30 shrink-0">
            <motion.button
              type="button"
              whileHover={{ scale: 1.07, y: -2 }}
              whileTap={{ scale: 0.9 }}
              onClick={handleHammerToggle}
              aria-label="Hammer Smash Booster"
              className={`relative w-10 h-10 min-[390px]:w-11 min-[390px]:h-11 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl slate-btn-bevel flex items-center justify-center cursor-pointer ${
                hammerMode ? 'ring-2 ring-[#FBCF38] brightness-125' : 'hover:brightness-110'
              }`}
            >
              <HammerIcon />
              <span
                className={`absolute -bottom-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full border-2 border-[#121936] flex items-center justify-center text-[9px] font-black text-white shadow ${
                  progress.hammers > 0 ? 'bg-[#1D9AEF]' : 'bg-[#20BF49]'
                }`}
              >
                {progress.hammers > 0 ? progress.hammers : <Plus className="w-2.5 h-2.5 stroke-[3]" />}
              </span>
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ scale: 1.07, y: -2 }}
              whileTap={{ scale: 0.9 }}
              onClick={handleRefreshQueue}
              aria-label="Swap Upcoming Queue"
              className="relative w-10 h-10 min-[390px]:w-11 min-[390px]:h-11 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl slate-btn-bevel flex items-center justify-center text-white cursor-pointer hover:brightness-110"
            >
              <RefreshCw className="w-4 h-4 sm:w-5 sm:h-5 text-[#EAF2FF] stroke-[2.5]" />
              <span className="absolute -bottom-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#1D9AEF] border-2 border-[#121936] flex items-center justify-center text-[9px] font-black text-white shadow">
                {freeRefreshLeft > 0
                  ? 'FREE'
                  : progress.refreshes > 0
                    ? progress.refreshes
                    : '40'}
              </span>
            </motion.button>
          </div>
        </div>
      </div>

      {/* Pause Modal */}
      <AnimatePresence>
        {paused && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#040714]/75 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-[340px] max-h-[90dvh] overflow-y-auto custom-scroll rounded-[24px] sm:rounded-[28px] border-2 border-[#8AB4F8]/55 ring-1 ring-inset ring-white/15 bg-gradient-to-b from-[#25335E] to-[#131B38] p-5 sm:p-6 text-center space-y-3.5 sm:space-y-4 shadow-2xl"
            >
              <h2 className="font-display font-bold text-3xl text-white text-outline-dark">
                PAUSED
              </h2>

              <p className="text-xs text-[#9BB4E8]">
                Controls: ← / → Move • ↑ Rotate • ↓ Faster • Space Drop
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
                  <RotateCcw className="w-5 h-5 text-[#FBCF38]" /> Restart Run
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
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Game Over Modal */}
      <AnimatePresence>
        {gameOver && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#040714]/80 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.82, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-[360px] max-h-[90dvh] overflow-y-auto custom-scroll rounded-[24px] sm:rounded-[28px] border-2 border-[#FBCF38]/65 ring-1 ring-inset ring-white/15 bg-gradient-to-b from-[#2A396B] to-[#131B38] p-5 sm:p-6 text-center space-y-3.5 sm:space-y-4 shadow-2xl"
            >
              <div>
                {isNewHighScore && (
                  <div className="inline-block px-3 py-1 rounded-full bg-[#FBCF38] text-[#1A1302] text-xs font-black uppercase tracking-wider mb-2">
                    New High Score!
                  </div>
                )}
                <h2 className="font-display font-bold text-3xl text-white text-outline-dark">
                  GAME OVER
                </h2>
                <p className="text-xs font-semibold text-[#B4C6F0] mt-1">
                  Blocks reached the top boundary • Level {progress.level}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#0F162F]/80 border border-white/10 p-4">
                <div>
                  <div className="text-[11px] font-extrabold uppercase text-[#98B0E8]">
                    Final Score
                  </div>
                  <div className="font-display font-bold text-2xl text-white">
                    {score.toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-extrabold uppercase text-[#FBCF38]">
                    High Score
                  </div>
                  <div className="font-display font-bold text-2xl text-[#FBCF38]">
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
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
