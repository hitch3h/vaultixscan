import type { AssetChartSeries, ChartPeriod, ChartPoint, MarketAsset } from '../../types/vaultix.ts';

interface AssetDefinition {
  id: string;
  symbol: string;
  name: string;
  category: 'crypto' | 'metals' | 'forex' | 'equities' | 'commodities';
  coingeckoId?: string;
  binanceSymbol?: string;
  yahooSymbol?: string;
  frankfurterPair?: { base: string; quote: string };
  isTrending?: boolean;
}

const ASSET_CATALOG: AssetDefinition[] = [
  // Crypto
  { id: 'btc', symbol: 'BTC', name: 'Bitcoin', category: 'crypto', coingeckoId: 'bitcoin', binanceSymbol: 'BTCUSDT', yahooSymbol: 'BTC-USD', isTrending: true },
  { id: 'eth', symbol: 'ETH', name: 'Ethereum', category: 'crypto', coingeckoId: 'ethereum', binanceSymbol: 'ETHUSDT', yahooSymbol: 'ETH-USD', isTrending: true },
  { id: 'bnb', symbol: 'BNB', name: 'BNB', category: 'crypto', coingeckoId: 'binancecoin', binanceSymbol: 'BNBUSDT', yahooSymbol: 'BNB-USD' },
  { id: 'sol', symbol: 'SOL', name: 'Solana', category: 'crypto', coingeckoId: 'solana', binanceSymbol: 'SOLUSDT', yahooSymbol: 'SOL-USD', isTrending: true },
  { id: 'xrp', symbol: 'XRP', name: 'XRP', category: 'crypto', coingeckoId: 'ripple', binanceSymbol: 'XRPUSDT', yahooSymbol: 'XRP-USD' },
  { id: 'trx', symbol: 'TRX', name: 'TRON', category: 'crypto', coingeckoId: 'tron', binanceSymbol: 'TRXUSDT', yahooSymbol: 'TRX-USD' },
  { id: 'ton', symbol: 'TON', name: 'Toncoin', category: 'crypto', coingeckoId: 'the-open-network', binanceSymbol: 'TONUSDT', yahooSymbol: 'TON11419-USD', isTrending: true },
  { id: 'usdt', symbol: 'USDT', name: 'Tether', category: 'crypto', coingeckoId: 'tether', yahooSymbol: 'USDT-USD' },

  // Precious Metals
  { id: 'gold', symbol: 'XAU', name: 'Gold', category: 'metals', yahooSymbol: 'GC=F', isTrending: true },
  { id: 'silver', symbol: 'XAG', name: 'Silver', category: 'metals', yahooSymbol: 'SI=F' },
  { id: 'platinum', symbol: 'XPT', name: 'Platinum', category: 'metals', yahooSymbol: 'PL=F' },
  { id: 'palladium', symbol: 'XPD', name: 'Palladium', category: 'metals', yahooSymbol: 'PA=F' },

  // Global Forex
  { id: 'eurusd', symbol: 'EUR/USD', name: 'Euro / US Dollar', category: 'forex', yahooSymbol: 'EURUSD=X', frankfurterPair: { base: 'EUR', quote: 'USD' } },
  { id: 'gbpusd', symbol: 'GBP/USD', name: 'British Pound / USD', category: 'forex', yahooSymbol: 'GBPUSD=X', frankfurterPair: { base: 'GBP', quote: 'USD' } },
  { id: 'usdjpy', symbol: 'USD/JPY', name: 'US Dollar / Japanese Yen', category: 'forex', yahooSymbol: 'JPY=X', frankfurterPair: { base: 'USD', quote: 'JPY' } },
  { id: 'usdchf', symbol: 'USD/CHF', name: 'US Dollar / Swiss Franc', category: 'forex', yahooSymbol: 'CHF=X', frankfurterPair: { base: 'USD', quote: 'CHF' } },
  { id: 'usdcad', symbol: 'USD/CAD', name: 'US Dollar / Canadian Dollar', category: 'forex', yahooSymbol: 'CAD=X', frankfurterPair: { base: 'USD', quote: 'CAD' } },

  // Equities & Indices
  { id: 'spy', symbol: 'SPY', name: 'SPDR S&P 500 ETF', category: 'equities', yahooSymbol: 'SPY', isTrending: true },
  { id: 'qqq', symbol: 'QQQ', name: 'Invesco QQQ Trust', category: 'equities', yahooSymbol: 'QQQ' },
  { id: 'aapl', symbol: 'AAPL', name: 'Apple Inc.', category: 'equities', yahooSymbol: 'AAPL' },
  { id: 'msft', symbol: 'MSFT', name: 'Microsoft Corp.', category: 'equities', yahooSymbol: 'MSFT' },
  { id: 'nvda', symbol: 'NVDA', name: 'NVIDIA Corp.', category: 'equities', yahooSymbol: 'NVDA', isTrending: true },
  { id: 'tsla', symbol: 'TSLA', name: 'Tesla Inc.', category: 'equities', yahooSymbol: 'TSLA' },

  // Energy & Commodities
  { id: 'wti', symbol: 'WTI', name: 'Crude Oil WTI', category: 'commodities', yahooSymbol: 'CL=F' },
  { id: 'brent', symbol: 'BRENT', name: 'Brent Crude Oil', category: 'commodities', yahooSymbol: 'BZ=F' },
  { id: 'natgas', symbol: 'NG', name: 'Natural Gas', category: 'commodities', yahooSymbol: 'NG=F' },
  { id: 'copper', symbol: 'HG', name: 'Copper', category: 'commodities', yahooSymbol: 'HG=F' },
];

let overviewCache: { fetchedAt: number; assets: MarketAsset[] } | null = null;
const chartCache = new Map<string, { fetchedAt: number; data: AssetChartSeries }>();

const OVERVIEW_TTL_MS = 15_000;
const CHART_TTL_MS = 30_000;

async function fetchWithTimeout(url: string, timeoutMs = 5500): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: ctrl.signal,
      headers: {
        'User-Agent': 'VAULTIX-Market-Feed/1.0',
        Accept: 'application/json',
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

interface YahooQuoteSummary {
  price: number | null;
  prevClose: number | null;
  high24h: number | null;
  low24h: number | null;
  volume24h: number | null;
  currency: string;
  updatedAt: string | null;
  points: ChartPoint[];
}

async function fetchYahooChart(
  symbol: string,
  range: '5d' | '1mo' | '1y' | '1d',
  interval: '15m' | '1h' | '1d' | '1wk'
): Promise<YahooQuoteSummary | null> {
  try {
    const res = await fetchWithTimeout(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
        symbol
      )}?range=${range}&interval=${interval}`
    );
    if (!res.ok) return null;
    const json = (await res.json()) as {
      chart?: {
        result?: Array<{
          meta?: {
            regularMarketPrice?: number;
            chartPreviousClose?: number;
            previousClose?: number;
            regularMarketDayHigh?: number;
            regularMarketDayLow?: number;
            regularMarketVolume?: number;
            regularMarketTime?: number;
            currency?: string;
          };
          timestamp?: number[];
          indicators?: {
            quote?: Array<{ close?: Array<number | null> }>;
          };
        }>;
      };
    };

    const result = json?.chart?.result?.[0];
    if (!result?.meta) return null;
    const meta = result.meta;
    const timestamps = result.timestamp || [];
    const closes = result.indicators?.quote?.[0]?.close || [];

    const points: ChartPoint[] = [];
    for (let i = 0; i < timestamps.length; i++) {
      const val = closes[i];
      if (typeof val === 'number' && Number.isFinite(val)) {
        points.push({ time: timestamps[i], value: val });
      }
    }

    const price =
      typeof meta.regularMarketPrice === 'number'
        ? meta.regularMarketPrice
        : points.length > 0
        ? points[points.length - 1].value
        : null;
    const prevClose =
      typeof meta.chartPreviousClose === 'number'
        ? meta.chartPreviousClose
        : typeof meta.previousClose === 'number'
        ? meta.previousClose
        : null;

    return {
      price,
      prevClose,
      high24h: typeof meta.regularMarketDayHigh === 'number' ? meta.regularMarketDayHigh : null,
      low24h: typeof meta.regularMarketDayLow === 'number' ? meta.regularMarketDayLow : null,
      volume24h: typeof meta.regularMarketVolume === 'number' ? meta.regularMarketVolume : null,
      currency: meta.currency || 'USD',
      updatedAt: meta.regularMarketTime
        ? new Date(meta.regularMarketTime * 1000).toISOString()
        : new Date().toISOString(),
      points,
    };
  } catch {
    return null;
  }
}

interface BinanceTicker {
  symbol: string;
  lastPrice: string;
  priceChange: string;
  priceChangePercent: string;
  highPrice: string;
  lowPrice: string;
  quoteVolume: string;
}

async function fetchBinanceTickers(): Promise<Map<string, BinanceTicker>> {
  const map = new Map<string, BinanceTicker>();
  try {
    const syms = ASSET_CATALOG.filter((a) => a.binanceSymbol).map((a) => a.binanceSymbol!);
    const res = await fetchWithTimeout(
      `https://api.binance.com/api/v3/ticker/24hr?symbols=${encodeURIComponent(JSON.stringify(syms))}`,
      4500
    );
    if (!res.ok) return map;
    const arr = (await res.json()) as BinanceTicker[];
    for (const t of arr) {
      map.set(t.symbol, t);
    }
  } catch {
    // fallback handled per asset
  }
  return map;
}

async function fetchCoinGeckoMarkets(): Promise<
  Map<
    string,
    {
      current_price: number;
      price_change_percentage_24h: number | null;
      price_change_24h: number | null;
      high_24h: number | null;
      low_24h: number | null;
      total_volume: number | null;
      market_cap: number | null;
      last_updated: string | null;
    }
  >
> {
  const map = new Map();
  try {
    const ids = ASSET_CATALOG.filter((a) => a.coingeckoId)
      .map((a) => a.coingeckoId!)
      .join(',');
    const res = await fetchWithTimeout(
      `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${encodeURIComponent(
        ids
      )}&price_change_percentage=24h`,
      5000
    );
    if (!res.ok) return map;
    const arr = (await res.json()) as Array<{
      id: string;
      current_price: number;
      price_change_percentage_24h: number | null;
      price_change_24h: number | null;
      high_24h: number | null;
      low_24h: number | null;
      total_volume: number | null;
      market_cap: number | null;
      last_updated: string | null;
    }>;
    for (const row of arr) {
      map.set(row.id, row);
    }
  } catch {
    // ignore; Binance / Yahoo fallback covers live crypto
  }
  return map;
}

async function fetchFrankfurterRates(): Promise<Record<string, number> | null> {
  try {
    const res = await fetchWithTimeout(
      'https://api.frankfurter.app/latest?from=USD&to=EUR,GBP,JPY,CHF,CAD',
      4500
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { rates?: Record<string, number> };
    return json.rates || null;
  } catch {
    return null;
  }
}

export async function getMarketsOverview(): Promise<MarketAsset[]> {
  const now = Date.now();
  if (overviewCache && now - overviewCache.fetchedAt < OVERVIEW_TTL_MS) {
    return overviewCache.assets;
  }

  const nonCryptoDefs = ASSET_CATALOG.filter((a) => a.category !== 'crypto' && a.yahooSymbol);

  const [cgMap, binanceMap, frankfurterRates, yahooResults] = await Promise.all([
    fetchCoinGeckoMarkets(),
    fetchBinanceTickers(),
    fetchFrankfurterRates(),
    Promise.all(
      nonCryptoDefs.map(async (def) => ({
        id: def.id,
        quote: def.yahooSymbol ? await fetchYahooChart(def.yahooSymbol, '1d', '15m') : null,
      }))
    ),
  ]);

  const yahooMap = new Map(yahooResults.map((r) => [r.id, r.quote]));
  const updatedIso = new Date().toISOString();

  const assets: MarketAsset[] = [];

  for (const def of ASSET_CATALOG) {
    if (def.category === 'crypto') {
      const bin = def.binanceSymbol ? binanceMap.get(def.binanceSymbol) : undefined;
      const cg = def.coingeckoId ? cgMap.get(def.coingeckoId) : undefined;

      if (bin) {
        assets.push({
          id: def.id,
          symbol: def.symbol,
          name: def.name,
          category: 'crypto',
          price: Number(bin.lastPrice),
          currency: 'USD',
          changePercent24h: Number(bin.priceChangePercent),
          changeAmount24h: Number(bin.priceChange),
          high24h: Number(bin.highPrice),
          low24h: Number(bin.lowPrice),
          volume24h: Number(bin.quoteVolume),
          marketCap: cg?.market_cap ?? null,
          sourceName: cg ? 'Binance · CoinGecko' : 'Binance Spot',
          updatedAt: updatedIso,
          freshness: 'live',
          supportsHistory: true,
          coingeckoId: def.coingeckoId,
          binanceSymbol: def.binanceSymbol,
          isTrending: def.isTrending,
        });
      } else if (cg) {
        assets.push({
          id: def.id,
          symbol: def.symbol,
          name: def.name,
          category: 'crypto',
          price: cg.current_price,
          currency: 'USD',
          changePercent24h: cg.price_change_percentage_24h,
          changeAmount24h: cg.price_change_24h,
          high24h: cg.high_24h,
          low24h: cg.low_24h,
          volume24h: cg.total_volume,
          marketCap: cg.market_cap,
          sourceName: 'CoinGecko',
          updatedAt: cg.last_updated || updatedIso,
          freshness: 'live',
          supportsHistory: true,
          coingeckoId: def.coingeckoId,
          binanceSymbol: def.binanceSymbol,
          isTrending: def.isTrending,
        });
      } else {
        const y = def.yahooSymbol ? await fetchYahooChart(def.yahooSymbol, '1d', '15m') : null;
        const price = y?.price ?? null;
        const changeAmt =
          price !== null && y?.prevClose ? price - y.prevClose : null;
        const changePct =
          changeAmt !== null && y?.prevClose ? (changeAmt / y.prevClose) * 100 : null;
        assets.push({
          id: def.id,
          symbol: def.symbol,
          name: def.name,
          category: 'crypto',
          price,
          currency: 'USD',
          changePercent24h: changePct,
          changeAmount24h: changeAmt,
          high24h: y?.high24h ?? null,
          low24h: y?.low24h ?? null,
          volume24h: y?.volume24h ?? null,
          marketCap: null,
          sourceName: y ? 'Yahoo Finance' : 'Unavailable',
          updatedAt: y?.updatedAt ?? null,
          freshness: y ? 'live' : 'delayed',
          supportsHistory: Boolean(y),
          coingeckoId: def.coingeckoId,
          binanceSymbol: def.binanceSymbol,
          isTrending: def.isTrending,
        });
      }
      continue;
    }

    const y = yahooMap.get(def.id) ?? null;
    let price = y?.price ?? null;
    let sourceName = y ? 'Yahoo Finance' : 'Unavailable';
    let freshness: 'live' | 'delayed' = y ? 'live' : 'delayed';

    if (price === null && def.frankfurterPair && frankfurterRates) {
      if (def.frankfurterPair.base === 'USD' && frankfurterRates[def.frankfurterPair.quote]) {
        price = frankfurterRates[def.frankfurterPair.quote];
        sourceName = 'ECB (Frankfurter)';
        freshness = 'delayed';
      } else if (def.frankfurterPair.quote === 'USD' && frankfurterRates[def.frankfurterPair.base]) {
        price = 1 / frankfurterRates[def.frankfurterPair.base];
        sourceName = 'ECB (Frankfurter)';
        freshness = 'delayed';
      }
    }

    const changeAmt =
      price !== null && y?.prevClose ? price - y.prevClose : null;
    const changePct =
      changeAmt !== null && y?.prevClose ? (changeAmt / y.prevClose) * 100 : null;

    assets.push({
      id: def.id,
      symbol: def.symbol,
      name: def.name,
      category: def.category,
      price,
      currency: def.category === 'forex' ? def.frankfurterPair?.quote || 'USD' : 'USD',
      changePercent24h: changePct,
      changeAmount24h: changeAmt,
      high24h: y?.high24h ?? null,
      low24h: y?.low24h ?? null,
      volume24h: y?.volume24h ?? null,
      marketCap: null,
      sourceName,
      updatedAt: y?.updatedAt ?? updatedIso,
      freshness,
      supportsHistory: true,
      isTrending: def.isTrending,
    });
  }

  overviewCache = { fetchedAt: now, assets };
  return assets;
}

export async function getAssetChartSeries(
  assetId: string,
  period: ChartPeriod
): Promise<AssetChartSeries | null> {
  const def = ASSET_CATALOG.find((a) => a.id === assetId.toLowerCase());
  if (!def) return null;

  const cacheKey = `${def.id}:${period}`;
  const cached = chartCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < CHART_TTL_MS) {
    return cached.data;
  }

  let points: ChartPoint[] = [];
  let sourceName = 'Unavailable';
  let freshness: 'live' | 'delayed' = 'live';

  // 1. Try Binance Klines for spot crypto (very fast & crisp)
  if (def.binanceSymbol) {
    try {
      const interval = period === 'daily' ? '15m' : period === 'monthly' ? '4h' : '1d';
      const limit = period === 'daily' ? 96 : period === 'monthly' ? 180 : 365;
      const res = await fetchWithTimeout(
        `https://api.binance.com/api/v3/klines?symbol=${def.binanceSymbol}&interval=${interval}&limit=${limit}`,
        5000
      );
      if (res.ok) {
        const klines = (await res.json()) as Array<[number, string, string, string, string]>;
        points = klines.map((k) => ({
          time: Math.floor(k[0] / 1000),
          value: Number(k[4]),
        }));
        sourceName = 'Binance Spot';
      }
    } catch {
      // fall through to Yahoo / CoinGecko
    }
  }

  // 2. Try Yahoo Finance v8 historical chart
  if (points.length === 0 && def.yahooSymbol) {
    const range = period === 'daily' ? '1d' : period === 'monthly' ? '1mo' : '1y';
    const interval = period === 'daily' ? '15m' : period === 'monthly' ? '1d' : '1wk';
    const y = await fetchYahooChart(def.yahooSymbol, range, interval);
    if (y && y.points.length > 0) {
      points = y.points;
      sourceName = 'Yahoo Finance';
    }
  }

  // 3. CoinGecko fallback for crypto (e.g., USDT)
  if (points.length === 0 && def.coingeckoId) {
    try {
      const days = period === 'daily' ? '1' : period === 'monthly' ? '30' : '365';
      const res = await fetchWithTimeout(
        `https://api.coingecko.com/api/v3/coins/${def.coingeckoId}/market_chart?vs_currency=usd&days=${days}`,
        5000
      );
      if (res.ok) {
        const json = (await res.json()) as { prices?: Array<[number, number]> };
        points = (json.prices || []).map(([ms, val]) => ({
          time: Math.floor(ms / 1000),
          value: val,
        }));
        sourceName = 'CoinGecko';
      }
    } catch {
      // ignore
    }
  }

  // 4. Frankfurter ECB fallback for forex monthly/yearly
  if (points.length === 0 && def.frankfurterPair) {
    try {
      const days = period === 'daily' ? 7 : period === 'monthly' ? 30 : 365;
      const end = new Date();
      const start = new Date(Date.now() - days * 86_400_000);
      const fmt = (d: Date) => d.toISOString().slice(0, 10);
      const res = await fetchWithTimeout(
        `https://api.frankfurter.app/${fmt(start)}..${fmt(end)}?from=${def.frankfurterPair.base}&to=${def.frankfurterPair.quote}`,
        5000
      );
      if (res.ok) {
        const json = (await res.json()) as {
          rates?: Record<string, Record<string, number>>;
        };
        const entries = Object.entries(json.rates || {}).sort(([a], [b]) => a.localeCompare(b));
        points = entries
          .map(([dateStr, r]) => ({
            time: Math.floor(new Date(dateStr).getTime() / 1000),
            value: r[def.frankfurterPair!.quote],
          }))
          .filter((p) => Number.isFinite(p.value));
        sourceName = 'ECB (Frankfurter)';
        freshness = 'delayed';
      }
    } catch {
      // ignore
    }
  }

  if (points.length === 0) return null;

  const values = points.map((p) => p.value);
  const high = Math.max(...values);
  const low = Math.min(...values);
  const first = values[0];
  const last = values[values.length - 1];
  const changeAmount = last - first;
  const changePercent = first !== 0 ? (changeAmount / first) * 100 : 0;

  const data: AssetChartSeries = {
    assetId: def.id,
    period,
    points,
    high,
    low,
    changePercent,
    changeAmount,
    sourceName,
    freshness,
    updatedAt: new Date().toISOString(),
  };

  chartCache.set(cacheKey, { fetchedAt: Date.now(), data });
  return data;
}
