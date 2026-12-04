import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Coins,
  Database,
  Eye,
  Flame,
  Fuel,
  Gem,
  Globe,
  KeyRound,
  Link2,
  Scale,
  Search,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Wallet,
  Zap,
} from 'lucide-react';
import heroShieldArt from '../../assets/images/vaultix_hero_shield_1796371997930.jpg';
import type { VaultixTranslations } from '../../i18n/types';
import { inspectorApi } from '../../lib/inspectorApi';
import type {
  AssetChartSeries,
  ChartPeriod,
  MarketAsset,
  MarketCategory,
  SecuritySubTab,
} from '../../types/vaultix';
import { PriceChartSvg, formatAssetPrice } from '../charts/PriceChartSvg';

interface HomeViewProps {
  vt: VaultixTranslations;
  isRtl: boolean;
  assets: MarketAsset[];
  marketsLoading: boolean;
  marketsUpdatedAt?: string | null;
  onQuickInspectAddress: (addr: string) => void;
  onQuickInspectUrl: (url: string) => void;
  onOpenSecurityTab: (tab: SecuritySubTab) => void;
  onOpenWatchlist: () => void;
  onOpenMarketsCategory: (cat: MarketCategory) => void;
  onOpenAssetDetail: (assetId: string) => void;
}

function looksLikeCryptoAddress(val: string): boolean {
  const s = val.trim();
  if (/^0x[a-fA-F0-9]{40}$/.test(s)) return true;
  if (/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(s)) return true;
  if (/^(bc1[a-zA-HJ-NP-Z0-9]{25,65}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/.test(s)) return true;
  if (!s.includes('.') && !s.includes('/') && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s)) return true;
  return false;
}

export const HomeView: React.FC<HomeViewProps> = ({
  vt,
  isRtl,
  assets,
  marketsLoading,
  marketsUpdatedAt,
  onQuickInspectAddress,
  onQuickInspectUrl,
  onOpenSecurityTab,
  onOpenWatchlist,
  onOpenMarketsCategory,
  onOpenAssetDetail,
}) => {
  const [quickInput, setQuickInput] = useState('');
  const [assetSearch, setAssetSearch] = useState('');
  const [selectedChartAssetId, setSelectedChartAssetId] = useState<string>('btc');
  const [chartPeriod, setChartPeriod] = useState<ChartPeriod>('daily');
  const [chartSeries, setChartSeries] = useState<AssetChartSeries | null>(null);
  const [chartLoading, setChartLoading] = useState(false);

  const ArrowDir = isRtl ? ArrowLeft : ArrowRight;

  const selectedAsset = useMemo(
    () => assets.find((a) => a.id === selectedChartAssetId) || assets[0] || null,
    [assets, selectedChartAssetId]
  );

  const topTableAssets = useMemo(() => {
    const preferredIds = ['btc', 'eth', 'gold', 'silver', 'wti'];
    const base = preferredIds
      .map((id) => assets.find((a) => a.id === id))
      .filter((a): a is MarketAsset => Boolean(a));

    if (!assetSearch.trim()) {
      return base.length > 0 ? base : assets.slice(0, 5);
    }
    const q = assetSearch.trim().toLowerCase();
    return assets
      .filter(
        (a) =>
          a.name.toLowerCase().includes(q) ||
          a.symbol.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [assets, assetSearch]);

  useEffect(() => {
    let active = true;
    const loadChart = (silent: boolean) => {
      if (!silent) setChartLoading(true);
      inspectorApi
        .getMarketChart(selectedChartAssetId, chartPeriod)
        .then((res) => {
          if (active) setChartSeries(res);
        })
        .catch(() => {
          if (active && !silent) setChartSeries(null);
        })
        .finally(() => {
          if (active && !silent) setChartLoading(false);
        });
    };
    loadChart(false);
    const timer = setInterval(() => loadChart(true), 30_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [selectedChartAssetId, chartPeriod]);

  const handleQuickScanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = quickInput.trim();
    if (!val) return;
    if (looksLikeCryptoAddress(val)) {
      onQuickInspectAddress(val);
    } else {
      onQuickInspectUrl(val);
    }
  };

  const securityTiles: Array<{
    key: string;
    title: string;
    icon: React.ComponentType<{ className?: string }>;
    action: () => void;
  }> = [
    {
      key: 'balances',
      title: vt.home.secCards.balancesTitle,
      icon: BarChart3,
      action: () => onOpenSecurityTab('address'),
    },
    {
      key: 'address',
      title: vt.home.secCards.walletInspectorTitle,
      icon: Wallet,
      action: () => onOpenSecurityTab('address'),
    },
    {
      key: 'approvals',
      title: vt.home.secCards.approvalsTitle,
      icon: ShieldCheck,
      action: () => onOpenSecurityTab('approvals'),
    },
    {
      key: 'dapp',
      title: vt.home.secCards.urlScannerTitle,
      icon: Link2,
      action: () => onOpenSecurityTab('dapp'),
    },
    {
      key: 'threats',
      title: vt.security.tabs.threats,
      icon: Database,
      action: () => onOpenSecurityTab('threats'),
    },
  ];

  const marketTiles: Array<{
    key: MarketCategory;
    title: string;
    subtitle?: string;
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
  }> = [
    {
      key: 'crypto',
      title: vt.home.marketCards.cryptoTitle,
      icon: Coins,
      accent: 'text-amber-400',
    },
    {
      key: 'equities',
      title: vt.home.marketCards.equitiesTitle,
      icon: TrendingUp,
      accent: 'text-emerald-400',
    },
    {
      key: 'forex',
      title: vt.home.marketCards.forexTitle,
      icon: Globe,
      accent: 'text-sky-400',
    },
    {
      key: 'commodities',
      title: vt.home.marketCards.commoditiesTitle,
      icon: Fuel,
      accent: 'text-slate-300',
    },
    {
      key: 'metals',
      title: vt.home.marketCards.metalsTitle,
      icon: Gem,
      accent: 'text-yellow-300',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner matching VAULTIX visual centerpiece */}
      <section className="relative overflow-hidden rounded-2xl border border-[#223149] bg-[#0a1020]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 md:p-8 lg:p-10 flex flex-col justify-center space-y-5 z-10">
            <div className="space-y-2.5">
              <h1 className="balance-text text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-[#eef4ff] leading-tight">
                {vt.hero.title}
              </h1>
              <p className="text-sm sm:text-base text-[#93a7c7] max-w-2xl leading-relaxed">
                {vt.hero.subtitle}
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

            {/* Instant Smart Quick-Scan (Wallet Address OR Shared Link / Message) */}
            <form
              onSubmit={handleQuickScanSubmit}
              className="flex flex-col sm:flex-row gap-2.5 max-w-2xl pt-1"
            >
              <input
                type="text"
                dir="ltr"
                value={quickInput}
                onChange={(e) => setQuickInput(e.target.value)}
                placeholder={vt.hero.quickScanPlaceholder}
                className="flex-1 h-11 rounded-lg border border-[#223149] bg-[#060913]/90 px-4 text-xs sm:text-sm font-mono text-[#eef4ff] placeholder:text-[#6f84a6] focus:border-[#35d5e8] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!quickInput.trim()}
                className="h-11 px-5 rounded-lg bg-[#35d5e8] text-[#060913] text-sm font-semibold hover:bg-[#5ce0f0] disabled:opacity-50 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Search className="w-4 h-4" />
                <span>{vt.hero.quickScanButton}</span>
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenSecurityTab('dapp')}
                className="px-4 py-2 rounded-lg border border-[#35d5e8]/40 bg-[#35d5e8]/10 text-[#35d5e8] text-xs font-semibold hover:bg-[#35d5e8]/20 inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>{vt.home.secCards.urlScannerTitle}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenMarketsCategory('all')}
                className="px-4 py-2 rounded-lg border border-[#223149] bg-[#0d1526] text-[#eef4ff] text-xs font-medium hover:border-[#a78bfa]/60 inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Activity className="w-3.5 h-3.5 text-[#a78bfa]" />
                <span>{vt.hero.ctaExploreMarkets}</span>
              </button>
            </div>
          </div>

          {/* Right/End Visual Panel */}
          <div className="lg:col-span-5 relative min-h-[220px] lg:min-h-[310px] overflow-hidden bg-[#060913]">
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

      {/* Two Core Centers Side-by-Side (Security Center + Markets Center) */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Security Center Card (Cyan Accent) */}
        <div className="vaultix-glass rounded-2xl border border-[#35d5e8]/30 p-5 md:p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#35d5e8]/10 border border-[#35d5e8]/30 flex items-center justify-center text-[#35d5e8] shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#35d5e8]">{vt.home.securityCenterTitle}</h2>
                <p className="text-xs text-[#93a7c7] mt-0.5">{vt.home.securityCenterSubtitle}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenWatchlist}
              className="px-3 py-1.5 rounded-lg border border-[#223149] bg-[#060913]/80 hover:border-[#35d5e8]/50 text-[11px] font-medium text-[#eef4ff] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Eye className="w-3.5 h-3.5 text-[#35d5e8]" />
              <span>PRO 24/7</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {securityTiles.map((tile) => {
              const Icon = tile.icon;
              return (
                <button
                  key={tile.key}
                  type="button"
                  onClick={tile.action}
                  className="group rounded-xl border border-[#223149] bg-[#0a1020]/90 hover:border-[#35d5e8]/60 hover:bg-[#111c36] p-3 flex flex-col items-center justify-between text-center gap-3 min-h-[116px] cursor-pointer transition-all"
                >
                  <div className="w-9 h-9 rounded-lg bg-[#35d5e8]/10 flex items-center justify-center text-[#35d5e8] group-hover:scale-105 transition-transform">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-semibold text-[#eef4ff] leading-snug line-clamp-2">
                    {tile.title}
                  </span>
                  <span className="w-6 h-6 rounded-full bg-[#35d5e8]/15 text-[#35d5e8] flex items-center justify-center group-hover:bg-[#35d5e8] group-hover:text-[#060913] transition-colors">
                    <ArrowDir className="w-3.5 h-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Markets Center Card (Purple Accent) */}
        <div className="vaultix-glass rounded-2xl border border-[#a78bfa]/35 p-5 md:p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#a78bfa]/10 border border-[#a78bfa]/30 flex items-center justify-center text-[#a78bfa] shrink-0">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#c4b5fd]">{vt.home.marketsCenterTitle}</h2>
                <p className="text-xs text-[#93a7c7] mt-0.5">{vt.home.marketsCenterSubtitle}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenMarketsCategory('all')}
              className="px-3 py-1.5 rounded-lg border border-[#223149] bg-[#060913]/80 hover:border-[#a78bfa]/60 text-[11px] font-medium text-[#eef4ff] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <span>{vt.home.viewAllMarkets}</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#a78bfa]" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {marketTiles.map((tile) => {
              const Icon = tile.icon;
              return (
                <button
                  key={tile.key}
                  type="button"
                  onClick={() => onOpenMarketsCategory(tile.key)}
                  className="group rounded-xl border border-[#223149] bg-[#0a1020]/90 hover:border-[#a78bfa]/60 hover:bg-[#171535] p-3 flex flex-col items-center justify-between text-center gap-3 min-h-[116px] cursor-pointer transition-all"
                >
                  <div className={`w-9 h-9 rounded-lg bg-[#161f38] flex items-center justify-center ${tile.accent} group-hover:scale-105 transition-transform`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-semibold text-[#eef4ff] leading-snug line-clamp-2">
                    {tile.title}
                  </span>
                  <span className="w-6 h-6 rounded-full bg-[#638cff]/20 text-[#93c5fd] flex items-center justify-center group-hover:bg-[#638cff] group-hover:text-white transition-colors">
                    <ArrowDir className="w-3.5 h-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom 3-Column Row: Quick Tools + Live Market Chart + Top Prices Table */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Quick Tools */}
        <div className="lg:col-span-3 vaultix-glass rounded-2xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-[#eef4ff] flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#35d5e8]" />
              <span>{vt.home.quickToolsTitle}</span>
            </h2>

            <div className="relative">
              <Search className="w-4 h-4 text-[#6f84a6] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="text"
                value={assetSearch}
                onChange={(e) => setAssetSearch(e.target.value)}
                placeholder={vt.markets.searchPlaceholder}
                className="w-full h-10 rounded-lg border border-[#223149] bg-[#060913] ps-9 pe-3 text-xs text-[#eef4ff] placeholder:text-[#6f84a6] focus:border-[#35d5e8] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              {[
                {
                  label: vt.home.quickTools.topGainers,
                  icon: TrendingUp,
                  color: 'text-emerald-400',
                  onClick: () => onOpenMarketsCategory('gainers'),
                },
                {
                  label: vt.home.quickTools.topLosers,
                  icon: TrendingDown,
                  color: 'text-rose-400',
                  onClick: () => onOpenMarketsCategory('losers'),
                },
                {
                  label: vt.home.quickTools.trendingAssets,
                  icon: Flame,
                  color: 'text-amber-400',
                  onClick: () => onOpenMarketsCategory('trending'),
                },
                {
                  label: vt.home.quickTools.comparePrices,
                  icon: Scale,
                  color: 'text-[#638cff]',
                  onClick: () => onOpenMarketsCategory('compare'),
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={item.onClick}
                    className="w-full px-3 py-2.5 rounded-lg border border-transparent hover:border-[#223149] hover:bg-[#0a1020] flex items-center justify-between text-xs text-[#c7d6ee] hover:text-[#eef4ff] cursor-pointer transition-colors"
                  >
                    <span className="inline-flex items-center gap-2.5 truncate">
                      <Icon className={`w-4 h-4 shrink-0 ${item.color}`} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <ArrowDir className="w-3.5 h-3.5 text-[#6f84a6] shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenSecurityTab('approvals')}
            className="w-full py-2.5 px-3 rounded-lg border border-[#223149] bg-[#0a1020] hover:border-[#35d5e8]/50 text-xs font-medium text-[#35d5e8] flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>{vt.home.quickTools.goToSecurity}</span>
          </button>
        </div>

        {/* Interactive Live Chart Panel */}
        <div className="lg:col-span-5 vaultix-glass rounded-2xl p-5 flex flex-col justify-between space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold text-[#eef4ff]">
                  {selectedAsset ? `${selectedAsset.name} (${selectedAsset.symbol})` : 'Bitcoin (BTC)'}
                </span>
                {selectedAsset && (
                  <button
                    type="button"
                    onClick={() => onOpenAssetDetail(selectedAsset.id)}
                    className="text-[11px] text-[#35d5e8] hover:underline cursor-pointer"
                  >
                    {vt.markets.table.openDetails}
                  </button>
                )}
              </div>
              <div className="mt-1 flex items-baseline gap-2.5 font-mono tabular-nums" dir="ltr">
                <span className="text-2xl font-bold text-[#eef4ff]">
                  {selectedAsset
                    ? formatAssetPrice(selectedAsset.price, selectedAsset.currency)
                    : marketsLoading
                    ? '...'
                    : '—'}
                </span>
                {selectedAsset?.changePercent24h !== null &&
                  selectedAsset?.changePercent24h !== undefined && (
                    <span
                      className={`text-xs font-semibold ${
                        selectedAsset.changePercent24h >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {selectedAsset.changePercent24h >= 0 ? '▲ +' : '▼ '}
                      {selectedAsset.changePercent24h.toFixed(2)}%
                    </span>
                  )}
              </div>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#060913] border border-[#223149]">
              {(['daily', 'monthly', 'yearly'] as ChartPeriod[]).map((p) => {
                const label =
                  p === 'daily'
                    ? vt.markets.detail.periodDaily
                    : p === 'monthly'
                    ? vt.markets.detail.periodMonthly
                    : vt.markets.detail.periodYearly;
                const active = chartPeriod === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setChartPeriod(p)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#2563eb] text-white'
                        : 'text-[#93a7c7] hover:text-[#eef4ff]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="min-h-[220px] flex flex-col justify-center">
            {chartLoading ? (
              <div className="h-[220px] rounded-xl bg-[#0a1020] animate-pulse border border-[#223149]/60" />
            ) : chartSeries && chartSeries.points.length > 0 ? (
              <PriceChartSvg
                points={chartSeries.points}
                currency={selectedAsset?.currency || 'USD'}
                positive={chartSeries.changePercent >= 0}
                height={200}
                hoverHint={vt.markets.detail.hoverInstruction}
              />
            ) : (
              <div className="h-[200px] rounded-xl bg-[#0a1020] border border-[#223149] flex items-center justify-center text-xs text-[#93a7c7] p-4 text-center">
                {vt.markets.detail.chartUnavailableBody}
              </div>
            )}
          </div>
        </div>

        {/* Top Global Prices Table */}
        <div className="lg:col-span-4 vaultix-glass rounded-2xl p-5 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#eef4ff] flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#35d5e8]" />
              <span>{vt.home.topPricesTitle}</span>
              {marketsUpdatedAt && (
                <span className="text-[10px] font-mono font-normal text-emerald-400" dir="ltr">
                  ● {new Date(marketsUpdatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              )}
            </h2>
            <button
              type="button"
              onClick={() => onOpenMarketsCategory('all')}
              className="text-xs text-[#35d5e8] hover:underline cursor-pointer whitespace-nowrap"
            >
              {vt.home.viewAllMarkets}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-[#6f84a6] border-b border-[#223149]">
                <tr>
                  <th className="py-2 text-start font-medium">{vt.markets.table.colAsset}</th>
                  <th className="py-2 text-end font-medium">{vt.markets.table.colPrice}</th>
                  <th className="py-2 text-end font-medium">{vt.markets.table.colChangePct}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#223149]/70">
                {marketsLoading && topTableAssets.length === 0 ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="h-10">
                      <td colSpan={3}>
                        <div className="h-4 rounded bg-[#131f31] animate-pulse" />
                      </td>
                    </tr>
                  ))
                ) : (
                  topTableAssets.map((asset) => {
                    const isSelected = asset.id === selectedChartAssetId;
                    const pct = asset.changePercent24h;
                    return (
                      <tr
                        key={asset.id}
                        onClick={() => setSelectedChartAssetId(asset.id)}
                        className={`h-11 cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#131f31]/80' : 'hover:bg-[#0d1628]'
                        }`}
                      >
                        <td className="py-2 pe-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#eef4ff]">{asset.name}</span>
                            <span className="text-[11px] font-mono text-[#6f84a6]">
                              {asset.symbol}
                            </span>
                          </div>
                        </td>
                        <td
                          className="py-2 text-end font-mono tabular-nums text-[#eef4ff]"
                          dir="ltr"
                        >
                          {formatAssetPrice(asset.price, asset.currency)}
                        </td>
                        <td
                          className={`py-2 text-end font-mono tabular-nums font-medium ${
                            pct === null
                              ? 'text-[#6f84a6]'
                              : pct >= 0
                              ? 'text-emerald-400'
                              : 'text-rose-400'
                          }`}
                          dir="ltr"
                        >
                          {pct === null ? '—' : `${pct >= 0 ? '▲ +' : '▼ '}${pct.toFixed(2)}%`}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
