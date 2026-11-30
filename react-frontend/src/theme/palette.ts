export type BlockColor = 'red' | 'blue' | 'green' | 'yellow' | 'orange' | 'purple';

export interface BlockThemeMeta {
  id: BlockColor;
  label: string;
  hex: string;
  glow: string;
  particleColors: string[];
  sprite: string;
}

/**
 * Palette values sampled directly from the Nano Banana generated backgrounds
 * (`bg_gameplay.jpg` and `bg_frontpage.jpg`) to ensure cohesive visual harmony
 * across both the React frontend and the Unity project.
 */
export const NANO_PALETTE = {
  bgDeep: '#070B1E',
  bgSlate: '#0F172A',
  boardOuterTop: '#263356',
  boardOuterBot: '#151D36',
  boardInner: '#18213B',
  boardCell: '#1E2947',
  boardGridLine: '#2B3A63',
  trayTop: '#475B8E',
  trayBot: '#2D3C63',
  accentGold: '#FBCF38',
  accentGoldDeep: '#E29412',
  accentCyan: '#80F2FC',
  accentMagenta: '#91577F',
  playGreenTop: '#84F044',
  playGreenBot: '#20BF49',
} as const;

export const BLOCK_META: Record<BlockColor, BlockThemeMeta> = {
  red: {
    id: 'red',
    label: 'Ruby',
    hex: '#E61C4E',
    glow: 'rgba(230, 28, 78, 0.55)',
    particleColors: ['#FF5680', '#E61C4E', '#FFD1DC'],
    sprite: '/assets/block_red.webp',
  },
  blue: {
    id: 'blue',
    label: 'Sky Cyan',
    hex: '#14B2FC',
    glow: 'rgba(128, 242, 252, 0.55)',
    particleColors: ['#80F2FC', '#14B2FC', '#E0FCFF'],
    sprite: '/assets/block_blue.webp',
  },
  green: {
    id: 'green',
    label: 'Emerald',
    hex: '#20BF49',
    glow: 'rgba(32, 191, 73, 0.55)',
    particleColors: ['#84F044', '#20BF49', '#D6FFC4'],
    sprite: '/assets/block_green.webp',
  },
  yellow: {
    id: 'yellow',
    label: 'Sun Gold',
    hex: '#FBCF38',
    glow: 'rgba(251, 207, 56, 0.58)',
    particleColors: ['#FFF29C', '#FBCF38', '#F2AF13'],
    sprite: '/assets/block_yellow.webp',
  },
  orange: {
    id: 'orange',
    label: 'Tangerine',
    hex: '#FA8A2A',
    glow: 'rgba(250, 171, 102, 0.55)',
    particleColors: ['#FAAB66', '#FA8A2A', '#FFE3C2'],
    sprite: '/assets/block_orange.webp',
  },
  purple: {
    id: 'purple',
    label: 'Amethyst',
    hex: '#B054F5',
    glow: 'rgba(216, 150, 248, 0.55)',
    particleColors: ['#D896F8', '#B054F5', '#F3DBFF'],
    sprite: '/assets/block_purple.webp',
  },
};

export const BLOCK_COLORS: BlockColor[] = ['red', 'blue', 'green', 'yellow', 'orange', 'purple'];

export const ASSETS = {
  bgFrontpage: '/assets/bg_frontpage.webp',
  bgGameplay: '/assets/bg_gameplay.webp',
  btnPlay: '/assets/btn_play.webp',
  btnSlate: '/assets/btn_slate.webp',
  iconCrown: '/assets/icon_crown.webp',
  iconStar: '/assets/icon_star.webp',
  iconSparkle: '/assets/icon_sparkle.webp',
  panelBoard: '/assets/panel_board.webp',
  panelTray: '/assets/panel_tray.webp',
} as const;

