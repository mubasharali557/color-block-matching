import type { AvatarId } from '../game/types';
import { BLOCK_META, type BlockColor } from '../theme/palette';

const AVATAR_TO_COLOR: Record<AvatarId, BlockColor> = {
  ruby: 'red',
  cyan: 'blue',
  emerald: 'green',
  gold: 'yellow',
  orange: 'orange',
  amethyst: 'purple',
};

interface AvatarBadgeProps {
  avatarId: AvatarId;
  sizeClass?: string;
}

export function AvatarBadge({ avatarId, sizeClass = 'w-9 h-9' }: AvatarBadgeProps) {
  const color = AVATAR_TO_COLOR[avatarId] ?? 'blue';
  const meta = BLOCK_META[color];

  return (
    <div
      className={`relative rounded-xl overflow-hidden flex items-center justify-center p-0.5 bg-[#0E1633] border border-white/25 shadow-inner ${sizeClass}`}
      style={{ boxShadow: `0 0 12px ${meta.glow}` }}
    >
      <img
        src={meta.sprite}
        alt=""
        draggable={false}
        className="w-full h-full object-contain pointer-events-none"
      />
    </div>
  );
}
