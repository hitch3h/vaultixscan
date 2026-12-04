import React, { useEffect, useState } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import type { InspectorTranslations } from '../../i18n/translations';
import { inspectorApi } from '../../lib/inspectorApi';
import type {
  FlaggedThreatRecord,
  InspectorNetworkRecord,
  ScanLogRecord,
} from '../../types/inspector';

interface Props {
  t: InspectorTranslations;
  unknownError?: string;
  onInspectAddress: (address: string) => void;
}

export const ThreatsRegistryView: React.FC<Props> = ({
  t,
  unknownError,
  onInspectAddress,
}) => {
  const [threats, setThreats] = useState<FlaggedThreatRecord[]>([]);
  const [history, setHistory] = useState<ScanLogRecord[]>([]);
  const [networks, setNetworks] = useState<InspectorNetworkRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [probingSlug, setProbingSlug] = useState<string | null>(null);

  const loadAll = async () => {
    setError(null);
    try {
      const [thr, hist, nets] = await Promise.all([
        inspectorApi.getThreats(),
        inspectorApi.getHistory(),
        inspectorApi.getNetworks(),
      ]);
      setThreats(thr);
      setHistory(hist.logs);
      setNetworks(nets);
    } catch (err) {
      setError(err instanceof Error ? err.message : unknownError || t.verdicts.high_risk);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const handleProbe = async (slug: string) => {
    setProbingSlug(slug);
    try {
      const res = await inspectorApi.probeNetwork(slug);
      setNetworks((prev) => prev.map((n) => (n.slug === slug ? res.network : n)));
    } catch (err) {
      setError(err instanceof Error ? err.message : unknownError || t.verdicts.high_risk);
    } finally {
      setProbingSlug(null);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-[#223149] bg-[#101827] p-5 md:p-6">
        <h1 className="balance-text text-xl md:text-2xl font-semibold text-[#edf3ff]">
          {t.registry.title}
        </h1>
        <p className="mt-1.5 text-sm text-[#91a2bd] max-w-3xl">{t.registry.subtitle}</p>
      </section>

      {error && (
        <div className="rounded-lg border border-[#ff6f7d]/50 bg-[#ff6f7d]/10 p-4 flex items-center justify-between gap-3 text-sm text-[#ff6f7d]">
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </span>
          <button
            type="button"
            onClick={() => void loadAll()}
            className="text-xs underline cursor-pointer shrink-0"
          >
            {t.registry.rescan}
          </button>
        </div>
      )}

      {/* Flagged Threats */}
      <section className="rounded-lg border border-[#223149] bg-[#101827] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#223149]">
          <h2 className="text-sm font-semibold text-[#edf3ff]">{t.registry.threatsHeading}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#0d1b2b] text-[#91a2bd] border-b border-[#223149]">
              <tr>
                <th className="px-4 py-2.5 text-start font-medium">{t.registry.colIdentifier}</th>
                <th className="px-4 py-2.5 text-start font-medium">{t.registry.colType}</th>
                <th className="px-4 py-2.5 text-start font-medium">{t.registry.colSeverity}</th>
                <th className="px-4 py-2.5 text-start font-medium">{t.registry.colEvidence}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#223149]">
              {loading ? (
                [1, 2, 3].map((rowIdx) => (
                  <tr key={rowIdx} className="h-11 animate-pulse">
                    <td colSpan={4} className="px-4 py-2.5">
                      <div className="h-4 rounded bg-[#080d18]" />
                    </td>
                  </tr>
                ))
              ) : (
                threats.map((th) => (
                  <tr key={th.id} className="h-11 hover:bg-[#131f31]">
                    <td className="px-4 py-2.5 font-mono" dir="ltr">
                      {th.identifier.startsWith('0x') ? (
                        <button
                          type="button"
                          onClick={() => onInspectAddress(th.identifier)}
                          className="text-[#ff6f7d] hover:underline cursor-pointer"
                        >
                          {th.identifier}
                        </button>
                      ) : (
                        <span className="text-[#ff6f7d]">{th.identifier}</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[#91a2bd]">{th.threatType}</td>
                    <td className="px-4 py-2.5 text-[#ff6f7d] font-semibold uppercase">
                      {t.severity[th.severity as 'high' | 'medium' | 'info'] || th.severity}
                    </td>
                    <td className="px-4 py-2.5 text-[#edf3ff]">
                      <div className="font-medium">{th.label}</div>
                      <div className="text-[#91a2bd] text-[11px]">{th.evidenceSummary}</div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recent Scans History */}
      <section className="rounded-lg border border-[#223149] bg-[#101827] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#223149]">
          <h2 className="text-sm font-semibold text-[#edf3ff]">{t.registry.historyHeading}</h2>
        </div>
        {history.length === 0 ? (
          <div className="p-6 text-xs text-[#91a2bd]">{t.registry.emptyHistory}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#0d1b2b] text-[#91a2bd] border-b border-[#223149]">
                <tr>
                  <th className="px-4 py-2.5 text-start font-medium">{t.watchlist.colAddress}</th>
                  <th className="px-4 py-2.5 text-start font-medium">{t.registry.colVerdict}</th>
                  <th className="px-4 py-2.5 text-end font-medium">{t.registry.colChains}</th>
                  <th className="px-4 py-2.5 text-end font-medium">{t.registry.colDate}</th>
                  <th className="px-4 py-2.5 text-end font-medium">{t.watchlist.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#223149]">
                {history.map((h) => (
                  <tr key={h.id} className="h-11 hover:bg-[#131f31]">
                    <td className="px-4 py-2.5 font-mono text-[#edf3ff]" dir="ltr">
                      {h.address}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={
                          h.verdict === 'high_risk'
                            ? 'text-[#ff6f7d] font-semibold'
                            : h.verdict === 'caution'
                            ? 'text-[#ffbd59] font-medium'
                            : 'text-[#35d49a]'
                        }
                      >
                        {t.verdicts[h.verdict]}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-end font-mono tabular-nums text-[#91a2bd]">
                      {h.chainsScanned}
                    </td>
                    <td className="px-4 py-2.5 text-end font-mono tabular-nums text-[#91a2bd]">
                      {new Date(h.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 text-end">
                      <button
                        type="button"
                        onClick={() => onInspectAddress(h.address)}
                        className="text-[#35d5e8] hover:underline cursor-pointer"
                      >
                        {t.registry.rescan}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Core 9 Chains RPC Health */}
      <section className="rounded-lg border border-[#223149] bg-[#101827] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#223149]">
          <h2 className="text-sm font-semibold text-[#edf3ff]">{t.registry.networksHeading}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#0d1b2b] text-[#91a2bd] border-b border-[#223149]">
              <tr>
                <th className="px-4 py-2.5 text-start font-medium">{t.inspector.colNetwork}</th>
                <th className="px-4 py-2.5 text-start font-medium">{t.inspector.colStatus}</th>
                <th className="px-4 py-2.5 text-end font-medium">{t.registry.colHeight}</th>
                <th className="px-4 py-2.5 text-end font-medium">{t.registry.colLatency}</th>
                <th className="px-4 py-2.5 text-end font-medium">{t.watchlist.colActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#223149]">
              {networks.map((net) => (
                <tr key={net.slug} className="h-11 hover:bg-[#131f31]">
                  <td className="px-4 py-2.5 font-medium text-[#edf3ff]">
                    {net.name} · <span className="font-mono text-[#91a2bd]">{net.symbol}</span>
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={
                        net.status === 'connected'
                          ? 'text-[#35d49a]'
                          : net.status === 'degraded'
                          ? 'text-[#ffbd59]'
                          : 'text-[#ff6f7d]'
                      }
                    >
                      {net.status === 'connected'
                        ? t.sidebar.liveMonitorActive
                        : net.status === 'degraded'
                        ? t.verdicts.caution
                        : t.verdicts.high_risk}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-end font-mono tabular-nums text-[#edf3ff]">
                    {net.lastBlockHeight || '—'}
                  </td>
                  <td className="px-4 py-2.5 text-end font-mono tabular-nums text-[#91a2bd]">
                    {net.lastLatencyMs !== null ? `${net.lastLatencyMs} ms` : '—'}
                  </td>
                  <td className="px-4 py-2.5 text-end">
                    <button
                      type="button"
                      onClick={() => void handleProbe(net.slug)}
                      disabled={probingSlug === net.slug}
                      className="text-[#35d5e8] hover:underline inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${probingSlug === net.slug ? 'animate-spin' : ''}`}
                      />
                      <span>{t.registry.probeNetwork}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
