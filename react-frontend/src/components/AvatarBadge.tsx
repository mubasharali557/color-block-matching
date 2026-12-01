import { getAvatarMeta } from '../game/avatars';
import type { AvatarId } from '../game/types';
import { BLOCK_META } from '../theme/palette';

interface AvatarBadgeProps {
  avatarId: AvatarId;
  sizeClass?: string;
}

export function AvatarBadge({ avatarId, sizeClass = 'w-9 h-9' }: AvatarBadgeProps) {
  const avatar = getAvatarMeta(avatarId);
  const meta = BLOCK_META[avatar.color];

  return (
    <div
      className={`relative rounded-xl overflow-hidden flex items-center justify-center p-0.5 bg-[#0E1633] border border-white/25 shadow-inner ${sizeClass}`}
      style={{ boxShadow: `0 0 12px ${meta.glow}` }}
    >
      <img
        src={avatar.sprite}
        alt=""
        draggable={false}
        decoding="async"
        className="w-full h-full object-contain pointer-events-none"
      />
    </div>
  );
}
