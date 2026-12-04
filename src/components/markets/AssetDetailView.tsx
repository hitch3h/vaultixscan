import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Star } from 'lucide-react';
import type { VaultixTranslations } from '../../i18n/types';
import { inspectorApi } from '../../lib/inspectorApi';
import type { AssetChartSeries, ChartPeriod, MarketAsset } from '../../types/vaultix';
import { PriceChartSvg, formatAssetPrice } from '../charts/PriceChartSvg';

interface AssetDetailViewProps {
  vt: VaultixTranslations;
  isRtl: boolean;
  asset: MarketAsset;
  isFavorite: boolean;
  onToggleFavorite: (assetId: string) => void;
  onBack: () => void;
}

export const AssetDetailView: React.FC<AssetDetailViewProps> = ({
  vt,
  isRtl,
  asset,
  isFavorite,
  onToggleFavorite,
  onBack,
}) => {
  const [period, setPeriod] = useState<ChartPeriod>('monthly');
  const [series, setSeries] = useState<AssetChartSeries | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const BackArrow = isRtl ? ArrowRight : ArrowLeft;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    inspectorApi
      .getMarketChart(asset.id, period)
      .then((res) => {
        if (active) setSeries(res);
      })
      .catch((err) => {
        if (active) {
          setSeries(null);
          setError(err instanceof Error ? err.message : vt.markets.detail.chartError);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [asset.id, period, vt.markets.detail.chartError]);

  const pct = asset.changePercent24h;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="px-3.5 py-2 rounded-lg border border-[#223149] bg-[#0a1020] hover:border-[#35d5e8]/50 text-xs font-medium text-[#eef4ff] inline-flex items-center gap-2 cursor-pointer"
        >
          <BackArrow className="w-4 h-4" />
          <span>{vt.markets.detail.backToMarkets}</span>
        </button>

        <button
          type="button"
          onClick={() => onToggleFavorite(asset.id)}
          className="px-3.5 py-2 rounded-lg border border-[#223149] bg-[#0a1020] hover:border-amber-400/50 text-xs font-medium text-[#eef4ff] inline-flex items-center gap-2 cursor-pointer"
        >
          <Star className={`w-4 h-4 ${isFavorite ? 'text-amber-400 fill-amber-400' : 'text-[#93a7c7]'}`} />
          <span>
            {isFavorite ? vt.markets.detail.removeFavorite : vt.markets.detail.addFavorite}
          </span>
        </button>
      </div>

      {/* Main Asset Price Card */}
      <section className="vaultix-glass rounded-2xl p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-xs text-[#93a7c7] flex items-center gap-2">
              <span>{vt.markets.categories[asset.category]}</span>
              <span aria-hidden="true">·</span>
              <span>{asset.sourceName}</span>
            </div>
            <h1 className="mt-1 text-2xl md:text-3xl font-bold text-[#eef4ff]">
              {asset.name} <span className="font-mono text-lg text-[#6f84a6]">({asset.symbol})</span>
            </h1>
            <div className="mt-2 flex items-baseline gap-3 font-mono tabular-nums" dir="ltr">
              <span className="text-3xl font-bold text-[#eef4ff]">
                {formatAssetPrice(asset.price, asset.currency)}
              </span>
              {pct !== null && (
                <span className={`text-sm font-semibold ${pct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {pct >= 0 ? '▲ +' : '▼ '}
                  {pct.toFixed(2)}%
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#060913] border border-[#223149] self-start">
            {(['daily', 'monthly', 'yearly'] as ChartPeriod[]).map((p) => {
              const label =
                p === 'daily'
                  ? vt.markets.detail.periodDaily
                  : p === 'monthly'
                  ? vt.markets.detail.periodMonthly
                  : vt.markets.detail.periodYearly;
              const active = period === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                    active ? 'bg-[#2563eb] text-white' : 'text-[#93a7c7] hover:text-[#eef4ff]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Chart Area */}
        <div className="min-h-[260px]">
          {loading ? (
            <div className="h-[260px] rounded-xl bg-[#0a1020] animate-pulse border border-[#223149]" />
          ) : error || !series || series.points.length === 0 ? (
            <div className="h-[240px] rounded-xl bg-[#0a1020] border border-[#223149] flex flex-col items-center justify-center text-center p-6 space-y-1.5">
              <div className="text-sm font-semibold text-[#eef4ff]">
                {vt.markets.detail.chartUnavailableTitle}
              </div>
              <div className="text-xs text-[#93a7c7] max-w-md">
                {error || vt.markets.detail.chartUnavailableBody}
              </div>
            </div>
          ) : (
            <PriceChartSvg
              points={series.points}
              currency={asset.currency}
              positive={series.changePercent >= 0}
              height={250}
              hoverHint={vt.markets.detail.hoverInstruction}
            />
          )}
        </div>

        {/* Key Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[#223149] text-xs">
          <div>
            <div className="text-[#6f84a6]">{vt.markets.detail.highLow24h}</div>
            <div className="mt-1 font-mono tabular-nums text-[#eef4ff]" dir="ltr">
              {asset.low24h !== null && asset.high24h !== null
                ? `${formatAssetPrice(asset.low24h, asset.currency)} – ${formatAssetPrice(
                    asset.high24h,
                    asset.currency
                  )}`
                : '—'}
            </div>
          </div>
          <div>
            <div className="text-[#6f84a6]">{vt.markets.detail.periodHigh}</div>
            <div className="mt-1 font-mono tabular-nums text-[#eef4ff]" dir="ltr">
              {series ? formatAssetPrice(series.high, asset.currency) : '—'}
            </div>
          </div>
          <div>
            <div className="text-[#6f84a6]">{vt.markets.detail.periodLow}</div>
            <div className="mt-1 font-mono tabular-nums text-[#eef4ff]" dir="ltr">
              {series ? formatAssetPrice(series.low, asset.currency) : '—'}
            </div>
          </div>
          <div>
            <div className="text-[#6f84a6]">{vt.markets.detail.periodChange}</div>
            <div
              className={`mt-1 font-mono tabular-nums font-semibold ${
                !series
                  ? 'text-[#6f84a6]'
                  : series.changePercent >= 0
                  ? 'text-emerald-400'
                  : 'text-rose-400'
              }`}
              dir="ltr"
            >
              {series
                ? `${series.changePercent >= 0 ? '+' : ''}${series.changePercent.toFixed(2)}%`
                : '—'}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
