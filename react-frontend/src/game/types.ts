import type { BlockColor } from '../theme/palette';

export type CellValue = BlockColor | null;
export type BoardGrid = CellValue[][];
export type CellCoord = readonly [number, number]; // [row, col]
export type TetrominoKind = 'T' | 'L' | 'J' | 'I' | 'O' | 'S' | 'Z';

export interface TetrominoPiece {
  uid: string;
  kind: TetrominoKind;
  name: string;
  cells: CellCoord[];
  color: BlockColor;
  rows: number;
  cols: number;
  rotation: 0 | 1 | 2 | 3;
}

export type BoardThemeId = 'sapphire' | 'cosmic' | 'emerald' | 'solar';
export type NutId = 'steel_hex' | 'gold_hex' | 'titanium' | 'plasma_nut';
export type BoltId = 'chrome_bolt' | 'brass_bolt' | 'cyber_bolt' | 'ruby_bolt';
export type AvatarId = 'ruby' | 'cyan' | 'emerald' | 'gold' | 'orange' | 'amethyst';

export interface UserAccount {
  id: string;
  name: string;
  username: string;
  avatarId: AvatarId;
  createdAt: string;
}

export interface AchievementRecord {
  id: string;
  title: string;
  unlockedAt: string;
  rewardCoins: number;
}

export interface WalletTransaction {
  id: string;
  amount: number;
  reason: string;
  balanceAfter: number;
  createdAt: string;
}

export const SPEED_OPTIONS = [1, 1.5, 2, 2.5, 3] as const;
export type SpeedMultiplier = (typeof SPEED_OPTIONS)[number];

export interface GameSettings {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  ghostPreview: boolean;
  speedMultiplier: SpeedMultiplier;
}

export interface PlayerProgress {
  highScore: number;
  currentScore: number;
  level: number;
  xp: number;
  coins: number;
  hammers: number;
  refreshes: number;
  dailyStreak: number;
  lastDailyClaimDate: string | null;
  boardTheme: BoardThemeId;
  unlockedThemes: BoardThemeId[];
  equippedNut: NutId;
  unlockedNuts: NutId[];
  equippedBolt: BoltId;
  unlockedBolts: BoltId[];
  achievements: AchievementRecord[];
  gamesPlayed: number;
  linesClearedTotal: number;
}

export interface FloatingCallout {
  id: string;
  text: string;
  subtext?: string;
  color: string;
  xPercent: number;
  yPercent: number;
}

export interface ParticleBurstRequest {
  id: string;
  cells: Array<{ row: number; col: number; color: BlockColor }>;
}
