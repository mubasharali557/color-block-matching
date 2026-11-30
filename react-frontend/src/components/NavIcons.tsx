export function GearIcon() {
  return (
    <svg viewBox="0 0 64 64" className="w-11 h-11 drop-shadow-[0_3px_5px_rgba(0,0,0,0.45)]">
      <defs>
        <linearGradient id="gearGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E6F5FF" />
          <stop offset="100%" stopColor="#65A6E8" />
        </linearGradient>
      </defs>
      <path
        d="M27.4 8h9.2l1.6 6.2a18 18 0 0 1 4.6 1.9l5.5-3.3 6.5 6.5-3.3 5.5c.8 1.5 1.4 3 1.9 4.6l6.2 1.6v9.2l-6.2 1.6a18 18 0 0 1-1.9 4.6l3.3 5.5-6.5 6.5-5.5-3.3c-1.5.8-3 1.4-4.6 1.9L36.6 56h-9.2l-1.6-6.2a18 18 0 0 1-4.6-1.9l-5.5 3.3-6.5-6.5 3.3-5.5a18 18 0 0 1-1.9-4.6L4.4 36.6v-9.2l6.2-1.6a18 18 0 0 1 1.9-4.6l-3.3-5.5 6.5-6.5 5.5 3.3c1.5-.8 3-1.4 4.6-1.9L27.4 8Z"
        fill="url(#gearGrad)"
        stroke="#102956"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="32" r="9" fill="#E84B5B" stroke="#102956" strokeWidth="3.5" />
    </svg>
  );
}

export function ChestIcon() {
  return (
    <svg viewBox="0 0 64 64" className="w-11 h-11 drop-shadow-[0_3px_5px_rgba(0,0,0,0.45)]">
      <path
        d="M12 24c0-7 8-12 20-12s20 5 20 12v6H12v-6Z"
        fill="#E08C28"
        stroke="#1C1430"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <rect
        x="12"
        y="30"
        width="40"
        height="22"
        rx="4"
        fill="#A45A16"
        stroke="#1C1430"
        strokeWidth="3.2"
      />
      <rect x="17" y="15" width="6" height="37" rx="2" fill="#FBCF38" stroke="#1C1430" strokeWidth="2.5" />
      <rect x="41" y="15" width="6" height="37" rx="2" fill="#FBCF38" stroke="#1C1430" strokeWidth="2.5" />
      <rect x="11" y="27" width="42" height="6" rx="2" fill="#FBCF38" stroke="#1C1430" strokeWidth="2.5" />
      <rect x="26" y="26" width="12" height="14" rx="3" fill="#FFF08A" stroke="#1C1430" strokeWidth="2.6" />
      <circle cx="32" cy="32" r="2.2" fill="#2A1810" />
      <path d="M31 33h2l.6 4h-3.2l.6-4Z" fill="#2A1810" />
    </svg>
  );
}

export function ShopCartIcon() {
  return (
    <svg viewBox="0 0 64 64" className="w-11 h-11 drop-shadow-[0_3px_5px_rgba(0,0,0,0.45)]">
      <rect x="24" y="13" width="22" height="17" rx="2.5" fill="#FF3A5E" stroke="#141838" strokeWidth="2.8" />
      <rect x="32.5" y="13" width="5" height="17" fill="#FBCF38" />
      <path d="M35 13c-3-4-8-4-7 0m7 0c3-4 8-4 7 0" fill="none" stroke="#FBCF38" strokeWidth="3" strokeLinecap="round" />
      <path
        d="M10 18h8l5 22h25l5-15H21"
        fill="rgba(165, 224, 255, 0.35)"
        stroke="#86CEFF"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="25" cy="48" r="4.5" fill="#B5E8FF" stroke="#141838" strokeWidth="2.8" />
      <circle cx="44" cy="48" r="4.5" fill="#B5E8FF" stroke="#141838" strokeWidth="2.8" />
    </svg>
  );
}

export function HammerIcon() {
  return (
    <svg viewBox="0 0 64 64" className="w-8 h-8 drop-shadow-[0_2px_4px_rgba(0,0,0,0.4)]">
      <path
        d="M36 22 14 44a4 4 0 0 0 6 6l22-22"
        fill="#D68E3B"
        stroke="#111936"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M28 14 42 8l14 14-8 8-6-6-8 6-8-8 2-8Z"
        fill="#B6D2F2"
        stroke="#111936"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
