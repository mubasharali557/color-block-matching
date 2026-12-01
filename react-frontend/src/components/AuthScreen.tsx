import { Eye, EyeOff, KeyRound, LogIn, Sparkles, User } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { apiClient, type AuthSessionResponse } from '../api/client';
import { soundEngine } from '../audio/soundEngine';
import { AVATAR_OPTIONS } from '../game/avatars';
import type { AvatarId } from '../game/types';
import { ASSETS } from '../theme/palette';
import { FloatingBackgroundBlocks } from './FloatingBackgroundBlocks';
import { HeroLogo } from './HeroLogo';

interface AuthScreenProps {
  onAuthenticated: (session: AuthSessionResponse) => void;
}

const PIN_CODE_RE = /^\d{6}$/;

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [playerName, setPlayerName] = useState('');
  const [code, setCode] = useState('');
  const [avatarId, setAvatarId] = useState<AvatarId>('cyan');
  const [showCode, setShowCode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittingAction, setSubmittingAction] = useState<'login' | 'register' | null>(null);

  const handleAuth = async (action: 'login' | 'register') => {
    setError(null);
    const trimmedName = playerName.trim();
    const cleanedCode = code.trim();

    if (trimmedName.length < 2 || trimmedName.length > 30) {
      setError('Please enter a Player Name (2–30 characters).');
      return;
    }
    if (!/[a-z0-9]/i.test(trimmedName)) {
      setError('Player Name must include letters or numbers.');
      return;
    }
    if (!PIN_CODE_RE.test(cleanedCode)) {
      setError('Please enter a 6-digit code (numbers 0–9).');
      return;
    }

    setSubmittingAction(action);
    try {
      const session =
        action === 'register'
          ? await apiClient.register({
              playerName: trimmedName,
              code: cleanedCode,
              avatarId,
            })
          : await apiClient.login({
              playerName: trimmedName,
              code: cleanedCode,
            });
      soundEngine.playReward();
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to server.');
    } finally {
      setSubmittingAction(null);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void handleAuth('login');
  };

  const busy = submittingAction !== null;

  return (
    <div className="relative w-full h-[100dvh] overflow-y-auto overflow-x-hidden flex flex-col items-center widescreen-grid-backdrop px-3 sm:px-4 pt-3 sm:pt-6 pb-[max(18px,env(safe-area-inset-bottom))]">
      <div className="fixed inset-y-0 left-1/2 -translate-x-1/2 w-full max-w-[680px] pointer-events-none select-none front-stage-mask overflow-hidden">
        <img
          src={ASSETS.bgFrontpage}
          alt=""
          aria-hidden="true"
          className="w-full h-full object-cover object-center opacity-95"
        />
      </div>

      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, transparent 32%, rgba(5, 8, 22, 0.58) 100%)',
        }}
      />

      <div className="fixed inset-0 pointer-events-none">
        <FloatingBackgroundBlocks />
      </div>

      <div className="relative z-20 w-full max-w-[410px] flex flex-col items-center gap-3 sm:gap-4 my-auto">
        <div className="w-full max-w-[215px] min-[390px]:max-w-[250px] sm:max-w-[300px] shrink-0">
          <HeroLogo />
        </div>

        <div className="w-full rounded-[22px] sm:rounded-[28px] border-2 border-[#8AB4F8]/55 ring-1 ring-inset ring-white/20 bg-gradient-to-b from-[#233260]/95 to-[#121A36]/95 sm:backdrop-blur-xl p-4 sm:p-6 shadow-[0_20px_50px_rgba(2,5,18,0.82)] animate-card-enter">
          <div className="text-center mb-3.5 sm:mb-4">
            <h2 className="font-display font-bold text-xl sm:text-2xl text-white tracking-wide">
              QUICK PLAYER ACCESS
            </h2>
            <p className="text-xs font-semibold text-[#9BB4E8] mt-0.5">
              Enter your Player Name and 6-digit code to create or log in
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-3.5" noValidate>
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#9DC1FF] mb-1">
                Player Name (Username)
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#80F2FC] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={playerName}
                  maxLength={30}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Enter your player name"
                  autoComplete="username"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#0D1530] border border-[#6C8CE0]/35 text-base sm:text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#80F2FC]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#9DC1FF]">
                  6-Digit Code
                </label>
                <span className="text-[10px] font-bold text-[#80F2FC] tabular-nums">
                  {code.length}/6
                </span>
              </div>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#80F2FC] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showCode ? 'text' : 'password'}
                  inputMode="numeric"
                  pattern="\d{6}"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="6-digit numeric code"
                  autoComplete="off"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#0D1530] border border-[#6C8CE0]/35 text-base sm:text-sm tracking-[0.22em] text-white placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none focus:border-[#80F2FC]"
                />
                <button
                  type="button"
                  onClick={() => setShowCode((v) => !v)}
                  aria-label={showCode ? 'Hide 6-digit code' : 'Show 6-digit code'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer p-1"
                >
                  {showCode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#9DC1FF] mb-1.5">
                Block Avatar
              </label>
              <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
                {AVATAR_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setAvatarId(opt.id);
                    }}
                    aria-label={`Select ${opt.label} avatar`}
                    className={`aspect-square rounded-xl p-1 sm:p-1.5 bg-[#0D1530] border-2 transition cursor-pointer ${
                      avatarId === opt.id
                        ? 'scale-105 shadow-[0_0_12px_rgba(128,242,252,0.55)]'
                        : 'border-white/10 opacity-70 hover:opacity-100'
                    }`}
                    style={{
                      borderColor: avatarId === opt.id ? opt.ring : undefined,
                    }}
                  >
                    <img
                      src={opt.sprite}
                      alt={opt.label}
                      decoding="async"
                      className="w-full h-full object-contain"
                    />
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div className="px-3.5 py-2.5 rounded-xl bg-rose-500/20 border border-rose-400/50 text-xs font-bold text-rose-200 animate-modal-fade">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  void handleAuth('register');
                }}
                className="w-full py-3 px-3 rounded-2xl bg-gradient-to-b from-[#78EB48] to-[#1DA93B] border-2 border-[#FCE278] shadow-[0_8px_22px_rgba(32,191,73,0.38)] font-display font-bold text-[15px] tracking-wide text-white flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-transform duration-150 hover:brightness-105 active:scale-95 disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>
                  {submittingAction === 'register' ? 'CREATING...' : 'CREATE ACCOUNT'}
                </span>
              </button>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 px-3 rounded-2xl bg-gradient-to-b from-[#3BB6FF] to-[#126DD4] border-2 border-[#9BD9FF] shadow-[0_8px_22px_rgba(30,136,229,0.38)] font-display font-bold text-[15px] tracking-wide text-white flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-transform duration-150 hover:brightness-105 active:scale-95 disabled:opacity-60"
              >
                <LogIn className="w-4 h-4 shrink-0" />
                <span>{submittingAction === 'login' ? 'LOGGING IN...' : 'LOGIN'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
