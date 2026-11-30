import type { BlockColor } from '../theme/palette';

export type CellValue = BlockColor | null;
export type BoardGrid = CellValue[][];
export type CellCoord = readonly [number, number]; // [row, col]

export interface PieceShape {
  uid: string;
  templateId: string;
  name: string;
  cells: CellCoord[];
  color: BlockColor;
  rows: number;
  cols: number;
}

export type TraySlots = [PieceShape | null, PieceShape | null, PieceShape | null];

export type BoardThemeId = 'sapphire' | 'cosmic' | 'emerald' | 'solar';

export interface GameSettings {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  ghostPreview: boolean;
}

export interface PlayerProgress {
  highScore: number;
  level: number;
  xp: number;
  coins: number;
  hammers: number;
  refreshes: number;
  dailyStreak: number;
  lastDailyClaimDate: string | null; // YYYY-MM-DD
  boardTheme: BoardThemeId;
  unlockedThemes: BoardThemeId[];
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

