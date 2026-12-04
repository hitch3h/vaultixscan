import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { getPwaStrings } from '../../i18n/pwaStrings';
import type { SupportedLanguage } from '../../types/inspector';

export const PWAInstallButton: React.FC<{ lang: SupportedLanguage }> = ({ lang }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const ps = getPwaStrings(lang);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="h-9 px-3 rounded-lg border border-[#35d5e8]/40 bg-[#0a1020] text-xs font-semibold text-[#35d5e8] hover:bg-[#35d5e8]/10 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden sm:inline">{ps.installApp}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="h-9 px-3 rounded-lg border border-[#35d5e8]/40 bg-[#0a1020] text-xs font-semibold text-[#35d5e8] hover:bg-[#35d5e8]/10 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">{ps.installIos}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl border border-[#223149] bg-[#0a1020] p-6 shadow-2xl space-y-4">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-base font-bold text-[#eef4ff]">{ps.iosTitle}</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 text-[#93a7c7] hover:text-[#eef4ff] cursor-pointer"
                  aria-label={ps.close}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2 text-xs sm:text-sm text-[#c7d6ee] leading-relaxed">
                <p>{ps.iosStep1}</p>
                <p>{ps.iosStep2}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2.5 rounded-lg bg-[#35d5e8] text-[#060913] text-xs font-semibold hover:bg-[#5ce0f0] cursor-pointer transition-colors"
              >
                {ps.close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
