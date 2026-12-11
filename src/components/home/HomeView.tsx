import React, { useEffect, useMemo, useState } from 'react';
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
  Wallet,
  Zap,
} from 'lucide-react';
import heroShieldArt from '../../assets/images/vaultix_hero_shield_1796371997930.jpg';
import { getSharedLinkStrings } from '../../i18n/sharedLinkLabels';
import { getTrustSignalsStrings } from '../../i18n/trustSignalsLabels';
import { getWalletCheckerStrings } from '../../i18n/walletCheckerLabels';
import { prefetchLinkSecurityFeeds } from '../../services/clientLinkScanner';
import type { VaultixTranslations } from '../../i18n/types';
import type { AppRoute, SupportedLanguage } from '../../types/vaultix';

interface HomeViewProps {
  lang: SupportedLanguage;
  vt: VaultixTranslations;
  isRtl: boolean;
  onQuickInspectUrl: (url: string) => void;
  onOpenScanner: () => void;
  onOpenWalletChecker: () => void;
  onOpenArticle: (articleId?: string | null) => void;
  onNavigate: (route: AppRoute) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  lang,
  vt,
  isRtl,
  onQuickInspectUrl,
  onOpenScanner,
  onOpenWalletChecker,
  onOpenArticle,
  onNavigate,
}) => {
  const [quickInput, setQuickInput] = useState('');
  const ls = getSharedLinkStrings(lang);
  const ws = getWalletCheckerStrings(lang);
  const ts = getTrustSignalsStrings(lang);
  const ArrowDir = isRtl ? ArrowLeft : ArrowRight;

  useEffect(() => {
    const timer = setTimeout(() => {
      prefetchLinkSecurityFeeds();
    }, 450);
    return () => clearTimeout(timer);
  }, []);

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
      {/* Hero Banner in Balanced Slate-Pearl / Obsidian-Slate Surface */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-300 dark:border-slate-700 vaultix-hero-surface shadow-md">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 md:p-8 lg:p-10 flex flex-col justify-center space-y-5 z-10">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-sky-700 dark:text-sky-400">
                <Link2 className="w-4 h-4 shrink-0" />
                <span>{ls.badgeTitle}</span>
              </div>
              <h1 className="balance-text text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-slate-900 dark:text-slate-50 leading-tight">
                {vt.hero.title}
              </h1>
              <div
                role="note"
                className="rounded-xl border border-emerald-300 dark:border-emerald-700/60 bg-emerald-50/95 dark:bg-emerald-950/50 px-4 py-3 text-emerald-950 dark:text-emerald-100 shadow-xs flex items-start gap-3 max-w-2xl"
              >
                <span className="inline-flex items-center gap-1 shrink-0 mt-0.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true">
                  <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-sm leading-none">✅</span>
                </span>
                <p className="text-xs sm:text-sm font-semibold leading-relaxed text-emerald-900 dark:text-emerald-200">
                  {ts.heroTrustBanner}
                </p>
              </div>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                {ls.subtitle}
              </p>
            </div>

            {/* Clean unboxed trust indicators */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>{vt.hero.pillFastScan}</span>
              </span>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{vt.hero.pillTrustedData}</span>
              </span>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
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
                className="flex-1 h-11 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-4 text-xs sm:text-sm font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-sky-600 dark:focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-600/15"
              />
              <button
                type="submit"
                disabled={!quickInput.trim()}
                className="h-11 px-5 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-50 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Search className="w-4 h-4" />
                <span>{ls.checkButton}</span>
              </button>
            </form>

            {/* Quick Sample Links */}
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{ls.examplesLabel}</span>
              {illustrativeSamples.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => onQuickInspectUrl(ex.value)}
                  className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:border-sky-300 dark:hover:border-sky-500 hover:bg-sky-50 dark:hover:bg-sky-950/60 hover:text-sky-800 dark:hover:text-sky-300 text-slate-700 dark:text-slate-200 text-[11px] cursor-pointer transition-colors"
                >
                  {ex.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onOpenScanner}
                className="px-4 py-2 rounded-lg border border-sky-200 dark:border-sky-700/60 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 text-xs font-semibold hover:bg-sky-100 dark:hover:bg-sky-900/60 inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>{ls.navTitle}</span>
              </button>
              <button
                type="button"
                onClick={onOpenWalletChecker}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold hover:border-sky-300 dark:hover:border-sky-500 hover:text-sky-700 dark:hover:text-sky-300 inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Wallet className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                <span>{ws.navTitle}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenArticle(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium hover:border-slate-300 dark:hover:border-slate-600 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                <span>{vt.articles.pageTitle}</span>
              </button>
            </div>
          </div>

          {/* Right/End Framed Visual Panel */}
          <div className="lg:col-span-5 p-4 lg:p-5 flex items-stretch bg-[#e8eef7] dark:bg-[#091221] border-t lg:border-t-0 lg:border-s border-slate-300 dark:border-slate-800">
            <div className="relative w-full min-h-[220px] lg:min-h-[320px] rounded-xl overflow-hidden bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xs">
              <img
                src={heroShieldArt}
                alt={`${vt.meta.brandName} — ${vt.hero.title}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 vaultix-hero-overlay pointer-events-none" />
              <div className="absolute bottom-4 inset-x-4 flex items-center justify-between text-xs pointer-events-none">
                <span className="font-semibold tracking-wide text-white drop-shadow-xs">
                  {vt.meta.slogan}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Browser-Based Security Engine & Privacy Guarantees */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 vaultix-glass rounded-2xl p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/70 border border-sky-200 dark:border-sky-800 flex items-center justify-center text-sky-700 dark:text-sky-400 shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{ls.title}</h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{ls.supportedAppsHint}</p>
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
                className="rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-[#edf2f8] dark:bg-slate-800/70 p-3.5 space-y-1"
              >
                <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                  <span>{item.title}</span>
                </div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="pt-1 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenScanner}
              className="px-4 py-2.5 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <span>{vt.home.openTool}</span>
              <ArrowDir className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onOpenWalletChecker}
              className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold hover:border-sky-300 dark:hover:border-sky-500 hover:text-sky-700 dark:hover:text-sky-300 inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Wallet className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span>{ws.navTitle}</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 vaultix-glass rounded-2xl p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 text-sm font-bold text-slate-900 dark:text-slate-100">
              <Lock className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
              <span>{vt.security.safetyBannerTitle}</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {vt.security.safetyBannerBody}
            </p>
            <div className="rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-[#edf2f8] dark:bg-slate-800/70 p-3.5 space-y-1.5 text-xs">
              <div className="font-semibold text-slate-900 dark:text-slate-100">{ls.privacyNoticeTitle}</div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{ls.privacyNoticeBody}</p>
            </div>
          </div>

          {safeSources.length > 0 && (
            <div className="text-xs text-slate-600 dark:text-slate-300 pt-3 border-t border-slate-200 dark:border-slate-700/80">
              <div className="font-semibold text-slate-900 dark:text-slate-100 mb-1">{vt.pages.about.sourcesTitle}</div>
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
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                <span>{vt.articles.pageTitle}</span>
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{vt.articles.pageSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => onOpenArticle(null)}
              className="text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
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
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-sky-700 dark:text-sky-400">{article.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {article.readMinutes} {vt.articles.readTimeSuffix}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">{article.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                    {article.excerpt}
                  </p>
                </div>
                <div className="text-xs font-semibold text-sky-700 dark:text-sky-400 pt-2 border-t border-slate-100 dark:border-slate-800 inline-flex items-center gap-1.5">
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
              className="vaultix-glass vaultix-glass-hover rounded-xl p-4 flex items-center justify-between gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100 cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Icon className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              <ArrowDir className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
            </button>
          );
        })}
      </section>
    </div>
  );
};
