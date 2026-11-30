import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { apiClient, type AuthSessionResponse } from './api/client';
import { soundEngine } from './audio/soundEngine';
import { AuthScreen } from './components/AuthScreen';
import { FrontPage, type ActiveModal } from './components/FrontPage';
import { GameplayScreen } from './components/GameplayScreen';
import { GameModals } from './components/Modals';
import { ProfileModal } from './components/ProfileModal';
import { xpRequiredForLevel } from './game/engine';
import type {
  AvatarId,
  GameSettings,
  PlayerProgress,
  UserAccount,
  WalletTransaction,
} from './game/types';
import { ASSETS } from './theme/palette';

const SETTINGS_KEY = 'block_burst_settings_v1';

const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  hapticsEnabled: true,
  ghostPreview: true,
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<GameSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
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

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((cur) => (cur === msg ? null : cur)), 2800);
  }, []);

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
    setUser(session.user);
    setProgress(session.playerData);
    setTransactions(session.transactions || []);
    setScreen('front');
    setActiveModal(null);
  }, []);

  const handleLogout = useCallback(async () => {
    soundEngine.playClick();
    try {
      await apiClient.logout();
    } catch {
      // clear local state regardless
    }
    setUser(null);
    setProgress(null);
    setTransactions([]);
    setActiveModal(null);
    setScreen('front');
  }, []);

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

      // Optimistic local UI update for instant 60 FPS responsiveness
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

      // Authoritative backend persistence
      void apiClient
        .syncGame({
          currentScore: delta.score,
          xpEarned: delta.xpEarned,
          coinsEarned: delta.coinsEarned,
          linesClearedDelta: delta.linesClearedDelta,
          hammersDelta: delta.hammersDelta,
          refreshesDelta: delta.refreshesDelta,
          gameEnded: delta.gameEnded,
        })
        .then((res) => {
          setProgress(res.playerData);
          setTransactions(res.transactions || []);
          if (res.newlyUnlockedAchievements.length > 0) {
            showToast(
              `Achievement: ${res.newlyUnlockedAchievements[0].title} (+${res.newlyUnlockedAchievements[0].rewardCoins} Coins)!`,
            );
          }
        })
        .catch(() => {
          // keep optimistic progress if transient offline hiccup
        });

      return { leveledUp, newLevel: lvl };
    },
    [progress, showToast],
  );

  if (authChecking) {
    return (
      <main className="relative w-full h-[100dvh] bg-[#070B1E] flex flex-col items-center justify-center gap-3 overflow-hidden">
        <img
          src={ASSETS.bgFrontpage}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-50 pointer-events-none"
        />
        <img
          src="/assets/block_blue.webp"
          alt=""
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
        <AuthScreen onAuthenticated={handleAuthenticated} />
      </main>
    );
  }

  const dailyAvailable = progress.lastDailyClaimDate !== todayIso();

  return (
    <main className="relative w-full h-[100dvh] bg-[#070B1E] overflow-hidden">
      <AnimatePresence mode="wait">
        {screen === 'front' ? (
          <motion.div
            key="front"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.25 }}
            className="w-full h-full"
          >
            <FrontPage
              user={user}
              progress={progress}
              dailyAvailable={dailyAvailable}
              onPlay={() => {
                soundEngine.playClick();
                setScreen('play');
              }}
              onOpenModal={(modal) => {
                soundEngine.playClick();
                setActiveModal(modal);
              }}
            />
          </motion.div>
        ) : (
          <motion.div
            key="play"
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            className="w-full h-full"
          >
            <GameplayScreen
              user={user}
              settings={settings}
              progress={progress}
              onUpdateSettings={handleUpdateSettings}
              onRecordProgress={handleRecordProgress}
              onPurchaseConsumable={handleBuyConsumable}
              onExitHome={() => setScreen('front')}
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
          </motion.div>
        )}
      </AnimatePresence>

      <ProfileModal
        open={activeModal === 'profile'}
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

      {/* Global Toast Notification */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ y: -24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -24, opacity: 0 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-full bg-[#131D3E]/95 border border-[#80F2FC]/60 text-xs font-extrabold text-white shadow-xl pointer-events-none"
          >
            {toastMsg}
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

export default App;
