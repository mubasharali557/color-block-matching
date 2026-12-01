import { ChevronLeft, ChevronRight, Coins, Lock, Plus, Sparkles } from 'lucide-react';
import { getStageConfig, xpRequiredForLevel } from '../game/engine';
import type { PlayerProgress, UserAccount } from '../game/types';
import { ASSETS } from '../theme/palette';
import { AvatarBadge } from './AvatarBadge';
import { FloatingBackgroundBlocks } from './FloatingBackgroundBlocks';
import { HeroLogo } from './HeroLogo';
import { ChestIcon, GearIcon, ShopCartIcon } from './NavIcons';

export type ActiveModal = 'settings' | 'daily' | 'shop' | 'wallet' | 'profile' | null;

interface FrontPageProps {
  user: UserAccount;
  progress: PlayerProgress;
  dailyAvailable: boolean;
  unlockedStage: number;
  selectedStage: number;
  onSelectStage: (stage: number) => void;
  onPlay: () => void;
  onOpenModal: (modal: ActiveModal) => void;
}

export function FrontPage({
  user,
  progress,
  dailyAvailable,
  unlockedStage,
  selectedStage,
  onSelectStage,
  onPlay,
  onOpenModal,
}: FrontPageProps) {
  const stageCfg = getStageConfig(selectedStage);
  const canGoPrevStage = selectedStage > 1;
  const canGoNextStage = selectedStage < unlockedStage;
  const xpPercent = Math.min(100, Math.round((progress.xp / xpRequiredForLevel(progress.level)) * 100));

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden flex flex-col items-center justify-between widescreen-grid-backdrop">
      {/* Centered Lobby Backdrop */}
      <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-full max-w-[780px] pointer-events-none select-none front-stage-mask overflow-hidden">
        <img
          src={ASSETS.bgFrontpage}
          alt=""
          aria-hidden="true"
          decoding="async"
          className="w-full h-full object-cover object-center opacity-95"
        />
      </div>

      {/* Royal Sapphire & Gold Ambient Spotlight */}
      <div
        className="absolute inset-0 pointer-events-none animate-pulse-aura"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(56, 128, 255, 0.16) 0%, rgba(12, 22, 62, 0.25) 42%, rgba(5, 8, 22, 0.68) 100%)',
        }}
      />

      <FloatingBackgroundBlocks />

      {/* Top Lobby Header: Player Identity (Left) & Crown Best + Coin Wallet (Right) */}
      <header className="relative z-30 w-full max-w-[820px] flex items-center justify-between gap-2 px-3 sm:px-6 pt-2.5 sm:pt-4 pointer-events-none animate-card-enter">
        <button
          type="button"
          onClick={() => onOpenModal('profile')}
          className="pointer-events-auto flex items-center gap-2 sm:gap-3 pr-3 sm:pr-4 pl-1.5 py-1.5 rounded-full bg-[#111B44]/92 sm:backdrop-blur-md border border-[#8CB4F8]/40 shadow-[0_8px_20px_rgba(4,8,24,0.5)] hover:border-[#80F2FC]/75 transition-transform duration-150 hover:scale-[1.03] active:scale-95 cursor-pointer min-w-0 max-w-[56%]"
        >
          <AvatarBadge avatarId={user.avatarId} sizeClass="w-8 h-8 sm:w-9 sm:h-9 shrink-0" />
          <div className="text-left min-w-0 leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="text-xs sm:text-[13px] font-extrabold text-white truncate">
                {user.name}
              </span>
              <span className="hidden min-[380px]:inline-block px-1.5 py-[1px] rounded-full bg-[#1C3072] border border-[#80F2FC]/45 text-[9px] font-black text-[#80F2FC] shrink-0">
                LVL {progress.level}
              </span>
            </div>
            <div className="text-[10px] font-bold text-[#8FB0EC] truncate">@{user.username}</div>
          </div>
        </button>

        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          {progress.highScore > 0 && (
            <button
              type="button"
              onClick={() => onOpenModal('profile')}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#111B44]/92 backdrop-blur-md border border-[#FBCF38]/40 shadow-[0_8px_20px_rgba(4,8,24,0.48)] hover:border-[#FBCF38]/80 transition-transform duration-150 hover:scale-[1.03] cursor-pointer"
              title="Account Best Score"
            >
              <img src={ASSETS.iconCrown} alt="" decoding="async" className="w-4 h-4 object-contain" />
              <span className="text-xs font-extrabold text-[#FBCF38] tabular-nums">
                {progress.highScore.toLocaleString()}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenModal('wallet')}
            className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 rounded-full bg-[#111B44]/92 sm:backdrop-blur-md border border-[#FBCF38]/50 shadow-[0_8px_20px_rgba(4,8,24,0.5)] hover:border-[#FBCF38]/85 transition-transform duration-150 hover:scale-[1.03] active:scale-95 cursor-pointer"
          >
            <Coins className="w-4 h-4 text-[#FBCF38]" />
            <span className="text-xs sm:text-[13px] font-extrabold text-white tabular-nums">
              {progress.coins.toLocaleString()}
            </span>
            <span className="w-4 h-4 rounded-full bg-[#20BF49] flex items-center justify-center text-white">
              <Plus className="w-3 h-3 stroke-[3]" />
            </span>
          </button>
        </div>
      </header>

      {/* Main Centered Campaign Showcase Hub */}
      <main className="relative z-20 w-full max-w-[740px] flex-1 min-h-0 flex flex-col items-center justify-center gap-2.5 sm:gap-4 px-3 sm:px-6 py-1">
        <div className="w-full max-w-[240px] min-[390px]:max-w-[275px] sm:max-w-[330px] [@media(max-height:690px)]:sm:max-w-[268px] [@media(max-height:640px)]:max-w-[205px] shrink-0">
          <HeroLogo />
        </div>

        {/* Lobby Glass Showcase Card: Stage Selector (Left/Top) + Play Button (Right/Bottom) */}
        <section
          aria-label="Stage Campaign Lobby"
          style={{ animationDelay: '70ms' }}
          className="w-full max-w-[344px] sm:max-w-[560px] rounded-[24px] sm:rounded-[30px] border border-[#7DA8FF]/40 ring-1 ring-inset ring-white/15 bg-gradient-to-b from-[#17255D]/88 to-[#0B1235]/94 sm:backdrop-blur-xl px-4 py-3.5 sm:px-6 sm:py-5 shadow-[0_24px_60px_rgba(3,6,24,0.78)] animate-card-enter flex flex-col sm:flex-row items-center justify-between gap-3.5 sm:gap-6"
        >
          {/* Left Side: Level Progress & Stage Selector (zero scoring numbers on Front Page) */}
          <div className="w-full sm:flex-1 flex flex-col items-center sm:items-stretch gap-2.5 min-w-0">
            <div className="w-full flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-[0.14em] text-[#80F2FC]">
                <Sparkles className="w-3 h-3" /> CAMPAIGN LOBBY
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#111B48] border border-[#6E8DE0]/45 text-[11px] font-extrabold text-white">
                LEVEL {progress.level}
              </span>
            </div>

            {/* Level XP Progress Meter */}
            <div className="w-full h-2 rounded-full bg-[#070B22] border border-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#2E9BF5] via-[#80F2FC] to-[#84F044] transition-all duration-300"
                style={{ width: `${xpPercent}%` }}
              />
            </div>

            {/* Stage Switcher */}
            <div className="w-full rounded-2xl bg-[#0D1539]/90 border border-[#5D7BE0]/40 px-2.5 py-2 flex items-center justify-between gap-2">
              <button
                type="button"
                aria-label="Previous Stage"
                disabled={!canGoPrevStage}
                onClick={() => onSelectStage(selectedStage - 1)}
                className="w-8 h-8 rounded-xl bg-[#1A2959] border border-[#5E7CE2]/45 flex items-center justify-center text-[#9CC7FF] hover:bg-[#243978] disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex flex-col items-center text-center min-w-0">
                <span className="font-display font-extrabold text-[13px] sm:text-sm tracking-wider text-[#90EEFF] uppercase truncate max-w-full">
                  STAGE {stageCfg.stage} &middot; {stageCfg.title}
                </span>
                <span className="text-[10.5px] text-[#98B4EC] font-bold">
                  Unlocked: Stage {unlockedStage}
                </span>
              </div>

              <button
                type="button"
                aria-label={canGoNextStage ? 'Next Unlocked Stage' : 'Next Stage Locked'}
                disabled={!canGoNextStage}
                onClick={() => onSelectStage(selectedStage + 1)}
                className="w-8 h-8 rounded-xl bg-[#1A2959] border border-[#5E7CE2]/45 flex items-center justify-center text-[#9CC7FF] hover:bg-[#243978] disabled:opacity-45 disabled:cursor-not-allowed transition cursor-pointer shrink-0"
              >
                {canGoNextStage ? (
                  <ChevronRight className="w-4 h-4" />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-[#F6B94D]" />
                )}
              </button>
            </div>
          </div>

          {/* Right Side: Clean Proportional PLAY CTA */}
          <div className="shrink-0 flex flex-col items-center justify-center">
            <button
              type="button"
              onClick={onPlay}
              className="relative group cursor-pointer focus:outline-none play-cta-glow w-[184px] min-[390px]:w-[202px] sm:w-[214px] [@media(max-height:650px)]:w-[166px] aspect-[440/248] flex flex-col items-center justify-center hover:scale-[1.04] hover:-translate-y-0.5 active:scale-95 active:translate-y-0.5"
              aria-label="Play Color Block"
            >
              <img
                src={ASSETS.btnPlay}
                alt=""
                aria-hidden="true"
                decoding="async"
                className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
              />
              <span
                aria-hidden="true"
                className="absolute inset-[4%] rounded-[20px] sm:rounded-[24px] overflow-hidden pointer-events-none shine-sweep"
              />

              <span className="relative z-10 font-display font-bold text-[28px] min-[390px]:text-[31px] sm:text-[34px] leading-none tracking-wide text-white text-outline-green">
                PLAY
              </span>

              <svg
                viewBox="0 0 60 56"
                className="relative z-10 w-7 h-7 min-[390px]:w-8 min-[390px]:h-8 sm:w-8 sm:h-8 mt-0.5 drop-shadow-[0_4px_6px_rgba(12,72,22,0.65)] transition-transform duration-200 group-hover:scale-110"
              >
                <defs>
                  <linearGradient id="playTriGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FFF79A" />
                    <stop offset="50%" stopColor="#FBCF38" />
                    <stop offset="100%" stopColor="#E4960D" />
                  </linearGradient>
                </defs>
                <path
                  d="M14 10c0-4 4.5-6.4 8-4.2l28 17.8c3.2 2 3.2 6.8 0 8.8L22 50.2c-3.5 2.2-8-.2-8-4.2V10Z"
                  fill="url(#playTriGrad)"
                  stroke="#156322"
                  strokeWidth="4"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        </section>
      </main>

      {/* Bottom Floating Lobby Action Dock: Settings | Daily | Shop */}
      <nav
        aria-label="Game Menu"
        style={{ animationDelay: '130ms' }}
        className="relative z-30 w-full max-w-[440px] sm:mb-4 rounded-t-[24px] sm:rounded-[28px] px-4 sm:px-7 pt-3 sm:py-3.5 pb-[max(12px,env(safe-area-inset-bottom))] sm:backdrop-blur-xl border-t border-x sm:border border-[#9CC0FF]/40 dock-glass-surface animate-card-enter"
      >
        <div className="grid grid-cols-3 gap-2.5 sm:gap-5 items-center justify-items-center">
          <button
            type="button"
            onClick={() => onOpenModal('settings')}
            className="flex flex-col items-center gap-1 cursor-pointer focus:outline-none group transition-transform duration-150 hover:scale-105 hover:-translate-y-0.5 active:scale-95"
          >
            <div
              className="relative overflow-hidden w-[56px] h-[56px] min-[390px]:w-[64px] min-[390px]:h-[64px] sm:w-[70px] sm:h-[70px] rounded-[18px] sm:rounded-[20px] flex items-center justify-center border-[3px] border-[#FCE278] shadow-[0_8px_18px_rgba(217,38,68,0.38),inset_0_3px_4px_rgba(255,255,255,0.45)]"
              style={{
                background: 'linear-gradient(180deg, #FF7481 0%, #D92644 100%)',
              }}
            >
              <div className="absolute inset-x-1.5 top-1 h-4 rounded-t-xl bg-white/20 pointer-events-none" />
              <div className="transition-transform duration-300 group-hover:rotate-45">
                <GearIcon />
              </div>
            </div>
            <span className="font-bold text-xs sm:text-[13px] text-white/95 drop-shadow">
              Settings
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('daily')}
            className="relative flex flex-col items-center gap-1 cursor-pointer focus:outline-none group transition-transform duration-150 hover:scale-105 hover:-translate-y-0.5 active:scale-95"
          >
            {dailyAvailable && (
              <span className="absolute -top-2 right-0 z-20 px-1.5 py-0.5 rounded-full bg-[#20BF49] border border-[#FFF79A] text-[9px] font-black text-white shadow animate-bounce">
                READY
              </span>
            )}
            <div
              className="relative overflow-hidden w-[56px] h-[56px] min-[390px]:w-[64px] min-[390px]:h-[64px] sm:w-[70px] sm:h-[70px] rounded-[18px] sm:rounded-[20px] flex items-center justify-center border-[3px] border-[#FCE278] shadow-[0_8px_18px_rgba(14,104,209,0.42),inset_0_3px_4px_rgba(255,255,255,0.45)]"
              style={{
                background: 'linear-gradient(180deg, #4AB8FF 0%, #0E68D1 100%)',
              }}
            >
              <div className="absolute inset-x-1.5 top-1 h-4 rounded-t-xl bg-white/20 pointer-events-none" />
              <div className="transition-transform duration-200 group-hover:scale-110">
                <ChestIcon />
              </div>
            </div>
            <span className="font-bold text-xs sm:text-[13px] text-white/95 drop-shadow">
              Daily
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('shop')}
            className="flex flex-col items-center gap-1 cursor-pointer focus:outline-none group transition-transform duration-150 hover:scale-105 hover:-translate-y-0.5 active:scale-95"
          >
            <div
              className="relative overflow-hidden w-[56px] h-[56px] min-[390px]:w-[64px] min-[390px]:h-[64px] sm:w-[70px] sm:h-[70px] rounded-[18px] sm:rounded-[20px] flex items-center justify-center border-[3px] border-[#FCE278] shadow-[0_8px_18px_rgba(139,34,199,0.42),inset_0_3px_4px_rgba(255,255,255,0.45)]"
              style={{
                background: 'linear-gradient(180deg, #C761FF 0%, #8B22C7 100%)',
              }}
            >
              <div className="absolute inset-x-1.5 top-1 h-4 rounded-t-xl bg-white/20 pointer-events-none" />
              <div className="transition-transform duration-200 group-hover:scale-110">
                <ShopCartIcon />
              </div>
            </div>
            <span className="font-bold text-xs sm:text-[13px] text-white/95 drop-shadow">
              Shop
            </span>
          </button>
        </div>
      </nav>
    </div>
  );
}
