import type { AvatarId } from './types';
import { BLOCK_META } from '../theme/palette';

export const AVATAR_OPTIONS: Array<{ id: AvatarId; label: string; sprite: string; ring: string }> = [
  { id: 'cyan', label: 'Cyan', sprite: BLOCK_META.blue.sprite, ring: '#80F2FC' },
  { id: 'ruby', label: 'Ruby', sprite: BLOCK_META.red.sprite, ring: '#FF5680' },
  { id: 'emerald', label: 'Emerald', sprite: BLOCK_META.green.sprite, ring: '#84F044' },
  { id: 'gold', label: 'Gold', sprite: BLOCK_META.yellow.sprite, ring: '#FBCF38' },
  { id: 'orange', label: 'Orange', sprite: BLOCK_META.orange.sprite, ring: '#FAAB66' },
  { id: 'amethyst', label: 'Amethyst', sprite: BLOCK_META.purple.sprite, ring: '#D896F8' },
];

