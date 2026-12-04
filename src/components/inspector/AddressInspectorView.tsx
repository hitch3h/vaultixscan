import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  ExternalLink,
  KeyRound,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { InspectorTranslations } from '../../i18n/translations';
import { inspectorApi } from '../../lib/inspectorApi';
import type { AddressInspectionReport, SupportedLanguage } from '../../types/inspector';

interface Props {
  t: InspectorTranslations;
  lang: SupportedLanguage;
  initialAddress?: string;
  autoScanNonce?: number;
  onAddWatchlist: (address: string) => void;
  onCheckApprovals: (address: string) => void;
  onScanComplete?: () => void;
}

function detectFormatPreview(addr: string): string | null {
  const s = addr.trim();
  if (!s) return null;
  if (/^0x[a-fA-F0-9]{40}$/.test(s)) return 'EVM (ETH / BSC / POL / ARB / OP / AVAX)';
  if (/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(s)) return 'TRON (TRC-20)';
  if (/^(bc1|1|3)[a-zA-HJ-NP-Z0-9]{24,62}$/.test(s)) return 'Bitcoin (UTXO)';
  if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s)) return 'Solana (SPL)';
  return null;
}

export const AddressInspectorView: React.FC<Props> = ({
  t,
  initialAddress,
  autoScanNonce,
  onAddWatchlist,
  onCheckApprovals,
  onScanComplete,
}) => {
  const [address, setAddress] = useState(initialAddress || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<AddressInspectionReport | null>(null);
  const [expandedChainSlug, setExpandedChainSlug] = useState<string | null>(null);

  React.useEffect(() => {
    if (initialAddress && initialAddress.trim()) {
      setAddress(initialAddress);
      if (autoScanNonce && autoScanNonce > 0) {
        void runScan(initialAddress);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialAddress, autoScanNonce]);

  const detectedPreview = useMemo(() => detectFormatPreview(address), [address]);

  const runScan = async (target?: string) => {
    const query = (target ?? address).trim();
    if (!query) return;
    setAddress(query);
    setLoading(true);
    setError(null);
    try {
      const res = await inspectorApi.scanAddress(query);
      setReport(res);
      const firstInteresting =
        res.chains.find((c) => c.tokens.length > 0 || c.recentTxs.length > 0) || res.chains[0];
      setExpandedChainSlug(firstInteresting?.networkSlug || null);
      onScanComplete?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.verdicts.high_risk);
    } finally {
      setLoading(false);
    }
  };

  const verdictStyle = (v: AddressInspectionReport['verdict']) => {
    if (v === 'high_risk') return 'text-[#ff6f7d] border-[#ff6f7d]/40 bg-[#ff6f7d]/10';
    if (v === 'caution') return 'text-[#ffbd59] border-[#ffbd59]/40 bg-[#ffbd59]/10';
    return 'text-[#35d49a] border-[#35d49a]/40 bg-[#35d49a]/10';
  };

  const severityColor = (sev: 'high' | 'medium' | 'info') => {
    if (sev === 'high') return 'text-[#ff6f7d]';
    if (sev === 'medium') return 'text-[#ffbd59]';
    return 'text-[#35d5e8]';
  };

  const allSpamTokens = useMemo(() => {
    if (!report) return [];
    return report.chains.flatMap((c) =>
      c.tokens
        .filter((tok) => tok.isSpam)
        .map((tok) => ({ ...tok, networkName: c.networkName, networkSlug: c.networkSlug }))
    );
  }, [report]);

  return (
    <div className="space-y-6">
      {/* Main Search & Input Bar */}
      <section className="rounded-lg border border-[#223149] bg-[#101827] p-5 md:p-6">
        <div className="max-w-3xl">
          <h1 className="balance-text text-xl md:text-2xl font-semibold text-[#edf3ff]">
            {t.inspector.title}
          </h1>
          <p className="mt-1.5 text-sm text-[#91a2bd] leading-relaxed">
            {t.inspector.subtitle}
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runScan();
          }}
          className="mt-5 flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <input
              type="text"
              dir="ltr"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={t.inspector.addressPlaceholder}
              className="w-full h-11 rounded-md border border-[#223149] bg-[#080d18] px-4 font-mono text-sm text-[#edf3ff] placeholder:text-[#5c6f8d] focus:border-[#35d5e8] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !address.trim()}
            className="h-11 px-6 rounded-md bg-[#35d5e8] text-[#080d18] text-sm font-semibold hover:bg-[#5ce0f0] disabled:opacity-50 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>{loading ? t.inspector.scanningButton : t.inspector.scanButton}</span>
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#91a2bd]">
          <div className="flex flex-wrap items-center gap-2">
            <span>{t.inspector.quickExamplesLabel}</span>
            <button
              type="button"
              onClick={() => void runScan('0x426a79889EC65C8f717A22d8c3926aB8806D5f92')}
              className="font-mono text-[#35d5e8] hover:underline whitespace-nowrap cursor-pointer"
            >
              0x426a...5f92 (Sweeper)
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => void runScan('0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045')}
              className="font-mono text-[#35d5e8] hover:underline whitespace-nowrap cursor-pointer"
            >
              0xd8dA...6045 (EVM)
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => void runScan('TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t')}
              className="font-mono text-[#35d5e8] hover:underline whitespace-nowrap cursor-pointer"
            >
              TR7NHq...Lj6t (TRON)
            </button>
          </div>
          {detectedPreview && (
            <div className="font-mono text-[#edf3ff]">
              {t.inspector.autoDetected}: {detectedPreview}
            </div>
          )}
        </div>
      </section>

      {/* Error State */}
      {error && (
        <div className="rounded-lg border border-[#ff6f7d]/50 bg-[#ff6f7d]/10 p-4 flex items-start gap-3 text-sm text-[#ff6f7d]">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="space-y-4 animate-pulse">
          <div className="h-24 rounded-lg border border-[#223149] bg-[#101827]" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-20 rounded-lg border border-[#223149] bg-[#101827]" />
            ))}
          </div>
          <div className="h-64 rounded-lg border border-[#223149] bg-[#101827]" />
        </div>
      )}

      {/* Empty State */}
      {!loading && !report && !error && (
        <div className="rounded-lg border border-[#223149] bg-[#101827] p-10 text-center">
          <ShieldCheck className="w-10 h-10 text-[#35d5e8] mx-auto mb-3" />
          <h2 className="text-base font-semibold text-[#edf3ff]">{t.inspector.emptyTitle}</h2>
          <p className="mt-1.5 text-sm text-[#91a2bd] max-w-xl mx-auto">
            {t.inspector.emptyBody}
          </p>
        </div>
      )}

      {/* Populated Forensic Report */}
      {!loading && report && (
        <>
          {/* Verdict & Action Strip */}
          <section className="rounded-lg border border-[#223149] bg-[#101827] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <span
                  className={`inline-flex items-center gap-2 px-3 py-1 rounded-md border text-xs font-semibold ${verdictStyle(
                    report.verdict
                  )}`}
                >
                  {report.verdict === 'high_risk' ? (
                    <ShieldAlert className="w-4 h-4" />
                  ) : report.verdict === 'caution' ? (
                    <AlertTriangle className="w-4 h-4" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  <span>{t.verdicts[report.verdict]}</span>
                </span>
                <span className="text-xs text-[#91a2bd] font-mono tabular-nums">
                  {report.chainFamily.toUpperCase()} · {new Date(report.scannedAt).toLocaleTimeString()}
                </span>
              </div>
              <div className="font-mono text-sm text-[#edf3ff] break-all" dir="ltr">
                {report.normalizedAddress}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => onAddWatchlist(report.normalizedAddress)}
                className="h-9 px-4 rounded-md border border-[#223149] bg-[#0d1b2b] hover:border-[#35d5e8] text-xs font-medium text-[#edf3ff] inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-[#35d5e8]" />
                <span>{t.inspector.pinToWatchlist}</span>
              </button>
              {report.chainFamily === 'evm' && (
                <button
                  type="button"
                  onClick={() => onCheckApprovals(report.normalizedAddress)}
                  className="h-9 px-4 rounded-md border border-[#223149] bg-[#0d1b2b] hover:border-[#35d5e8] text-xs font-medium text-[#edf3ff] inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5 text-[#35d5e8]" />
                  <span>{t.inspector.checkApprovalsAction}</span>
                </button>
              )}
            </div>
          </section>

          {/* 4-Column Quantitative Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-lg border border-[#223149] bg-[#101827] p-4">
              <div className="text-xs text-[#91a2bd]">{t.inspector.summaryChainsScanned}</div>
              <div className="mt-1.5 font-mono text-2xl font-semibold text-[#edf3ff] tabular-nums">
                {report.chains.length}
              </div>
            </div>
            <div className="rounded-lg border border-[#223149] bg-[#101827] p-4">
              <div className="text-xs text-[#91a2bd]">{t.inspector.summaryFindings}</div>
              <div className="mt-1.5 font-mono text-2xl font-semibold text-[#edf3ff] tabular-nums">
                {report.findings.length}
              </div>
            </div>
            <div className="rounded-lg border border-[#223149] bg-[#101827] p-4">
              <div className="text-xs text-[#91a2bd]">{t.inspector.summarySpamTokens}</div>
              <div
                className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${
                  report.totalSpamTokens > 0 ? 'text-[#ffbd59]' : 'text-[#edf3ff]'
                }`}
              >
                {report.totalSpamTokens}
              </div>
            </div>
            <div className="rounded-lg border border-[#223149] bg-[#101827] p-4">
              <div className="text-xs text-[#91a2bd]">{t.inspector.summaryEip7702}</div>
              <div
                className={`mt-1.5 text-lg font-semibold ${
                  report.eip7702Detected ? 'text-[#ff6f7d]' : 'text-[#35d49a]'
                }`}
              >
                {report.eip7702Detected ? t.inspector.yes : t.inspector.no}
              </div>
            </div>
          </div>

          {/* Forensic Findings */}
          <section className="rounded-lg border border-[#223149] bg-[#101827]">
            <div className="px-5 py-3.5 border-b border-[#223149]">
              <h2 className="text-sm font-semibold text-[#edf3ff]">
                {t.inspector.findingsHeading}
              </h2>
            </div>
            <div className="divide-y divide-[#223149]">
              {report.findings.map((finding) => {
                const copy = t.findings[finding.code];
                return (
                  <div key={finding.id} className="p-4 md:px-5 flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className={`font-semibold ${severityColor(finding.severity)}`}>
                          {t.severity[finding.severity]}
                        </span>
                        <span className="text-[#5c6f8d]" aria-hidden="true">·</span>
                        <span className="font-mono text-[#91a2bd]">
                          {finding.networkSlug.toUpperCase()}
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-[#edf3ff]">
                        {copy?.title || finding.code}
                      </div>
                      <p className="text-xs text-[#91a2bd] leading-relaxed">
                        {copy?.desc}
                      </p>
                      {finding.data && Object.keys(finding.data).length > 0 && (
                        <div className="pt-1 font-mono text-xs text-[#35d5e8] break-all">
                          {Object.entries(finding.data)
                            .filter(([, v]) => v !== null && v !== undefined && v !== '')
                            .map(([k, v]) => `${k}: ${String(v)}`)
                            .join(' · ')}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Spam Token Warning */}
          {allSpamTokens.length > 0 && (
            <section className="rounded-lg border border-[#ffbd59]/40 bg-[#ffbd59]/5 p-5 space-y-3">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#ffbd59] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-[#ffbd59]">
                    {t.inspector.tokensSectionHeading}
                  </h3>
                  <p className="text-xs text-[#edf3ff]/80 mt-1">{t.inspector.spamWarningBanner}</p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="text-[#91a2bd] border-b border-[#223149]">
                    <tr>
                      <th className="py-2 text-start font-medium">{t.inspector.colNetwork}</th>
                      <th className="py-2 text-start font-medium">{t.approvals.colToken}</th>
                      <th className="py-2 text-start font-medium">{t.inspector.colCounterparty}</th>
                      <th className="py-2 text-end font-medium">{t.inspector.colAmount}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#223149]/60">
                    {allSpamTokens.map((tok, idx) => (
                      <tr key={`${tok.contractAddress}-${idx}`} className="h-10">
                        <td className="py-2 text-[#edf3ff]">{tok.networkName}</td>
                        <td className="py-2 text-[#ff6f7d] font-medium">
                          {tok.symbol} · {tok.name}
                        </td>
                        <td className="py-2 font-mono text-[#91a2bd]" dir="ltr">
                          {tok.contractAddress}
                        </td>
                        <td className="py-2 text-end font-mono tabular-nums text-[#edf3ff]">
                          {tok.balance}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Multi-Chain Balances & State Table */}
          <section className="rounded-lg border border-[#223149] bg-[#101827] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#223149]">
              <h2 className="text-sm font-semibold text-[#edf3ff]">
                {t.inspector.chainsTableHeading}
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#0d1b2b] text-[#91a2bd] border-b border-[#223149]">
                  <tr>
                    <th className="px-4 py-2.5 text-start font-medium">{t.inspector.colNetwork}</th>
                    <th className="px-4 py-2.5 text-start font-medium">{t.inspector.colAccountType}</th>
                    <th className="px-4 py-2.5 text-end font-medium">{t.inspector.colBalance}</th>
                    <th className="px-4 py-2.5 text-end font-medium">{t.inspector.colTxCount}</th>
                    <th className="px-4 py-2.5 text-end font-medium">{t.inspector.colTokens}</th>
                    <th className="px-4 py-2.5 text-end font-medium">{t.inspector.colAction}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#223149]">
                  {report.chains.map((ch) => {
                    const hasDetails = ch.tokens.length > 0 || ch.recentTxs.length > 0;
                    const isExpanded = hasDetails && expandedChainSlug === ch.networkSlug;
                    return (
                      <React.Fragment key={ch.networkSlug}>
                        <tr
                          onClick={() => {
                            if (hasDetails) {
                              setExpandedChainSlug(isExpanded ? null : ch.networkSlug);
                            }
                          }}
                          className={`h-11 transition-colors ${
                            hasDetails ? 'hover:bg-[#131f31] cursor-pointer' : 'hover:bg-[#131f31]/40'
                          }`}
                        >
                          <td className="px-4 py-2.5 font-medium text-[#edf3ff] whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5">
                              {hasDetails ? (
                                isExpanded ? (
                                  <ChevronUp className="w-3.5 h-3.5 text-[#35d5e8]" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5 text-[#91a2bd]" />
                                )
                              ) : null}
                              <span>{ch.networkName}</span>
                            </span>
                            {!ch.ok && (
                              <span className="ms-2 text-[#ff6f7d] text-[11px]">
                                ({ch.error || t.verdicts.high_risk})
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 whitespace-nowrap">
                            <span
                              className={
                                ch.accountType === 'eip7702_delegated'
                                  ? 'text-[#ff6f7d] font-medium'
                                  : 'text-[#91a2bd]'
                              }
                            >
                              {t.inspector.accountTypes[ch.accountType]}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-end font-mono tabular-nums text-[#edf3ff] whitespace-nowrap">
                            {ch.nativeBalance} {ch.symbol}
                          </td>
                          <td className="px-4 py-2.5 text-end font-mono tabular-nums text-[#91a2bd]">
                            {ch.txCount ?? '—'}
                          </td>
                          <td className="px-4 py-2.5 text-end font-mono tabular-nums text-[#edf3ff]">
                            {ch.tokens.length}
                            {ch.spamTokensCount > 0 && (
                              <span className="ms-1.5 text-[#ffbd59]">
                                ({ch.spamTokensCount} {t.inspector.summarySpamTokens})
                              </span>
                            )}
                          </td>
                          <td
                            className="px-4 py-2.5 text-end whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <a
                              href={ch.explorerAddressUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[#35d5e8] hover:underline"
                            >
                              <span>{t.inspector.viewExplorer}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </td>
                        </tr>
                        {isExpanded && (ch.tokens.length > 0 || ch.recentTxs.length > 0) && (
                          <tr className="bg-[#080d18]">
                            <td colSpan={6} className="px-5 py-4 space-y-4">
                              {ch.tokens.filter((tok) => !tok.isSpam).length > 0 && (
                                <div>
                                  <div className="text-xs font-medium text-[#91a2bd] mb-2">
                                    {t.inspector.tokensSectionHeading} · {ch.networkName}
                                  </div>
                                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                                    {ch.tokens
                                      .filter((tok) => !tok.isSpam)
                                      .map((tok, i) => (
                                        <div
                                          key={`${tok.contractAddress}-${i}`}
                                          className="flex items-center justify-between px-3 py-2 rounded border border-[#223149] bg-[#101827] text-xs"
                                        >
                                          <span className="font-medium text-[#edf3ff]">
                                            {tok.symbol}
                                          </span>
                                          <span className="font-mono tabular-nums text-[#35d5e8]">
                                            {tok.balance}
                                          </span>
                                        </div>
                                      ))}
                                  </div>
                                </div>
                              )}

                              {ch.recentTxs.length > 0 && (
                                <div>
                                  <div className="text-xs font-medium text-[#91a2bd] mb-2">
                                    {t.inspector.recentTxsHeading} · {ch.networkName}
                                  </div>
                                  <div className="overflow-x-auto">
                                    <table className="w-full text-xs">
                                      <thead className="text-[#91a2bd] border-b border-[#223149]">
                                        <tr>
                                          <th className="py-1.5 text-start font-medium">
                                            {t.inspector.colTxHash}
                                          </th>
                                          <th className="py-1.5 text-start font-medium">
                                            {t.inspector.colDirection}
                                          </th>
                                          <th className="py-1.5 text-start font-medium">
                                            {t.inspector.colCounterparty}
                                          </th>
                                          <th className="py-1.5 text-end font-medium">
                                            {t.inspector.colAmount}
                                          </th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-[#223149]/50">
                                        {ch.recentTxs.slice(0, 8).map((tx) => (
                                          <tr key={tx.txHash} className="h-9">
                                            <td className="py-1.5 font-mono" dir="ltr">
                                              <a
                                                href={tx.explorerUrl}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="text-[#35d5e8] hover:underline"
                                              >
                                                {tx.txHash.slice(0, 14)}...
                                              </a>
                                            </td>
                                            <td className="py-1.5 uppercase text-[#91a2bd]">
                                              {tx.direction}
                                            </td>
                                            <td className="py-1.5 font-mono" dir="ltr">
                                              <span
                                                className={
                                                  tx.isFlaggedCounterparty
                                                    ? 'text-[#ff6f7d] font-semibold'
                                                    : 'text-[#edf3ff]'
                                                }
                                              >
                                                {tx.direction === 'out' ? tx.to : tx.from}
                                              </span>
                                            </td>
                                            <td className="py-1.5 text-end font-mono tabular-nums text-[#edf3ff]">
                                              {tx.valueFormatted} {tx.symbol}
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
};
