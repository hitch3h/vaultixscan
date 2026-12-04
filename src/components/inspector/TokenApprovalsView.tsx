import React, { useMemo, useState } from 'react';
import { AlertTriangle, ExternalLink, KeyRound, Search, ShieldCheck } from 'lucide-react';
import type { InspectorTranslations } from '../../i18n/translations';
import { inspectorApi } from '../../lib/inspectorApi';
import type { ApprovalsScanResult } from '../../types/inspector';

interface Props {
  t: InspectorTranslations;
  initialAddress?: string;
}

export const TokenApprovalsView: React.FC<Props> = ({ t, initialAddress }) => {
  const [address, setAddress] = useState(initialAddress || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ApprovalsScanResult | null>(null);
  const [filter, setFilter] = useState<'all' | 'high' | 'unlimited'>('all');

  React.useEffect(() => {
    if (initialAddress && initialAddress !== address) {
      setAddress(initialAddress);
    }
  }, [initialAddress]);

  const handleScan = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const clean = address.trim();
    if (!clean) return;
    setLoading(true);
    setError(null);
    try {
      const res = await inspectorApi.scanApprovals(clean);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.approvals.noApprovalsFound);
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    if (!data) return [];
    if (filter === 'high') return data.approvals.filter((a) => a.riskLevel === 'high');
    if (filter === 'unlimited') return data.approvals.filter((a) => a.isUnlimited);
    return data.approvals;
  }, [data, filter]);

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-[#223149] bg-[#101827] p-5 md:p-6">
        <h1 className="balance-text text-xl md:text-2xl font-semibold text-[#edf3ff]">
          {t.approvals.title}
        </h1>
        <p className="mt-1.5 text-sm text-[#91a2bd] max-w-3xl">{t.approvals.subtitle}</p>

        <form onSubmit={handleScan} className="mt-5 flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            dir="ltr"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder={t.approvals.addressPlaceholder}
            className="flex-1 h-11 rounded-md border border-[#223149] bg-[#080d18] px-4 font-mono text-sm text-[#edf3ff] placeholder:text-[#5c6f8d] focus:border-[#35d5e8] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !address.trim()}
            className="h-11 px-6 rounded-md bg-[#35d5e8] text-[#080d18] text-sm font-semibold hover:bg-[#5ce0f0] disabled:opacity-50 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>{loading ? t.approvals.scanningButton : t.approvals.scanButton}</span>
          </button>
        </form>
      </section>

      {error && (
        <div className="rounded-lg border border-[#ff6f7d]/50 bg-[#ff6f7d]/10 p-4 flex items-center gap-3 text-sm text-[#ff6f7d]">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading && (
        <div className="space-y-4 animate-pulse">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 rounded-lg border border-[#223149] bg-[#101827]" />
            ))}
          </div>
          <div className="h-56 rounded-lg border border-[#223149] bg-[#101827]" />
        </div>
      )}

      {!loading && !data && !error && (
        <div className="rounded-lg border border-[#223149] bg-[#101827] p-10 text-center">
          <KeyRound className="w-10 h-10 text-[#35d5e8] mx-auto mb-3" />
          <h2 className="text-base font-semibold text-[#edf3ff]">{t.approvals.emptyTitle}</h2>
          <p className="mt-1.5 text-sm text-[#91a2bd] max-w-xl mx-auto">
            {t.approvals.emptyBody}
          </p>
        </div>
      )}

      {!loading && data && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-lg border border-[#223149] bg-[#101827] p-4">
              <div className="text-xs text-[#91a2bd]">{t.approvals.totalActive}</div>
              <div className="mt-1.5 font-mono text-2xl font-semibold text-[#edf3ff] tabular-nums">
                {data.approvals.length}
              </div>
            </div>
            <div className="rounded-lg border border-[#223149] bg-[#101827] p-4">
              <div className="text-xs text-[#91a2bd]">{t.approvals.unlimitedCount}</div>
              <div
                className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${
                  data.unlimitedCount > 0 ? 'text-[#ffbd59]' : 'text-[#edf3ff]'
                }`}
              >
                {data.unlimitedCount}
              </div>
            </div>
            <div className="rounded-lg border border-[#223149] bg-[#101827] p-4">
              <div className="text-xs text-[#91a2bd]">{t.approvals.flaggedCount}</div>
              <div
                className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${
                  data.flaggedCount > 0 ? 'text-[#ff6f7d]' : 'text-[#35d49a]'
                }`}
              >
                {data.flaggedCount}
              </div>
            </div>
          </div>

          <section className="rounded-lg border border-[#223149] bg-[#101827] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#223149] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 bg-[#080d18] rounded-md border border-[#223149]">
                <button
                  type="button"
                  onClick={() => setFilter('all')}
                  className={`px-3 py-1 text-xs font-medium rounded whitespace-nowrap cursor-pointer ${
                    filter === 'all' ? 'bg-[#1a263b] text-[#edf3ff]' : 'text-[#91a2bd]'
                  }`}
                >
                  {t.approvals.filterAll}
                </button>
                <button
                  type="button"
                  onClick={() => setFilter('high')}
                  className={`px-3 py-1 text-xs font-medium rounded whitespace-nowrap cursor-pointer ${
                    filter === 'high' ? 'bg-[#1a263b] text-[#ff6f7d]' : 'text-[#91a2bd]'
                  }`}
                >
                  {t.approvals.filterHighRisk}
                </button>
                <button
                  type="button"
                  onClick={() => setFilter('unlimited')}
                  className={`px-3 py-1 text-xs font-medium rounded whitespace-nowrap cursor-pointer ${
                    filter === 'unlimited' ? 'bg-[#1a263b] text-[#ffbd59]' : 'text-[#91a2bd]'
                  }`}
                >
                  {t.approvals.filterUnlimited}
                </button>
              </div>
              <div className="text-xs font-mono text-[#91a2bd]" dir="ltr">
                {data.address}
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="p-8 text-center">
                <ShieldCheck className="w-8 h-8 text-[#35d49a] mx-auto mb-2" />
                <p className="text-sm text-[#91a2bd]">{t.approvals.noApprovalsFound}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-[#0d1b2b] text-[#91a2bd] border-b border-[#223149]">
                    <tr>
                      <th className="px-4 py-2.5 text-start font-medium">{t.approvals.colNetwork}</th>
                      <th className="px-4 py-2.5 text-start font-medium">{t.approvals.colToken}</th>
                      <th className="px-4 py-2.5 text-start font-medium">{t.approvals.colSpender}</th>
                      <th className="px-4 py-2.5 text-end font-medium">{t.approvals.colAllowance}</th>
                      <th className="px-4 py-2.5 text-start font-medium">{t.approvals.colRisk}</th>
                      <th className="px-4 py-2.5 text-end font-medium">{t.approvals.colRevoke}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#223149]">
                    {filtered.map((ap) => (
                      <tr key={ap.id} className="h-11 hover:bg-[#131f31]">
                        <td className="px-4 py-2.5 text-[#edf3ff] whitespace-nowrap">
                          {ap.networkName}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-[#edf3ff] whitespace-nowrap">
                          {ap.tokenSymbol}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="text-[#edf3ff] font-medium">{ap.spenderLabel}</div>
                          <div className="font-mono text-[11px] text-[#91a2bd]" dir="ltr">
                            {ap.spenderAddress}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-end font-mono tabular-nums text-[#ffbd59] whitespace-nowrap">
                          {ap.allowanceFormatted}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <span
                            className={
                              ap.riskLevel === 'high'
                                ? 'text-[#ff6f7d] font-semibold'
                                : ap.riskLevel === 'medium'
                                ? 'text-[#ffbd59] font-medium'
                                : 'text-[#35d49a]'
                            }
                          >
                            {ap.riskLevel === 'high'
                              ? t.severity.high
                              : ap.riskLevel === 'medium'
                              ? t.severity.medium
                              : t.verdicts.clean}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-end whitespace-nowrap">
                          <a
                            href={ap.revokeUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[#35d5e8] hover:underline"
                          >
                            <span>{t.approvals.revokeLink}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Official Explorer Approval Checker Links */}
          <section className="rounded-lg border border-[#223149] bg-[#101827] p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#edf3ff]">
              {t.approvals.explorerRevokeHeading}
            </h3>
            <p className="text-xs text-[#91a2bd]">{t.approvals.explorerRevokeDesc}</p>
            <div className="flex flex-wrap gap-3 pt-1">
              {data.explorerLinks.map((link) => (
                <a
                  key={link.networkSlug}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2 rounded-md border border-[#223149] bg-[#080d18] hover:border-[#35d5e8] text-xs font-medium text-[#edf3ff] inline-flex items-center gap-2 whitespace-nowrap"
                >
                  <span>{link.networkName}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#35d5e8]" />
                </a>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
