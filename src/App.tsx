import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Home,
  Info,
  Languages,
  Link2,
  Mail,
  Menu,
  ShieldCheck,
  X,
} from 'lucide-react';
import { HomeView } from './components/home/HomeView';
import { DappCheckView } from './components/inspector/DappCheckView';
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
import type { AppRoute, SupportedLanguage } from './types/vaultix';

const LANG_STORAGE_KEY = 'chainguard_inspector_lang';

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
  const dim = size === 'sm' ? 'w-8 h-8 rounded-lg' : 'w-10 h-10 rounded-xl';

  if (imgFailed) {
    return (
      <div
        className={`${dim} shrink-0 border border-[#35d5e8]/40 bg-[#080d18] flex items-center justify-center text-[#35d5e8]`}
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
      className={`${dim} shrink-0 object-cover border border-[#35d5e8]/30 bg-[#080d18]`}
    />
  );
}

export default function App() {
  const [lang, setLang] = useState<SupportedLanguage>(readInitialLanguage);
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
    { key: 'security', label: ls.badgeTitle, icon: Link2 },
    { key: 'articles', label: vt.nav.articles, icon: BookOpen },
    { key: 'about', label: vt.nav.about, icon: Info },
    { key: 'contact', label: vt.footer.contact, icon: Mail },
  ];

  return (
    <div className="min-h-screen flex flex-col text-[#eef4ff]">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-[#223149] bg-[#060913]/90 backdrop-blur-md">
        <div className="max-w-[1380px] mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Mark & Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 -ms-2 text-[#93a7c7] hover:text-[#eef4ff] cursor-pointer"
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
              <span className="text-lg font-bold tracking-[0.06em] text-[#35d5e8]">
                {vt.meta.brandName}
              </span>
            </button>
          </div>

          {/* Zone 2: Single-Line Navigation Links */}
          <nav className="hidden lg:flex items-center gap-2 text-sm font-medium">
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
                  className={`px-3.5 py-2 rounded-lg inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    isActive
                      ? 'bg-[#1d4ed8] text-white'
                      : 'text-[#c7d6ee] hover:text-white hover:bg-[#0d1526]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Language Switcher & PWA Install */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#223149] bg-[#0a1020] px-2.5 h-9">
              <Languages className="w-4 h-4 text-[#93a7c7] shrink-0" />
              <select
                aria-label={vt.nav.language}
                value={lang}
                onChange={(e) => handleLanguageChange(e.target.value as SupportedLanguage)}
                className="bg-transparent text-xs font-medium text-[#eef4ff] focus:outline-none cursor-pointer"
              >
                {LANGUAGE_OPTIONS.map((item) => (
                  <option key={item.code} value={item.code} className="bg-[#0a1020] text-[#eef4ff]">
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
          <div className="lg:hidden border-t border-[#223149] bg-[#060913] px-4 py-3 space-y-1">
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
                  className={`w-full px-3 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2.5 cursor-pointer ${
                    isActive
                      ? 'bg-[#1d4ed8] text-white'
                      : 'text-[#c7d6ee] hover:bg-[#0d1526]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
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
            onOpenArticle={openArticle}
            onNavigate={navigateRoute}
          />
        )}

        {route === 'security' && <DappCheckView lang={lang} initialUrl={sharedUrl} />}

        {route === 'articles' && (
          <ArticlesView vt={vt} isRtl={isRtl} initialArticleId={selectedArticleId} />
        )}

        {route === 'about' && <AboutView vt={vt} />}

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

        {route === 'contact' && <ContactView vt={vt} />}
      </main>

      {/* Clean Quiet Footer */}
      <footer className="border-t border-[#223149] bg-[#060913]/95 mt-10">
        <div className="max-w-[1380px] mx-auto px-4 md:px-6 py-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#93a7c7]">
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <span className="font-bold text-[#35d5e8]">VAULTIX</span>
            <span className="text-[#394b6b]" aria-hidden="true">
              ·
            </span>
            <span dir="ltr">{vt.footer.tagline}</span>
            <span className="text-[#394b6b]" aria-hidden="true">
              ·
            </span>
            <span>{vt.footer.nonCustodialNotice}</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <button
              type="button"
              onClick={() => navigateRoute('terms')}
              className="hover:text-[#eef4ff] cursor-pointer"
            >
              {vt.footer.terms}
            </button>
            <button
              type="button"
              onClick={() => navigateRoute('privacy')}
              className="hover:text-[#eef4ff] cursor-pointer"
            >
              {vt.footer.privacy}
            </button>
            <button
              type="button"
              onClick={() => navigateRoute('about')}
              className="hover:text-[#eef4ff] cursor-pointer"
            >
              {vt.footer.about}
            </button>
            <button
              type="button"
              onClick={() => navigateRoute('contact')}
              className="hover:text-[#eef4ff] cursor-pointer"
            >
              {vt.footer.contact}
            </button>
            <button
              type="button"
              onClick={() => setCookieBannerOpen(true)}
              className="hover:text-[#eef4ff] cursor-pointer"
            >
              {vt.footer.cookieSettings}
            </button>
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
