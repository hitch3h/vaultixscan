import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  CreditCard,
  Database,
  Eye,
  Home,
  Info,
  KeyRound,
  Languages,
  Link2,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  Sliders,
  Sparkles,
  TrendingUp,
  User as UserIcon,
  X,
} from 'lucide-react';
import { AdminPlansView } from './components/admin/AdminPlansView';
import { AuthModal } from './components/auth/AuthModal';
import { PricingView } from './components/billing/PricingView';
import { SubscriptionView } from './components/billing/SubscriptionView';
import { HomeView } from './components/home/HomeView';
import { AddressInspectorView } from './components/inspector/AddressInspectorView';
import { DappCheckView } from './components/inspector/DappCheckView';
import { ThreatsRegistryView } from './components/inspector/ThreatsRegistryView';
import { TokenApprovalsView } from './components/inspector/TokenApprovalsView';
import { WatchlistMonitorView } from './components/inspector/WatchlistMonitorView';
import { AssetDetailView } from './components/markets/AssetDetailView';
import { MarketsView } from './components/markets/MarketsView';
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
import { getSubscriptionTranslations } from './i18n/subscriptionTranslations';
import { getInspectorTranslations } from './i18n/translations';
import { auth } from './lib/firebase';
import { getOrCreateSessionKey, inspectorApi } from './lib/inspectorApi';
import type {
  AddressAlertRecord,
  AuthenticatedUserProfile,
  InspectorHistoryResponse,
  SupportedLanguage,
  UserEntitlementsResponse,
} from './types/inspector';
import type { AppRoute, MarketAsset, MarketCategory, SecuritySubTab } from './types/vaultix';

type ExtendedRoute = AppRoute | 'pricing' | 'subscription' | 'admin';
type SecurityWorkspaceTab = SecuritySubTab | 'watchlist';

const LANG_STORAGE_KEY = 'chainguard_inspector_lang';
const FAVORITES_STORAGE_KEY = 'vaultix_market_favorites';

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

function readInitialFavorites(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return ['btc', 'eth', 'gold'];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : ['btc', 'eth'];
  } catch {
    return ['btc', 'eth', 'gold'];
  }
}

const ROUTE_PATHS: Partial<Record<ExtendedRoute, string>> = {
  home: '/',
  security: '/security',
  markets: '/markets',
  articles: '/articles',
  about: '/about',
  privacy: '/privacy',
  terms: '/terms',
  contact: '/contact',
  pricing: '/pricing',
  subscription: '/subscription',
};

function resolveRouteFromLocation(): ExtendedRoute {
  try {
    const params = new URLSearchParams(window.location.search);
    const pageParam = params.get('page');
    const cleanPath = window.location.pathname.replace(/\/+$/, '').toLowerCase() || '/';
    const candidate = pageParam ? `/${pageParam.toLowerCase()}` : cleanPath;

    switch (candidate) {
      case '/security':
        return 'security';
      case '/markets':
        return 'markets';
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
      case '/pricing':
        return 'pricing';
      case '/subscription':
        return 'subscription';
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
  const [route, setRoute] = useState<ExtendedRoute>(resolveRouteFromLocation);
  const [securityTab, setSecurityTab] = useState<SecurityWorkspaceTab>('address');
  const [marketCategory, setMarketCategory] = useState<MarketCategory>('all');
  const [selectedAssetId, setSelectedAssetId] = useState<string>('btc');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cookieConsent, setCookieConsent] = useState<CookieConsentChoice | null>(
    readStoredCookieConsent
  );
  const [cookieBannerOpen, setCookieBannerOpen] = useState<boolean>(
    () => readStoredCookieConsent() === null
  );

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<AuthenticatedUserProfile | null>(null);
  const [entitlements, setEntitlements] = useState<UserEntitlementsResponse | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'register'>('signin');

  const [billingBanner, setBillingBanner] = useState<{
    type: 'info' | 'success' | 'error';
    text: string;
  } | null>(null);

  const [sharedAddress, setSharedAddress] = useState<string>('');
  const [sharedUrl, setSharedUrl] = useState<string>('');
  const [addressScanNonce, setAddressScanNonce] = useState(0);
  const [stats, setStats] = useState<InspectorHistoryResponse['stats'] | null>(null);
  const [liveAlerts, setLiveAlerts] = useState<AddressAlertRecord[]>([]);

  const [marketAssets, setMarketAssets] = useState<MarketAsset[]>([]);
  const [marketsUpdatedAt, setMarketsUpdatedAt] = useState<string | null>(null);
  const [marketsLoading, setMarketsLoading] = useState(true);
  const [marketsError, setMarketsError] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>(readInitialFavorites);

  const vt = TRANSLATIONS[lang] || TRANSLATIONS.en;
  const t = getInspectorTranslations(lang);
  const st = getSubscriptionTranslations(lang);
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
    if (firebaseUser) {
      void inspectorApi.saveLanguagePreference(nextLang).catch(() => {});
    }
  };

  const toggleFavorite = (assetId: string) => {
    setFavorites((prev) => {
      const next = prev.includes(assetId)
        ? prev.filter((id) => id !== assetId)
        : [...prev, assetId];
      try {
        localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const refreshMarkets = useCallback(async (silent = false) => {
    if (!silent) setMarketsLoading(true);
    setMarketsError(null);
    try {
      const res = await inspectorApi.getMarketsOverview();
      setMarketAssets(res?.assets ?? []);
      setMarketsUpdatedAt(res?.updatedAt || new Date().toISOString());
    } catch (err) {
      if (!silent) {
        setMarketsError(err instanceof Error ? err.message : vt.markets.errorBanner);
      }
    } finally {
      if (!silent) setMarketsLoading(false);
    }
  }, []);

  const refreshStats = useCallback(async () => {
    try {
      const res = await inspectorApi.getHistory();
      setStats(res.stats);
    } catch {
      // ignore transient error
    }
  }, []);

  const refreshAuthAndEntitlements = useCallback(async () => {
    if (!auth.currentUser) {
      setUserProfile(null);
      setEntitlements(null);
      return;
    }
    try {
      const me = await inspectorApi.getMe();
      setUserProfile(me.user);
      setEntitlements(me.entitlements);
    } catch {
      // keep existing profile if transient network issue
    }
  }, []);

  useEffect(() => {
    void refreshMarkets(false);
    const timer = setInterval(() => {
      void refreshMarkets(true);
    }, 20_000);
    return () => clearInterval(timer);
  }, [refreshMarkets]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        await refreshAuthAndEntitlements();
        await refreshStats();
      } else {
        setUserProfile(null);
        setEntitlements(null);
        setLiveAlerts([]);
        await refreshStats();
      }
    });
    return () => unsub();
  }, [refreshAuthAndEntitlements, refreshStats]);

  // Verify billing return session strictly server-side if present
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const billingStatus = params.get('billing');
    const sessionId = params.get('session_id');
    const tabParam = params.get('tab');

    if (tabParam === 'subscription') {
      setRoute('subscription');
    }

    if (billingStatus === 'canceled') {
      setBillingBanner({ type: 'info', text: st.pricing.checkoutCanceledBanner });
      setRoute('pricing');
      window.history.replaceState({}, '', window.location.pathname);
      return;
    }

    if (billingStatus === 'success' && sessionId) {
      if (!firebaseUser) return;
      setBillingBanner({ type: 'info', text: st.pricing.checkoutVerifyingBanner });
      setRoute('subscription');
      inspectorApi
        .verifyCheckoutSession(sessionId)
        .then((ent) => {
          setEntitlements(ent);
          setBillingBanner({ type: 'success', text: st.pricing.checkoutSuccessBanner });
          void refreshStats();
        })
        .catch((err) => {
          setBillingBanner({
            type: 'error',
            text: `${st.pricing.checkoutVerifyFailedBanner} ${
              err instanceof Error ? err.message : ''
            }`,
          });
        })
        .finally(() => {
          window.history.replaceState({}, '', window.location.pathname);
        });
    }
  }, [firebaseUser, refreshStats, st.pricing]);

  useEffect(() => {
    void refreshStats();
  }, [refreshStats]);

  // WebSocket subscription for private PRO watchlist alerts
  useEffect(() => {
    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let closedByEffect = false;

    const connect = () => {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      ws = new WebSocket(`${proto}//${window.location.host}/ws`);

      ws.onopen = async () => {
        try {
          if (firebaseUser) {
            const token = await firebaseUser.getIdToken();
            ws?.send(JSON.stringify({ type: 'auth', token }));
          } else {
            ws?.send(
              JSON.stringify({
                type: 'subscribe',
                sessionKey: getOrCreateSessionKey(),
              })
            );
          }
        } catch {
          // ignore
        }
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as {
            type?: string;
            payload?: AddressAlertRecord;
          };
          if (msg.type === 'watchlist:alert' && msg.payload) {
            setLiveAlerts((prev) => [msg.payload!, ...prev].slice(0, 40));
            void refreshStats();
          }
        } catch {
          // ignore malformed event
        }
      };

      ws.onclose = () => {
        if (!closedByEffect) {
          reconnectTimer = setTimeout(connect, 5000);
        }
      };
    };

    connect();
    return () => {
      closedByEffect = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      ws?.close();
    };
  }, [firebaseUser, refreshStats]);

  const openAuthModal = (mode: 'signin' | 'register' = 'signin') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const handleSignOut = async () => {
    await signOut(auth).catch(() => {});
    setUserProfile(null);
    setEntitlements(null);
    setLiveAlerts([]);
    if (route === 'admin') setRoute('home');
  };

  const handleCookieConsentSelect = (choice: CookieConsentChoice) => {
    setCookieConsent(choice);
    persistCookieConsent(choice);
    setCookieBannerOpen(false);
  };

  const navigateRoute = (next: ExtendedRoute) => {
    setRoute(next);
    setMobileMenuOpen(false);
    const nextPath = ROUTE_PATHS[next];
    if (nextPath && window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openInspectorFor = (addr: string) => {
    setSharedAddress(addr);
    setAddressScanNonce((n) => n + 1);
    setSecurityTab('address');
    navigateRoute('security');
  };

  const openUrlScannerFor = (url: string) => {
    setSharedUrl(url);
    setSecurityTab('dapp');
    navigateRoute('security');
  };

  const openWatchlistFor = (addr: string) => {
    setSharedAddress(addr);
    setSecurityTab('watchlist');
    navigateRoute('security');
  };

  const openApprovalsFor = (addr: string) => {
    setSharedAddress(addr);
    setSecurityTab('approvals');
    navigateRoute('security');
  };

  const primaryNavItems: Array<{
    key: ExtendedRoute;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { key: 'home', label: vt.nav.home, icon: Home },
    { key: 'security', label: vt.nav.security, icon: ShieldCheck },
    { key: 'markets', label: vt.nav.markets, icon: TrendingUp },
    { key: 'articles', label: vt.nav.articles, icon: BookOpen },
    { key: 'about', label: vt.nav.about, icon: Info },
  ];

  const securityTabs: Array<{
    key: SecurityWorkspaceTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { key: 'address', label: vt.security.tabs.address, icon: ShieldCheck },
    { key: 'approvals', label: vt.security.tabs.approvals, icon: KeyRound },
    { key: 'dapp', label: ls.badgeTitle, icon: Link2 },
    { key: 'threats', label: vt.security.tabs.threats, icon: Database },
    {
      key: 'watchlist',
      label: t.nav.watchlist,
      icon: Eye,
      badge: stats?.unreadAlertsCount ?? 0,
    },
  ];

  const selectedDetailAsset =
    marketAssets.find((a) => a.id === selectedAssetId) || marketAssets[0] || null;

  return (
    <div className="min-h-screen flex flex-col text-[#eef4ff]">
      {/* Top Navigation Bar (Strict 3-Zone Single-Row Contract) */}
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

          {/* Zone 2: 5 Single-Line Navigation Links */}
          <nav className="hidden lg:flex items-center gap-2 text-sm font-medium">
            {primaryNavItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                route === item.key ||
                (item.key === 'markets' && route === 'assetDetail');
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => navigateRoute(item.key)}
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

          {/* Zone 3: Language Switcher & Account Action */}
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

            {!userProfile ? (
              <button
                type="button"
                onClick={() => openAuthModal('signin')}
                className="h-9 px-3.5 rounded-lg border border-[#35d5e8]/40 bg-[#0a1020] text-xs font-semibold text-[#35d5e8] hover:bg-[#35d5e8]/10 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{st.auth.signIn}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigateRoute('subscription')}
                className="h-9 px-3 rounded-lg border border-[#223149] bg-[#0a1020] text-xs font-medium text-[#eef4ff] hover:border-[#35d5e8]/60 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserIcon className="w-3.5 h-3.5 text-[#35d5e8]" />
                <span className="font-mono text-[11px] text-[#35d5e8]">
                  {entitlements?.isProActive ? 'PRO' : 'FREE'}
                </span>
              </button>
            )}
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
                  onClick={() => navigateRoute(item.key)}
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
            <div className="pt-2 mt-2 border-t border-[#223149] flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => navigateRoute('pricing')}
                className="px-3 py-1.5 rounded-lg border border-[#223149] text-xs text-[#35d5e8]"
              >
                {st.nav.pricing}
              </button>
              {userProfile && (
                <>
                  <button
                    type="button"
                    onClick={() => navigateRoute('subscription')}
                    className="px-3 py-1.5 rounded-lg border border-[#223149] text-xs text-[#c7d6ee]"
                  >
                    {st.nav.subscription}
                  </button>
                  {userProfile.role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => navigateRoute('admin')}
                      className="px-3 py-1.5 rounded-lg border border-[#223149] text-xs text-amber-300"
                    >
                      {st.nav.admin}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="px-3 py-1.5 rounded-lg border border-[#223149] text-xs text-rose-400 inline-flex items-center gap-1"
                  >
                    <LogOut className="w-3 h-3" />
                    <span>{st.auth.signOut}</span>
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-[1380px] mx-auto px-4 md:px-6 py-6 md:py-8 space-y-6">
        {billingBanner && (
          <div
            className={`rounded-xl border p-4 flex items-center justify-between gap-3 text-sm ${
              billingBanner.type === 'success'
                ? 'border-[#35d49a]/40 bg-[#35d49a]/10 text-[#35d49a]'
                : billingBanner.type === 'error'
                ? 'border-[#ff6f7d]/50 bg-[#ff6f7d]/10 text-[#ff6f7d]'
                : 'border-[#35d5e8]/40 bg-[#35d5e8]/10 text-[#35d5e8]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {billingBanner.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 shrink-0" />
              ) : (
                <AlertTriangle className="w-5 h-5 shrink-0" />
              )}
              <span>{billingBanner.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setBillingBanner(null)}
              className="p-1 opacity-75 hover:opacity-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {route === 'home' && (
          <HomeView
            vt={vt}
            isRtl={isRtl}
            assets={marketAssets}
            marketsLoading={marketsLoading}
            marketsUpdatedAt={marketsUpdatedAt}
            onQuickInspectAddress={openInspectorFor}
            onQuickInspectUrl={openUrlScannerFor}
            onOpenSecurityTab={(tab) => {
              setSecurityTab(tab);
              navigateRoute('security');
            }}
            onOpenWatchlist={() => {
              setSecurityTab('watchlist');
              navigateRoute('security');
            }}
            onOpenMarketsCategory={(cat) => {
              setMarketCategory(cat);
              navigateRoute('markets');
            }}
            onOpenAssetDetail={(assetId) => {
              setSelectedAssetId(assetId);
              navigateRoute('assetDetail');
            }}
          />
        )}

        {route === 'security' && (
          <div className="space-y-6">
            {/* Security Workspace Sub-Nav */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#223149] pb-4">
              <div className="flex flex-wrap items-center gap-1.5">
                {securityTabs.map((tab) => {
                  const Icon = tab.icon;
                  const active = securityTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setSecurityTab(tab.key)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#35d5e8] text-[#060913]'
                          : 'bg-[#0a1020] border border-[#223149] text-[#c7d6ee] hover:text-white hover:border-[#35d5e8]/50'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{tab.label}</span>
                      {tab.badge && tab.badge > 0 ? (
                        <span className="font-mono text-[11px] tabular-nums px-1.5 py-0.2 rounded bg-[#060913]/40 text-amber-300">
                          {tab.badge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigateRoute('pricing')}
                  className="px-3 py-1.5 rounded-lg border border-[#223149] bg-[#0a1020] text-xs font-medium text-[#35d5e8] hover:border-[#35d5e8]/50 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{st.nav.pricing}</span>
                </button>
                {userProfile?.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => navigateRoute('admin')}
                    className="px-3 py-1.5 rounded-lg border border-[#223149] bg-[#0a1020] text-xs font-medium text-amber-300 hover:border-amber-400/50 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>{st.nav.admin}</span>
                  </button>
                )}
              </div>
            </div>

            {securityTab === 'address' && (
              <AddressInspectorView
                t={t}
                lang={lang}
                initialAddress={sharedAddress}
                autoScanNonce={addressScanNonce}
                onAddWatchlist={openWatchlistFor}
                onCheckApprovals={openApprovalsFor}
                onScanComplete={() => void refreshStats()}
              />
            )}

            {securityTab === 'approvals' && (
              <TokenApprovalsView t={t} initialAddress={sharedAddress} />
            )}

            {securityTab === 'dapp' && (
              <DappCheckView lang={lang} initialUrl={sharedUrl} />
            )}

            {securityTab === 'threats' && (
              <ThreatsRegistryView
                t={t}
                unknownError={ls.unknownError}
                onInspectAddress={openInspectorFor}
              />
            )}

            {securityTab === 'watchlist' && (
              <WatchlistMonitorView
                t={t}
                st={st}
                unknownError={ls.unknownError}
                userProfile={userProfile}
                entitlements={entitlements}
                prefillAddress={sharedAddress}
                liveAlerts={liveAlerts}
                onInspectAddress={openInspectorFor}
                onRequireAuth={openAuthModal}
                onOpenPricing={() => navigateRoute('pricing')}
                onChanged={() => {
                  void refreshStats();
                  void refreshAuthAndEntitlements();
                }}
                onAlertsCleared={() => {
                  setLiveAlerts([]);
                  void refreshStats();
                }}
              />
            )}
          </div>
        )}

        {route === 'markets' && (
          <MarketsView
            vt={vt}
            isRtl={isRtl}
            assets={marketAssets}
            loading={marketsLoading}
            error={marketsError}
            category={marketCategory}
            favorites={favorites}
            onCategoryChange={setMarketCategory}
            onToggleFavorite={toggleFavorite}
            onRefresh={() => void refreshMarkets()}
            onOpenAssetDetail={(assetId) => {
              setSelectedAssetId(assetId);
              navigateRoute('assetDetail');
            }}
          />
        )}

        {route === 'assetDetail' && selectedDetailAsset && (
          <AssetDetailView
            vt={vt}
            isRtl={isRtl}
            asset={selectedDetailAsset}
            isFavorite={favorites.includes(selectedDetailAsset.id)}
            onToggleFavorite={toggleFavorite}
            onBack={() => navigateRoute('markets')}
          />
        )}

        {route === 'articles' && <ArticlesView vt={vt} isRtl={isRtl} />}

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

        {route === 'pricing' && (
          <PricingView
            st={st}
            userProfile={userProfile}
            entitlements={entitlements}
            onRequireAuth={openAuthModal}
            onOpenSubscription={() => navigateRoute('subscription')}
          />
        )}

        {route === 'subscription' && (
          <SubscriptionView
            st={st}
            unknownError={ls.unknownError}
            userProfile={userProfile}
            entitlements={entitlements}
            onRequireAuth={openAuthModal}
            onRefreshEntitlements={refreshAuthAndEntitlements}
            onOpenPricing={() => navigateRoute('pricing')}
          />
        )}

        {route === 'admin' && userProfile?.role === 'admin' && (
          <AdminPlansView st={st} unknownError={ls.unknownError} />
        )}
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
            <button
              type="button"
              onClick={() => navigateRoute('pricing')}
              className="text-[#35d5e8] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>VAULTIX PRO</span>
            </button>
            {userProfile?.role === 'admin' && (
              <button
                type="button"
                onClick={() => navigateRoute('admin')}
                className="text-amber-300 hover:underline cursor-pointer"
              >
                {st.nav.admin}
              </button>
            )}
            {userProfile && (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="hover:text-rose-400 cursor-pointer"
              >
                {st.auth.signOut}
              </button>
            )}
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

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        st={st}
        unknownError={ls.unknownError}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={() => {
          void refreshAuthAndEntitlements();
          void refreshStats();
        }}
      />
    </div>
  );
}
