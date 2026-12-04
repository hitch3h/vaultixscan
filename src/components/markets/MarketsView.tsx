import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  Scale,
  Search,
  Star,
  TrendingUp,
} from 'lucide-react';
import type { VaultixTranslations } from '../../i18n/types';
import type { MarketAsset, MarketCategory } from '../../types/vaultix';
import { formatAssetPrice } from '../charts/PriceChartSvg';

interface MarketsViewProps {
  vt: VaultixTranslations;
  isRtl: boolean;
  assets: MarketAsset[];
  loading: boolean;
  error: string | null;
  category: MarketCategory;
  favorites: string[];
  onCategoryChange: (cat: MarketCategory) => void;
  onToggleFavorite: (assetId: string) => void;
  onRefresh: () => void;
  onOpenAssetDetail: (assetId: string) => void;
}

export const MarketsView: React.FC<MarketsViewProps> = ({
  vt,
  isRtl,
  assets,
  loading,
  error,
  category,
  favorites,
  onCategoryChange,
  onToggleFavorite,
  onRefresh,
  onOpenAssetDetail,
}) => {
  const [search, setSearch] = useState('');
  const [compareIds, setCompareIds] = useState<string[]>(['btc', 'eth', 'gold', 'eurusd']);

  const ArrowDir = isRtl ? ArrowLeft : ArrowRight;

  const categoryTabs: Array<{ key: MarketCategory; label: string }> = [
    { key: 'all', label: vt.markets.categories.all },
    { key: 'crypto', label: vt.markets.categories.crypto },
    { key: 'metals', label: vt.markets.categories.metals },
    { key: 'forex', label: vt.markets.categories.forex },
    { key: 'equities', label: vt.markets.categories.equities },
    { key: 'commodities', label: vt.markets.categories.commodities },
    { key: 'gainers', label: vt.markets.categories.gainers },
    { key: 'losers', label: vt.markets.categories.losers },
    { key: 'trending', label: vt.markets.categories.trending },
    { key: 'favorites', label: vt.markets.categories.favorites },
    { key: 'compare', label: vt.markets.categories.compare },
  ];

  const categoryLabel = (cat: MarketAsset['category']) => vt.markets.categories[cat];

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = [...assets];

    if (category === 'crypto' || category === 'metals' || category === 'forex' || category === 'equities' || category === 'commodities') {
      list = list.filter((a) => a.category === category);
    } else if (category === 'gainers') {
      list = list
        .filter((a) => a.changePercent24h !== null)
        .sort((a, b) => (b.changePercent24h ?? -999) - (a.changePercent24h ?? -999));
    } else if (category === 'losers') {
      list = list
        .filter((a) => a.changePercent24h !== null)
        .sort((a, b) => (a.changePercent24h ?? 999) - (b.changePercent24h ?? 999));
    } else if (category === 'trending') {
      list = list.filter((a) => a.isTrending);
    } else if (category === 'favorites') {
      list = list.filter((a) => favorites.includes(a.id));
    }

    if (q) {
      list = list.filter(
        (a) =>
          a.name.toLowerCase().includes(q) ||
          a.symbol.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q)
      );
    }
    return list;
  }, [assets, category, favorites, search]);

  const compareAssets = useMemo(
    () =>
      compareIds
        .map((id) => assets.find((a) => a.id === id))
        .filter((a): a is MarketAsset => Boolean(a)),
    [assets, compareIds]
  );

  const toggleCompareId = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <section className="vaultix-glass rounded-2xl p-5 md:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="balance-text text-xl md:text-2xl font-bold text-[#eef4ff] flex items-center gap-2.5">
              <TrendingUp className="w-6 h-6 text-[#a78bfa]" />
              <span>{vt.markets.pageTitle}</span>
            </h1>
            <p className="mt-1 text-sm text-[#93a7c7] max-w-3xl">{vt.markets.pageSubtitle}</p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-[#6f84a6] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={vt.markets.searchPlaceholder}
                className="w-56 sm:w-64 h-10 rounded-lg border border-[#223149] bg-[#060913] ps-9 pe-3 text-xs text-[#eef4ff] placeholder:text-[#6f84a6] focus:border-[#35d5e8] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="h-10 px-3.5 rounded-lg border border-[#223149] bg-[#0a1020] hover:border-[#35d5e8]/60 text-xs font-medium text-[#eef4ff] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? vt.markets.refreshing : vt.markets.refreshButton}</span>
            </button>
          </div>
        </div>

        {/* Category Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {categoryTabs.map((tab) => {
            const active = category === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onCategoryChange(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#638cff] text-white'
                    : 'bg-[#0a1020] text-[#93a7c7] border border-[#223149] hover:text-[#eef4ff] hover:border-[#35d5e8]/40'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-200">
          {vt.markets.errorBanner} ({error})
        </div>
      )}

      {/* Compare Mode Panel */}
      {category === 'compare' && (
        <section className="vaultix-glass rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#eef4ff] flex items-center gap-2">
                <Scale className="w-4 h-4 text-[#638cff]" />
                <span>{vt.markets.compare.title}</span>
              </h2>
              <p className="text-xs text-[#93a7c7] mt-0.5">{vt.markets.compare.subtitle}</p>
            </div>
            {compareIds.length > 0 && (
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="text-xs text-[#93a7c7] hover:text-[#eef4ff] cursor-pointer"
              >
                {vt.markets.compare.clearSelection}
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {assets.map((a) => {
              const selected = compareIds.includes(a.id);
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => toggleCompareId(a.id)}
                  className={`px-2.5 py-1 rounded text-xs font-mono cursor-pointer transition-colors ${
                    selected
                      ? 'bg-[#35d5e8] text-[#060913] font-semibold'
                      : 'bg-[#0a1020] border border-[#223149] text-[#93a7c7] hover:text-[#eef4ff]'
                  }`}
                >
                  {a.symbol}
                </button>
              );
            })}
          </div>

          {compareAssets.length === 0 ? (
            <p className="text-xs text-[#93a7c7] py-4">{vt.markets.compare.selectPrompt}</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {compareAssets.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl border border-[#223149] bg-[#0a1020] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#eef4ff]">{a.name}</span>
                    <span className="font-mono text-xs text-[#6f84a6]">{a.symbol}</span>
                  </div>
                  <div className="text-xl font-bold font-mono tabular-nums text-[#eef4ff]" dir="ltr">
                    {formatAssetPrice(a.price, a.currency)}
                  </div>
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                    <span
                      className={
                        a.changePercent24h === null
                          ? 'text-[#6f84a6]'
                          : a.changePercent24h >= 0
                          ? 'text-emerald-400'
                          : 'text-rose-400'
                      }
                      dir="ltr"
                    >
                      {a.changePercent24h === null
                        ? '—'
                        : `${a.changePercent24h >= 0 ? '+' : ''}${a.changePercent24h.toFixed(2)}%`}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenAssetDetail(a.id)}
                      className="text-[#35d5e8] hover:underline cursor-pointer"
                    >
                      {vt.markets.table.openDetails}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Main Asset Table */}
      <section className="vaultix-glass rounded-2xl overflow-hidden">
        {loading && assets.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#93a7c7]">{vt.markets.loading}</div>
        ) : filteredAssets.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#93a7c7]">
            {category === 'favorites' ? vt.markets.emptyFavorites : vt.markets.emptySearch}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#0a1020] text-[#93a7c7] border-b border-[#223149]">
                <tr>
                  <th className="px-4 py-3 text-start font-medium">{vt.markets.table.colFavorite}</th>
                  <th className="px-4 py-3 text-start font-medium">{vt.markets.table.colAsset}</th>
                  <th className="px-4 py-3 text-start font-medium">{vt.markets.table.colCategory}</th>
                  <th className="px-4 py-3 text-end font-medium">{vt.markets.table.colPrice}</th>
                  <th className="px-4 py-3 text-end font-medium">{vt.markets.table.colChangePct}</th>
                  <th className="px-4 py-3 text-end font-medium">{vt.markets.table.colHighLow}</th>
                  <th className="px-4 py-3 text-start font-medium">{vt.markets.table.colSource}</th>
                  <th className="px-4 py-3 text-end font-medium">{vt.markets.table.colDetails}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#223149]/70">
                {filteredAssets.map((asset) => {
                  const isFav = favorites.includes(asset.id);
                  const pct = asset.changePercent24h;
                  return (
                    <tr
                      key={asset.id}
                      onClick={() => onOpenAssetDetail(asset.id)}
                      className="h-12 hover:bg-[#111a2f] cursor-pointer transition-colors"
                    >
                      <td
                        className="px-4 py-2.5"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(asset.id);
                        }}
                      >
                        <button
                          type="button"
                          aria-label={asset.name}
                          className={`p-1 rounded cursor-pointer ${
                            isFav ? 'text-amber-400' : 'text-[#5c6f8d] hover:text-[#eef4ff]'
                          }`}
                        >
                          <Star className={`w-4 h-4 ${isFav ? 'fill-amber-400' : ''}`} />
                        </button>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#eef4ff]">{asset.name}</span>
                          <span className="font-mono text-[11px] text-[#6f84a6]">{asset.symbol}</span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-[#93a7c7]">{categoryLabel(asset.category)}</td>
                      <td className="px-4 py-2.5 text-end font-mono tabular-nums font-semibold text-[#eef4ff]" dir="ltr">
                        {formatAssetPrice(asset.price, asset.currency)}
                      </td>
                      <td
                        className={`px-4 py-2.5 text-end font-mono tabular-nums font-medium ${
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
                      <td className="px-4 py-2.5 text-end font-mono tabular-nums text-[#93a7c7]" dir="ltr">
                        {asset.high24h !== null && asset.low24h !== null
                          ? `${formatAssetPrice(asset.low24h, asset.currency)} / ${formatAssetPrice(
                              asset.high24h,
                              asset.currency
                            )}`
                          : '—'}
                      </td>
                      <td className="px-4 py-2.5 text-[#93a7c7]">
                        <span>{asset.sourceName}</span>
                        <span className="text-[#5c6f8d] mx-1.5">·</span>
                        <span className="text-[11px] text-[#6f84a6]">
                          {vt.markets.freshness[asset.freshness]}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-end">
                        <span className="inline-flex items-center gap-1 text-[#35d5e8] font-medium">
                          <span>{vt.markets.table.openDetails}</span>
                          <ArrowDir className="w-3.5 h-3.5" />
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
