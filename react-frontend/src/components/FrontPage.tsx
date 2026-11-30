import { motion } from 'framer-motion';
import { Coins, Plus } from 'lucide-react';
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
  onPlay: () => void;
  onOpenModal: (modal: ActiveModal) => void;
}

export function FrontPage({
  user,
  progress,
  dailyAvailable,
  onPlay,
  onOpenModal,
}: FrontPageProps) {
  const xpPercent = Math.min(100, Math.round((progress.xp / xpRequiredForLevel(progress.level)) * 100));

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden flex flex-col items-center justify-between widescreen-grid-backdrop">
      {/* Centered Nano Banana Stage Backdrop (blends smoothly on widescreen desktop) */}
      <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-full max-w-[680px] pointer-events-none select-none front-stage-mask overflow-hidden">
        <img
          src={ASSETS.bgFrontpage}
          alt=""
          aria-hidden="true"
          className="w-full h-full object-cover object-center opacity-95"
        />
      </div>

      {/* Soft edge vignette for high UI contrast */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, transparent 34%, rgba(5, 8, 22, 0.52) 100%)',
        }}
      />

      {/* Floating animated 3D block clusters framed symmetrically around center stage */}
      <FloatingBackgroundBlocks />

      {/* Header Bar: Profile Identity (left) & Coin Wallet (right) */}
      <motion.div
        initial={{ y: -12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.12, duration: 0.35 }}
        className="relative z-30 w-full max-w-[520px] flex items-center justify-between gap-2 px-3 sm:px-4 pt-2.5 sm:pt-4 pointer-events-none"
      >
        {/* Profile Avatar + Name Pill */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => onOpenModal('profile')}
          className="pointer-events-auto flex items-center gap-2 sm:gap-2.5 pr-2.5 sm:pr-3.5 pl-1.5 py-1 rounded-full bg-[#131D3E]/85 backdrop-blur-md border border-[#8CB4F8]/35 shadow-[0_6px_18px_rgba(4,8,24,0.45)] hover:border-[#80F2FC]/70 transition cursor-pointer min-w-0 max-w-[56%]"
        >
          <AvatarBadge avatarId={user.avatarId} sizeClass="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
          <div className="text-left min-w-0 leading-tight">
            <div className="text-[11px] sm:text-xs font-extrabold text-white truncate">{user.name}</div>
            <div className="text-[10px] font-bold text-[#80F2FC] truncate">@{user.username}</div>
          </div>
        </motion.button>

        {/* Coin Wallet + Best Score Pill */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => onOpenModal('wallet')}
          className="pointer-events-auto shrink-0 flex items-center gap-1.5 sm:gap-2.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-[#131D3E]/85 backdrop-blur-md border border-[#FBCF38]/45 shadow-[0_6px_18px_rgba(4,8,24,0.45)] hover:border-[#FBCF38]/80 transition cursor-pointer"
        >
          {progress.highScore > 0 && (
            <span className="hidden sm:flex items-center gap-1 pr-2.5 border-r border-white/15">
              <img src={ASSETS.iconCrown} alt="" className="w-4 h-4 object-contain" />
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
        </motion.button>
      </motion.div>

      {/* Main Centered Responsive Column */}
      <div className="relative z-20 w-full max-w-[460px] flex-1 min-h-0 flex flex-col items-center justify-between pt-1 sm:pt-4 pb-0 px-3 sm:px-4">
        {/* Top Hero Emblem */}
        <div className="w-full max-w-[240px] min-[390px]:max-w-[295px] sm:max-w-[385px] [@media(max-height:690px)]:max-w-[205px]">
          <HeroLogo />
        </div>

        {/* Center Primary PLAY CTA + Level Badge */}
        <motion.div
          initial={{ scale: 0.88, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 210, damping: 19, delay: 0.08 }}
          className="flex flex-col items-center justify-center my-auto pb-1 sm:pb-2"
        >
          <motion.button
            type="button"
            onClick={onPlay}
            whileHover={{ scale: 1.045, y: -3 }}
            whileTap={{ scale: 0.96, y: 3 }}
            transition={{ type: 'spring', stiffness: 360, damping: 20 }}
            className="relative group cursor-pointer focus:outline-none rounded-[28px] sm:rounded-[36px] play-cta-glow shine-sweep overflow-hidden w-[212px] h-[118px] min-[390px]:w-[246px] min-[390px]:h-[136px] sm:w-[288px] sm:h-[160px] [@media(max-height:650px)]:w-[190px] [@media(max-height:650px)]:h-[106px] flex flex-col items-center justify-center"
            aria-label="Play Block Burst"
          >
            <img
              src={ASSETS.btnPlay}
              alt=""
              aria-hidden="true"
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
          </motion.button>

          {/* Tucked Level Pill with subtle bottom XP bar */}
          <motion.div
            initial={{ y: -6, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="relative overflow-hidden mt-1.5 px-7 py-1.5 rounded-b-2xl rounded-t-md bg-[#121D44]/90 border border-[#6E8DE0]/45 shadow-[0_8px_20px_rgba(0,0,0,0.48)] backdrop-blur-md"
          >
            <span className="font-display font-bold text-[15px] sm:text-base tracking-wider text-white uppercase">
              LEVEL {progress.level}
            </span>
            <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/10">
              <div
                className="h-full bg-gradient-to-r from-[#80F2FC] to-[#84F044] transition-all duration-300"
                style={{ width: `${xpPercent}%` }}
              />
            </div>
          </motion.div>
        </motion.div>

        {/* Bottom Frosted Dock: Settings | Daily | Shop */}
        <motion.nav
          initial={{ y: 32, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 210, damping: 22, delay: 0.16 }}
          aria-label="Game Menu"
          className="w-full max-w-[436px] rounded-t-[24px] sm:rounded-t-[30px] px-3.5 sm:px-7 pt-3 sm:pt-4 pb-[max(14px,env(safe-area-inset-bottom))] backdrop-blur-xl border-t border-x border-[#9CC0FF]/40 dock-glass-surface"
        >
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4 items-center justify-items-center">
            {/* Settings Button */}
            <motion.button
              type="button"
              onClick={() => onOpenModal('settings')}
              whileHover={{ scale: 1.07, y: -3 }}
              whileTap={{ scale: 0.93 }}
              transition={{ type: 'spring', stiffness: 360, damping: 20 }}
              className="flex flex-col items-center gap-1 sm:gap-1.5 cursor-pointer focus:outline-none group"
            >
              <div
                className="relative overflow-hidden w-[60px] h-[60px] min-[390px]:w-[68px] min-[390px]:h-[68px] sm:w-[76px] sm:h-[76px] rounded-[18px] sm:rounded-[22px] flex items-center justify-center border-[3px] border-[#FCE278] shadow-[0_8px_18px_rgba(217,38,68,0.38),inset_0_3px_4px_rgba(255,255,255,0.45)] group-hover:shadow-[0_10px_24px_rgba(255,109,122,0.52),inset_0_3px_4px_rgba(255,255,255,0.5)] transition-shadow"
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
            </motion.button>

            {/* Daily Button */}
            <motion.button
              type="button"
              onClick={() => onOpenModal('daily')}
              whileHover={{ scale: 1.07, y: -3 }}
              whileTap={{ scale: 0.93 }}
              transition={{ type: 'spring', stiffness: 360, damping: 20 }}
              className="flex flex-col items-center gap-1 sm:gap-1.5 cursor-pointer focus:outline-none group"
            >
              <div
                className="relative overflow-hidden w-[60px] h-[60px] min-[390px]:w-[68px] min-[390px]:h-[68px] sm:w-[76px] sm:h-[76px] rounded-[18px] sm:rounded-[22px] flex items-center justify-center border-[3px] border-[#FCE278] shadow-[0_8px_18px_rgba(14,105,200,0.42),inset_0_3px_4px_rgba(255,255,255,0.45)] group-hover:shadow-[0_10px_24px_rgba(59,182,255,0.56),inset_0_3px_4px_rgba(255,255,255,0.5)] transition-shadow"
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
            </motion.button>

            {/* Shop Button */}
            <motion.button
              type="button"
              onClick={() => onOpenModal('shop')}
              whileHover={{ scale: 1.07, y: -3 }}
              whileTap={{ scale: 0.93 }}
              transition={{ type: 'spring', stiffness: 360, damping: 20 }}
              className="flex flex-col items-center gap-1 sm:gap-1.5 cursor-pointer focus:outline-none group"
            >
              <div
                className="relative overflow-hidden w-[60px] h-[60px] min-[390px]:w-[68px] min-[390px]:h-[68px] sm:w-[76px] sm:h-[76px] rounded-[18px] sm:rounded-[22px] flex items-center justify-center border-[3px] border-[#FCE278] shadow-[0_8px_18px_rgba(97,37,198,0.42),inset_0_3px_4px_rgba(255,255,255,0.45)] group-hover:shadow-[0_10px_24px_rgba(163,91,255,0.56),inset_0_3px_4px_rgba(255,255,255,0.5)] transition-shadow"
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
            </motion.button>
          </div>
        </motion.nav>
      </div>
    </div>
  );
}
