import type { CSSProperties } from 'react';
import { ASSETS } from '../theme/palette';

export function HeroLogo() {
  return (
    <div className="relative flex flex-col items-center justify-center select-none w-full max-w-[350px] sm:max-w-[400px] mx-auto animate-card-enter">
      {/* Ambient radial gold & sapphire aura */}
      <div
        className="absolute -inset-6 rounded-full blur-2xl pointer-events-none animate-pulse-aura"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(249,212,58,0.28) 0%, rgba(46,155,245,0.24) 48%, transparent 74%)',
        }}
      />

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
        src={ASSETS.iconStar}
        alt=""
        aria-hidden="true"
        decoding="async"
        style={{ '--base-rot': '-10deg', '--float-y': '-4px', '--dur': '3.4s', '--delay': '0s' } as CSSProperties}
        className="absolute left-0 sm:left-1 top-[24%] w-9 h-9 sm:w-11 sm:h-11 z-20 drop-shadow-[0_4px_10px_rgba(249,212,58,0.55)] pointer-events-none animate-float-cluster"
      />
      <img
        src={ASSETS.iconStar}
        alt=""
        aria-hidden="true"
        decoding="async"
        style={{ '--base-rot': '10deg', '--float-y': '-4px', '--dur': '3.7s', '--delay': '0.4s' } as CSSProperties}
        className="absolute right-0 sm:right-1 top-[20%] w-9 h-9 sm:w-11 sm:h-11 z-20 drop-shadow-[0_4px_10px_rgba(249,212,58,0.55)] pointer-events-none animate-float-cluster"
      />

      <svg
        viewBox="0 0 440 194"
        className="relative z-10 w-full h-auto animate-logo-float drop-shadow-[0_10px_20px_rgba(14,76,168,0.45)]"
        role="img"
        aria-label="COLOR BLOCK"
      >
        <defs>
          <linearGradient id="gradPrism" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFF7AD" />
            <stop offset="44%" stopColor="#F9D43A" />
            <stop offset="100%" stopColor="#E28710" />
          </linearGradient>
          <linearGradient id="gradDrop" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#A9E8FF" />
            <stop offset="44%" stopColor="#2E9BF5" />
            <stop offset="100%" stopColor="#1456BA" />
          </linearGradient>
        </defs>

        <text
          x="220"
          y="84"
          textAnchor="middle"
          fontFamily="Fredoka, Nunito, sans-serif"
          fontWeight="700"
          fontSize="78"
          letterSpacing="3"
          fill="none"
          stroke="#F9D43A"
          strokeWidth="20"
          strokeLinejoin="round"
          opacity="0.28"
        >
          COLOR
        </text>
        <text
          x="220"
          y="84"
          textAnchor="middle"
          fontFamily="Fredoka, Nunito, sans-serif"
          fontWeight="700"
          fontSize="78"
          letterSpacing="3"
          fill="url(#gradPrism)"
          stroke="#08103E"
          strokeWidth="14"
          strokeLinejoin="round"
          paintOrder="stroke fill"
        >
          COLOR
        </text>

        <text
          x="220"
          y="164"
          textAnchor="middle"
          fontFamily="Fredoka, Nunito, sans-serif"
          fontWeight="700"
          fontSize="82"
          letterSpacing="3"
          fill="none"
          stroke="#2E9BF5"
          strokeWidth="22"
          strokeLinejoin="round"
          opacity="0.34"
        >
          BLOCK
        </text>
        <text
          x="220"
          y="164"
          textAnchor="middle"
          fontFamily="Fredoka, Nunito, sans-serif"
          fontWeight="700"
          fontSize="82"
          letterSpacing="3"
          fill="url(#gradDrop)"
          stroke="#08103E"
          strokeWidth="15"
          strokeLinejoin="round"
          paintOrder="stroke fill"
        >
          BLOCK
        </text>
      </svg>
    </div>
  );
}
