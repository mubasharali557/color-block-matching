import { AnimatePresence, motion } from 'framer-motion';
import { Check, Coins, RefreshCw, Sparkles, Volume2, VolumeX, X, Zap } from 'lucide-react';
import type { BoardThemeId, GameSettings, PlayerProgress } from '../game/types';
import type { ActiveModal } from './FrontPage';
import { HammerIcon } from './NavIcons';

interface ModalsProps {
  activeModal: ActiveModal;
  settings: GameSettings;
  progress: PlayerProgress;
  dailyAvailable: boolean;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onClaimDaily: () => void;
  onBuyHammer: () => void;
  onBuyRefresh: () => void;
  onSelectOrBuyTheme: (theme: BoardThemeId, cost: number) => void;
  onResetProgress: () => void;
}

const DAILY_REWARDS = [
  { day: 1, coins: 100, hammers: 0, label: '100 Coins' },
  { day: 2, coins: 150, hammers: 1, label: '150 + Hammer' },
  { day: 3, coins: 220, hammers: 0, label: '220 Coins' },
  { day: 4, coins: 250, hammers: 1, label: '250 + Hammer' },
  { day: 5, coins: 350, hammers: 0, label: '350 Coins' },
  { day: 6, coins: 400, hammers: 2, label: '400 + 2 Hammers' },
  { day: 7, coins: 750, hammers: 3, label: 'Mega Chest!' },
];

const SHOP_THEMES: Array<{
  id: BoardThemeId;
  name: string;
  cost: number;
  previewGrad: string;
  border: string;
}> = [
  {
    id: 'sapphire',
    name: 'Midnight Sapphire',
    cost: 0,
    previewGrad: 'linear-gradient(135deg, #2b3a63, #151d36)',
    border: '#9AB8EC',
  },
  {
    id: 'cosmic',
    name: 'Cosmic Amethyst',
    cost: 250,
    previewGrad: 'linear-gradient(135deg, #4b2b82, #1c1238)',
    border: '#D896F8',
  },
  {
    id: 'emerald',
    name: 'Emerald Prism',
    cost: 400,
    previewGrad: 'linear-gradient(135deg, #226658, #0e2824)',
    border: '#66EEB2',
  },
  {
    id: 'solar',
    name: 'Solar Gold',
    cost: 600,
    previewGrad: 'linear-gradient(135deg, #694926, #241810)',
    border: '#FBCF38',
  },
];

export function GameModals({
  activeModal,
  settings,
  progress,
  dailyAvailable,
  onClose,
  onUpdateSettings,
  onClaimDaily,
  onBuyHammer,
  onBuyRefresh,
  onSelectOrBuyTheme,
  onResetProgress,
}: ModalsProps) {
  return (
    <AnimatePresence>
      {activeModal !== null && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#040714]/75 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.88, y: 18, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.92, y: 14, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 270, damping: 23 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[400px] max-h-[85dvh] flex flex-col rounded-[28px] border-2 border-[#8AB4F8]/55 ring-1 ring-inset ring-white/15 bg-gradient-to-b from-[#263563] to-[#131B38] shadow-[0_26px_64px_rgba(0,0,0,0.8)] overflow-hidden"
          >
            {/* Header Bar */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#1B274C]/70">
              <div className="flex items-center gap-2.5">
                <h2 className="font-display font-bold text-2xl text-white tracking-wide text-outline-dark">
                  {activeModal === 'settings' && 'Settings'}
                  {activeModal === 'daily' && 'Daily Rewards'}
                  {activeModal === 'shop' && 'Power Shop'}
                </h2>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0E1630]/80 border border-[#FBCF38]/50">
                  <Coins className="w-4 h-4 text-[#FBCF38]" />
                  <span className="font-bold text-sm text-[#FBCF38]">
                    {progress.coins.toLocaleString()}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close dialog"
                  className="w-9 h-9 rounded-xl slate-btn-bevel flex items-center justify-center text-white cursor-pointer hover:brightness-110 active:scale-95"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-5 overflow-y-auto custom-scroll space-y-4">
              {activeModal === 'settings' && (
                <>
                  <div className="rounded-2xl bg-[#101730]/75 border border-white/10 p-4 flex items-center justify-between">
                    <div>
                      <div className="text-xs uppercase tracking-wider text-[#90A8E0] font-bold">
                        Best Score
                      </div>
                      <div className="font-display text-2xl text-[#FBCF38]">
                        {progress.highScore.toLocaleString()}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs uppercase tracking-wider text-[#90A8E0] font-bold">
                        Current Level
                      </div>
                      <div className="font-display text-2xl text-[#80F2FC]">
                        Level {progress.level}
                      </div>
                    </div>
                  </div>

                  {/* Sound Effects */}
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
                    className="w-full flex items-center justify-between px-4 py-3.5 rounded-2xl bg-[#1B264B]/80 border border-white/10 hover:border-[#80F2FC]/40 transition cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      {settings.soundEnabled ? (
                        <Volume2 className="w-5 h-5 text-[#80F2FC]" />
                      ) : (
                        <VolumeX className="w-5 h-5 text-slate-400" />
                      )}
                      <span className="font-bold text-white">Sound Effects</span>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                        settings.soundEnabled
                          ? 'bg-[#20BF49] text-white'
                          : 'bg-slate-600 text-slate-200'
                      }`}
                    >
                      {settings.soundEnabled ? 'ON' : 'OFF'}
                    </span>
                  </button>

                  {/* Haptic / Screen Shake */}
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ hapticsEnabled: !settings.hapticsEnabled })}
                    className="w-full flex items-center justify-between px-4 py-3.5 rounded-2xl bg-[#1B264B]/80 border border-white/10 hover:border-[#80F2FC]/40 transition cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <Zap className="w-5 h-5 text-[#FBCF38]" />
                      <span className="font-bold text-white">Impact Shake & Haptics</span>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                        settings.hapticsEnabled
                          ? 'bg-[#20BF49] text-white'
                          : 'bg-slate-600 text-slate-200'
                      }`}
                    >
                      {settings.hapticsEnabled ? 'ON' : 'OFF'}
                    </span>
                  </button>

                  {/* Ghost Placement Preview */}
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ ghostPreview: !settings.ghostPreview })}
                    className="w-full flex items-center justify-between px-4 py-3.5 rounded-2xl bg-[#1B264B]/80 border border-white/10 hover:border-[#80F2FC]/40 transition cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <Sparkles className="w-5 h-5 text-[#D896F8]" />
                      <span className="font-bold text-white">Snap & Line Clear Preview</span>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                        settings.ghostPreview
                          ? 'bg-[#20BF49] text-white'
                          : 'bg-slate-600 text-slate-200'
                      }`}
                    >
                      {settings.ghostPreview ? 'ON' : 'OFF'}
                    </span>
                  </button>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={onResetProgress}
                      className="w-full py-2.5 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200 font-bold text-sm hover:bg-rose-500/30 transition cursor-pointer"
                    >
                      Reset Saved Progress
                    </button>
                  </div>
                </>
              )}

              {activeModal === 'daily' && (
                <>
                  <p className="text-sm text-[#B7C9F2] text-center">
                    Come back daily to build your streak and unlock bonus Coins & Hammer boosters!
                  </p>

                  <div className="grid grid-cols-3 gap-2.5">
                    {DAILY_REWARDS.map((reward, idx) => {
                      const claimed = idx < progress.dailyStreak;
                      const isCurrent = idx === progress.dailyStreak && dailyAvailable;
                      const spanFull = idx === 6 ? 'col-span-3' : '';

                      return (
                        <div
                          key={reward.day}
                          className={`${spanFull} relative rounded-2xl p-2.5 border text-center transition ${
                            isCurrent
                              ? 'bg-gradient-to-b from-[#2A72D6] to-[#19408B] border-[#FBCF38] shadow-[0_0_18px_rgba(251,207,56,0.35)]'
                              : claimed
                                ? 'bg-[#17284E]/75 border-[#20BF49]/55 opacity-80'
                                : 'bg-[#121B38]/75 border-white/10'
                          }`}
                        >
                          <div className="text-[11px] font-extrabold uppercase text-[#9DC1FF]">
                            Day {reward.day}
                          </div>
                          <div className="font-display font-bold text-sm text-white mt-0.5">
                            {reward.label}
                          </div>
                          {claimed && (
                            <div className="inline-flex items-center gap-1 mt-1 text-[11px] font-bold text-[#6FF290]">
                              <Check className="w-3.5 h-3.5" /> Claimed
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    disabled={!dailyAvailable}
                    onClick={onClaimDaily}
                    className={`w-full py-3.5 rounded-2xl font-display font-bold text-lg tracking-wide transition ${
                      dailyAvailable
                        ? 'bg-gradient-to-b from-[#72E844] to-[#1FA83D] text-white border-2 border-[#FCE278] shadow-[0_8px_20px_rgba(32,191,73,0.4)] cursor-pointer hover:brightness-105 active:scale-95'
                        : 'bg-slate-700/60 text-slate-300 border border-white/10 cursor-not-allowed'
                    }`}
                  >
                    {dailyAvailable ? 'CLAIM REWARD!' : 'ALREADY CLAIMED TODAY'}
                  </button>
                </>
              )}

              {activeModal === 'shop' && (
                <>
                  <div className="space-y-2.5">
                    <div className="text-xs uppercase tracking-wider text-[#90A8E0] font-extrabold">
                      Power-Ups
                    </div>

                    <div className="flex items-center justify-between p-3 rounded-2xl bg-[#162144] border border-white/10">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl slate-btn-bevel flex items-center justify-center">
                          <HammerIcon />
                        </div>
                        <div>
                          <div className="font-bold text-white">Hammer Smash (Owned: {progress.hammers})</div>
                          <div className="text-xs text-[#9BB4E8]">Clears a 3×3 block zone anytime</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={progress.coins < 100}
                        onClick={onBuyHammer}
                        className={`px-3.5 py-2 rounded-xl font-bold text-sm flex items-center gap-1 transition ${
                          progress.coins >= 100
                            ? 'bg-[#FBCF38] text-[#1A1302] hover:brightness-110 cursor-pointer active:scale-95'
                            : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        <Coins className="w-3.5 h-3.5" /> 100
                      </button>
                    </div>

                    <div className="flex items-center justify-between p-3 rounded-2xl bg-[#162144] border border-white/10">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl slate-btn-bevel flex items-center justify-center">
                          <RefreshCw className="w-6 h-6 text-[#80F2FC]" />
                        </div>
                        <div>
                          <div className="font-bold text-white">Tray Refresh ×2 (Owned: {progress.refreshes})</div>
                          <div className="text-xs text-[#9BB4E8]">Swap all 3 tray shapes</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={progress.coins < 80}
                        onClick={onBuyRefresh}
                        className={`px-3.5 py-2 rounded-xl font-bold text-sm flex items-center gap-1 transition ${
                          progress.coins >= 80
                            ? 'bg-[#FBCF38] text-[#1A1302] hover:brightness-110 cursor-pointer active:scale-95'
                            : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        <Coins className="w-3.5 h-3.5" /> 80
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-2">
                    <div className="text-xs uppercase tracking-wider text-[#90A8E0] font-extrabold">
                      Board Frame Auras
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      {SHOP_THEMES.map((theme) => {
                        const unlocked = progress.unlockedThemes.includes(theme.id);
                        const equipped = progress.boardTheme === theme.id;

                        return (
                          <button
                            key={theme.id}
                            type="button"
                            onClick={() => onSelectOrBuyTheme(theme.id, theme.cost)}
                            disabled={!unlocked && progress.coins < theme.cost}
                            className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                              equipped
                                ? 'border-[#20BF49] bg-[#1B384A]'
                                : 'border-white/15 bg-[#152042] hover:border-white/35'
                            }`}
                          >
                            <div
                              className="w-full h-9 rounded-lg mb-2 border"
                              style={{
                                background: theme.previewGrad,
                                borderColor: theme.border,
                              }}
                            />
                            <div className="font-bold text-xs text-white truncate">
                              {theme.name}
                            </div>
                            <div className="text-[11px] mt-0.5 font-extrabold">
                              {equipped ? (
                                <span className="text-[#6FF290]">EQUIPPED</span>
                              ) : unlocked ? (
                                <span className="text-[#80F2FC]">TAP TO EQUIP</span>
                              ) : (
                                <span className="text-[#FBCF38]">{theme.cost} COINS</span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

