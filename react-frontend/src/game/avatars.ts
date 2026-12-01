import { BLOCK_META, type BlockColor } from '../theme/palette';
import type { AvatarId } from './types';

export interface AvatarOption {
  id: AvatarId;
  label: string;
  color: BlockColor;
  sprite: string;
  ring: string;
}

export const AVATAR_OPTIONS: AvatarOption[] = [
  { id: 'cyan', label: 'Cyan', color: 'blue', sprite: BLOCK_META.blue.sprite, ring: '#80F2FC' },
  { id: 'ruby', label: 'Ruby', color: 'red', sprite: BLOCK_META.red.sprite, ring: '#FF5680' },
  { id: 'emerald', label: 'Emerald', color: 'green', sprite: BLOCK_META.green.sprite, ring: '#84F044' },
  { id: 'gold', label: 'Gold', color: 'yellow', sprite: BLOCK_META.yellow.sprite, ring: '#FBCF38' },
  { id: 'orange', label: 'Orange', color: 'orange', sprite: BLOCK_META.orange.sprite, ring: '#FAAB66' },
  { id: 'amethyst', label: 'Amethyst', color: 'purple', sprite: BLOCK_META.purple.sprite, ring: '#D896F8' },
];

export function getAvatarMeta(avatarId: AvatarId): AvatarOption {
  return AVATAR_OPTIONS.find((opt) => opt.id === avatarId) ?? AVATAR_OPTIONS[0];
}
