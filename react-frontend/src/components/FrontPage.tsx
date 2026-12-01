import { ChevronLeft, ChevronRight, Coins, Lock, Plus, Trophy } from 'lucide-react';
import { getStageConfig } from '../game/engine';
import { xpRequiredForLevel } from '../game/engine';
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
  winningPointsTotal: number;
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
  winningPointsTotal,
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
      {/* Centered Nano Banana Stage Backdrop */}
      <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-full max-w-[680px] pointer-events-none select-none front-stage-mask overflow-hidden">
        <img
          src={ASSETS.bgFrontpage}
          alt=""
          aria-hidden="true"
          decoding="async"
          className="w-full h-full object-cover object-center opacity-95"
        />
      </div>

      {/* Soft edge vignette */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, transparent 34%, rgba(5, 8, 22, 0.52) 100%)',
        }}
      />

      <FloatingBackgroundBlocks />

      {/* Header Bar: Profile Identity (left) & Coin Wallet (right) */}
      <div className="relative z-30 w-full max-w-[520px] flex items-center justify-between gap-2 px-3 sm:px-4 pt-2.5 sm:pt-4 pointer-events-none animate-card-enter">
        <button
          type="button"
          onClick={() => onOpenModal('profile')}
          className="pointer-events-auto flex items-center gap-2 sm:gap-2.5 pr-2.5 sm:pr-3.5 pl-1.5 py-1 rounded-full bg-[#131D3E]/90 sm:backdrop-blur-md border border-[#8CB4F8]/35 shadow-[0_6px_16px_rgba(4,8,24,0.45)] hover:border-[#80F2FC]/70 transition-transform duration-150 hover:scale-[1.03] active:scale-95 cursor-pointer min-w-0 max-w-[56%]"
        >
          <AvatarBadge avatarId={user.avatarId} sizeClass="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
          <div className="text-left min-w-0 leading-tight">
            <div className="text-[11px] sm:text-xs font-extrabold text-white truncate">{user.name}</div>
            <div className="text-[10px] font-bold text-[#80F2FC] truncate">@{user.username}</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenModal('wallet')}
          className="pointer-events-auto shrink-0 flex items-center gap-1.5 sm:gap-2.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-[#131D3E]/90 sm:backdrop-blur-md border border-[#FBCF38]/45 shadow-[0_6px_16px_rgba(4,8,24,0.45)] hover:border-[#FBCF38]/80 transition-transform duration-150 hover:scale-[1.03] active:scale-95 cursor-pointer"
        >
          {progress.highScore > 0 && (
            <span className="hidden sm:flex items-center gap-1 pr-2.5 border-r border-white/15">
              <img src={ASSETS.iconCrown} alt="" decoding="async" className="w-4 h-4 object-contain" />
              <span className="text-xs font-extrabold text-[#FBCF38] tabular-nums">
                {progress.highScore.toLocaleString()}
              </span>
            </span>
          )}
          <span className="flex items-center gap-1 sm:gap-1.5">
            <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FBCF38]" />
            <span className="text-xs font-extrabold text-white tabular-nums">
              {progress.coins.toLocaleString()}
            </span>
          </span>
          <span className="w-4 h-4 rounded-full bg-[#20BF49] flex items-center justify-center text-white">
            <Plus className="w-3 h-3 stroke-[3]" />
          </span>
        </button>
      </div>

      {/* Main Centered Responsive Column */}
      <div className="relative z-20 w-full max-w-[460px] flex-1 min-h-0 flex flex-col items-center justify-between pt-1 sm:pt-4 pb-0 px-3 sm:px-4">
        <div className="w-full max-w-[240px] min-[390px]:max-w-[295px] sm:max-w-[385px] [@media(max-height:690px)]:max-w-[205px]">
          <HeroLogo />
        </div>

        {/* Center Primary PLAY CTA + Level Badge */}
        <div className="flex flex-col items-center justify-center my-auto pb-1 sm:pb-2 animate-card-enter">
          <button
            type="button"
            onClick={onPlay}
            className="relative group cursor-pointer focus:outline-none rounded-[28px] sm:rounded-[36px] play-cta-glow shine-sweep overflow-hidden w-[212px] h-[118px] min-[390px]:w-[246px] min-[390px]:h-[136px] sm:w-[288px] sm:h-[160px] [@media(max-height:650px)]:w-[190px] [@media(max-height:650px)]:h-[106px] flex flex-col items-center justify-center hover:scale-[1.04] hover:-translate-y-0.5 active:scale-95 active:translate-y-0.5"
            aria-label="Play Prism Drop"
          >
            <img
              src={ASSETS.btnPlay}
              alt=""
              aria-hidden="true"
              decoding="async"
              className="absolute inset-0 w-full h-full object-fill pointer-events-none"
            />

            <span className="relative z-10 font-display font-bold text-[36px] min-[390px]:text-[42px] sm:text-[50px] leading-none tracking-wide text-white text-outline-green mt-1">
              PLAY
            </span>

            <svg
              viewBox="0 0 60 56"
              className="relative z-10 w-9 h-9 min-[390px]:w-11 min-[390px]:h-11 sm:w-12 sm:h-12 mt-0.5 sm:mt-1 drop-shadow-[0_4px_6px_rgba(12,72,22,0.65)] transition-transform duration-200 group-hover:scale-110"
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

          <div className="relative overflow-hidden mt-1.5 px-7 py-1.5 rounded-b-2xl rounded-t-md bg-[#121D44]/92 border border-[#6E8DE0]/45 shadow-[0_8px_20px_rgba(0,0,0,0.48)]">
            <span className="font-display font-bold text-[15px] sm:text-base tracking-wider text-white uppercase">
              LEVEL {progress.level}
            </span>
            <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/10">
              <div
                className="h-full bg-gradient-to-r from-[#80F2FC] to-[#84F044] transition-all duration-300"
                style={{ width: `${xpPercent}%` }}
              />
            </div>
          </div>

          {/* Stage Selector & Winning Points Card */}
          <div className="mt-2.5 w-full max-w-[320px] rounded-2xl bg-[#101A3C]/90 border border-[#5D7BE0]/40 px-3 py-2 shadow-[0_10px_24px_rgba(0,0,0,0.42)] backdrop-blur-md">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                aria-label="Previous Stage"
                disabled={!canGoPrevStage}
                onClick={() => onSelectStage(selectedStage - 1)}
                className="w-7 h-7 rounded-lg bg-[#1A2959] border border-[#5E7CE2]/40 flex items-center justify-center text-[#9CC7FF] hover:bg-[#243978] disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex flex-col items-center text-center min-w-0">
                <span className="font-display font-extrabold text-[13px] tracking-wider text-[#90EEFF] uppercase truncate">
                  STAGE {stageCfg.stage} &middot; {stageCfg.title}
                </span>
                <span className="text-[10.5px] text-[#B8CCF5] font-semibold">
                  Goal: {stageCfg.targetLines} Lines &bull; Win +{stageCfg.winPointsReward} Pts
                </span>
              </div>

              <button
                type="button"
                aria-label={canGoNextStage ? 'Next Unlocked Stage' : 'Next Stage Locked'}
                disabled={!canGoNextStage}
                onClick={() => onSelectStage(selectedStage + 1)}
                className="w-7 h-7 rounded-lg bg-[#1A2959] border border-[#5E7CE2]/40 flex items-center justify-center text-[#9CC7FF] hover:bg-[#243978] disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
              >
                {canGoNextStage ? (
                  <ChevronRight className="w-4 h-4" />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-[#F6B94D]" />
                )}
              </button>
            </div>

            <div className="mt-1.5 pt-1.5 border-t border-white/10 flex items-center justify-between text-[10.5px] font-bold">
              <span className="text-[#8FB0EC]">
                Unlocked: Stage {unlockedStage}
              </span>
              <span className="flex items-center gap-1 text-[#FFD84D]">
                <Trophy className="w-3 h-3" />
                {winningPointsTotal.toLocaleString()} Win Pts
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Frosted Dock: Settings | Daily | Shop */}
        <nav
          aria-label="Game Menu"
          className="w-full max-w-[436px] rounded-t-[24px] sm:rounded-t-[30px] px-3.5 sm:px-7 pt-3 sm:pt-4 pb-[max(14px,env(safe-area-inset-bottom))] sm:backdrop-blur-xl border-t border-x border-[#9CC0FF]/40 dock-glass-surface"
        >
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4 items-center justify-items-center">
            <button
              type="button"
              onClick={() => onOpenModal('settings')}
              className="flex flex-col items-center gap-1 sm:gap-1.5 cursor-pointer focus:outline-none group transition-transform duration-150 hover:scale-105 hover:-translate-y-0.5 active:scale-95"
            >
              <div
                className="relative overflow-hidden w-[60px] h-[60px] min-[390px]:w-[68px] min-[390px]:h-[68px] sm:w-[76px] sm:h-[76px] rounded-[18px] sm:rounded-[22px] flex items-center justify-center border-[3px] border-[#FCE278] shadow-[0_8px_18px_rgba(217,38,68,0.38),inset_0_3px_4px_rgba(255,255,255,0.45)]"
                style={{
                  background: 'linear-gradient(180deg, #FF7481 0%, #D92644 100%)',
                }}
              >
                <div className="absolute inset-x-1.5 top-1 h-5 rounded-t-xl bg-white/20 pointer-events-none" />
                <div className="transition-transform duration-300 group-hover:rotate-45">
                  <GearIcon />
                </div>
              </div>
              <span className="font-display font-semibold text-xs min-[390px]:text-sm sm:text-[15px] text-white tracking-wide drop-shadow">
                Settings
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('daily')}
              className="flex flex-col items-center gap-1 sm:gap-1.5 cursor-pointer focus:outline-none group transition-transform duration-150 hover:scale-105 hover:-translate-y-0.5 active:scale-95"
            >
              <div
                className="relative overflow-hidden w-[60px] h-[60px] min-[390px]:w-[68px] min-[390px]:h-[68px] sm:w-[76px] sm:h-[76px] rounded-[18px] sm:rounded-[22px] flex items-center justify-center border-[3px] border-[#FCE278] shadow-[0_8px_18px_rgba(14,105,200,0.42),inset_0_3px_4px_rgba(255,255,255,0.45)]"
                style={{
                  background: 'linear-gradient(180deg, #43BCFF 0%, #0E69C8 100%)',
                }}
              >
                <div className="absolute inset-x-1.5 top-1 h-5 rounded-t-xl bg-white/22 pointer-events-none" />
                <div className="transition-transform duration-200 group-hover:-rotate-6 group-hover:scale-105">
                  <ChestIcon />
                </div>
                {dailyAvailable && (
                  <span className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-[#20BF49] border-2 border-white flex items-center justify-center text-[11px] font-extrabold text-white shadow-md animate-bounce">
                    !
                  </span>
                )}
              </div>
              <span className="font-display font-semibold text-xs min-[390px]:text-sm sm:text-[15px] text-white tracking-wide drop-shadow">
                Daily
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('shop')}
              className="flex flex-col items-center gap-1 sm:gap-1.5 cursor-pointer focus:outline-none group transition-transform duration-150 hover:scale-105 hover:-translate-y-0.5 active:scale-95"
            >
              <div
                className="relative overflow-hidden w-[60px] h-[60px] min-[390px]:w-[68px] min-[390px]:h-[68px] sm:w-[76px] sm:h-[76px] rounded-[18px] sm:rounded-[22px] flex items-center justify-center border-[3px] border-[#FCE278] shadow-[0_8px_18px_rgba(97,37,198,0.42),inset_0_3px_4px_rgba(255,255,255,0.45)]"
                style={{
                  background: 'linear-gradient(180deg, #A964FF 0%, #6125C6 100%)',
                }}
              >
                <div className="absolute inset-x-1.5 top-1 h-5 rounded-t-xl bg-white/20 pointer-events-none" />
                <div className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:scale-105">
                  <ShopCartIcon />
                </div>
              </div>
              <span className="font-display font-semibold text-xs min-[390px]:text-sm sm:text-[15px] text-white tracking-wide drop-shadow">
                Shop
              </span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}
