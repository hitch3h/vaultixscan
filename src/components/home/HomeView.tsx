import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileText,
  Globe,
  Info,
  Link2,
  Lock,
  Mail,
  Search,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import heroShieldArt from '../../assets/images/vaultix_hero_shield_1796371997930.jpg';
import { getSharedLinkStrings } from '../../i18n/sharedLinkLabels';
import type { VaultixTranslations } from '../../i18n/types';
import type { AppRoute, SupportedLanguage } from '../../types/vaultix';

interface HomeViewProps {
  lang: SupportedLanguage;
  vt: VaultixTranslations;
  isRtl: boolean;
  onQuickInspectUrl: (url: string) => void;
  onOpenScanner: () => void;
  onOpenArticle: (articleId?: string | null) => void;
  onNavigate: (route: AppRoute) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  lang,
  vt,
  isRtl,
  onQuickInspectUrl,
  onOpenScanner,
  onOpenArticle,
  onNavigate,
}) => {
  const [quickInput, setQuickInput] = useState('');
  const ls = getSharedLinkStrings(lang);
  const ArrowDir = isRtl ? ArrowLeft : ArrowRight;

  const featuredArticles = useMemo(() => {
    const items = Array.isArray(vt?.articles?.items) ? vt.articles.items : [];
    return items.slice(0, 3);
  }, [vt]);

  const safeSources = useMemo(() => {
    const sources = Array.isArray(vt?.pages?.about?.sourcesList)
      ? vt.pages.about.sourcesList
      : [];
    return sources;
  }, [vt]);

  const illustrativeSamples = [
    { label: ls.exampleLabels.official, value: 'https://telegram.org' },
    { label: ls.exampleLabels.shortened, value: 'https://bit.ly/3example' },
    {
      label: ls.exampleLabels.lookalike,
      value: 'https://paypal-verify-login.example/signin',
    },
    {
      label: ls.exampleLabels.chatMsg,
      value:
        'Urgent notice from support: verify your wallet recovery here https://metamask-recovery-seed.example/claim',
    },
  ];

  const handleQuickScanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = quickInput.trim();
    if (!val) return;
    onQuickInspectUrl(val);
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner matching VAULTIX visual centerpiece */}
      <section className="relative overflow-hidden rounded-2xl border border-[#223149] bg-[#0a1020]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 md:p-8 lg:p-10 flex flex-col justify-center space-y-5 z-10">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#35d5e8]">
                <Link2 className="w-4 h-4 shrink-0" />
                <span>{ls.badgeTitle}</span>
              </div>
              <h1 className="balance-text text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-[#eef4ff] leading-tight">
                {vt.hero.title}
              </h1>
              <p className="text-sm sm:text-base text-[#93a7c7] max-w-2xl leading-relaxed">
                {ls.subtitle}
              </p>
            </div>

            {/* Clean unboxed trust indicators */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#c7d6ee]">
              <span className="inline-flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span>{vt.hero.pillFastScan}</span>
              </span>
              <span className="text-[#394b6b]" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>{vt.hero.pillTrustedData}</span>
              </span>
              <span className="text-[#394b6b]" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#35d5e8]" />
                <span>{vt.hero.pillAlwaysFree}</span>
              </span>
            </div>

            {/* Instant Browser URL & Message Scanner */}
            <form
              onSubmit={handleQuickScanSubmit}
              className="flex flex-col sm:flex-row gap-2.5 max-w-2xl pt-1"
            >
              <input
                type="text"
                dir="ltr"
                value={quickInput}
                onChange={(e) => setQuickInput(e.target.value)}
                placeholder={ls.inputPlaceholder}
                className="flex-1 h-11 rounded-lg border border-[#223149] bg-[#060913]/90 px-4 text-xs sm:text-sm font-mono text-[#eef4ff] placeholder:text-[#6f84a6] focus:border-[#35d5e8] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!quickInput.trim()}
                className="h-11 px-5 rounded-lg bg-[#35d5e8] text-[#060913] text-sm font-semibold hover:bg-[#5ce0f0] disabled:opacity-50 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Search className="w-4 h-4" />
                <span>{ls.checkButton}</span>
              </button>
            </form>

            {/* Quick Sample Links */}
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#93a7c7]">
              <span>{ls.examplesLabel}</span>
              {illustrativeSamples.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => onQuickInspectUrl(ex.value)}
                  className="px-2.5 py-1 rounded border border-[#223149] bg-[#060913]/80 hover:border-[#35d5e8]/60 hover:text-[#eef4ff] text-[11px] cursor-pointer transition-colors"
                >
                  {ex.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenScanner}
                className="px-4 py-2 rounded-lg border border-[#35d5e8]/40 bg-[#35d5e8]/10 text-[#35d5e8] text-xs font-semibold hover:bg-[#35d5e8]/20 inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>{vt.home.secCards.urlScannerTitle}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenArticle(null)}
                className="px-4 py-2 rounded-lg border border-[#223149] bg-[#0d1526] text-[#eef4ff] text-xs font-medium hover:border-[#35d5e8]/50 inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#35d5e8]" />
                <span>{vt.articles.pageTitle}</span>
              </button>
            </div>
          </div>

          {/* Right/End Visual Panel */}
          <div className="lg:col-span-5 relative min-h-[220px] lg:min-h-[340px] overflow-hidden bg-[#060913]">
            <img
              src={heroShieldArt}
              alt="VAULTIX Security Shield"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center opacity-95"
            />
            <div
              className={`absolute inset-0 pointer-events-none ${
                isRtl
                  ? 'bg-gradient-to-l from-[#0a1020] via-transparent to-transparent'
                  : 'bg-gradient-to-r from-[#0a1020] via-transparent to-transparent'
              }`}
            />
            <div className="absolute bottom-4 inset-x-5 flex items-center justify-between text-xs text-[#93a7c7] pointer-events-none">
              <span className="font-mono tracking-wide text-[#35d5e8]" dir="ltr">
                {vt.meta.slogan}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Browser-Based Security Engine & Privacy Guarantees */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 vaultix-glass rounded-2xl border border-[#35d5e8]/30 p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#35d5e8]/10 border border-[#35d5e8]/30 flex items-center justify-center text-[#35d5e8] shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#35d5e8]">{ls.title}</h2>
                <p className="text-xs text-[#93a7c7] mt-0.5">{ls.supportedAppsHint}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {[
              { title: 'OpenPhish & Phishing.Database', desc: ls.reasonTitles.OPENPHISH_LISTED },
              { title: 'ScamSniffer & MetaMask Phishing Detect', desc: ls.reasonTitles.SCAMSNIFFER_LISTED },
              { title: 'GoPlus Web3 dApp Security', desc: ls.reasonTitles.GOPLUS_PHISHING_SITE },
              { title: 'Cloudflare / Google DoH + IANA RDAP', desc: ls.reasonTitles.NEWLY_REGISTERED_DOMAIN },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-[#223149] bg-[#0a1020]/90 p-3.5 space-y-1"
              >
                <div className="font-semibold text-[#eef4ff] flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#35d5e8] shrink-0" />
                  <span>{item.title}</span>
                </div>
                <p className="text-[#93a7c7] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={onOpenScanner}
              className="px-4 py-2.5 rounded-lg bg-[#35d5e8] text-[#060913] text-xs font-bold hover:bg-[#5ce0f0] inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <span>{vt.home.openTool}</span>
              <ArrowDir className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 vaultix-glass rounded-2xl p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 text-sm font-bold text-[#eef4ff]">
              <Lock className="w-4 h-4 text-[#35d5e8] shrink-0" />
              <span>{vt.security.safetyBannerTitle}</span>
            </div>
            <p className="text-xs sm:text-sm text-[#c7d6ee] leading-relaxed">
              {vt.security.safetyBannerBody}
            </p>
            <div className="rounded-xl border border-[#223149] bg-[#060913]/80 p-3.5 space-y-1.5 text-xs">
              <div className="font-semibold text-[#eef4ff]">{ls.privacyNoticeTitle}</div>
              <p className="text-[#93a7c7] leading-relaxed">{ls.privacyNoticeBody}</p>
            </div>
          </div>

          {safeSources.length > 0 && (
            <div className="text-xs text-[#93a7c7] pt-2 border-t border-[#223149]/80">
              <div className="font-semibold text-[#eef4ff] mb-1.5">{vt.pages.about.sourcesTitle}</div>
              <div className="line-clamp-2">{safeSources[0]}</div>
            </div>
          )}
        </div>
      </section>

      {/* Featured Security Guides */}
      {featuredArticles.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#eef4ff] flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#35d5e8]" />
                <span>{vt.articles.pageTitle}</span>
              </h2>
              <p className="text-xs text-[#93a7c7] mt-0.5">{vt.articles.pageSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => onOpenArticle(null)}
              className="text-xs font-semibold text-[#35d5e8] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>{vt.articles.pageTitle}</span>
              <ArrowDir className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {featuredArticles.map((article) => (
              <article
                key={article.id}
                onClick={() => onOpenArticle(article.id)}
                className="vaultix-glass vaultix-glass-hover rounded-2xl p-5 flex flex-col justify-between space-y-3 cursor-pointer"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs text-[#93a7c7]">
                    <span className="text-[#35d5e8]">{article.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {article.readMinutes} {vt.articles.readTimeSuffix}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-[#eef4ff] leading-snug">{article.title}</h3>
                  <p className="text-xs text-[#93a7c7] leading-relaxed line-clamp-3">
                    {article.excerpt}
                  </p>
                </div>
                <div className="text-xs font-semibold text-[#35d5e8] pt-2 border-t border-[#223149]/60 inline-flex items-center gap-1.5">
                  <span>{vt.articles.readArticle}</span>
                  <ArrowDir className="w-3.5 h-3.5" />
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Quick Info & Compliance Links */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { route: 'about' as AppRoute, label: vt.footer.about, icon: Info },
          { route: 'privacy' as AppRoute, label: vt.footer.privacy, icon: Lock },
          { route: 'terms' as AppRoute, label: vt.footer.terms, icon: FileText },
          { route: 'contact' as AppRoute, label: vt.footer.contact, icon: Mail },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => onNavigate(item.route)}
              className="vaultix-glass vaultix-glass-hover rounded-xl p-4 flex items-center justify-between gap-2 text-xs font-semibold text-[#eef4ff] cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Icon className="w-4 h-4 text-[#35d5e8] shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              <ArrowDir className="w-3.5 h-3.5 text-[#93a7c7] shrink-0" />
            </button>
          );
        })}
      </section>
    </div>
  );
};
