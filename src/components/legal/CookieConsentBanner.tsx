import React from 'react';
import { Cookie, ShieldCheck, X } from 'lucide-react';
import type { VaultixTranslations } from '../../i18n/types';

export type CookieConsentChoice = 'all' | 'essential';

export const COOKIE_CONSENT_STORAGE_KEY = 'vaultix_cookie_consent_v1';

export function readStoredCookieConsent(): CookieConsentChoice | null {
  try {
    const raw = localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    if (raw === 'all' || raw === 'essential') {
      return raw;
    }
  } catch {
    // ignore storage restriction
  }
  return null;
}

export function persistCookieConsent(choice: CookieConsentChoice): void {
  try {
    localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, choice);
  } catch {
    // ignore storage restriction
  }

  try {
    type AdsByGoogleQueue = unknown[] & { requestNonPersonalizedAds?: number };
    const win = window as Window & {
      adsbygoogle?: AdsByGoogleQueue;
      __vaultixAdConsent?: CookieConsentChoice;
    };
    win.__vaultixAdConsent = choice;
    if (choice === 'essential') {
      const queue: AdsByGoogleQueue = win.adsbygoogle || [];
      queue.requestNonPersonalizedAds = 1;
      win.adsbygoogle = queue;
    } else if (win.adsbygoogle) {
      win.adsbygoogle.requestNonPersonalizedAds = 0;
    }
  } catch {
    // ignore global assignment issues
  }
}

interface CookieConsentBannerProps {
  vt: VaultixTranslations;
  open: boolean;
  currentChoice: CookieConsentChoice | null;
  onSelect: (choice: CookieConsentChoice) => void;
  onOpenPrivacy: () => void;
  onClose?: () => void;
}

export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({
  vt,
  open,
  currentChoice,
  onSelect,
  onOpenPrivacy,
  onClose,
}) => {
  if (!open) return null;

  return (
    <aside
      role="dialog"
      aria-label={vt.consent.title}
      className="fixed bottom-4 inset-x-4 z-50 max-w-4xl mx-auto rounded-2xl border border-slate-200 bg-white/95 backdrop-blur-xl shadow-xl shadow-slate-900/10 p-5 md:p-6 print:hidden"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2 flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Cookie className="w-4 h-4 text-sky-600 shrink-0" />
              <span>{vt.consent.title}</span>
            </div>
            {currentChoice !== null && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer md:hidden"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {vt.consent.description}
          </p>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="text-sky-700 hover:underline font-medium cursor-pointer"
            >
              {vt.consent.privacyLinkLabel}
            </button>
            {currentChoice && (
              <span className="inline-flex items-center gap-1 text-slate-500">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>
                  {currentChoice === 'all'
                    ? vt.consent.statusPersonalized
                    : vt.consent.statusEssential}
                </span>
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onSelect('essential')}
            className="flex-1 sm:flex-none px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:border-slate-400 text-xs font-semibold text-slate-700 whitespace-nowrap cursor-pointer transition-colors"
          >
            {vt.consent.essentialOnly}
          </button>
          <button
            type="button"
            onClick={() => onSelect('all')}
            className="flex-1 sm:flex-none px-4 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-xs font-semibold text-white whitespace-nowrap cursor-pointer transition-colors"
          >
            {vt.consent.acceptAll}
          </button>
          {currentChoice !== null && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="hidden md:inline-flex p-2 text-slate-400 hover:text-slate-700 cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
};
