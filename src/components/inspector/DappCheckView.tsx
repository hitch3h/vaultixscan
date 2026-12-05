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
  scanLinkClientSide,
  type ClientLinkScanReport,
  type LinkVerdict,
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
    badge: 'text-[#35d49a] border-[#35d49a]/40 bg-[#35d49a]/10',
    border: 'border-[#35d49a]/35',
    accent: 'text-[#35d49a]',
  },
  SUSPICIOUS: {
    badge: 'text-[#ffbd59] border-[#ffbd59]/45 bg-[#ffbd59]/10',
    border: 'border-[#ffbd59]/35',
    accent: 'text-[#ffbd59]',
  },
  DANGEROUS: {
    badge: 'text-[#ff6f7d] border-[#ff6f7d]/50 bg-[#ff6f7d]/15',
    border: 'border-[#ff6f7d]/45',
    accent: 'text-[#ff6f7d]',
  },
  UNKNOWN: {
    badge: 'text-[#93a7c7] border-[#4b6085]/50 bg-[#1a253b]/60',
    border: 'border-[#334666]',
    accent: 'text-[#c7d6ee]',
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
  const severityLabels = (TRANSLATIONS[lang] || TRANSLATIONS.en).security.severity;

  const runCheck = async (targetInput?: string) => {
    const clean = (targetInput ?? urlInput).trim();
    if (!clean) return;
    setUrlInput(clean);
    setLoading(true);
    setError(null);
    setCopied(false);
    setProgress({ stage: 'validate', percent: 10 });

    try {
      const res = await scanLinkClientSide(clean, (update) => {
        setProgress(update);
      });
      setReport(res);
    } catch (err) {
      setReport(null);
      if (err instanceof LinkValidationError) {
        setError(ls.validationErrors[err.reasonCode] || err.message);
      } else {
        setError(err instanceof Error ? err.message : ls.unknownError);
      }
    } finally {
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
      '=== VAULTIX — Link & Website Security Scanner ===',
      `${ls.reportFields.siteOrDomain}: ${report.finalHostname}`,
      `${ls.reportFields.originalUrl}: ${report.originalUrl}`,
      `${ls.reportFields.finalDestination}: ${
        report.finalDestinationVerified
          ? report.finalUrl
          : ls.reportFields.unverifiedDestinationFallback
      }`,
      `${ls.reportFields.securityStatus}: ${verdictMeta.label}`,
      `${ls.reportFields.riskLevel}: ${ls.riskLevels[report.riskLevel]}`,
      `${ls.reportFields.scanDateTime}: ${new Date(report.checkedAt).toLocaleString()}`,
      '',
      `${ls.reportFields.reasonsHeading}:`,
      ...(reasons.length > 0
        ? reasons.map(
            (r, i) => `  ${i + 1}. [${r.source}] ${ls.reasonTitles[r.code] || r.code} — ${r.detail}`
          )
        : [`  - ${ls.reportFields.noThreatReasonsNote}`]),
      '',
      `${ls.reportFields.sourcesHeading}:`,
      ...providers.map(
        (p) => `  - ${p.name}: ${ls.providerStatuses[p.status]} (${p.detail})`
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
        <div className="flex items-center gap-2 text-xs text-[#35d5e8] font-medium mb-1">
          <Link2 className="w-4 h-4 shrink-0" />
          <span>{ls.badgeTitle}</span>
        </div>
        <h1 className="balance-text text-xl md:text-2xl font-semibold text-[#eef4ff]">
          {ls.title}
        </h1>
        <p className="mt-1.5 text-sm text-[#93a7c7] max-w-3xl leading-relaxed">{ls.subtitle}</p>
        <p className="mt-1 text-xs text-[#7389ad] max-w-3xl leading-relaxed">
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
            className="w-full rounded-xl border border-[#223149] bg-[#060913] px-4 py-3 font-mono text-sm text-[#eef4ff] placeholder:text-[#5c6f8d] focus:border-[#35d5e8] focus:outline-none resize-y"
          />

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={loading || !urlInput.trim()}
              className="h-11 px-6 rounded-lg bg-[#35d5e8] text-[#060913] text-sm font-bold hover:bg-[#5ce0f0] disabled:opacity-50 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Search className="w-4 h-4" />
              <span>{loading ? ls.checkingButton : ls.checkButton}</span>
            </button>

            {(report || error || urlInput.trim()) && (
              <button
                type="button"
                onClick={handleReset}
                disabled={loading}
                className="h-11 px-4 rounded-lg border border-[#223149] bg-[#0a1020] text-[#c7d6ee] hover:text-[#eef4ff] hover:border-[#35d5e8]/60 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{ls.scanAnotherButton}</span>
              </button>
            )}
          </div>
        </form>

        {/* Safe Non-Harmful Examples */}
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#93a7c7]">
          <span>{ls.examplesLabel}</span>
          {illustrativeSamples.map((ex) => (
            <button
              key={ex.label}
              type="button"
              disabled={loading}
              onClick={() => void runCheck(ex.value)}
              className="px-2.5 py-1 rounded border border-[#223149] bg-[#0a1020] hover:border-[#35d5e8]/60 hover:text-[#eef4ff] text-[11px] cursor-pointer transition-colors"
            >
              {ex.label}
            </button>
          ))}
        </div>
      </section>

      {/* Progress Bar During Live Client Scan */}
      {loading && progress && (
        <section className="vaultix-glass rounded-xl p-5 space-y-3 border border-[#35d5e8]/30">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#35d5e8] font-medium">{ls.stageLabels[progress.stage]}</span>
            <span className="font-mono tabular-nums text-[#93a7c7]">{progress.percent}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-[#060913] overflow-hidden border border-[#223149]">
            <div
              className="h-full bg-[#35d5e8] transition-all duration-300"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
        </section>
      )}

      {/* Validation Error */}
      {error && !loading && (
        <div className="rounded-xl border border-[#ff6f7d]/50 bg-[#ff6f7d]/10 p-4 flex items-center gap-3 text-sm text-[#ff6f7d]">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Initial Empty State */}
      {!loading && !report && !error && (
        <div className="vaultix-glass rounded-xl p-10 text-center">
          <Globe className="w-10 h-10 text-[#35d5e8] mx-auto mb-3" />
          <h2 className="text-base font-semibold text-[#eef4ff]">{ls.emptyTitle}</h2>
          <p className="mt-1.5 text-sm text-[#93a7c7] max-w-xl mx-auto leading-relaxed">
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

                  <span className="text-xs px-2.5 py-1 rounded-lg border border-[#223149] bg-[#060913] text-[#c7d6ee]">
                    {ls.reportFields.riskLevel}:{' '}
                    <strong className={VERDICT_STYLES[report.verdict].accent}>
                      {ls.riskLevels[report.riskLevel]}
                    </strong>
                  </span>

                  <span className="text-xs text-[#93a7c7] inline-flex items-center gap-1.5 font-mono">
                    <Calendar className="w-3.5 h-3.5 text-[#35d5e8]" />
                    <span>{new Date(report.checkedAt).toLocaleString()}</span>
                  </span>
                </div>

                <p className="text-sm text-[#eef4ff] leading-relaxed">
                  {ls.verdicts[report.verdict].summary}
                </p>

                {(report.extractedFromText || report.isShortenedLink) && (
                  <div className="flex flex-wrap gap-3 text-xs text-[#35d5e8]">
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
                  className="h-9 px-3.5 rounded-lg border border-[#35d5e8]/40 bg-[#0a1020] hover:bg-[#35d5e8]/10 text-xs font-semibold text-[#35d5e8] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? ls.copiedReportButton : ls.copyReportButton}</span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="h-9 px-3.5 rounded-lg border border-[#223149] bg-[#0a1020] hover:border-[#35d5e8]/50 text-xs font-semibold text-[#c7d6ee] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{ls.scanAnotherButton}</span>
                </button>
              </div>
            </div>

            {/* Structured Report Grid (Always Plain Inert Text — Never Clickable <a>) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-[#223149]/80 text-xs">
              <div className="p-3 rounded-lg bg-[#060913] border border-[#223149] space-y-1">
                <div className="text-[#6f84a6]">{ls.reportFields.siteOrDomain}</div>
                <div className="font-mono text-[#eef4ff] break-all" dir="ltr">
                  {report.finalHostname} ({report.apexDomain})
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#060913] border border-[#223149] space-y-1">
                <div className="text-[#6f84a6]">{ls.reportFields.domainAgeLabel}</div>
                <div className="text-[#eef4ff]">
                  {report.domainAge?.status === 'available' && report.domainAge?.ageDays !== null ? (
                    <span>
                      <span className="font-mono tabular-nums text-[#35d5e8]">
                        {report.domainAge.ageDays} {ls.reportFields.daysOldSuffix}
                      </span>{' '}
                      <span className="text-[#93a7c7] font-mono text-[11px]" dir="ltr">
                        ({report.domainAge.registeredAt?.slice(0, 10)})
                      </span>
                      {report.domainAge.registrar && (
                        <span className="block text-[11px] text-[#93a7c7] mt-0.5">
                          {ls.reportFields.registrarLabel}: {report.domainAge.registrar}
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="text-[#93a7c7]">{report.domainAge?.note || '—'}</span>
                  )}
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#060913] border border-[#223149] space-y-1">
                <div className="text-[#6f84a6]">{ls.reportFields.originalUrl}</div>
                <code className="block font-mono text-[#eef4ff] break-all select-all" dir="ltr">
                  {report.originalUrl}
                </code>
              </div>

              <div className="p-3 rounded-lg bg-[#060913] border border-[#35d5e8]/30 space-y-1">
                <div className="text-[#35d5e8]">{ls.reportFields.finalDestination}</div>
                {report.finalDestinationVerified ? (
                  <code className="block font-mono text-[#eef4ff] break-all select-all" dir="ltr">
                    {report.finalUrl}
                  </code>
                ) : (
                  <div className="text-[#ffbd59]">
                    {ls.reportFields.unverifiedDestinationFallback}
                  </div>
                )}
                <div className="text-[11px] text-[#7c92b5] pt-0.5">
                  {report.destinationVerificationNote}
                </div>
              </div>
            </div>
          </section>

          {/* Classification Reasons & DNS Diagnostics */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Classification Reasons */}
            <section className="lg:col-span-2 vaultix-glass rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#223149] flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#eef4ff] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#35d5e8]" />
                  <span>{ls.reportFields.reasonsHeading}</span>
                </h2>
                <span className="font-mono text-xs text-[#93a7c7] tabular-nums">
                  {reportReasons.length}
                </span>
              </div>

              <div className="divide-y divide-[#223149]">
                {reportReasons.length === 0 ? (
                  <div className="p-5 text-xs text-[#35d49a] flex items-center gap-2">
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
                              ? 'text-[#ff6f7d]'
                              : r.severity === 'medium'
                              ? 'text-[#ffbd59]'
                              : 'text-[#35d5e8]'
                          }`}
                        >
                          {r.severity === 'low'
                            ? ls.riskLevels.LOW
                            : severityLabels[r.severity] || r.severity}
                        </span>
                        <span className="text-[#5c6f8d]">·</span>
                        <span className="text-[#eef4ff] font-medium">
                          {ls.reasonTitles[r.code] || r.code}
                        </span>
                        <span className="text-[#5c6f8d]">·</span>
                        <span className="font-mono text-[11px] text-[#93a7c7]">{r.source}</span>
                      </div>
                      <p className="text-xs text-[#93a7c7] leading-relaxed">{r.detail}</p>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* DNS & Protocol Summary */}
            <section className="vaultix-glass rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-semibold text-[#eef4ff] flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#35d5e8]" />
                <span>{ls.reportFields.dnsRecordsLabel}</span>
              </h2>

              <div className="p-3 rounded-lg bg-[#060913] border border-[#223149] space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#93a7c7]">{ls.protocolLabel}</span>
                  <span
                    className={`font-mono font-semibold uppercase ${
                      report.scheme === 'https' ? 'text-[#35d49a]' : 'text-[#ffbd59]'
                    }`}
                  >
                    {report.scheme}
                  </span>
                </div>

                {reportDnsRecords.length > 0 ? (
                  <div className="font-mono text-[11px] text-[#eef4ff] flex flex-wrap gap-1.5 pt-1" dir="ltr">
                    {reportDnsRecords.map((rec) => (
                      <span
                        key={rec}
                        className="px-2 py-0.5 rounded bg-[#0d1526] border border-[#223149]"
                      >
                        {rec}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="text-[11px] text-[#ffbd59] pt-1">
                    {ls.reportFields.dnsUnresolvedNote}
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* Transparent Per-Source Verification Table */}
          <section className="vaultix-glass rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#223149] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#eef4ff] flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#35d5e8]" />
                <span>{ls.reportFields.sourcesHeading}</span>
              </h2>
              <span className="font-mono text-xs text-[#93a7c7] tabular-nums">
                {reportProviders.length}
              </span>
            </div>

            <div className="divide-y divide-[#223149]">
              {reportProviders.map((p) => (
                <div
                  key={p.id}
                  className="p-4 md:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#eef4ff]">{p.name}</span>
                      <span
                        className={`px-2 py-0.5 rounded border text-[11px] font-medium ${
                          p.status === 'flagged'
                            ? 'text-[#ff6f7d] border-[#ff6f7d]/40 bg-[#ff6f7d]/10'
                            : p.status === 'checked'
                            ? 'text-[#35d49a] border-[#35d49a]/40 bg-[#35d49a]/10'
                            : p.status === 'failed'
                            ? 'text-[#ffbd59] border-[#ffbd59]/40 bg-[#ffbd59]/10'
                            : 'text-[#93a7c7] border-[#223149] bg-[#0a1020]'
                        }`}
                      >
                        {ls.providerStatuses[p.status]}
                      </span>
                    </div>
                    <p className="text-[#93a7c7]">{p.detail}</p>
                    <p className="text-[11px] text-[#6f84a6]">{p.privacyNote}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
        );
      })()}

      {/* Privacy & Third-Party Disclosure Panel */}
      <section className="rounded-xl border border-[#223149] bg-[#0a1020]/70 p-4 md:p-5 flex items-start gap-3 text-xs text-[#93a7c7] leading-relaxed">
        <HelpCircle className="w-4 h-4 text-[#35d5e8] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-semibold text-[#eef4ff]">{ls.privacyNoticeTitle}</div>
          <p>{ls.privacyNoticeBody}</p>
        </div>
      </section>
    </div>
  );
};
