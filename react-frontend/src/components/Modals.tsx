import { Check, Coins, Gauge, LogOut, RefreshCw, Sparkles, Volume2, VolumeX, Wrench, X, Zap } from 'lucide-react';
import { useState } from 'react';
import {
  SPEED_OPTIONS,
  type BoardThemeId,
  type BoltId,
  type GameSettings,
  type NutId,
  type PlayerProgress,
  type WalletTransaction,
} from '../game/types';
import type { ActiveModal } from './FrontPage';
import { HammerIcon } from './NavIcons';

interface ModalsProps {
  activeModal: ActiveModal;
  settings: GameSettings;
  progress: PlayerProgress;
  transactions: WalletTransaction[];
  dailyAvailable: boolean;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onClaimDaily: () => void;
  onBuyConsumable: (itemId: 'hammer' | 'refresh_pack') => void;
  onBuyOrEquip: (category: 'theme' | 'nut' | 'bolt', itemId: string, unlocked: boolean) => void;
  onTopupBundle: (bundleId: string) => void;
  onResetProgress: () => void;
  onLogout: () => void;
}

const DAILY_REWARDS = [
  { day: 1, label: '100 Coins' },
  { day: 2, label: '150 + Hammer' },
  { day: 3, label: '220 Coins' },
  { day: 4, label: '250 + Hammer' },
  { day: 5, label: '350 Coins' },
  { day: 6, label: '400 + 2 Hammers' },
  { day: 7, label: 'Mega Chest!' },
];

const SHOP_THEMES: Array<{
  id: BoardThemeId;
  name: string;
  cost: number;
  previewGrad: string;
  border: string;
}> = [
  { id: 'sapphire', name: 'Midnight Sapphire', cost: 0, previewGrad: 'linear-gradient(135deg, #2b3a63, #151d36)', border: '#9AB8EC' },
  { id: 'cosmic', name: 'Cosmic Amethyst', cost: 250, previewGrad: 'linear-gradient(135deg, #4b2b82, #1c1238)', border: '#D896F8' },
  { id: 'emerald', name: 'Emerald Prism', cost: 400, previewGrad: 'linear-gradient(135deg, #226658, #0e2824)', border: '#66EEB2' },
  { id: 'solar', name: 'Solar Gold', cost: 600, previewGrad: 'linear-gradient(135deg, #694926, #241810)', border: '#FBCF38' },
];

const SHOP_NUTS: Array<{ id: NutId; name: string; cost: number; color: string }> = [
  { id: 'steel_hex', name: 'Steel Hex Nut', cost: 0, color: '#9EB6DB' },
  { id: 'gold_hex', name: '24K Gold Nut', cost: 180, color: '#FBCF38' },
  { id: 'titanium', name: 'Titanium Core', cost: 320, color: '#80F2FC' },
  { id: 'plasma_nut', name: 'Amethyst Plasma', cost: 480, color: '#D896F8' },
];

const SHOP_BOLTS: Array<{ id: BoltId; name: string; cost: number; color: string }> = [
  { id: 'chrome_bolt', name: 'Chrome Bolt', cost: 0, color: '#C6D9F5' },
  { id: 'brass_bolt', name: 'Royal Brass Bolt', cost: 160, color: '#F59E0B' },
  { id: 'cyber_bolt', name: 'Cyber Cyan Bolt', cost: 300, color: '#26C6FF' },
  { id: 'ruby_bolt', name: 'Ruby Lock Bolt', cost: 450, color: '#E61C4E' },
];

const COIN_BUNDLES = [
  { id: 'starter_pouch', name: 'Starter Coin Pouch', coins: 500, badge: 'BONUS PACK' },
  { id: 'gem_chest', name: 'Gem Chest Pack', coins: 1200, badge: 'POPULAR' },
  { id: 'royal_vault', name: 'Royal Block Vault', coins: 3000, badge: 'MEGA VALUE' },
];

export function GameModals({
  activeModal,
  settings,
  progress,
  transactions,
  dailyAvailable,
  onClose,
  onUpdateSettings,
  onClaimDaily,
  onBuyConsumable,
  onBuyOrEquip,
  onTopupBundle,
  onResetProgress,
  onLogout,
}: ModalsProps) {
  const [shopTab, setShopTab] = useState<'shop' | 'hardware' | 'wallet'>('shop');
  const isShopOrWallet = activeModal === 'shop' || activeModal === 'wallet';
  const effectiveTab = activeModal === 'wallet' ? 'wallet' : shopTab;

  if (activeModal !== 'settings' && activeModal !== 'daily' && !isShopOrWallet) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#040714]/82 sm:backdrop-blur-sm animate-modal-fade"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[420px] max-h-[90dvh] flex flex-col rounded-[22px] sm:rounded-[28px] border-2 border-[#8AB4F8]/55 ring-1 ring-inset ring-white/15 bg-gradient-to-b from-[#263563] to-[#131B38] shadow-[0_24px_56px_rgba(0,0,0,0.8)] overflow-hidden animate-modal-pop"
      >
            {/* Header Bar */}
            <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 border-b border-white/10 bg-[#1B274C]/70">
              <h2 className="font-display font-bold text-xl sm:text-2xl text-white tracking-wide text-outline-dark">
                {activeModal === 'settings' && 'Settings'}
                {activeModal === 'daily' && 'Daily Rewards'}
                {activeModal === 'shop' && 'Shop & Gear'}
                {activeModal === 'wallet' && 'Coin Wallet'}
              </h2>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-[#0E1630]/85 border border-[#FBCF38]/55">
                  <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FBCF38]" />
                  <span className="font-bold text-xs sm:text-sm text-[#FBCF38] tabular-nums">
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

            <div className="p-3.5 sm:p-5 overflow-y-auto custom-scroll space-y-3.5 sm:space-y-4">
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
                        settings.soundEnabled ? 'bg-[#20BF49] text-white' : 'bg-slate-600 text-slate-200'
                      }`}
                    >
                      {settings.soundEnabled ? 'ON' : 'OFF'}
                    </span>
                  </button>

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
                        settings.hapticsEnabled ? 'bg-[#20BF49] text-white' : 'bg-slate-600 text-slate-200'
                      }`}
                    >
                      {settings.hapticsEnabled ? 'ON' : 'OFF'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ ghostPreview: !settings.ghostPreview })}
                    className="w-full flex items-center justify-between px-4 py-3.5 rounded-2xl bg-[#1B264B]/80 border border-white/10 hover:border-[#80F2FC]/40 transition cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <Sparkles className="w-5 h-5 text-[#D896F8]" />
                      <span className="font-bold text-white">Landing Ghost & Line Clear Preview</span>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                        settings.ghostPreview ? 'bg-[#20BF49] text-white' : 'bg-slate-600 text-slate-200'
                      }`}
                    >
                      {settings.ghostPreview ? 'ON' : 'OFF'}
                    </span>
                  </button>

                  <div className="rounded-2xl bg-[#1B264B]/80 border border-white/10 px-4 py-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Gauge className="w-5 h-5 text-[#80F2FC]" />
                        <span className="font-bold text-white">Game Speed</span>
                      </div>
                      <span className="text-xs font-black text-[#80F2FC]">
                        {settings.speedMultiplier ?? 1}x
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {SPEED_OPTIONS.map((spd) => {
                        const active = (settings.speedMultiplier ?? 1) === spd;
                        return (
                          <button
                            key={spd}
                            type="button"
                            onClick={() => onUpdateSettings({ speedMultiplier: spd })}
                            className={`py-1.5 rounded-xl font-display font-bold text-xs transition cursor-pointer ${
                              active
                                ? 'bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white border border-[#9CEEFF] shadow-[0_0_12px_rgba(56,189,248,0.45)]'
                                : 'bg-[#0F1634] text-[#9BB4E8] border border-white/10 hover:text-white hover:border-white/25'
                            }`}
                          >
                            {spd}x
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={onResetProgress}
                      className="py-2.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 font-bold text-xs hover:bg-amber-500/25 transition cursor-pointer"
                    >
                      Reset Score & Level
                    </button>
                    <button
                      type="button"
                      onClick={onLogout}
                      className="py-2.5 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200 font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-rose-500/30 transition cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Logout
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

              {isShopOrWallet && (
                <>
                  {/* Shop Sub-Tabs */}
                  {activeModal === 'shop' && (
                    <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#0D142C]/85 border border-white/10">
                      {[
                        { id: 'shop', label: 'Boosters & Themes' },
                        { id: 'hardware', label: 'Nuts & Bolts' },
                        { id: 'wallet', label: 'Coin Wallet' },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setShopTab(tab.id as 'shop' | 'hardware' | 'wallet')}
                          className={`py-2 px-1 rounded-xl text-[10px] sm:text-[11px] font-extrabold leading-tight transition cursor-pointer ${
                            effectiveTab === tab.id
                              ? 'bg-[#267CE0] text-white shadow'
                              : 'text-[#9BB4E8] hover:text-white'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {effectiveTab === 'shop' && (
                    <>
                      <div className="space-y-2.5">
                        <div className="text-xs uppercase tracking-wider text-[#90A8E0] font-extrabold">
                          Power-Ups
                        </div>

                        <div className="flex items-center justify-between gap-2 p-2.5 sm:p-3 rounded-2xl bg-[#162144] border border-white/10">
                          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl slate-btn-bevel flex items-center justify-center shrink-0">
                              <HammerIcon />
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-white text-xs sm:text-sm truncate">
                                Blast Hammer ({progress.hammers})
                              </div>
                              <div className="text-[11px] sm:text-xs text-[#9BB4E8] truncate">Clears a 3×3 block zone</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={progress.coins < 100}
                            onClick={() => onBuyConsumable('hammer')}
                            className={`shrink-0 px-3 sm:px-3.5 py-2 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-1 transition ${
                              progress.coins >= 100
                                ? 'bg-[#FBCF38] text-[#1A1302] hover:brightness-110 cursor-pointer active:scale-95'
                                : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            <Coins className="w-3.5 h-3.5" /> 100
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-2 p-2.5 sm:p-3 rounded-2xl bg-[#162144] border border-white/10">
                          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl slate-btn-bevel flex items-center justify-center shrink-0">
                              <RefreshCw className="w-5 h-5 sm:w-6 sm:h-6 text-[#80F2FC]" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-white text-xs sm:text-sm truncate">
                                Next Piece Swap ×2 ({progress.refreshes})
                              </div>
                              <div className="text-[11px] sm:text-xs text-[#9BB4E8] truncate">Reroll upcoming Tetromino</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={progress.coins < 80}
                            onClick={() => onBuyConsumable('refresh_pack')}
                            className={`shrink-0 px-3 sm:px-3.5 py-2 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-1 transition ${
                              progress.coins >= 80
                                ? 'bg-[#FBCF38] text-[#1A1302] hover:brightness-110 cursor-pointer active:scale-95'
                                : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            <Coins className="w-3.5 h-3.5" /> 80
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2.5 pt-1">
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
                                onClick={() => onBuyOrEquip('theme', theme.id, unlocked)}
                                disabled={!unlocked && progress.coins < theme.cost}
                                className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                                  equipped
                                    ? 'border-[#20BF49] bg-[#1B384A]'
                                    : 'border-white/15 bg-[#152042] hover:border-white/35'
                                }`}
                              >
                                <div
                                  className="w-full h-9 rounded-lg mb-2 border"
                                  style={{ background: theme.previewGrad, borderColor: theme.border }}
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

                  {effectiveTab === 'hardware' && (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-[#90A8E0] font-extrabold">
                          <Wrench className="w-3.5 h-3.5 text-[#FBCF38]" /> Corner Nuts
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          {SHOP_NUTS.map((nut) => {
                            const unlocked = progress.unlockedNuts.includes(nut.id);
                            const equipped = progress.equippedNut === nut.id;
                            return (
                              <button
                                key={nut.id}
                                type="button"
                                onClick={() => onBuyOrEquip('nut', nut.id, unlocked)}
                                disabled={!unlocked && progress.coins < nut.cost}
                                className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                                  equipped
                                    ? 'border-[#20BF49] bg-[#1B384A]'
                                    : 'border-white/15 bg-[#152042] hover:border-white/35'
                                }`}
                              >
                                <div className="flex items-center gap-2 mb-1.5">
                                  <span
                                    className="w-6 h-6 rounded-md rotate-12 border-2 border-[#0D1530] inline-block"
                                    style={{ backgroundColor: nut.color }}
                                  />
                                  <span className="font-bold text-xs text-white truncate">{nut.name}</span>
                                </div>
                                <div className="text-[11px] font-extrabold">
                                  {equipped ? (
                                    <span className="text-[#6FF290]">EQUIPPED</span>
                                  ) : unlocked ? (
                                    <span className="text-[#80F2FC]">TAP TO EQUIP</span>
                                  ) : (
                                    <span className="text-[#FBCF38]">{nut.cost} COINS</span>
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-[#90A8E0] font-extrabold">
                          <Wrench className="w-3.5 h-3.5 text-[#80F2FC]" /> Corner Bolts
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          {SHOP_BOLTS.map((bolt) => {
                            const unlocked = progress.unlockedBolts.includes(bolt.id);
                            const equipped = progress.equippedBolt === bolt.id;
                            return (
                              <button
                                key={bolt.id}
                                type="button"
                                onClick={() => onBuyOrEquip('bolt', bolt.id, unlocked)}
                                disabled={!unlocked && progress.coins < bolt.cost}
                                className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                                  equipped
                                    ? 'border-[#20BF49] bg-[#1B384A]'
                                    : 'border-white/15 bg-[#152042] hover:border-white/35'
                                }`}
                              >
                                <div className="flex items-center gap-2 mb-1.5">
                                  <span
                                    className="w-5 h-5 rounded-full border-2 border-[#0D1530] inline-block"
                                    style={{ backgroundColor: bolt.color }}
                                  />
                                  <span className="font-bold text-xs text-white truncate">{bolt.name}</span>
                                </div>
                                <div className="text-[11px] font-extrabold">
                                  {equipped ? (
                                    <span className="text-[#6FF290]">EQUIPPED</span>
                                  ) : unlocked ? (
                                    <span className="text-[#80F2FC]">TAP TO EQUIP</span>
                                  ) : (
                                    <span className="text-[#FBCF38]">{bolt.cost} COINS</span>
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {effectiveTab === 'wallet' && (
                    <div className="space-y-4">
                      <div className="rounded-2xl bg-gradient-to-r from-[#1A2854] to-[#162245] border border-[#FBCF38]/40 p-4 flex items-center justify-between">
                        <div>
                          <div className="text-[11px] font-extrabold uppercase text-[#9DC1FF]">
                            Account Wallet Balance
                          </div>
                          <div className="font-display font-bold text-3xl text-[#FBCF38] flex items-center gap-2 mt-0.5">
                            <Coins className="w-7 h-7" />
                            {progress.coins.toLocaleString()}
                          </div>
                        </div>
                        <span className="px-3 py-1 rounded-full bg-[#20BF49]/20 border border-[#20BF49]/50 text-[11px] font-extrabold text-[#6FF290]">
                          SYNCED
                        </span>
                      </div>

                      <div className="space-y-2">
                        <div className="text-xs uppercase tracking-wider text-[#90A8E0] font-extrabold">
                          Get Coins (Instant Account Top-Up)
                        </div>
                        {COIN_BUNDLES.map((pack) => (
                          <div
                            key={pack.id}
                            className="flex items-center justify-between gap-2 p-2.5 sm:p-3 rounded-2xl bg-[#162144] border border-white/10"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center flex-wrap gap-1.5">
                                <span className="font-bold text-xs sm:text-sm text-white truncate">{pack.name}</span>
                                <span className="px-2 py-0.5 rounded-full bg-[#80F2FC]/15 text-[9px] sm:text-[10px] font-extrabold text-[#80F2FC] shrink-0">
                                  {pack.badge}
                                </span>
                              </div>
                              <div className="text-xs text-[#FBCF38] font-bold">
                                +{pack.coins.toLocaleString()} Coins
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onTopupBundle(pack.id)}
                              className="shrink-0 px-3 sm:px-3.5 py-2 rounded-xl bg-gradient-to-b from-[#72E844] to-[#1FA83D] border border-[#FCE278] text-white font-display font-bold text-[11px] sm:text-xs whitespace-nowrap cursor-pointer hover:brightness-105 active:scale-95"
                            >
                              ADD COINS
                            </button>
                          </div>
                        ))}
                      </div>

                      {transactions.length > 0 && (
                        <div className="space-y-1.5">
                          <div className="text-xs uppercase tracking-wider text-[#90A8E0] font-extrabold">
                            Recent Transactions
                          </div>
                          <div className="rounded-xl bg-[#0D1530]/90 border border-white/10 divide-y divide-white/5">
                            {transactions.slice(0, 6).map((tx) => (
                              <div
                                key={tx.id}
                                className="flex items-center justify-between px-3 py-2 text-xs"
                              >
                                <span className="text-slate-200 font-semibold truncate pr-2">
                                  {tx.reason}
                                </span>
                                <span
                                  className={`font-extrabold tabular-nums shrink-0 ${
                                    tx.amount >= 0 ? 'text-[#6FF290]' : 'text-rose-300'
                                  }`}
                                >
                                  {tx.amount >= 0 ? `+${tx.amount}` : tx.amount}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
      </div>
    </div>
  );
}
