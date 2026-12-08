import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  FileDown,
  Globe,
  Lock,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  Wallet,
  XCircle,
} from 'lucide-react';
import { interpolate } from '../../i18n';
import { getWalletCheckerStrings } from '../../i18n/walletCheckerLabels';
import {
  detectWalletAddress,
  runClientWalletCheck,
  type CheckBadgeStatus,
  type LikelyHackedStatus,
  type WalletCheckReport,
  type WalletRiskLevel,
} from '../../services/clientWalletChecker';
import type { SupportedLanguage } from '../../types/vaultix';

interface WalletCheckerViewProps {
  lang: SupportedLanguage;
}

const RISK_STYLES: Record<
  WalletRiskLevel,
  { badge: string; border: string; accent: string }
> = {
  safe: {
    badge: 'text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700/60 bg-emerald-50 dark:bg-emerald-950/60',
    border: 'border-emerald-200 dark:border-emerald-700/60',
    accent: 'text-emerald-700 dark:text-emerald-400',
  },
  low: {
    badge: 'text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-700/60 bg-sky-50 dark:bg-sky-950/60',
    border: 'border-sky-200 dark:border-sky-700/60',
    accent: 'text-sky-700 dark:text-sky-400',
  },
  medium: {
    badge: 'text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/60',
    border: 'border-amber-200 dark:border-amber-700/60',
    accent: 'text-amber-700 dark:text-amber-400',
  },
  high: {
    badge: 'text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-700/60 bg-orange-50 dark:bg-orange-950/60',
    border: 'border-orange-300 dark:border-orange-700/70',
    accent: 'text-orange-700 dark:text-orange-400',
  },
  critical: {
    badge: 'text-red-700 dark:text-red-300 border-red-300 dark:border-red-700/70 bg-red-50 dark:bg-red-950/60',
    border: 'border-red-300 dark:border-red-700/70',
    accent: 'text-red-700 dark:text-red-400',
  },
  unknown: {
    badge: 'text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800',
    border: 'border-slate-300 dark:border-slate-700',
    accent: 'text-slate-700 dark:text-slate-300',
  },
};

const HACKED_STYLES: Record<LikelyHackedStatus, string> = {
  YES: 'text-red-700 dark:text-red-300 border-red-300 dark:border-red-700/70 bg-red-50 dark:bg-red-950/60',
  NO: 'text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700/60 bg-emerald-50 dark:bg-emerald-950/60',
  UNKNOWN: 'text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/60',
};

function StatusSymbol({ status }: { status: CheckBadgeStatus }) {
  if (status === 'pass') {
    return (
      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true">
        <span>✅</span>
        <CheckCircle2 className="w-4 h-4 hidden sm:inline" />
      </span>
    );
  }
  if (status === 'warn') {
    return (
      <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true">
        <span>⚠️</span>
        <AlertTriangle className="w-4 h-4 hidden sm:inline" />
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 shrink-0" aria-hidden="true">
      <span>❌</span>
      <XCircle className="w-4 h-4 hidden sm:inline" />
    </span>
  );
}

function formatBal(val: number | null, unit: string, fallback: string): string {
  if (val === null || !Number.isFinite(val)) return fallback;
  const formatted = val >= 100 ? val.toFixed(2) : val >= 1 ? val.toFixed(4) : val.toFixed(6);
  return `${formatted}${unit ? ` ${unit}` : ''}`;
}

function formatIsoDate(iso: string | null, fallback: string, lang: SupportedLanguage): string {
  if (!iso) return fallback;
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return fallback;
  return new Date(ms).toLocaleString(lang);
}

export const WalletCheckerView: React.FC<WalletCheckerViewProps> = ({ lang }) => {
  const [addressInput, setAddressInput] = useState('');
  const [evmChain, setEvmChain] = useState<'ETH' | 'BSC' | 'POLYGON'>('ETH');
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<WalletCheckReport | null>(null);
  const [copied, setCopied] = useState(false);

  const ws = getWalletCheckerStrings(lang);

  const liveDetection = useMemo(
    () => detectWalletAddress(addressInput, evmChain),
    [addressInput, evmChain]
  );

  const runCheck = async (targetAddr?: string, chainOverride?: 'ETH' | 'BSC' | 'POLYGON') => {
    const clean = (targetAddr ?? addressInput).trim();
    if (!clean) return;
    const chosenEvm = chainOverride ?? evmChain;
    setAddressInput(clean);
    if (chainOverride) setEvmChain(chainOverride);
    setLoading(true);
    setCopied(false);

    try {
      const res = await runClientWalletCheck(clean, chosenEvm);
      setReport(res);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setAddressInput('');
    setReport(null);
    setCopied(false);
  };

  const safeChecks = Array.isArray(report?.checks) ? report.checks : [];
  const safeReasonKeys = Array.isArray(report?.hackedReasonKeys) ? report.hackedReasonKeys : [];
  const isHighOrHacked =
    report?.likelyHacked === 'YES' ||
    report?.riskLevel === 'high' ||
    report?.riskLevel === 'critical';
  const recommendations = isHighOrHacked ? ws.journal.recsHacked : ws.journal.recsGeneral;
  const safeRecommendations = Array.isArray(recommendations) ? recommendations : [];

  const safeApprovals = Array.isArray(report?.blockchain?.approvals)
    ? report.blockchain.approvals
    : [];

  const formatDrainSummaryLine = (): string => {
    const bc = report?.blockchain;
    if (!bc || !bc.available) {
      return interpolate(ws.blockchainUnavailableBanner, {
        reason: bc?.unavailableReason || ws.summaryFields.notAvailable,
      });
    }
    const balStr =
      bc.currentBalance !== null
        ? bc.currentBalance >= 100
          ? bc.currentBalance.toFixed(2)
          : bc.currentBalance.toFixed(6)
        : '0';
    if (bc.suddenSingleTxDrain && bc.lastOutgoingTx) {
      return interpolate(ws.summaryFields.drainSuddenNumbers, {
        pct: bc.suddenDrainPercent ?? 95,
        val: bc.lastOutgoingTx.valueNative.toFixed(4),
        unit: bc.unit,
        bal: balStr,
        txCount: bc.txCount,
      });
    }
    if (bc.possibleEmptyActiveDrain) {
      return interpolate(ws.summaryFields.drainEmptyNumbers, {
        bal: balStr,
        unit: bc.unit,
        txCount: bc.txCount,
      });
    }
    return interpolate(ws.summaryFields.drainNoneNumbers, {
      bal: balStr,
      unit: bc.unit,
      txCount: bc.txCount,
    });
  };

  const formatLastTxSummaryLine = (): string => {
    const bc = report?.blockchain;
    if (!bc || !bc.available) return ws.summaryFields.notAvailable;
    if (bc.lastOutgoingTx) {
      const valStr = `${bc.lastOutgoingTx.valueNative.toFixed(6)} ${bc.unit}`;
      const pctStr =
        bc.lastOutgoingTx.percentOfPreBalance !== null
          ? ` (${bc.lastOutgoingTx.percentOfPreBalance}%)`
          : '';
      const toStr = bc.lastOutgoingTx.to ? ` → ${bc.lastOutgoingTx.to}` : '';
      const dateStr = bc.lastOutgoingTx.timestamp
        ? ` | ${formatIsoDate(bc.lastOutgoingTx.timestamp, '', lang)}`
        : '';
      return `${valStr}${pctStr}${toStr}${dateStr}`;
    }
    return formatIsoDate(bc.lastTxDate, ws.summaryFields.notAvailable, lang);
  };

  const formatCheckDetail = (detailKey: string, params?: Record<string, string | number>) => {
    const template = ws.checkDetails[detailKey] || detailKey;
    return params ? interpolate(template, params) : template;
  };

  const handleCopyReport = async () => {
    if (!report) return;
    const bc = report.blockchain;
    const rpcErrDisplay = !bc?.available
      ? bc?.unavailableReason || ws.summaryFields.notAvailable
      : bc?.rpcPrimaryError || ws.summaryFields.notAvailable;
    const unavailableText = interpolate(ws.blockchainUnavailableBanner, {
      reason: bc?.unavailableReason || ws.summaryFields.notAvailable,
    });

    const lines = [
      `=== ${ws.journal.docTitle} ===`,
      `${ws.journal.dateTime}: ${new Date(report.checkedAt).toLocaleString(lang)}`,
      `${ws.journal.maskedAddress}: ${report.maskedAddress}`,
      `${ws.journal.network}: ${report.detectedNetwork}`,
      `${ws.journal.riskLevel}: ${ws.riskLevels[report.riskLevel]?.label || report.riskLevel}`,
      `${ws.journal.hackedVerdict}: ${ws.journal.verdicts[report.likelyHacked]}`,
      `${ws.journal.rpcUsed}: ${bc?.rpcUsed || bc?.explorerName || ws.summaryFields.notAvailable}`,
      `${ws.journal.rpcError}: ${rpcErrDisplay}`,
      '',
      `${ws.journal.checksSummary}:`,
      ...safeChecks.map((c) => {
        const tag =
          c.status === 'pass'
            ? ws.journal.statusPass
            : c.status === 'warn'
            ? ws.journal.statusWarn
            : ws.journal.statusFail;
        return `  - [${tag}] ${ws.checkNames[c.id] || c.id}: ${formatCheckDetail(
          c.detailKey,
          c.detailParams
        )}`;
      }),
      '',
      `${ws.journal.blockchainSummary}:`,
      ...(bc?.available
        ? [
            `  - ${ws.journal.rpcUsed}: ${bc.rpcUsed || bc.explorerName}`,
            `  - ${ws.summaryFields.currentBalance}: ${formatBal(bc.currentBalance, bc.unit, ws.summaryFields.notAvailable)}`,
            `  - ${ws.journal.txCount}: ${bc.txCount}`,
            `  - ${ws.journal.lastTxAnalysis}: ${formatLastTxSummaryLine()}`,
            `  - ${ws.journal.drainResult}: ${formatDrainSummaryLine()}`,
            `  - ${ws.journal.approvalsFound}: ${
              safeApprovals.length > 0
                ? safeApprovals
                    .map(
                      (a) =>
                        `${a.tokenSymbol} → ${a.spender} (${a.spenderLabel}, ${
                          a.isUnlimited ? ws.summaryFields.approvalUnlimited : a.allowanceFormatted
                        }, ${
                          a.isKnownDex
                            ? ws.summaryFields.approvalDexBadge
                            : ws.summaryFields.approvalUnknownBadge
                        })`
                    )
                    .join(' | ')
                : ws.summaryFields.approvalsNoneFound
            }`,
          ]
        : [`  - ${unavailableText}`]),
      '',
      `${ws.journal.recommendationsTitle}:`,
      ...safeRecommendations.map((rec, idx) => `  ${idx + 1}. ${rec}`),
      '',
      `[${ws.seedWarningBody}]`,
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard restriction
    }
  };

  const handlePrintPdf = () => {
    try {
      window.print();
    } catch {
      // ignore print errors in headless iframes
    }
  };

  const sampleAddresses = [
    {
      label: ws.exampleLabels.cleanEth,
      value: '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045',
      chain: 'ETH' as const,
    },
    {
      label: ws.exampleLabels.badChecksum,
      value: '0xd8da6BF26964aF9D7eEd9e03E53415D37aA96045',
      chain: 'ETH' as const,
    },
    {
      label: ws.exampleLabels.scamHit,
      value: '0x098b716b8aaf21512996dc57eb0615e2383e2f96',
      chain: 'ETH' as const,
    },
    {
      label: ws.exampleLabels.typosquat,
      value: '0x28c6c06298d514db089934071355e5743bf21d61',
      chain: 'ETH' as const,
    },
    {
      label: ws.exampleLabels.btc,
      value: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
      chain: 'ETH' as const,
    },
    {
      label: ws.exampleLabels.trx,
      value: 'T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb',
      chain: 'ETH' as const,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Mandatory Seed Phrase Warning Banner */}
      <section className="rounded-xl border border-amber-200 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/50 p-4 md:p-5 flex items-start gap-3 text-xs sm:text-sm print:hidden">
        <ShieldAlert className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-bold text-amber-900 dark:text-amber-200">{ws.seedWarningTitle}</div>
          <p className="text-amber-950 dark:text-amber-100 font-semibold">{ws.seedWarningBody}</p>
          <p className="text-xs text-amber-800 dark:text-amber-300/90">{ws.browserOnlyNote}</p>
        </div>
      </section>

      {/* Input Section */}
      <section className="vaultix-glass rounded-xl p-5 md:p-6 print:hidden">
        <div className="flex items-center gap-2 text-xs text-sky-700 dark:text-sky-400 font-semibold mb-1">
          <Wallet className="w-4 h-4 shrink-0" />
          <span>{ws.badgeTitle}</span>
        </div>
        <h1 className="balance-text text-xl md:text-2xl font-bold text-slate-900 dark:text-slate-100">
          {ws.title}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">{ws.subtitle}</p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runCheck();
          }}
          className="mt-5 space-y-3"
        >
          <div className="flex flex-col md:flex-row gap-3">
            <input
              type="text"
              dir="ltr"
              value={addressInput}
              onChange={(e) => setAddressInput(e.target.value)}
              placeholder={ws.inputPlaceholder}
              className="flex-1 h-12 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-4 font-mono text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-sky-600 dark:focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-600/15"
            />

            {addressInput.trim() && (
              <div className="h-12 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 inline-flex items-center gap-2 text-xs shrink-0">
                <span className="text-slate-600 dark:text-slate-300">{ws.detectedNetworkLabel}:</span>
                <span className="font-mono font-bold text-sky-700 dark:text-sky-400">
                  {liveDetection.detectedNetwork}
                </span>
              </div>
            )}
          </div>

          {/* EVM Chain Selector when 0x address is entered */}
          {(liveDetection.supportsEvmNetworkSwitch || /^0x/i.test(addressInput.trim())) && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-600 dark:text-slate-300">{ws.evmChainLabel}:</span>
              {(['ETH', 'BSC', 'POLYGON'] as const).map((chain) => (
                <button
                  key={chain}
                  type="button"
                  onClick={() => {
                    setEvmChain(chain);
                    if (report && /^0x/i.test(addressInput.trim())) {
                      void runCheck(addressInput, chain);
                    }
                  }}
                  className={`px-3 py-1 rounded-lg border font-mono text-xs cursor-pointer transition-colors ${
                    evmChain === chain
                      ? 'bg-sky-600 text-white border-sky-600 font-semibold'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600 hover:border-sky-400 dark:hover:border-sky-500'
                  }`}
                >
                  {chain}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={loading || !addressInput.trim()}
              className="h-11 px-6 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-50 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Search className="w-4 h-4" />
              <span>{loading ? ws.checkingButton : ws.checkButton}</span>
            </button>

            {(report || addressInput.trim()) && (
              <button
                type="button"
                onClick={handleReset}
                disabled={loading}
                className="h-11 px-4 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white hover:border-slate-400 dark:hover:border-slate-500 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{ws.resetButton}</span>
              </button>
            )}
          </div>
        </form>

        {/* Quick Examples */}
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>{ws.examplesLabel}</span>
          {sampleAddresses.map((ex) => (
            <button
              key={ex.label}
              type="button"
              disabled={loading}
              onClick={() => void runCheck(ex.value, ex.chain)}
              className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:border-sky-300 dark:hover:border-sky-500 hover:bg-sky-50 dark:hover:bg-sky-950/60 hover:text-sky-800 dark:hover:text-sky-300 text-slate-700 dark:text-slate-200 text-[11px] cursor-pointer transition-colors"
            >
              {ex.label}
            </button>
          ))}
        </div>

        {/* How It Works Micro-Guide */}
        <div className="mt-4 pt-3.5 border-t border-slate-200 dark:border-slate-700/80 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
          <Lock className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong className="text-slate-900 dark:text-slate-100">{ws.howItWorksTitle}: </strong>
            {ws.howItWorksBody}
          </p>
        </div>
      </section>

      {/* Initial Empty State */}
      {!loading && !report && (
        <div className="vaultix-glass rounded-xl p-10 text-center print:hidden">
          <ShieldCheck className="w-10 h-10 text-sky-600 dark:text-sky-400 mx-auto mb-3" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{ws.emptyTitle}</h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 max-w-xl mx-auto leading-relaxed">
            {ws.emptyBody}
          </p>
        </div>
      )}

      {/* Results View */}
      {report && (
        <>
          {/* Top Verdict Grid: Risk Level + Likely Hacked */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 print:hidden">
            <div
              className={`lg:col-span-7 vaultix-glass rounded-xl p-5 md:p-6 border space-y-3 ${
                RISK_STYLES[report.riskLevel].border
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{ws.riskHeading}</span>
                <span className="font-mono text-xs px-2.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sky-700 dark:text-sky-400 font-semibold">
                  {report.detectedNetwork}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <span
                  className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg border text-sm font-bold ${
                    RISK_STYLES[report.riskLevel].badge
                  }`}
                >
                  {ws.riskLevels[report.riskLevel]?.label}
                </span>
                <code className="font-mono text-xs text-slate-700 dark:text-slate-300 break-all" dir="ltr">
                  {report.maskedAddress}
                </code>
              </div>

              <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                {ws.riskLevels[report.riskLevel]?.summary}
              </p>
            </div>

            <div className="lg:col-span-5 vaultix-glass rounded-xl p-5 md:p-6 space-y-3 flex flex-col justify-between">
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">{ws.hackedHeading}</div>
                <div>
                  <span
                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg border text-sm font-bold ${
                      HACKED_STYLES[report.likelyHacked]
                    }`}
                  >
                    {report.likelyHacked === 'YES' ? (
                      <ShieldAlert className="w-4 h-4 shrink-0" />
                    ) : report.likelyHacked === 'UNKNOWN' ? (
                      <ShieldQuestion className="w-4 h-4 shrink-0" />
                    ) : (
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                    )}
                    <span>{ws.hackedAnswers[report.likelyHacked]}</span>
                  </span>
                </div>

                <div className="space-y-1 pt-1">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {ws.reasonsHeading}:
                  </div>
                  <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                    {safeReasonKeys.map((rk) => (
                      <li key={rk} className="leading-relaxed">
                        • {ws.reasonTexts[rk] || rk}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </section>

          {/* Detailed Checks & Blockchain Summary */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 print:hidden">
            {/* Checks List */}
            <div className="lg:col-span-7 vaultix-glass rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-700/80 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span>{ws.checksHeading}</span>
                </h2>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {safeChecks.length}
                </span>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {safeChecks.map((item) => (
                  <div key={item.id} className="p-4 md:px-5 flex items-start gap-3 text-xs">
                    <StatusSymbol status={item.status} />
                    <div className="space-y-0.5 flex-1">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {ws.checkNames[item.id] || item.id}
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                        {formatCheckDetail(item.detailKey, item.detailParams)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Blockchain Summary */}
            <div className="lg:col-span-5 vaultix-glass rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span>{ws.blockchainHeading}</span>
                </h2>
                {report.blockchain?.available && report.blockchain.isNewUnused && (
                  <span className="px-2 py-0.5 rounded border border-sky-200 dark:border-sky-700/60 bg-sky-50 dark:bg-sky-950/60 text-[11px] font-medium text-sky-700 dark:text-sky-300">
                    {ws.summaryFields.newWalletTag}
                  </span>
                )}
              </div>

              {!report.blockchain?.available ? (
                <div className="rounded-lg border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/50 p-4 text-xs text-amber-900 dark:text-amber-200 space-y-2 leading-relaxed">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                    <span className="font-medium">
                      {interpolate(ws.blockchainUnavailableBanner, {
                        reason:
                          report.blockchain?.unavailableReason || ws.summaryFields.notAvailable,
                      })}
                    </span>
                  </div>
                  {report.blockchain?.rpcUsed && (
                    <div className="font-mono text-[11px] text-amber-800 dark:text-amber-300 pt-1 border-t border-amber-200 dark:border-amber-700/60" dir="ltr">
                      {ws.summaryFields.rpcUsed}: {report.blockchain.rpcUsed}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2.5 text-xs">
                  {[
                    {
                      label: ws.summaryFields.rpcUsed,
                      val: report.blockchain.rpcUsed || report.blockchain.explorerName,
                      ltr: true,
                    },
                    {
                      label: ws.summaryFields.currentBalance,
                      val: formatBal(
                        report.blockchain.currentBalance,
                        report.blockchain.unit,
                        ws.summaryFields.notAvailable
                      ),
                      ltr: true,
                    },
                    {
                      label: ws.summaryFields.txCountNonce,
                      val: String(report.blockchain.txCount),
                      ltr: true,
                    },
                    {
                      label: ws.summaryFields.lastTxAnalysis,
                      val: formatLastTxSummaryLine(),
                      ltr: true,
                    },
                    {
                      label: ws.summaryFields.drainAnalysisHeading,
                      val: formatDrainSummaryLine(),
                      ltr: false,
                    },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-3"
                    >
                      <span className="text-slate-600 dark:text-slate-300 shrink-0">{row.label}</span>
                      <span
                        className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums text-end break-all"
                        dir={row.ltr ? 'ltr' : undefined}
                      >
                        {row.val}
                      </span>
                    </div>
                  ))}

                  {/* ERC-20 Token Approvals Box */}
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 space-y-2">
                    <div className="text-slate-700 dark:text-slate-200 font-semibold flex items-center justify-between gap-2">
                      <span>{ws.summaryFields.approvalsHeading}</span>
                      <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {safeApprovals.length}
                      </span>
                    </div>
                    {safeApprovals.length === 0 ? (
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">
                        {ws.summaryFields.approvalsNoneFound}
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {safeApprovals.map((app, i) => (
                          <li
                            key={`${app.tokenSymbol}-${app.spender}-${i}`}
                            className={`p-2 rounded border text-[11px] space-y-1 ${
                              app.isUnlimited && !app.isKnownDex
                                ? 'bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-700/60 text-red-900 dark:text-red-200'
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1.5 font-semibold">
                              <span>
                                {app.tokenSymbol} —{' '}
                                {app.isUnlimited
                                  ? ws.summaryFields.approvalUnlimited
                                  : app.allowanceFormatted}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded border text-[10px] ${
                                  app.isKnownDex
                                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700/60'
                                    : 'bg-red-100 dark:bg-red-950/80 text-red-800 dark:text-red-300 border-red-300 dark:border-red-700/70'
                                }`}
                              >
                                {app.isKnownDex
                                  ? ws.summaryFields.approvalDexBadge
                                  : ws.summaryFields.approvalUnknownBadge}
                              </span>
                            </div>
                            <div className="font-mono text-[10px] text-slate-600 dark:text-slate-400 break-all" dir="ltr">
                              {app.spender} ({app.spenderLabel})
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Printable Journal / Report Section */}
          <section className="vaultix-glass rounded-xl p-5 md:p-6 space-y-5 print:bg-white print:text-slate-900 print:border-slate-300 print:shadow-none">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-700/80 pb-4">
              <div className="space-y-1">
                <h2 className="text-base md:text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Globe className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span>{ws.journal.heading}</span>
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300">{ws.journal.subtitle}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 print:hidden">
                <button
                  type="button"
                  onClick={handlePrintPdf}
                  className="h-9 px-4 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>{ws.journal.downloadPdfBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyReport()}
                  className="h-9 px-4 rounded-lg border border-sky-200 dark:border-sky-700/60 bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900/60 text-xs font-semibold text-sky-700 dark:text-sky-300 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? ws.journal.copiedBtn : ws.journal.copyReportBtn}</span>
                </button>
              </div>
            </div>

            {/* Print Header & Core Metadata */}
            <div className="space-y-4 text-xs">
              <div className="hidden print:block text-lg font-bold text-slate-900">
                {ws.journal.docTitle}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 space-y-1 print:bg-slate-50 print:border-slate-200">
                  <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    <span>{ws.journal.dateTime}</span>
                  </div>
                  <div className="font-mono text-slate-900 dark:text-slate-100 tabular-nums print:text-slate-900" dir="ltr">
                    {new Date(report.checkedAt).toLocaleString(lang)}
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 space-y-1 print:bg-slate-50 print:border-slate-200">
                  <div className="text-slate-500 dark:text-slate-400">{ws.journal.maskedAddress}</div>
                  <div className="font-mono text-slate-900 dark:text-slate-100 print:text-slate-900" dir="ltr">
                    {report.maskedAddress}
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 space-y-1 print:bg-slate-50 print:border-slate-200">
                  <div className="text-slate-500 dark:text-slate-400">{ws.journal.network}</div>
                  <div className="font-mono font-bold text-sky-700 dark:text-sky-400 print:text-sky-700">
                    {report.detectedNetwork}
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 space-y-1 print:bg-slate-50 print:border-slate-200">
                  <div className="text-slate-500 dark:text-slate-400">{ws.journal.riskLevel}</div>
                  <div className={`font-bold ${RISK_STYLES[report.riskLevel].accent}`}>
                    {ws.riskLevels[report.riskLevel]?.label}
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 space-y-1 print:bg-slate-50 print:border-slate-200">
                  <div className="text-slate-500 dark:text-slate-400">{ws.journal.hackedVerdict}</div>
                  <div className="font-bold text-slate-900 dark:text-slate-100 print:text-slate-900">
                    {ws.journal.verdicts[report.likelyHacked]}
                  </div>
                </div>
              </div>

              {/* Journal Checks & Blockchain Recap */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 space-y-2 print:bg-slate-50 print:border-slate-200">
                  <div className="font-bold text-slate-900 dark:text-slate-100 print:text-slate-900">{ws.journal.checksSummary}</div>
                  <ul className="space-y-1.5 text-slate-700 dark:text-slate-300 print:text-slate-700">
                    {safeChecks.map((c) => (
                      <li key={c.id} className="flex items-start gap-2">
                        <span className="shrink-0">
                          {c.status === 'pass' ? '✅' : c.status === 'warn' ? '⚠️' : '❌'}
                        </span>
                        <span>
                          <strong className="text-slate-900 dark:text-slate-100 print:text-slate-900">
                            {ws.checkNames[c.id] || c.id}:
                          </strong>{' '}
                          {formatCheckDetail(c.detailKey, c.detailParams)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 space-y-2 print:bg-slate-50 print:border-slate-200">
                  <div className="font-bold text-slate-900 dark:text-slate-100 print:text-slate-900">{ws.journal.blockchainSummary}</div>
                  {report.blockchain?.available ? (
                    <ul className="space-y-1.5 text-slate-700 dark:text-slate-300 print:text-slate-700">
                      <li>
                        • <strong>{ws.journal.rpcUsed}:</strong>{' '}
                        <span dir="ltr" className="font-mono">
                          {report.blockchain.rpcUsed || report.blockchain.explorerName}
                        </span>
                      </li>
                      {report.blockchain.rpcPrimaryError && (
                        <li className="text-amber-700 dark:text-amber-400">
                          • <strong>{ws.journal.rpcError}:</strong>{' '}
                          <span dir="ltr" className="font-mono">
                            {report.blockchain.rpcPrimaryError}
                          </span>
                        </li>
                      )}
                      <li>
                        • <strong>{ws.summaryFields.currentBalance}:</strong>{' '}
                        <span dir="ltr" className="font-mono">
                          {formatBal(
                            report.blockchain.currentBalance,
                            report.blockchain.unit,
                            ws.summaryFields.notAvailable
                          )}
                        </span>
                      </li>
                      <li>
                        • <strong>{ws.journal.txCount}:</strong>{' '}
                        <span className="font-mono">{report.blockchain.txCount}</span>
                      </li>
                      <li>
                        • <strong>{ws.journal.lastTxAnalysis}:</strong>{' '}
                        <span dir="ltr" className="font-mono break-all">
                          {formatLastTxSummaryLine()}
                        </span>
                      </li>
                      <li>
                        • <strong>{ws.journal.drainResult}:</strong> {formatDrainSummaryLine()}
                      </li>
                      <li>
                        • <strong>{ws.journal.approvalsFound}:</strong>{' '}
                        {safeApprovals.length === 0 ? (
                          <span>{ws.summaryFields.approvalsNoneFound}</span>
                        ) : (
                          <ul className="mt-1 space-y-1 ps-4 list-disc">
                            {safeApprovals.map((a, idx) => (
                              <li key={`${a.tokenSymbol}-${a.spender}-${idx}`} dir="ltr" className="font-mono text-[11px] break-all">
                                {a.tokenSymbol} → {a.spender} ({a.spenderLabel} |{' '}
                                {a.isUnlimited
                                  ? ws.summaryFields.approvalUnlimited
                                  : a.allowanceFormatted}{' '}
                                |{' '}
                                {a.isKnownDex
                                  ? ws.summaryFields.approvalDexBadge
                                  : ws.summaryFields.approvalUnknownBadge}
                                )
                              </li>
                            ))}
                          </ul>
                        )}
                      </li>
                    </ul>
                  ) : (
                    <div className="space-y-1.5 text-amber-800 dark:text-amber-300">
                      <p>
                        • <strong>{ws.journal.rpcUsed}:</strong>{' '}
                        <span dir="ltr" className="font-mono">
                          {report.blockchain?.rpcUsed || ws.summaryFields.notAvailable}
                        </span>
                      </p>
                      <p>
                        • <strong>{ws.journal.rpcError}:</strong>{' '}
                        <span dir="ltr" className="font-mono">
                          {report.blockchain?.unavailableReason || ws.summaryFields.notAvailable}
                        </span>
                      </p>
                      <p className="font-medium">
                        {interpolate(ws.blockchainUnavailableBanner, {
                          reason:
                            report.blockchain?.unavailableReason || ws.summaryFields.notAvailable,
                        })}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Actionable Recommendations */}
              <div className="p-4 rounded-lg bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800/70 space-y-2 print:bg-sky-50 print:border-sky-200">
                <div className="font-bold text-sky-900 dark:text-sky-200 flex items-center gap-2 print:text-sky-900">
                  <Lock className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />
                  <span>{ws.journal.recommendationsTitle}</span>
                </div>
                <ul className="space-y-1.5 text-slate-800 dark:text-slate-200 print:text-slate-800">
                  {safeRecommendations.map((rec, i) => (
                    <li key={i}>
                      {i + 1}. {rec}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
};
