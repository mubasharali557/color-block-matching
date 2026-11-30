import { AnimatePresence, motion } from 'framer-motion';
import { Award, Check, Coins, Edit3, LogOut, Trophy, Wrench, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { soundEngine } from '../audio/soundEngine';
import type {
  AvatarId,
  PlayerProgress,
  UserAccount,
  WalletTransaction,
} from '../game/types';
import { AVATAR_OPTIONS } from '../game/avatars';
import { AvatarBadge } from './AvatarBadge';

const ACHIEVEMENT_META: Record<string, { title: string; desc: string; reward: number }> = {
  first_drop: { title: 'First Block', desc: 'Score your first points', reward: 50 },
  line_breaker: { title: 'Line Breaker', desc: 'Clear your first full line', reward: 75 },
  high_500: { title: 'Rising Star', desc: 'Reach a High Score of 500+', reward: 100 },
  high_2000: { title: 'Burst Master', desc: 'Reach a High Score of 2,000+', reward: 250 },
  level_3: { title: 'Speed Runner', desc: 'Reach Level 3', reward: 150 },
  collector: { title: 'Custom Gear', desc: 'Unlock a theme, nut, or bolt', reward: 120 },
};

interface ProfileModalProps {
  open: boolean;
  user: UserAccount;
  progress: PlayerProgress;
  transactions: WalletTransaction[];
  onClose: () => void;
  onSaveProfile: (patch: { name: string; username: string; avatarId: AvatarId }) => Promise<void>;
  onLogout: () => Promise<void>;
  onOpenWallet: () => void;
}

export function ProfileModal({
  open,
  user,
  progress,
  transactions,
  onClose,
  onSaveProfile,
  onLogout,
  onOpenWallet,
}: ProfileModalProps) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [username, setUsername] = useState(user.username);
  const [avatarId, setAvatarId] = useState<AvatarId>(user.avatarId);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const unlockedSet = new Set(progress.achievements.map((a) => a.id));

  const startEdit = () => {
    soundEngine.playClick();
    setName(user.name);
    setUsername(user.username);
    setAvatarId(user.avatarId);
    setError(null);
    setEditing(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Display name must be at least 2 characters.');
      return;
    }
    if (!/^[a-z0-9_]{3,20}$/.test(username.trim().toLowerCase())) {
      setError('Username must be 3–20 lowercase letters, numbers, or underscores.');
      return;
    }

    setSaving(true);
    try {
      await onSaveProfile({
        name: name.trim(),
        username: username.trim().toLowerCase(),
        avatarId,
      });
      soundEngine.playReward();
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#040714]/75 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.88, y: 18, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.92, y: 14, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 270, damping: 23 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[430px] max-h-[90dvh] flex flex-col rounded-[22px] sm:rounded-[28px] border-2 border-[#8AB4F8]/55 ring-1 ring-inset ring-white/15 bg-gradient-to-b from-[#263563] to-[#131B38] shadow-[0_26px_64px_rgba(0,0,0,0.8)] overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 border-b border-white/10 bg-[#1B274C]/70">
              <h2 className="font-display font-bold text-xl sm:text-2xl text-white text-outline-dark">
                Player Profile
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenWallet();
                  }}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0E1630]/85 border border-[#FBCF38]/55 text-[#FBCF38] text-xs font-extrabold cursor-pointer hover:brightness-110"
                >
                  <Coins className="w-3.5 h-3.5" />
                  <span>{progress.coins.toLocaleString()}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close profile"
                  className="w-9 h-9 rounded-xl slate-btn-bevel flex items-center justify-center text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-3.5 sm:p-5 overflow-y-auto custom-scroll space-y-3.5 sm:space-y-4">
              {/* Identity Card */}
              <div className="rounded-2xl bg-[#111936]/85 border border-white/10 p-3.5 sm:p-4">
                {!editing ? (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <AvatarBadge avatarId={user.avatarId} sizeClass="w-14 h-14 shrink-0" />
                      <div className="min-w-0">
                        <div className="font-display font-bold text-xl text-white truncate">
                          {user.name}
                        </div>
                        <div className="text-xs font-extrabold text-[#80F2FC] truncate">
                          @{user.username} • LVL {progress.level}
                        </div>
                        <div className="text-[11px] text-[#9BB4E8] truncate mt-0.5">
                          {user.email}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={startEdit}
                      className="px-3 py-2 rounded-xl slate-btn-bevel text-xs font-bold text-white flex items-center gap-1.5 shrink-0 cursor-pointer hover:brightness-110"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSave} className="space-y-3">
                    <div className="grid grid-cols-6 gap-2">
                      {AVATAR_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setAvatarId(opt.id)}
                          className={`aspect-square rounded-xl p-1.5 bg-[#0D1530] border-2 cursor-pointer ${
                            avatarId === opt.id ? 'scale-105' : 'border-white/10 opacity-65'
                          }`}
                          style={{ borderColor: avatarId === opt.id ? opt.ring : undefined }}
                        >
                          <img src={opt.sprite} alt="" className="w-full h-full object-contain" />
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Display name"
                      className="w-full px-3 py-2 rounded-xl bg-[#0D1530] border border-[#6C8CE0]/40 text-base sm:text-sm text-white"
                    />
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="username"
                      className="w-full px-3 py-2 rounded-xl bg-[#0D1530] border border-[#6C8CE0]/40 text-base sm:text-sm text-white"
                    />
                    {error && (
                      <div className="text-xs font-bold text-rose-300">{error}</div>
                    )}
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={saving}
                        className="flex-1 py-2 rounded-xl bg-[#20BF49] text-white font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Check className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Changes'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditing(false)}
                        className="px-3 py-2 rounded-xl bg-slate-700 text-white font-bold text-xs cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Account Stats */}
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-2xl bg-[#162145] border border-white/10 p-2.5">
                  <div className="text-[10px] font-extrabold uppercase text-[#9BB4E8]">High Score</div>
                  <div className="font-display font-bold text-lg text-[#FBCF38]">
                    {progress.highScore.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#162145] border border-white/10 p-2.5">
                  <div className="text-[10px] font-extrabold uppercase text-[#9BB4E8]">Lines</div>
                  <div className="font-display font-bold text-lg text-[#80F2FC]">
                    {progress.linesClearedTotal}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#162145] border border-white/10 p-2.5">
                  <div className="text-[10px] font-extrabold uppercase text-[#9BB4E8]">Games</div>
                  <div className="font-display font-bold text-lg text-white">
                    {progress.gamesPlayed}
                  </div>
                </div>
              </div>

              {/* Equipped Gear */}
              <div className="rounded-2xl bg-[#152042] border border-white/10 p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#90A8E0]">
                  <Wrench className="w-3.5 h-3.5 text-[#80F2FC]" /> Equipped Hardware & Theme
                </div>
                <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-2 text-center text-[11px] font-bold">
                  <div className="px-2 py-1.5 rounded-xl bg-[#0D1530] border border-white/10 text-white capitalize truncate">
                    Theme: {progress.boardTheme}
                  </div>
                  <div className="px-2 py-1.5 rounded-xl bg-[#0D1530] border border-white/10 text-[#FBCF38] capitalize truncate">
                    Nut: {progress.equippedNut.replace('_', ' ')}
                  </div>
                  <div className="px-2 py-1.5 rounded-xl bg-[#0D1530] border border-white/10 text-[#80F2FC] capitalize truncate">
                    Bolt: {progress.equippedBolt.replace('_', ' ')}
                  </div>
                </div>
              </div>

              {/* Achievements */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#90A8E0]">
                  <Trophy className="w-3.5 h-3.5 text-[#FBCF38]" /> Achievements ({unlockedSet.size}/
                  {Object.keys(ACHIEVEMENT_META).length})
                </div>
                <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2">
                  {Object.entries(ACHIEVEMENT_META).map(([id, meta]) => {
                    const unlocked = unlockedSet.has(id);
                    return (
                      <div
                        key={id}
                        className={`rounded-xl p-2.5 border ${
                          unlocked
                            ? 'bg-[#1A3948]/85 border-[#20BF49]/60'
                            : 'bg-[#101833]/70 border-white/10 opacity-60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-xs text-white flex items-center gap-1">
                            <Award className={`w-3.5 h-3.5 ${unlocked ? 'text-[#FBCF38]' : 'text-slate-400'}`} />
                            {meta.title}
                          </span>
                          <span className="text-[10px] font-extrabold text-[#FBCF38]">
                            +{meta.reward}
                          </span>
                        </div>
                        <div className="text-[10px] text-[#9BB4E8] mt-0.5">{meta.desc}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Recent Wallet Activity */}
              {transactions.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#90A8E0]">
                    Recent Wallet Activity
                  </div>
                  <div className="rounded-xl bg-[#0D1530]/90 border border-white/10 divide-y divide-white/5">
                    {transactions.slice(0, 5).map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between px-3 py-2 text-xs">
                        <span className="text-slate-200 font-semibold truncate pr-2">{tx.reason}</span>
                        <span
                          className={`font-extrabold tabular-nums shrink-0 ${
                            tx.amount >= 0 ? 'text-[#6FF290]' : 'text-rose-300'
                          }`}
                        >
                          {tx.amount >= 0 ? `+${tx.amount}` : tx.amount}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Logout */}
              <button
                type="button"
                onClick={onLogout}
                className="w-full py-3 rounded-2xl bg-rose-600/80 border border-rose-300/40 font-display font-bold text-base text-white flex items-center justify-center gap-2 cursor-pointer hover:bg-rose-600 active:scale-95"
              >
                <LogOut className="w-4 h-4" /> LOGOUT
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
