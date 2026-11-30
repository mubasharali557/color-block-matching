import { motion } from 'framer-motion';
import { ASSETS } from '../theme/palette';

export function HeroLogo() {
  return (
    <motion.div
      initial={{ y: -22, opacity: 0, scale: 0.92 }}
      animate={{ y: 0, opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 200, damping: 20 }}
      className="relative flex flex-col items-center justify-center select-none w-full max-w-[350px] sm:max-w-[400px] mx-auto"
    >
      {/* Ambient radial burst glow behind title */}
      <div
        className="absolute -inset-8 rounded-full blur-3xl pointer-events-none animate-pulse-aura"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(128,242,252,0.40) 0%, rgba(251,207,56,0.22) 45%, transparent 74%)',
        }}
      />

      {/* Twinkling 4-point star sparkles around logo */}
      <motion.img
        src={ASSETS.iconSparkle}
        alt=""
        aria-hidden="true"
        animate={{ scale: [0.85, 1.12, 0.85], opacity: [0.6, 1, 0.6] }}
        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-2 left-10 w-6 h-6 pointer-events-none"
      />
      <motion.img
        src={ASSETS.iconSparkle}
        alt=""
        aria-hidden="true"
        animate={{ scale: [1.08, 0.78, 1.08], opacity: [1, 0.55, 1] }}
        transition={{ duration: 3.0, repeat: Infinity, ease: 'easeInOut', delay: 0.7 }}
        className="absolute -top-3 right-11 w-7 h-7 pointer-events-none"
      />
      <motion.img
        src={ASSETS.iconSparkle}
        alt=""
        aria-hidden="true"
        animate={{ scale: [0.78, 1.08, 0.78], opacity: [0.5, 0.92, 0.5] }}
        transition={{ duration: 2.3, repeat: Infinity, ease: 'easeInOut', delay: 1.2 }}
        className="absolute bottom-2 right-6 w-5 h-5 pointer-events-none"
      />

      {/* Left & Right plump star badges flanking BLOCK */}
      <motion.img
        src={ASSETS.iconStar}
        alt=""
        aria-hidden="true"
        animate={{ rotate: [-14, -5, -14], y: [0, -3, 0] }}
        transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute left-1 sm:left-2 top-[23%] w-10 h-10 sm:w-12 sm:h-12 z-20 drop-shadow-[0_4px_12px_rgba(251,207,56,0.65)] pointer-events-none"
      />
      <motion.img
        src={ASSETS.iconStar}
        alt=""
        aria-hidden="true"
        animate={{ rotate: [14, 5, 14], y: [0, -4, 0] }}
        transition={{ duration: 3.7, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
        className="absolute right-1 sm:right-2 top-[19%] w-11 h-11 sm:w-12 sm:h-12 z-20 drop-shadow-[0_4px_12px_rgba(251,207,56,0.65)] pointer-events-none"
      />

      {/* Crisp multi-layered SVG arcade title */}
      <svg
        viewBox="0 0 420 194"
        className="relative z-10 w-full h-auto drop-shadow-[0_12px_24px_rgba(12,184,255,0.42)]"
        role="img"
        aria-label="BLOCK BURST!"
      >
        <defs>
          <linearGradient id="gradBlock" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFF9B0" />
            <stop offset="42%" stopColor="#FBCF38" />
            <stop offset="100%" stopColor="#F46B14" />
          </linearGradient>
          <linearGradient id="gradBurst" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C2FCFF" />
            <stop offset="42%" stopColor="#26C6FF" />
            <stop offset="100%" stopColor="#1464E8" />
          </linearGradient>
          <filter id="outerCyanGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="0" stdDeviation="6" floodColor="#5EE8FF" floodOpacity="0.6" />
          </filter>
        </defs>

        <g filter="url(#outerCyanGlow)">
          <text
            x="210"
            y="84"
            textAnchor="middle"
            fontFamily="Fredoka, Nunito, sans-serif"
            fontWeight="700"
            fontSize="82"
            letterSpacing="2.5"
            fill="none"
            stroke="#59D8FF"
            strokeWidth="22"
            strokeLinejoin="round"
            opacity="0.42"
          >
            BLOCK
          </text>
          <text
            x="210"
            y="84"
            textAnchor="middle"
            fontFamily="Fredoka, Nunito, sans-serif"
            fontWeight="700"
            fontSize="82"
            letterSpacing="2.5"
            fill="url(#gradBlock)"
            stroke="#0A1438"
            strokeWidth="14"
            strokeLinejoin="round"
            paintOrder="stroke fill"
          >
            BLOCK
          </text>

          <text
            x="212"
            y="164"
            textAnchor="middle"
            fontFamily="Fredoka, Nunito, sans-serif"
            fontWeight="700"
            fontSize="88"
            letterSpacing="2.5"
            fill="none"
            stroke="#6AE8FF"
            strokeWidth="24"
            strokeLinejoin="round"
            opacity="0.42"
          >
            BURST!
          </text>
          <text
            x="212"
            y="164"
            textAnchor="middle"
            fontFamily="Fredoka, Nunito, sans-serif"
            fontWeight="700"
            fontSize="88"
            letterSpacing="2.5"
            fill="url(#gradBurst)"
            stroke="#0A1438"
            strokeWidth="15"
            strokeLinejoin="round"
            paintOrder="stroke fill"
          >
            BURST!
          </text>
        </g>
      </svg>
    </motion.div>
  );
}
