import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { FrontPage, type ActiveModal } from './components/FrontPage';
import { GameplayScreen } from './components/GameplayScreen';
import { GameModals } from './components/Modals';
import { xpRequiredForLevel } from './game/engine';
import type { BoardThemeId, GameSettings, PlayerProgress } from './game/types';

const SETTINGS_KEY = 'block_burst_settings_v1';
const PROGRESS_KEY = 'block_burst_progress_v1';

const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  hapticsEnabled: true,
  ghostPreview: true,
};

const DEFAULT_PROGRESS: PlayerProgress = {
  highScore: 0,
  level: 1,
  xp: 0,
  coins: 250,
  hammers: 2,
  refreshes: 2,
  dailyStreak: 0,
  lastDailyClaimDate: null,
  boardTheme: 'sapphire',
  unlockedThemes: ['sapphire'],
};

const DAILY_TABLE = [
  { coins: 100, hammers: 0 },
  { coins: 150, hammers: 1 },
  { coins: 220, hammers: 0 },
  { coins: 250, hammers: 1 },
  { coins: 350, hammers: 0 },
  { coins: 400, hammers: 2 },
  { coins: 750, hammers: 3 },
];

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...(JSON.parse(raw) as Partial<T>) };
  } catch {
    return fallback;
  }
}

export function App() {
  const [screen, setScreen] = useState<'front' | 'play'>('front');
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [settings, setSettings] = useState<GameSettings>(() =>
    loadJson(SETTINGS_KEY, DEFAULT_SETTINGS),
  );
  const [progress, setProgress] = useState<PlayerProgress>(() =>
    loadJson(PROGRESS_KEY, DEFAULT_PROGRESS),
  );

  useEffect(() => {
    soundEngine.setEnabled(settings.soundEnabled);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    } catch {
      // ignore storage quota errors
    }
  }, [progress]);

  const dailyAvailable = progress.lastDailyClaimDate !== todayIso();

  const handleUpdateSettings = useCallback((patch: Partial<GameSettings>) => {
    soundEngine.playClick();
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleClaimDaily = useCallback(() => {
    if (!dailyAvailable) return;
    soundEngine.playReward();
    setProgress((prev) => {
      const idx = prev.dailyStreak % DAILY_TABLE.length;
      const reward = DAILY_TABLE[idx];
      return {
        ...prev,
        coins: prev.coins + reward.coins,
        hammers: prev.hammers + reward.hammers,
        dailyStreak: (prev.dailyStreak + 1) % DAILY_TABLE.length,
        lastDailyClaimDate: todayIso(),
      };
    });
  }, [dailyAvailable]);

  const handleBuyHammer = useCallback(() => {
    setProgress((prev) => {
      if (prev.coins < 100) return prev;
      soundEngine.playReward();
      return { ...prev, coins: prev.coins - 100, hammers: prev.hammers + 1 };
    });
  }, []);

  const handleBuyRefresh = useCallback(() => {
    setProgress((prev) => {
      if (prev.coins < 80) return prev;
      soundEngine.playReward();
      return { ...prev, coins: prev.coins - 80, refreshes: prev.refreshes + 2 };
    });
  }, []);

  const handleSelectOrBuyTheme = useCallback((theme: BoardThemeId, cost: number) => {
    setProgress((prev) => {
      if (prev.unlockedThemes.includes(theme)) {
        soundEngine.playClick();
        return { ...prev, boardTheme: theme };
      }
      if (prev.coins < cost) return prev;
      soundEngine.playReward();
      return {
        ...prev,
        coins: prev.coins - cost,
        boardTheme: theme,
        unlockedThemes: [...prev.unlockedThemes, theme],
      };
    });
  }, []);

  const handleResetProgress = useCallback(() => {
    soundEngine.playClick();
    setProgress(DEFAULT_PROGRESS);
    setActiveModal(null);
  }, []);

  const handleRecordProgress = useCallback(
    (delta: {
      score: number;
      xpEarned: number;
      coinsEarned: number;
      hammersDelta?: number;
      refreshesDelta?: number;
    }) => {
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

      setProgress((prev) => ({
        ...prev,
        highScore: Math.max(prev.highScore, delta.score),
        level: lvl,
        xp,
        coins: Math.max(0, prev.coins + delta.coinsEarned + bonusCoins),
        hammers: Math.max(0, prev.hammers + (delta.hammersDelta ?? 0)),
        refreshes: Math.max(0, prev.refreshes + (delta.refreshesDelta ?? 0)),
      }));

      return { leveledUp, newLevel: lvl };
    },
    [progress.level, progress.xp],
  );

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
              settings={settings}
              progress={progress}
              onUpdateSettings={handleUpdateSettings}
              onRecordProgress={handleRecordProgress}
              onExitHome={() => setScreen('front')}
              onOpenShop={() => {
                soundEngine.playClick();
                setActiveModal('shop');
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <GameModals
        activeModal={activeModal}
        settings={settings}
        progress={progress}
        dailyAvailable={dailyAvailable}
        onClose={() => {
          soundEngine.playClick();
          setActiveModal(null);
        }}
        onUpdateSettings={handleUpdateSettings}
        onClaimDaily={handleClaimDaily}
        onBuyHammer={handleBuyHammer}
        onBuyRefresh={handleBuyRefresh}
        onSelectOrBuyTheme={handleSelectOrBuyTheme}
        onResetProgress={handleResetProgress}
      />
    </main>
  );
}

export default App;
