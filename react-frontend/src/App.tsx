import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { apiClient, type AuthSessionResponse } from './api/client';
import { soundEngine } from './audio/soundEngine';
import type { ActiveModal } from './components/FrontPage';
import { xpRequiredForLevel } from './game/engine';
import {
  SPEED_OPTIONS,
  type AvatarId,
  type GameSettings,
  type PlayerProgress,
  type SpeedMultiplier,
  type UserAccount,
  type WalletTransaction,
} from './game/types';
import { ASSETS } from './theme/palette';

const AuthScreen = lazy(() =>
  import('./components/AuthScreen').then((m) => ({ default: m.AuthScreen })),
);

const FrontPage = lazy(() =>
  import('./components/FrontPage').then((m) => ({ default: m.FrontPage })),
);
const BevelArena = lazy(() =>
  import('./components/BevelArena').then((m) => ({ default: m.BevelArena })),
);
const GameModals = lazy(() =>
  import('./components/Modals').then((m) => ({ default: m.GameModals })),
);
const ProfileModal = lazy(() =>
  import('./components/ProfileModal').then((m) => ({ default: m.ProfileModal })),
);

const SETTINGS_KEY = 'block_burst_settings_v1';
const STAGE_STORAGE_PREFIX = 'prism_stage_state_';

interface StoredStageState {
  unlockedStage: number;
  selectedStage: number;
}

const DEFAULT_STAGE_STATE: StoredStageState = {
  unlockedStage: 1,
  selectedStage: 1,
};

function loadStageState(userId: string): StoredStageState {
  try {
    const raw = localStorage.getItem(`${STAGE_STORAGE_PREFIX}${userId}`);
    if (!raw) return DEFAULT_STAGE_STATE;
    const parsed = JSON.parse(raw) as Partial<StoredStageState>;
    const unlockedStage = Math.max(1, Math.floor(Number(parsed.unlockedStage) || 1));
    const selectedRaw = Math.max(1, Math.floor(Number(parsed.selectedStage) || unlockedStage));
    const selectedStage = Math.min(selectedRaw, unlockedStage);
    return { unlockedStage, selectedStage };
  } catch {
    return DEFAULT_STAGE_STATE;
  }
}

function saveStageState(userId: string, state: StoredStageState): void {
  try {
    localStorage.setItem(`${STAGE_STORAGE_PREFIX}${userId}`, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  hapticsEnabled: true,
  ghostPreview: true,
  speedMultiplier: 1,
};

interface PendingSyncBatch {
  currentScore: number;
  xpEarned: number;
  coinsEarned: number;
  linesClearedDelta: number;
  hammersDelta: number;
  refreshesDelta: number;
  gameEnded: boolean;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const speedRaw = Number(parsed.speedMultiplier);
    const speedMultiplier: SpeedMultiplier = SPEED_OPTIONS.includes(speedRaw as SpeedMultiplier)
      ? (speedRaw as SpeedMultiplier)
      : 1;
    return { ...DEFAULT_SETTINGS, ...parsed, speedMultiplier };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function ScreenFallback() {
  return (
    <div className="w-full h-full bg-[#070B1E] flex flex-col items-center justify-center gap-3">
      <img
        src={ASSETS.blockBlue}
        alt=""
        decoding="async"
        className="w-12 h-12 animate-bounce"
      />
      <span className="font-display font-bold text-base text-[#80F2FC] tracking-wide">
        LOADING...
      </span>
    </div>
  );
}

export function App() {
  const [authChecking, setAuthChecking] = useState(true);
  const [user, setUser] = useState<UserAccount | null>(null);
  const [progress, setProgress] = useState<PlayerProgress | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [screen, setScreen] = useState<'front' | 'play'>('front');
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [stageState, setStageState] = useState<StoredStageState>(DEFAULT_STAGE_STATE);

  const pendingSyncRef = useRef<PendingSyncBatch | null>(null);
  const syncTimerRef = useRef<number | null>(null);
  const syncInFlightRef = useRef(0);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((cur) => (cur === msg ? null : cur)), 2800);
  }, []);

  const flushPendingSync = useCallback(async () => {
    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    const batch = pendingSyncRef.current;
    if (!batch) return;
    pendingSyncRef.current = null;
    syncInFlightRef.current += 1;

    try {
      const res = await apiClient.syncGame(batch);
      if (!pendingSyncRef.current && syncInFlightRef.current === 1) {
        setProgress(res.playerData);
        setTransactions(res.transactions || []);
      }
      if (res.newlyUnlockedAchievements.length > 0) {
        showToast(
          `Achievement: ${res.newlyUnlockedAchievements[0].title} (+${res.newlyUnlockedAchievements[0].rewardCoins} Coins)!`,
        );
      }
    } catch {
      // keep optimistic state if network is temporarily unavailable
    } finally {
      syncInFlightRef.current -= 1;
    }
  }, [showToast]);

  useEffect(() => {
    const onVisChange = () => {
      if (document.visibilityState === 'hidden') {
        void flushPendingSync();
      }
    };
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisChange);
      if (syncTimerRef.current !== null) window.clearTimeout(syncTimerRef.current);
    };
  }, [flushPendingSync]);

  useEffect(() => {
    soundEngine.setEnabled(settings.soundEnabled);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    let cancelled = false;
    apiClient
      .getMe()
      .then((res) => {
        if (cancelled) return;
        setUser(res.user);
        setProgress(res.playerData);
        setTransactions(res.transactions || []);
        setStageState(loadStageState(res.user.id));
      })
      .catch(() => {
        if (cancelled) return;
        setUser(null);
        setProgress(null);
      })
      .finally(() => {
        if (!cancelled) setAuthChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleAuthenticated = useCallback((session: AuthSessionResponse) => {
    pendingSyncRef.current = null;
    setUser(session.user);
    setProgress(session.playerData);
    setTransactions(session.transactions || []);
    setStageState(loadStageState(session.user.id));
    setScreen('front');
    setActiveModal(null);
  }, []);

  const handleLogout = useCallback(async () => {
    soundEngine.playClick();
    await flushPendingSync();
    try {
      await apiClient.logout();
    } catch {
      // clear local state regardless
    }
    pendingSyncRef.current = null;
    setUser(null);
    setProgress(null);
    setTransactions([]);
    setStageState(DEFAULT_STAGE_STATE);
    setActiveModal(null);
    setScreen('front');
  }, [flushPendingSync]);

  const handleSelectStage = useCallback(
    (nextStage: number) => {
      soundEngine.playClick();
      setStageState((prev) => {
        const clamped = Math.max(1, Math.min(nextStage, prev.unlockedStage));
        const next: StoredStageState = { ...prev, selectedStage: clamped };
        if (user) saveStageState(user.id, next);
        return next;
      });
    },
    [user],
  );

  const handleStageUnlocked = useCallback(
    (nextUnlockedStage: number) => {
      setStageState((prev) => {
        const unlockedStage = Math.max(prev.unlockedStage, nextUnlockedStage);
        const next: StoredStageState = {
          unlockedStage,
          selectedStage: nextUnlockedStage,
        };
        if (user) saveStageState(user.id, next);
        return next;
      });
      void flushPendingSync();
    },
    [user, flushPendingSync],
  );

  const handleUpdateSettings = useCallback((patch: Partial<GameSettings>) => {
    soundEngine.playClick();
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleSaveProfile = useCallback(
    async (patch: { name: string; username: string; avatarId: AvatarId }) => {
      const res = await apiClient.updateProfile(patch);
      setUser(res.user);
      showToast('Profile updated!');
    },
    [showToast],
  );

  const handleClaimDaily = useCallback(async () => {
    try {
      const res = await apiClient.claimDaily();
      soundEngine.playReward();
      setProgress(res.playerData);
      setTransactions(res.transactions || []);
      showToast('Daily reward added to your wallet!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to claim daily reward.');
    }
  }, [showToast]);

  const handleTopupBundle = useCallback(
    async (bundleId: string) => {
      try {
        const res = await apiClient.topupCoins(bundleId);
        soundEngine.playReward();
        setProgress(res.playerData);
        setTransactions(res.transactions || []);
        showToast('Coins credited to your wallet!');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Top-up failed.');
      }
    },
    [showToast],
  );

  const handleBuyConsumable = useCallback(
    async (itemId: 'hammer' | 'refresh_pack' | 'single_refresh'): Promise<boolean> => {
      try {
        const res = await apiClient.purchaseItem('consumable', itemId);
        soundEngine.playReward();
        setProgress(res.playerData);
        setTransactions(res.transactions || []);
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Purchase failed.');
        return false;
      }
    },
    [showToast],
  );

  const handleBuyOrEquip = useCallback(
    async (category: 'theme' | 'nut' | 'bolt', itemId: string, unlocked: boolean) => {
      try {
        if (unlocked) {
          const res = await apiClient.equipItem(category, itemId);
          soundEngine.playClick();
          setProgress(res.playerData);
        } else {
          const res = await apiClient.purchaseItem(category, itemId);
          soundEngine.playReward();
          setProgress(res.playerData);
          setTransactions(res.transactions || []);
          if (res.newlyUnlockedAchievements && res.newlyUnlockedAchievements.length > 0) {
            showToast(`Achievement Unlocked: ${res.newlyUnlockedAchievements[0].title}!`);
          }
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Action failed.');
      }
    },
    [showToast],
  );

  const handleResetProgress = useCallback(async () => {
    soundEngine.playClick();
    pendingSyncRef.current = null;
    try {
      const res = await apiClient.resetProgress();
      setProgress(res.playerData);
      setActiveModal(null);
      showToast('Score & level reset.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Reset failed.');
    }
  }, [showToast]);

  const handleRecordProgress = useCallback(
    (delta: {
      score: number;
      xpEarned: number;
      coinsEarned: number;
      linesClearedDelta?: number;
      hammersDelta?: number;
      refreshesDelta?: number;
      gameEnded?: boolean;
    }) => {
      if (!progress) return { leveledUp: false, newLevel: 1 };

      let lvl = progress.level;
      let xp = progress.xp + delta.xpEarned;
      let bonusCoins = 0;
      let leveledUp = false;

      while (xp >= xpRequiredForLevel(lvl)) {
        xp -= xpRequiredForLevel(lvl);
        lvl += 1;
        bonusCoins += 50;
        leveledUp = true;
      }

      // Immediate local UI update at 60 FPS
      setProgress((prev) =>
        prev
          ? {
              ...prev,
              highScore: Math.max(prev.highScore, delta.score),
              currentScore: delta.score,
              level: lvl,
              xp,
              coins: Math.max(0, prev.coins + delta.coinsEarned + bonusCoins),
              hammers: Math.max(0, prev.hammers + (delta.hammersDelta ?? 0)),
              refreshes: Math.max(0, prev.refreshes + (delta.refreshesDelta ?? 0)),
              linesClearedTotal: prev.linesClearedTotal + (delta.linesClearedDelta ?? 0),
              gamesPlayed: prev.gamesPlayed + (delta.gameEnded ? 1 : 0),
            }
          : prev,
      );

      // Accumulate batch to avoid firing HTTPS requests on every single piece landing
      const cur = pendingSyncRef.current;
      pendingSyncRef.current = cur
        ? {
            currentScore: Math.max(cur.currentScore, delta.score),
            xpEarned: cur.xpEarned + delta.xpEarned,
            coinsEarned: cur.coinsEarned + delta.coinsEarned,
            linesClearedDelta: cur.linesClearedDelta + (delta.linesClearedDelta ?? 0),
            hammersDelta: cur.hammersDelta + (delta.hammersDelta ?? 0),
            refreshesDelta: cur.refreshesDelta + (delta.refreshesDelta ?? 0),
            gameEnded: cur.gameEnded || Boolean(delta.gameEnded),
          }
        : {
            currentScore: delta.score,
            xpEarned: delta.xpEarned,
            coinsEarned: delta.coinsEarned,
            linesClearedDelta: delta.linesClearedDelta ?? 0,
            hammersDelta: delta.hammersDelta ?? 0,
            refreshesDelta: delta.refreshesDelta ?? 0,
            gameEnded: Boolean(delta.gameEnded),
          };

      const urgent =
        leveledUp ||
        Boolean(delta.gameEnded) ||
        delta.coinsEarned > 0 ||
        (delta.linesClearedDelta ?? 0) > 0 ||
        (delta.hammersDelta ?? 0) !== 0 ||
        (delta.refreshesDelta ?? 0) !== 0;

      if (urgent) {
        void flushPendingSync();
      } else if (syncTimerRef.current === null) {
        syncTimerRef.current = window.setTimeout(() => {
          void flushPendingSync();
        }, 4000);
      }

      return { leveledUp, newLevel: lvl };
    },
    [progress, flushPendingSync],
  );

  if (authChecking) {
    return (
      <main className="relative w-full h-[100dvh] bg-[#070B1E] flex flex-col items-center justify-center gap-3 overflow-hidden">
        <img
          src={ASSETS.bgFrontpage}
          alt=""
          aria-hidden="true"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover opacity-50 pointer-events-none"
        />
        <img
          src={ASSETS.blockBlue}
          alt=""
          decoding="async"
          className="relative z-10 w-14 h-14 animate-bounce"
        />
        <span className="relative z-10 font-display font-bold text-lg text-[#80F2FC] tracking-wide">
          LOADING ACCOUNT...
        </span>
      </main>
    );
  }

  if (!user || !progress) {
    return (
      <main className="relative w-full h-[100dvh] bg-[#070B1E] overflow-hidden">
        <Suspense fallback={<ScreenFallback />}>
          <AuthScreen onAuthenticated={handleAuthenticated} />
        </Suspense>
      </main>
    );
  }

  const dailyAvailable = progress.lastDailyClaimDate !== todayIso();

  return (
    <main className="relative w-full h-[100dvh] bg-[#070B1E] overflow-hidden">
      <Suspense fallback={<ScreenFallback />}>
        {screen === 'front' ? (
          <FrontPage
            user={user}
            progress={progress}
            dailyAvailable={dailyAvailable}
            unlockedStage={stageState.unlockedStage}
            selectedStage={stageState.selectedStage}
            onSelectStage={handleSelectStage}
            onPlay={() => {
              soundEngine.playClick();
              setScreen('play');
            }}
            onOpenModal={(modal) => {
              soundEngine.playClick();
              setActiveModal(modal);
            }}
          />
        ) : (
          <BevelArena
            user={user}
            settings={settings}
            progress={progress}
            initialStage={stageState.selectedStage}
            unlockedStage={stageState.unlockedStage}
            onStageUnlocked={handleStageUnlocked}
            onUpdateSettings={handleUpdateSettings}
            onRecordProgress={handleRecordProgress}
            onPurchaseConsumable={handleBuyConsumable}
            onExitHome={() => {
              void flushPendingSync();
              setScreen('front');
            }}
            onOpenShop={() => {
              soundEngine.playClick();
              setActiveModal('shop');
            }}
            onOpenWallet={() => {
              soundEngine.playClick();
              setActiveModal('wallet');
            }}
            onOpenProfile={() => {
              soundEngine.playClick();
              setActiveModal('profile');
            }}
          />
        )}
      </Suspense>

      <Suspense fallback={null}>
        {activeModal === 'profile' && (
          <ProfileModal
            open
            user={user}
            progress={progress}
            transactions={transactions}
            onClose={() => {
              soundEngine.playClick();
              setActiveModal(null);
            }}
            onSaveProfile={handleSaveProfile}
            onLogout={handleLogout}
            onOpenWallet={() => setActiveModal('wallet')}
          />
        )}

        {(activeModal === 'settings' ||
          activeModal === 'daily' ||
          activeModal === 'shop' ||
          activeModal === 'wallet') && (
          <GameModals
            activeModal={activeModal}
            settings={settings}
            progress={progress}
            transactions={transactions}
            dailyAvailable={dailyAvailable}
            onClose={() => {
              soundEngine.playClick();
              setActiveModal(null);
            }}
            onUpdateSettings={handleUpdateSettings}
            onClaimDaily={handleClaimDaily}
            onBuyConsumable={handleBuyConsumable}
            onBuyOrEquip={handleBuyOrEquip}
            onTopupBundle={handleTopupBundle}
            onResetProgress={handleResetProgress}
            onLogout={handleLogout}
          />
        )}
      </Suspense>

      {toastMsg && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-full bg-[#131D3E]/95 border border-[#80F2FC]/60 text-xs font-extrabold text-white shadow-xl pointer-events-none animate-modal-pop">
          {toastMsg}
        </div>
      )}
    </main>
  );
}

export default App;
