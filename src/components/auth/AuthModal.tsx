import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import { AlertTriangle, Lock, Mail, ShieldCheck, X } from 'lucide-react';
import { auth, googleAuthProvider } from '../../lib/firebase';
import type { SubscriptionUiTranslations } from '../../i18n/subscriptionTranslations';

interface Props {
  isOpen: boolean;
  initialMode?: 'signin' | 'register';
  st: SubscriptionUiTranslations;
  unknownError?: string;
  onClose: () => void;
  onAuthenticated?: () => void;
}

export const AuthModal: React.FC<Props> = ({
  isOpen,
  initialMode = 'signin',
  st,
  unknownError,
  onClose,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<'signin' | 'register'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    setMode(initialMode);
    setError(null);
  }, [initialMode, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setLoading(true);
    setError(null);
    try {
      if (mode === 'register') {
        await createUserWithEmailAndPassword(auth, email.trim(), password);
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
      onAuthenticated?.();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : unknownError || st.auth.modalSubtitle);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
      onAuthenticated?.();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : unknownError || st.auth.modalSubtitle);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
      <div className="w-full max-w-md rounded-lg border border-[#223149] bg-[#101827] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#223149] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#35d5e8] shrink-0" />
            <h2 className="text-base font-semibold text-[#edf3ff]">
              {mode === 'register' ? st.auth.modalTitleRegister : st.auth.modalTitleSignIn}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#91a2bd] hover:text-[#edf3ff] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <p className="text-xs text-[#91a2bd] leading-relaxed">{st.auth.modalSubtitle}</p>

          {error && (
            <div className="rounded-md border border-[#ff6f7d]/50 bg-[#ff6f7d]/10 p-3 flex items-start gap-2.5 text-xs text-[#ff6f7d]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="break-words">{error}</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleGoogle()}
            disabled={loading}
            className="w-full h-10 px-4 rounded-md border border-[#223149] bg-[#080d18] text-sm font-medium text-[#edf3ff] hover:border-[#35d5e8]/60 hover:bg-[#131f31] disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{st.auth.continueWithGoogle}</span>
          </button>

          <div className="flex items-center gap-3 text-xs text-[#5c6f8d]">
            <span className="flex-1 h-px bg-[#223149]" />
            <span>{st.auth.orDivider}</span>
            <span className="flex-1 h-px bg-[#223149]" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#91a2bd]">
                {st.auth.emailLabel}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#5c6f8d] absolute top-3 start-3 pointer-events-none" />
                <input
                  type="email"
                  dir="ltr"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-10 rounded-md border border-[#223149] bg-[#080d18] ps-9 pe-3 text-sm text-[#edf3ff] placeholder:text-[#5c6f8d] focus:border-[#35d5e8] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#91a2bd]">
                {st.auth.passwordLabel}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#5c6f8d] absolute top-3 start-3 pointer-events-none" />
                <input
                  type="password"
                  dir="ltr"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-10 rounded-md border border-[#223149] bg-[#080d18] ps-9 pe-3 text-sm text-[#edf3ff] placeholder:text-[#5c6f8d] focus:border-[#35d5e8] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 px-4 rounded-md bg-[#35d5e8] text-[#080d18] text-sm font-semibold hover:bg-[#5ce0f0] disabled:opacity-50 cursor-pointer"
            >
              {mode === 'register' ? st.auth.submitRegister : st.auth.submitSignIn}
            </button>
          </form>

          <div className="pt-1 flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'signin' ? 'register' : 'signin');
                setError(null);
              }}
              className="text-[#35d5e8] hover:underline cursor-pointer"
            >
              {mode === 'signin' ? st.auth.switchToRegister : st.auth.switchToSignIn}
            </button>
          </div>

          <div className="pt-3 border-t border-[#223149] text-[11px] text-[#91a2bd] leading-relaxed">
            {st.auth.securityGuarantee}
          </div>
        </div>
      </div>
    </div>
  );
};
