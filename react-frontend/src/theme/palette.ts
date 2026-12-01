import type { BoltId, NutId } from '../game/types';

export type BlockColor =
  | 'yellow'
  | 'green'
  | 'red'
  | 'blue'
  | 'cyan'
  | 'purple'
  | 'orange';

export interface BlockThemeMeta {
  id: BlockColor;
  label: string;
  hex: string;
  bevelTop: string;
  bevelSide: string;
  bevelBottom: string;
  glow: string;
  particleColors: string[];
  sprite: string;
}

export const BLOCK_META: Record<BlockColor, BlockThemeMeta> = {
  yellow: {
    id: 'yellow',
    label: 'Sun Gold',
    hex: '#F9D43A',
    bevelTop: '#FFF5A6',
    bevelSide: '#E5B016',
    bevelBottom: '#AE7206',
    glow: 'rgba(249, 212, 58, 0.58)',
    particleColors: ['#FFF6B0', '#F9D43A', '#F59E0B'],
    sprite: '/assets/block_yellow.webp',
  },
  green: {
    id: 'green',
    label: 'Emerald',
    hex: '#2AC948',
    bevelTop: '#8CF49B',
    bevelSide: '#1FA538',
    bevelBottom: '#0E6B20',
    glow: 'rgba(42, 201, 72, 0.55)',
    particleColors: ['#8CF49B', '#2AC948', '#D6FFC4'],
    sprite: '/assets/block_green.webp',
  },
  red: {
    id: 'red',
    label: 'Ruby',
    hex: '#E8433E',
    bevelTop: '#FF908D',
    bevelSide: '#C92C27',
    bevelBottom: '#8A1714',
    glow: 'rgba(232, 67, 62, 0.55)',
    particleColors: ['#FF908D', '#E8433E', '#FFD4D2'],
    sprite: '/assets/block_red.webp',
  },
  blue: {
    id: 'blue',
    label: 'Azure',
    hex: '#2E9BF5',
    bevelTop: '#8CD4FF',
    bevelSide: '#1E78CC',
    bevelBottom: '#104A8A',
    glow: 'rgba(46, 155, 245, 0.56)',
    particleColors: ['#8CD4FF', '#2E9BF5', '#DFF3FF'],
    sprite: '/assets/block_blue.webp',
  },
  cyan: {
    id: 'cyan',
    label: 'Prism Cyan',
    hex: '#22D3EE',
    bevelTop: '#A4FCFF',
    bevelSide: '#14A9C2',
    bevelBottom: '#0A677A',
    glow: 'rgba(34, 211, 238, 0.55)',
    particleColors: ['#A4FCFF', '#22D3EE', '#E0FEFF'],
    sprite: '/assets/block_cyan.webp',
  },
  purple: {
    id: 'purple',
    label: 'Amethyst',
    hex: '#A855F7',
    bevelTop: '#DFB6FF',
    bevelSide: '#8333D4',
    bevelBottom: '#4E198A',
    glow: 'rgba(168, 85, 247, 0.55)',
    particleColors: ['#DFB6FF', '#A855F7', '#F4E5FF'],
    sprite: '/assets/block_purple.webp',
  },
  orange: {
    id: 'orange',
    label: 'Tangerine',
    hex: '#F58B2A',
    bevelTop: '#FFC68B',
    bevelSide: '#D46B14',
    bevelBottom: '#8C3E05',
    glow: 'rgba(245, 139, 42, 0.55)',
    particleColors: ['#FFC68B', '#F58B2A', '#FFE8D1'],
    sprite: '/assets/block_orange.webp',
  },
};

export const BLOCK_COLORS: BlockColor[] = [
  'yellow',
  'green',
  'red',
  'blue',
  'cyan',
  'purple',
  'orange',
];

export const ASSETS = {
  bgFrontpage: '/assets/bg_frontpage.webp',
  bgGameplay: '/assets/bg_arena.webp',
  blockBlue: '/assets/block_blue.webp',
  btnPlay: '/assets/btn_play.webp',
  iconCrown: '/assets/icon_crown.webp',
  iconStar: '/assets/icon_star.webp',
  iconSparkle: '/assets/icon_sparkle.webp',
} as const;

export const NUT_COLORS: Record<NutId, string> = {
  steel_hex: '#9EB6DB',
  gold_hex: '#FBCF38',
  titanium: '#80F2FC',
  plasma_nut: '#D896F8',
};

export const BOLT_COLORS: Record<BoltId, string> = {
  chrome_bolt: '#C6D9F5',
  brass_bolt: '#F59E0B',
  cyber_bolt: '#26C6FF',
  ruby_bolt: '#E61C4E',
};
