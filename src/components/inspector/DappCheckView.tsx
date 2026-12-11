import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Globe,
  HelpCircle,
  Link2,
  Lock,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
} from 'lucide-react';
import { TRANSLATIONS } from '../../i18n';
import { getSharedLinkStrings } from '../../i18n/sharedLinkLabels';
import {
  LinkValidationError,
  prefetchLinkSecurityFeeds,
  scanLinkClientSide,
  type ClientLinkScanReport,
  type LinkVerdict,
  type ProviderCheckStatus,
  type ScanProgressUpdate,
} from '../../services/clientLinkScanner';
import type { SupportedLanguage } from '../../types/vaultix';

interface Props {
  lang: SupportedLanguage;
  initialUrl?: string;
}

const VERDICT_STYLES: Record<
  LinkVerdict,
  {
    badge: string;
    border: string;
    accent: string;
  }
> = {
  SAFE_INDICATORS_NOT_DETECTED: {
    badge: 'text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700/60 bg-emerald-50 dark:bg-emerald-950/60',
    border: 'border-emerald-200 dark:border-emerald-700/60',
    accent: 'text-emerald-700 dark:text-emerald-400',
  },
  SUSPICIOUS: {
    badge: 'text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/60',
    border: 'border-amber-200 dark:border-amber-700/60',
    accent: 'text-amber-700 dark:text-amber-400',
  },
  DANGEROUS: {
    badge: 'text-red-700 dark:text-red-300 border-red-200 dark:border-red-700/60 bg-red-50 dark:bg-red-950/60',
    border: 'border-red-300 dark:border-red-700/70',
    accent: 'text-red-700 dark:text-red-400',
  },
  UNKNOWN: {
    badge: 'text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800',
    border: 'border-slate-300 dark:border-slate-700',
    accent: 'text-slate-700 dark:text-slate-300',
  },
};

function VerdictIcon({ verdict }: { verdict: LinkVerdict }) {
  if (verdict === 'DANGEROUS') return <ShieldAlert className="w-4 h-4 shrink-0" />;
  if (verdict === 'SUSPICIOUS') return <AlertTriangle className="w-4 h-4 shrink-0" />;
  if (verdict === 'UNKNOWN') return <ShieldQuestion className="w-4 h-4 shrink-0" />;
  return <CheckCircle2 className="w-4 h-4 shrink-0" />;
}

export const DappCheckView: React.FC<Props> = ({ lang, initialUrl }) => {
  const [urlInput, setUrlInput] = useState(initialUrl || '');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<ScanProgressUpdate | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ClientLinkScanReport | null>(null);
  const [copied, setCopied] = useState(false);

  const ls = getSharedLinkStrings(lang);
  const vt = TRANSLATIONS[lang] || TRANSLATIONS.en;
  const severityLabels = vt.security.severity;

  const getLocalizedDestinationNote = (rep: ClientLinkScanReport): string => {
    if (lang === 'en') return rep.destinationVerificationNote;
    if (rep.isShortenedLink) {
      return rep.finalDestinationVerified
        ? ls.destinationNotes.unshortened
        : ls.destinationNotes.shortenedUnverified;
    }
    return ls.destinationNotes.direct;
  };

  const getLocalizedProviderDetail = (p: ProviderCheckStatus): string => {
    if (lang === 'en') return p.detail;
    if (p.status === 'flagged') return ls.providerStatusNotes.flagged;
    if (p.status === 'failed') return ls.providerStatusNotes.failed;
    if (p.status === 'unavailable') return ls.providerStatusNotes.unavailable;
    return ls.providerStatusNotes.checked;
  };

  const getLocalizedProviderPrivacyNote = (p: ProviderCheckStatus): string => {
    if (lang === 'en') return p.privacyNote;
    if (p.id === 'goplus') return ls.providerPrivacyNotes.goplus;
    if (p.id === 'doh') return ls.providerPrivacyNotes.doh;
    if (p.id === 'rdap') return ls.providerPrivacyNotes.rdap;
    if (p.id === 'unshorten') return ls.providerPrivacyNotes.unshorten;
    return ls.providerPrivacyNotes.localFeed;
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      prefetchLinkSecurityFeeds();
    }, 250);
    return () => clearTimeout(timer);
  }, []);

  const runCheck = async (targetInput?: string) => {
    const clean = (targetInput ?? urlInput).trim();
    if (!clean) return;
    setUrlInput(clean);
    setLoading(true);
    setError(null);
    setCopied(false);
    setProgress({ stage: 'validate', percent: 10 });

    const ticker = setInterval(() => {
      setProgress((prev) => {
        if (!prev || prev.percent >= 94) return prev;
        const nextPercent = Math.min(94, prev.percent + 2);
        return {
          stage: nextPercent >= 75 ? 'dns_rdap' : prev.stage,
          percent: nextPercent,
        };
      });
    }, 140);

    try {
      const res = await scanLinkClientSide(clean, (update) => {
        setProgress((prev) => ({
          stage: update.stage,
          percent: Math.max(prev?.percent ?? 0, update.percent),
        }));
      });
      clearInterval(ticker);
      setProgress({ stage: 'verdict', percent: 100 });
      await new Promise((resolve) => setTimeout(resolve, 200));
      setReport(res);
    } catch (err) {
      clearInterval(ticker);
      setReport(null);
      if (err instanceof LinkValidationError) {
        setError(ls.validationErrors[err.reasonCode] || err.message);
      } else {
        setError(err instanceof Error ? err.message : ls.unknownError);
      }
    } finally {
      clearInterval(ticker);
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialUrl && initialUrl.trim()) {
      void runCheck(initialUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialUrl]);

  const handleReset = () => {
    setUrlInput('');
    setReport(null);
    setError(null);
    setProgress(null);
    setCopied(false);
  };

  const handleCopyReport = async () => {
    if (!report) return;
    const reasons = Array.isArray(report.reasons) ? report.reasons : [];
    const providers = Array.isArray(report.providers) ? report.providers : [];
    const verdictMeta = ls.verdicts[report.verdict] || ls.verdicts.UNKNOWN;
    const lines = [
      `=== ${vt.meta.brandName} — ${ls.title} ===`,
      `${ls.reportFields.siteOrDomain}: ${report.finalHostname}`,
      `${ls.reportFields.originalUrl}: ${report.originalUrl}`,
      `${ls.reportFields.finalDestination}: ${
        report.finalDestinationVerified
          ? report.finalUrl
          : ls.reportFields.unverifiedDestinationFallback
      }`,
      `${ls.reportFields.securityStatus}: ${verdictMeta.label}`,
      `${ls.reportFields.riskLevel}: ${ls.riskLevels[report.riskLevel]}`,
      `${ls.reportFields.scanDateTime}: ${new Date(report.checkedAt).toLocaleString(lang)}`,
      '',
      `${ls.reportFields.reasonsHeading}:`,
      ...(reasons.length > 0
        ? reasons.map((r, i) =>
            lang === 'en'
              ? `  ${i + 1}. [${r.source}] ${ls.reasonTitles[r.code] || r.code} — ${r.detail}`
              : `  ${i + 1}. [${r.source}] ${ls.reasonTitles[r.code] || r.code}`
          )
        : [`  - ${ls.reportFields.noThreatReasonsNote}`]),
      '',
      `${ls.reportFields.sourcesHeading}:`,
      ...providers.map(
        (p) =>
          `  - ${p.name}: ${ls.providerStatuses[p.status]} (${getLocalizedProviderDetail(p)})`
      ),
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard denial
    }
  };

  const illustrativeSamples = [
    { label: ls.exampleLabels.official, value: 'https://telegram.org' },
    { label: ls.exampleLabels.shortened, value: 'https://bit.ly/3example' },
    {
      label: ls.exampleLabels.lookalike,
      value: 'https://paypal-verify-login.example/signin',
    },
    { label: ls.exampleLabels.unknown, value: 'https://unknown-site-98234.invalid' },
    {
      label: ls.exampleLabels.chatMsg,
      value:
        'Urgent notice from support: verify your wallet recovery here https://metamask-recovery-seed.example/claim',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Input Section */}
      <section className="vaultix-glass rounded-xl p-5 md:p-6">
        <div className="flex items-center gap-2 text-xs text-sky-700 dark:text-sky-400 font-semibold mb-1">
          <Link2 className="w-4 h-4 shrink-0" />
          <span>{ls.badgeTitle}</span>
        </div>
        <h1 className="balance-text text-xl md:text-2xl font-bold text-slate-900 dark:text-slate-100">
          {ls.title}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">{ls.subtitle}</p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-3xl leading-relaxed">
          {ls.supportedAppsHint}
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runCheck();
          }}
          className="mt-5 space-y-3"
        >
          <textarea
            dir="ltr"
            rows={2}
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder={ls.inputPlaceholder}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-4 py-3 font-mono text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-sky-600 dark:focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-600/15 resize-y"
          />

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={loading || !urlInput.trim()}
              className="h-11 px-6 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-50 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Search className="w-4 h-4" />
              <span>{loading ? ls.checkingButton : ls.checkButton}</span>
            </button>

            {(report || error || urlInput.trim()) && (
              <button
                type="button"
                onClick={handleReset}
                disabled={loading}
                className="h-11 px-4 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white hover:border-slate-400 dark:hover:border-slate-500 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{ls.scanAnotherButton}</span>
              </button>
            )}
          </div>
        </form>

        {/* Safe Non-Harmful Examples */}
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>{ls.examplesLabel}</span>
          {illustrativeSamples.map((ex) => (
            <button
              key={ex.label}
              type="button"
              disabled={loading}
              onClick={() => void runCheck(ex.value)}
              className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:border-sky-300 dark:hover:border-sky-500 hover:bg-sky-50 dark:hover:bg-sky-950/60 hover:text-sky-800 dark:hover:text-sky-300 text-slate-700 dark:text-slate-200 text-[11px] cursor-pointer transition-colors"
            >
              {ex.label}
            </button>
          ))}
        </div>
      </section>

      {/* Progress Bar During Live Client Scan */}
      {loading && progress && (
        <section className="vaultix-glass rounded-xl p-5 space-y-3 border border-sky-200 dark:border-sky-700/60">
          <div className="flex items-center justify-between text-xs">
            <span className="text-sky-700 dark:text-sky-400 font-semibold">{ls.stageLabels[progress.stage]}</span>
            <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">{progress.percent}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden border border-slate-200 dark:border-slate-700">
            <div
              className="h-full bg-sky-600 dark:bg-sky-500 transition-all duration-200 ease-out"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
        </section>
      )}

      {/* Validation Error */}
      {error && !loading && (
        <div className="rounded-xl border border-red-200 dark:border-red-800/70 bg-red-50 dark:bg-red-950/50 p-4 flex items-center gap-3 text-sm text-red-700 dark:text-red-300">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Initial Empty State */}
      {!loading && !report && !error && (
        <div className="vaultix-glass rounded-xl p-10 text-center">
          <Globe className="w-10 h-10 text-sky-600 dark:text-sky-400 mx-auto mb-3" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{ls.emptyTitle}</h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 max-w-xl mx-auto leading-relaxed">
            {ls.emptyBody}
          </p>
        </div>
      )}

      {/* Complete Security Report */}
      {!loading && report && (() => {
        const reportReasons = Array.isArray(report.reasons) ? report.reasons : [];
        const reportProviders = Array.isArray(report.providers) ? report.providers : [];
        const reportDnsRecords = Array.isArray(report.dnsRecords) ? report.dnsRecords : [];
        return (
          <>
            {/* Verdict Banner & Primary Report Metadata */}
            <section
              className={`vaultix-glass rounded-xl p-5 md:p-6 space-y-4 border ${
                VERDICT_STYLES[report.verdict].border
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="space-y-2.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={`inline-flex items-center gap-2 px-3 py-1 rounded-lg border text-xs font-bold tracking-wide ${
                        VERDICT_STYLES[report.verdict].badge
                      }`}
                    >
                      <VerdictIcon verdict={report.verdict} />
                      <span>{ls.verdicts[report.verdict].label}</span>
                    </span>

                    <span className="text-xs px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200">
                      {ls.reportFields.riskLevel}:{' '}
                      <strong className={VERDICT_STYLES[report.verdict].accent}>
                        {ls.riskLevels[report.riskLevel]}
                      </strong>
                    </span>

                    <span className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5 font-mono tabular-nums">
                      <Calendar className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      <span>{new Date(report.checkedAt).toLocaleString(lang)}</span>
                    </span>
                  </div>

                  <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                    {ls.verdicts[report.verdict].summary}
                  </p>

                  {(report.extractedFromText || report.isShortenedLink) && (
                    <div className="flex flex-wrap gap-3 text-xs text-sky-700 dark:text-sky-400 font-medium">
                      {report.extractedFromText && (
                        <span>• {ls.reportFields.extractedFromTextNotice}</span>
                      )}
                      {report.isShortenedLink && <span>• {ls.reportFields.shortenerNotice}</span>}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleCopyReport()}
                    className="h-9 px-3.5 rounded-lg border border-sky-200 dark:border-sky-700/60 bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900/60 text-xs font-semibold text-sky-700 dark:text-sky-300 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? ls.copiedReportButton : ls.copyReportButton}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="h-9 px-3.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:border-slate-400 dark:hover:border-slate-500 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{ls.scanAnotherButton}</span>
                  </button>
                </div>
              </div>

              {/* Structured Report Grid (Always Plain Inert Text — Never Clickable <a>) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 border-t border-slate-200 dark:border-slate-700/80 text-xs">
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 space-y-1">
                  <div className="text-slate-500 dark:text-slate-400">{ls.reportFields.siteOrDomain}</div>
                  <div className="font-mono text-slate-900 dark:text-slate-100 font-medium break-all" dir="ltr">
                    {report.finalHostname} ({report.apexDomain})
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 space-y-1">
                  <div className="text-slate-500 dark:text-slate-400">{ls.reportFields.domainAgeLabel}</div>
                  <div className="text-slate-900 dark:text-slate-100">
                    {report.domainAge?.status === 'available' &&
                    report.domainAge?.ageDays !== null ? (
                      <span>
                        <span className="font-mono tabular-nums font-semibold text-sky-700 dark:text-sky-400">
                          {report.domainAge.ageDays} {ls.reportFields.daysOldSuffix}
                        </span>{' '}
                        <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px]" dir="ltr">
                          ({report.domainAge.registeredAt?.slice(0, 10)})
                        </span>
                        {report.domainAge.registrar && (
                          <span className="block text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                            {ls.reportFields.registrarLabel}: {report.domainAge.registrar}
                          </span>
                        )}
                      </span>
                    ) : (
                      <span className="text-slate-600 dark:text-slate-300">
                        {lang === 'en' ? report.domainAge?.note || '—' : ls.rdapUnavailableNote}
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 space-y-1">
                  <div className="text-slate-500 dark:text-slate-400">{ls.reportFields.originalUrl}</div>
                  <code className="block font-mono text-slate-900 dark:text-slate-100 break-all select-all" dir="ltr">
                    {report.originalUrl}
                  </code>
                </div>

                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-sky-200 dark:border-sky-800/70 space-y-1">
                  <div className="text-sky-700 dark:text-sky-400 font-medium">{ls.reportFields.finalDestination}</div>
                  {report.finalDestinationVerified ? (
                    <code className="block font-mono text-slate-900 dark:text-slate-100 break-all select-all" dir="ltr">
                      {report.finalUrl}
                    </code>
                  ) : (
                    <div className="text-amber-700 dark:text-amber-400 font-medium">
                      {ls.reportFields.unverifiedDestinationFallback}
                    </div>
                  )}
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
                    {getLocalizedDestinationNote(report)}
                  </div>
                </div>
              </div>
            </section>

            {/* Classification Reasons & DNS Diagnostics */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Classification Reasons */}
              <section className="lg:col-span-2 vaultix-glass rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-700/80 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                    <span>{ls.reportFields.reasonsHeading}</span>
                  </h2>
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {reportReasons.length}
                  </span>
                </div>

                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {reportReasons.length === 0 ? (
                    <div className="p-5 text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{ls.reportFields.noThreatReasonsNote}</span>
                    </div>
                  ) : (
                    reportReasons.map((r, idx) => (
                      <div key={`${r.code}-${idx}`} className="p-4 md:px-5 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span
                            className={`font-semibold uppercase ${
                              r.severity === 'high'
                                ? 'text-red-700 dark:text-red-400'
                                : r.severity === 'medium'
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-sky-700 dark:text-sky-400'
                            }`}
                          >
                            {r.severity === 'low'
                              ? ls.riskLevels.LOW
                              : severityLabels[r.severity] || r.severity}
                          </span>
                          <span className="text-slate-300 dark:text-slate-600">·</span>
                          <span className="text-slate-900 dark:text-slate-100 font-semibold">
                            {ls.reasonTitles[r.code] || r.code}
                          </span>
                          <span className="text-slate-300 dark:text-slate-600">·</span>
                          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">{r.source}</span>
                        </div>
                        {lang === 'en' && (
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{r.detail}</p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </section>

              {/* DNS & Protocol Summary */}
              <section className="vaultix-glass rounded-xl p-5 space-y-3">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span>{ls.reportFields.dnsRecordsLabel}</span>
                </h2>

                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 dark:text-slate-300">{ls.protocolLabel}</span>
                    <span
                      className={`font-mono font-semibold uppercase ${
                        report.scheme === 'https'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {report.scheme}
                    </span>
                  </div>

                  {reportDnsRecords.length > 0 ? (
                    <div
                      className="font-mono text-[11px] text-slate-800 dark:text-slate-200 flex flex-wrap gap-1.5 pt-1"
                      dir="ltr"
                    >
                      {reportDnsRecords.map((rec) => (
                        <span
                          key={rec}
                          className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                        >
                          {rec}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="text-[11px] text-amber-700 dark:text-amber-400 pt-1">
                      {ls.reportFields.dnsUnresolvedNote}
                    </div>
                  )}
                </div>
              </section>
            </div>

            {/* Transparent Per-Source Verification Table */}
            <section className="vaultix-glass rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-700/80 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Globe className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span>{ls.reportFields.sourcesHeading}</span>
                </h2>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {reportProviders.length}
                </span>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {reportProviders.map((p) => (
                  <div
                    key={p.id}
                    className="p-4 md:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">{p.name}</span>
                        <span
                          className={`px-2 py-0.5 rounded border text-[11px] font-medium ${
                            p.status === 'flagged'
                              ? 'text-red-700 dark:text-red-300 border-red-200 dark:border-red-700/60 bg-red-50 dark:bg-red-950/60'
                              : p.status === 'checked'
                              ? 'text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700/60 bg-emerald-50 dark:bg-emerald-950/60'
                              : p.status === 'failed'
                              ? 'text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/60'
                              : 'text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800'
                          }`}
                        >
                          {ls.providerStatuses[p.status]}
                        </span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300">{getLocalizedProviderDetail(p)}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {getLocalizedProviderPrivacyNote(p)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        );
      })()}

      {/* Privacy & Third-Party Disclosure Panel */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0f1b2e] p-4 md:p-5 flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed shadow-xs">
        <HelpCircle className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-semibold text-slate-900 dark:text-slate-100">{ls.privacyNoticeTitle}</div>
          <p>{ls.privacyNoticeBody}</p>
        </div>
      </section>
    </div>
  );
};
