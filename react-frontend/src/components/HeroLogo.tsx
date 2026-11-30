import type { CSSProperties } from 'react';
import { ASSETS } from '../theme/palette';

export function HeroLogo() {
  return (
    <div className="relative flex flex-col items-center justify-center select-none w-full max-w-[350px] sm:max-w-[400px] mx-auto animate-card-enter">
      {/* Ambient radial burst glow behind title */}
      <div
        className="absolute -inset-6 rounded-full blur-2xl pointer-events-none animate-pulse-aura"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(128,242,252,0.36) 0%, rgba(251,207,56,0.20) 45%, transparent 74%)',
        }}
      />

      {/* Twinkling 4-point star sparkles around logo */}
      <img
        src={ASSETS.iconSparkle}
        alt=""
        aria-hidden="true"
        decoding="async"
        style={{ '--dur': '2.6s', '--delay': '0s' } as CSSProperties}
        className="absolute -top-2 left-10 w-6 h-6 pointer-events-none animate-twinkle"
      />
      <img
        src={ASSETS.iconSparkle}
        alt=""
        aria-hidden="true"
        decoding="async"
        style={{ '--dur': '3.0s', '--delay': '0.7s' } as CSSProperties}
        className="absolute -top-3 right-11 w-7 h-7 pointer-events-none animate-twinkle"
      />
      <img
        src={ASSETS.iconSparkle}
        alt=""
        aria-hidden="true"
        decoding="async"
        style={{ '--dur': '2.3s', '--delay': '1.2s' } as CSSProperties}
        className="absolute bottom-2 right-6 w-5 h-5 pointer-events-none animate-twinkle"
      />

      {/* Left & Right star badges flanking BLOCK */}
      <img
        src={ASSETS.iconStar}
        alt=""
        aria-hidden="true"
        decoding="async"
        style={{ '--base-rot': '-10deg', '--float-y': '-4px', '--dur': '3.4s', '--delay': '0s' } as CSSProperties}
        className="absolute left-1 sm:left-2 top-[23%] w-9 h-9 sm:w-12 sm:h-12 z-20 drop-shadow-[0_4px_10px_rgba(251,207,56,0.6)] pointer-events-none animate-float-cluster"
      />
      <img
        src={ASSETS.iconStar}
        alt=""
        aria-hidden="true"
        decoding="async"
        style={{ '--base-rot': '10deg', '--float-y': '-4px', '--dur': '3.7s', '--delay': '0.4s' } as CSSProperties}
        className="absolute right-1 sm:right-2 top-[19%] w-10 h-10 sm:w-12 sm:h-12 z-20 drop-shadow-[0_4px_10px_rgba(251,207,56,0.6)] pointer-events-none animate-float-cluster"
      />

      {/* Crisp multi-layered SVG arcade title */}
      <svg
        viewBox="0 0 420 194"
        className="relative z-10 w-full h-auto drop-shadow-[0_10px_20px_rgba(12,184,255,0.38)]"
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
        </defs>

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
      </svg>
    </div>
  );
}
