import { AnimatePresence, motion } from 'framer-motion';
import { Eye, EyeOff, Lock, Mail, Sparkles, User } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { apiClient, type AuthSessionResponse } from '../api/client';
import { soundEngine } from '../audio/soundEngine';
import type { AvatarId } from '../game/types';
import { ASSETS } from '../theme/palette';
import { AVATAR_OPTIONS } from '../game/avatars';
import { FloatingBackgroundBlocks } from './FloatingBackgroundBlocks';
import { HeroLogo } from './HeroLogo';

interface AuthScreenProps {
  onAuthenticated: (session: AuthSessionResponse) => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [avatarId, setAvatarId] = useState<AvatarId>('cyan');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (next: 'login' | 'register') => {
    soundEngine.playClick();
    setMode(next);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim().toLowerCase();
    const trimmedName = name.trim();

    if (mode === 'register') {
      if (trimmedName.length < 2 || trimmedName.length > 40) {
        setError('Please enter your name (2–40 characters).');
        return;
      }
    }
    if (!EMAIL_RE.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'register' && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const session =
        mode === 'login'
          ? await apiClient.login({ email: trimmedEmail, password })
          : await apiClient.register({
              name: trimmedName,
              email: trimmedEmail,
              password,
              avatarId,
            });
      soundEngine.playReward();
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to server.');
    } finally {
      setSubmitting(false);
    }
  };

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

      <div className="relative z-20 w-full max-w-[420px] flex flex-col items-center gap-2.5 sm:gap-4 my-auto">
        <div className="w-full max-w-[205px] min-[390px]:max-w-[238px] sm:max-w-[295px] shrink-0">
          <HeroLogo />
        </div>

        <motion.div
          initial={{ y: 22, opacity: 0, scale: 0.95 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 220, damping: 22 }}
          className="w-full rounded-[22px] sm:rounded-[28px] border-2 border-[#8AB4F8]/55 ring-1 ring-inset ring-white/20 bg-gradient-to-b from-[#233260]/95 to-[#121A36]/95 backdrop-blur-xl p-4 sm:p-6 shadow-[0_24px_60px_rgba(2,5,18,0.82)]"
        >
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#0D142C]/90 border border-white/10 mb-3.5 sm:mb-5">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`py-2 sm:py-2.5 px-2 rounded-xl font-display font-bold text-xs sm:text-sm tracking-wide whitespace-nowrap transition cursor-pointer ${
                mode === 'login'
                  ? 'bg-gradient-to-b from-[#3BB6FF] to-[#126DD4] text-white shadow'
                  : 'text-[#9BB4E8] hover:text-white'
              }`}
            >
              LOGIN
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`py-2 sm:py-2.5 px-2 rounded-xl font-display font-bold text-xs sm:text-sm tracking-wide whitespace-nowrap transition cursor-pointer ${
                mode === 'register'
                  ? 'bg-gradient-to-b from-[#78EB48] to-[#1DA93B] text-white shadow'
                  : 'text-[#9BB4E8] hover:text-white'
              }`}
            >
              CREATE ACCOUNT
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-2.5 sm:space-y-3.5" noValidate>
            <AnimatePresence mode="wait">
              {mode === 'register' && (
                <motion.div
                  key="register-fields"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-2.5 sm:space-y-3 overflow-hidden"
                >
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#9DC1FF] mb-1">
                      Player Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#80F2FC] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Enter your display name"
                        autoComplete="name"
                        className="w-full pl-10 pr-3.5 py-2 sm:py-2.5 rounded-xl bg-[#0D1530] border border-[#6C8CE0]/35 text-base sm:text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#80F2FC]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#9DC1FF] mb-1.5">
                      Choose Block Avatar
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
                          <img src={opt.sprite} alt={opt.label} className="w-full h-full object-contain" />
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#9DC1FF] mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#80F2FC] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="player@example.com"
                  autoComplete="email"
                  className="w-full pl-10 pr-3.5 py-2 sm:py-2.5 rounded-xl bg-[#0D1530] border border-[#6C8CE0]/35 text-base sm:text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#80F2FC]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#9DC1FF] mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#80F2FC] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'Min 6 characters' : 'Enter your password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  className="w-full pl-10 pr-10 py-2 sm:py-2.5 rounded-xl bg-[#0D1530] border border-[#6C8CE0]/35 text-base sm:text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#80F2FC]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#9DC1FF] mb-1">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#80F2FC] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat your password"
                    autoComplete="new-password"
                    className="w-full pl-10 pr-3.5 py-2 sm:py-2.5 rounded-xl bg-[#0D1530] border border-[#6C8CE0]/35 text-base sm:text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#80F2FC]"
                  />
                </div>
              </div>
            )}

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="px-3.5 py-2.5 rounded-xl bg-rose-500/20 border border-rose-400/50 text-xs font-bold text-rose-200"
              >
                {error}
              </motion.div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 sm:py-3.5 px-3 rounded-2xl bg-gradient-to-b from-[#78EB48] to-[#1DA93B] border-2 border-[#FCE278] shadow-[0_8px_22px_rgba(32,191,73,0.42)] font-display font-bold text-[15px] sm:text-lg tracking-wide text-white flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer hover:brightness-105 active:scale-95 disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              <span>
                {submitting
                  ? 'PLEASE WAIT...'
                  : mode === 'login'
                    ? 'LOGIN TO PLAY'
                    : 'CREATE ACCOUNT (+250 COINS)'}
              </span>
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
