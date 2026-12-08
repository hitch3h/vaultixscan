import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Home,
  Info,
  Languages,
  Link2,
  Mail,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  Wallet,
  X,
} from 'lucide-react';
import { HomeView } from './components/home/HomeView';
import { DappCheckView } from './components/inspector/DappCheckView';
import { WalletCheckerView } from './components/wallet/WalletCheckerView';
import {
  CookieConsentBanner,
  persistCookieConsent,
  readStoredCookieConsent,
  type CookieConsentChoice,
} from './components/legal/CookieConsentBanner';
import {
  AboutView,
  ArticlesView,
  ContactView,
  LegalPageView,
} from './components/pages/InfoPagesView';
import { PWAInstallButton } from './components/pwa/PWAInstallButton';
import { LANGUAGE_OPTIONS, TRANSLATIONS, getLanguageMeta } from './i18n';
import { getSharedLinkStrings } from './i18n/sharedLinkLabels';
import { getTrustSignalsStrings } from './i18n/trustSignalsLabels';
import { getWalletCheckerStrings } from './i18n/walletCheckerLabels';
import type { AppRoute, SupportedLanguage } from './types/vaultix';

const LANG_STORAGE_KEY = 'chainguard_inspector_lang';
const THEME_STORAGE_KEY = 'vaultix_theme_v1';

type ThemeMode = 'light' | 'dark';

function readInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
  } catch {
    // ignore storage access issues
  }
  return 'light';
}

function readInitialLanguage(): SupportedLanguage {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY) as SupportedLanguage | null;
    if (saved && LANGUAGE_OPTIONS.some((l) => l.code === saved)) {
      return saved;
    }
  } catch {
    // ignore storage access issues
  }
  return 'en';
}

const ROUTE_PATHS: Record<AppRoute, string> = {
  home: '/',
  security: '/security',
  wallet: '/wallet',
  articles: '/articles',
  about: '/about',
  privacy: '/privacy',
  terms: '/terms',
  contact: '/contact',
};

function resolveRouteFromLocation(): AppRoute {
  try {
    const params = new URLSearchParams(window.location.search);
    const pageParam = params.get('page');
    const cleanPath = window.location.pathname.replace(/\/+$/, '').toLowerCase() || '/';
    const candidate = pageParam ? `/${pageParam.toLowerCase()}` : cleanPath;

    switch (candidate) {
      case '/security':
      case '/scanner':
      case '/dapp':
        return 'security';
      case '/wallet':
      case '/wallet-checker':
        return 'wallet';
      case '/articles':
        return 'articles';
      case '/about':
        return 'about';
      case '/privacy':
        return 'privacy';
      case '/terms':
        return 'terms';
      case '/contact':
        return 'contact';
      default:
        return 'home';
    }
  } catch {
    return 'home';
  }
}

function VaultixLogoMark({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const [imgFailed, setImgFailed] = useState(false);
  const dim = size === 'sm' ? 'w-8 h-8 rounded-lg' : 'w-9 h-9 rounded-lg';

  if (imgFailed) {
    return (
      <div
        className={`${dim} shrink-0 border border-sky-200 bg-sky-50 flex items-center justify-center text-sky-700`}
      >
        <ShieldCheck className={size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'} />
      </div>
    );
  }

  return (
    <img
      src="/assets/vaultix-logo.png"
      alt="VAULTIX"
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={`${dim} shrink-0 object-cover border border-slate-600/80 bg-slate-900`}
    />
  );
}

export default function App() {
  const [lang, setLang] = useState<SupportedLanguage>(readInitialLanguage);
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);
  const [route, setRoute] = useState<AppRoute>(resolveRouteFromLocation);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cookieConsent, setCookieConsent] = useState<CookieConsentChoice | null>(
    readStoredCookieConsent
  );
  const [cookieBannerOpen, setCookieBannerOpen] = useState<boolean>(
    () => readStoredCookieConsent() === null
  );
  const [sharedUrl, setSharedUrl] = useState<string>('');
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);

  const vt = TRANSLATIONS[lang] || TRANSLATIONS.en;
  const ls = getSharedLinkStrings(lang);
  const ws = getWalletCheckerStrings(lang);
  const ts = getTrustSignalsStrings(lang);
  const langMeta = getLanguageMeta(lang);
  const isRtl = langMeta.dir === 'rtl';

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = langMeta.dir;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang, langMeta.dir]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const routeTitles: Record<AppRoute, string> = {
      home: `${vt.meta.brandName} — ${vt.hero.title}`,
      security: `${ls.title} — ${vt.meta.brandName}`,
      wallet: `${ws.title} — ${vt.meta.brandName}`,
      articles: `${vt.articles.pageTitle} — ${vt.meta.brandName}`,
      about: `${vt.pages.about.title} — ${vt.meta.brandName}`,
      privacy: `${vt.pages.privacy.title} — ${vt.meta.brandName}`,
      terms: `${vt.pages.terms.title} — ${vt.meta.brandName}`,
      contact: `${vt.pages.contact.title} — ${vt.meta.brandName}`,
    };
    const routeDescriptions: Record<AppRoute, string> = {
      home: ls.subtitle,
      security: ls.subtitle,
      wallet: ws.subtitle,
      articles: vt.articles.pageSubtitle,
      about: vt.pages.about.subtitle,
      privacy: vt.pages.privacy.subtitle,
      terms: vt.pages.terms.subtitle,
      contact: vt.pages.contact.subtitle,
    };

    document.title = routeTitles[route] || `${vt.meta.brandName} — ${vt.hero.title}`;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) {
      descMeta.setAttribute('content', routeDescriptions[route] || ls.subtitle);
    }
  }, [lang, route, vt, ls.title, ls.subtitle, ws.title, ws.subtitle]);

  useEffect(() => {
    if (cookieConsent) {
      persistCookieConsent(cookieConsent);
    }
  }, [cookieConsent]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(resolveRouteFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleLanguageChange = (nextLang: SupportedLanguage) => {
    setLang(nextLang);
  };

  const handleCookieConsentSelect = (choice: CookieConsentChoice) => {
    setCookieConsent(choice);
    persistCookieConsent(choice);
    setCookieBannerOpen(false);
  };

  const navigateRoute = (next: AppRoute) => {
    setRoute(next);
    setMobileMenuOpen(false);
    const nextPath = ROUTE_PATHS[next];
    if (nextPath && window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openUrlScannerFor = (url: string) => {
    setSharedUrl(url);
    navigateRoute('security');
  };

  const openArticle = (articleId?: string | null) => {
    setSelectedArticleId(articleId ?? null);
    navigateRoute('articles');
  };

  const primaryNavItems: Array<{
    key: AppRoute;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { key: 'home', label: vt.nav.home, icon: Home },
    { key: 'security', label: ls.navTitle, icon: Link2 },
    { key: 'wallet', label: ws.navTitle, icon: Wallet },
    { key: 'articles', label: vt.nav.articles, icon: BookOpen },
    { key: 'about', label: vt.nav.about, icon: Info },
    { key: 'contact', label: vt.footer.contact, icon: Mail },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#e4ebf5] dark:bg-[#08101d] text-[#0f172a] dark:text-[#f1f5f9] transition-colors duration-200">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-700/80 dark:border-slate-800 bg-[#0f1b2e]/95 dark:bg-[#050b14]/95 text-slate-100 backdrop-blur-md shadow-sm print:hidden">
        <div className="max-w-[1380px] mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-4 sm:gap-6">
          {/* Zone 1: Brand Mark & Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 -ms-2 text-slate-300 hover:text-white cursor-pointer rounded-lg hover:bg-slate-800 transition-colors"
              aria-label={mobileMenuOpen ? vt.nav.menuClose : vt.nav.menuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={() => navigateRoute('home')}
              className="flex items-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <VaultixLogoMark size="md" />
              <span className="text-lg font-bold tracking-[0.06em] text-white">
                {vt.meta.brandName}
              </span>
            </button>
          </div>

          {/* Zone 2: Single-Line Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1.5 text-sm font-medium">
            {primaryNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = route === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    if (item.key === 'articles') setSelectedArticleId(null);
                    navigateRoute(item.key);
                  }}
                  className={`px-3 py-2 rounded-lg inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    isActive
                      ? 'bg-sky-500/20 text-sky-200 border border-sky-400/40 font-semibold'
                      : 'text-slate-300 border border-transparent hover:text-white hover:bg-slate-800/80'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-sky-300' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Theme Toggle, Language Switcher & PWA Install */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? ts.themeSwitchToLight : ts.themeSwitchToDark}
              title={theme === 'dark' ? ts.themeSwitchToLight : ts.themeSwitchToDark}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#cbd5e1] dark:border-[#475569] bg-[#ffffff] dark:bg-[#1e293b] hover:border-[#0284c7] hover:bg-[#f1f5f9] dark:hover:bg-[#334155] dark:hover:border-[#38bdf8] text-[#0f172a] dark:text-[#f8fafc] px-2.5 h-9 text-xs font-semibold shadow-xs cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#fbbf24] shrink-0" />
              ) : (
                <Moon className="w-4 h-4 text-[#0284c7] shrink-0" />
              )}
              <span className="hidden sm:inline">
                {theme === 'dark' ? ts.themeLightLabel : ts.themeDarkLabel}
              </span>
            </button>

            <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:border-sky-400 px-2.5 h-9 shadow-xs transition-colors">
              <Languages className="w-4 h-4 text-sky-700 dark:text-sky-400 shrink-0" />
              <select
                aria-label={vt.nav.language}
                value={lang}
                onChange={(e) => handleLanguageChange(e.target.value as SupportedLanguage)}
                className="bg-white dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none cursor-pointer"
              >
                {LANGUAGE_OPTIONS.map((item) => (
                  <option
                    key={item.code}
                    value={item.code}
                    className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    {item.nativeName}
                  </option>
                ))}
              </select>
            </div>

            <PWAInstallButton lang={lang} />
          </div>
        </div>

        {/* Mobile Drawer Navigation */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-800 bg-[#132238] dark:bg-[#091220] px-4 py-3 space-y-2 shadow-md">
            <div className="space-y-1">
              {primaryNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = route === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      if (item.key === 'articles') setSelectedArticleId(null);
                      navigateRoute(item.key);
                    }}
                    className={`w-full px-3 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2.5 cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-sky-500/20 text-sky-200 border border-sky-400/40 font-semibold'
                        : 'text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-sky-300' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-slate-800 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border cursor-pointer transition-colors ${
                  theme === 'light'
                    ? 'bg-[#ffffff] text-[#0f172a] border-[#38bdf8]'
                    : 'bg-[#1e293b] text-[#e2e8f0] border-[#475569] hover:text-[#ffffff]'
                }`}
              >
                <Sun className="w-3.5 h-3.5 text-[#f59e0b]" />
                <span>{ts.themeLightLabel}</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border cursor-pointer transition-colors ${
                  theme === 'dark'
                    ? 'bg-[#0284c7] text-[#ffffff] border-[#38bdf8]'
                    : 'bg-[#ffffff] text-[#0f172a] border-[#cbd5e1] hover:border-[#0284c7]'
                }`}
              >
                <Moon className="w-3.5 h-3.5 text-[#0284c7]" />
                <span>{ts.themeDarkLabel}</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-[1380px] mx-auto px-4 md:px-6 py-6 md:py-8 space-y-6">
        {route === 'home' && (
          <HomeView
            lang={lang}
            vt={vt}
            isRtl={isRtl}
            onQuickInspectUrl={openUrlScannerFor}
            onOpenScanner={() => navigateRoute('security')}
            onOpenWalletChecker={() => navigateRoute('wallet')}
            onOpenArticle={openArticle}
            onNavigate={navigateRoute}
          />
        )}

        {route === 'security' && <DappCheckView lang={lang} initialUrl={sharedUrl} />}

        {route === 'wallet' && <WalletCheckerView lang={lang} />}

        {route === 'articles' && (
          <ArticlesView vt={vt} isRtl={isRtl} initialArticleId={selectedArticleId} />
        )}

        {route === 'about' && <AboutView vt={vt} lang={lang} />}

        {route === 'privacy' && (
          <LegalPageView
            title={vt.pages.privacy.title}
            subtitle={vt.pages.privacy.subtitle}
            lastUpdated={vt.pages.privacy.lastUpdated}
            sections={vt.pages.privacy.sections}
            resourcesTitle={vt.pages.privacy.resourcesTitle}
            resources={vt.pages.privacy.resources}
            cookieSettingsLabel={vt.footer.cookieSettings}
            onOpenCookieSettings={() => setCookieBannerOpen(true)}
          />
        )}

        {route === 'terms' && (
          <LegalPageView
            title={vt.pages.terms.title}
            subtitle={vt.pages.terms.subtitle}
            lastUpdated={vt.pages.terms.lastUpdated}
            sections={vt.pages.terms.sections}
          />
        )}

        {route === 'contact' && <ContactView vt={vt} lang={lang} />}
      </main>

      {/* Clean Quiet Footer */}
      <footer className="border-t border-slate-800 bg-[#0f1b2e] dark:bg-[#050b14] text-slate-300 mt-10 print:hidden">
        <div className="max-w-[1380px] mx-auto px-4 md:px-6 py-6 flex flex-col gap-4 text-xs text-slate-300">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
              <span className="font-bold text-sky-400">{vt.meta.brandName}</span>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span>{vt.footer.tagline}</span>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span>{vt.footer.nonCustodialNotice}</span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
              <button
                type="button"
                onClick={() => navigateRoute('terms')}
                className="hover:text-white cursor-pointer transition-colors"
              >
                {vt.footer.terms}
              </button>
              <button
                type="button"
                onClick={() => navigateRoute('privacy')}
                className="hover:text-white cursor-pointer transition-colors"
              >
                {vt.footer.privacy}
              </button>
              <button
                type="button"
                onClick={() => navigateRoute('about')}
                className="hover:text-white cursor-pointer transition-colors"
              >
                {vt.footer.about}
              </button>
              <button
                type="button"
                onClick={() => navigateRoute('contact')}
                className="hover:text-white cursor-pointer transition-colors"
              >
                {vt.footer.contact}
              </button>
              <button
                type="button"
                onClick={() => setCookieBannerOpen(true)}
                className="hover:text-white cursor-pointer transition-colors"
              >
                {vt.footer.cookieSettings}
              </button>
            </div>
          </div>

          <div className="border-t border-slate-800/80 pt-4 flex flex-wrap items-center justify-center md:justify-between gap-3 text-xs text-slate-300">
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
              <span>{ts.followText}</span>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <a
                href={`mailto:${vt.pages.contact.emailValue}`}
                className="font-mono text-sky-300 hover:text-white underline-offset-4 hover:underline transition-colors"
                dir="ltr"
              >
                {vt.pages.contact.emailValue}
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <a
                href="https://www.facebook.com/profile.php?id=61596970875600"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-300 hover:text-white underline-offset-4 hover:underline transition-colors"
              >
                {ts.facebookLabel}
              </a>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <a
                href="https://www.instagram.com/vaultixscan"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-300 hover:text-white underline-offset-4 hover:underline transition-colors"
              >
                {ts.instagramLabel}
              </a>
            </div>
          </div>
        </div>
      </footer>

      <CookieConsentBanner
        vt={vt}
        open={cookieBannerOpen}
        currentChoice={cookieConsent}
        onSelect={handleCookieConsentSelect}
        onOpenPrivacy={() => {
          navigateRoute('privacy');
          if (cookieConsent !== null) setCookieBannerOpen(false);
        }}
        onClose={() => setCookieBannerOpen(false)}
      />
    </div>
  );
}
