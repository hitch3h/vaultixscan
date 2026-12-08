import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Cookie,
  ExternalLink,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { getTrustSignalsStrings } from '../../i18n/trustSignalsLabels';
import type { VaultixTranslations } from '../../i18n/types';
import type { SupportedLanguage } from '../../types/vaultix';

export const ArticlesView: React.FC<{
  vt: VaultixTranslations;
  isRtl: boolean;
  initialArticleId?: string | null;
}> = ({ vt, isRtl, initialArticleId = null }) => {
  const [selectedId, setSelectedId] = useState<string | null>(initialArticleId);
  React.useEffect(() => {
    setSelectedId(initialArticleId ?? null);
  }, [initialArticleId]);
  const articleItems = Array.isArray(vt?.articles?.items) ? vt.articles.items : [];
  const selected = articleItems.find((a) => a.id === selectedId) || null;
  const BackArrow = isRtl ? ArrowRight : ArrowLeft;

  if (selected) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <button
          type="button"
          onClick={() => setSelectedId(null)}
          className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-sky-300 dark:hover:border-sky-500 hover:text-sky-700 dark:hover:text-sky-300 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-2 cursor-pointer transition-colors"
        >
          <BackArrow className="w-4 h-4" />
          <span>{vt.articles.backToList}</span>
        </button>

        <article className="vaultix-glass rounded-2xl p-6 md:p-8 space-y-5">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium text-sky-700 dark:text-sky-400">{selected.category}</span>
            <span aria-hidden="true">·</span>
            <span>{selected.publishedDate}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {selected.readMinutes} {vt.articles.readTimeSuffix}
            </span>
          </div>
          <h1 className="balance-text text-2xl md:text-3xl font-bold text-slate-900 dark:text-slate-100">
            {selected.title}
          </h1>
          <div className="space-y-4 text-sm md:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
            {(Array.isArray(selected.paragraphs) ? selected.paragraphs : []).map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>
          <div className="pt-4 border-t border-slate-200 dark:border-slate-700/80 space-y-2.5">
            <h2 className="text-sm font-semibold text-sky-700 dark:text-sky-400">{vt.articles.keyTakeaways}</h2>
            <ul className="space-y-2 text-sm text-slate-800 dark:text-slate-200">
              {(Array.isArray(selected.takeaways) ? selected.takeaways : []).map((tk, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>{tk}</span>
                </li>
              ))}
            </ul>
          </div>
        </article>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="vaultix-glass rounded-2xl p-6">
        <h1 className="balance-text text-xl md:text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2.5">
          <BookOpen className="w-6 h-6 text-sky-600 dark:text-sky-400" />
          <span>{vt.articles.pageTitle}</span>
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 max-w-3xl">{vt.articles.pageSubtitle}</p>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {articleItems.map((item) => (
          <article
            key={item.id}
            onClick={() => setSelectedId(item.id)}
            className="vaultix-glass vaultix-glass-hover rounded-2xl p-5 flex flex-col justify-between space-y-4 cursor-pointer"
          >
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-medium text-sky-700 dark:text-sky-400">{item.category}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {item.readMinutes} {vt.articles.readTimeSuffix}
                </span>
              </div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 leading-snug">{item.title}</h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{item.excerpt}</p>
            </div>
            <div className="text-xs font-semibold text-sky-700 dark:text-sky-400 pt-2 border-t border-slate-100 dark:border-slate-800">
              {vt.articles.readArticle}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};

export const AboutView: React.FC<{ vt: VaultixTranslations; lang: SupportedLanguage }> = ({
  vt,
  lang,
}) => {
  const ts = getTrustSignalsStrings(lang);

  return (
  <div className="space-y-6 max-w-4xl mx-auto">
    <section className="vaultix-glass rounded-2xl p-6 md:p-8 space-y-4">
      <div className="flex items-center gap-2.5 text-sky-700 dark:text-sky-400 text-xs font-semibold">
        <ShieldCheck className="w-4 h-4" />
        <span>
          {vt.meta.brandName} — {vt.meta.slogan}
        </span>
      </div>
      <h1 className="balance-text text-2xl md:text-3xl font-bold text-slate-900 dark:text-slate-100">
        {vt.pages.about.title}
      </h1>
      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{vt.pages.about.subtitle}</p>
      <p className="text-sm text-slate-800 dark:text-emerald-200 font-medium leading-relaxed rounded-xl border border-emerald-200 dark:border-emerald-700/60 bg-emerald-50/75 dark:bg-emerald-950/50 px-4 py-3">
        {ts.aboutIntroParagraph}
      </p>
    </section>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      <section className="vaultix-glass rounded-2xl p-6 space-y-2.5">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">{vt.pages.about.missionTitle}</h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{vt.pages.about.missionBody}</p>
      </section>
      <section className="vaultix-glass rounded-2xl p-6 space-y-2.5">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">{vt.pages.about.architectureTitle}</h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{vt.pages.about.architectureBody}</p>
      </section>
    </div>

    <section className="vaultix-glass rounded-2xl p-6 space-y-3">
      <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">{vt.pages.about.sourcesTitle}</h2>
      <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
        {(Array.isArray(vt?.pages?.about?.sourcesList) ? vt.pages.about.sourcesList : []).map(
          (src, i) => (
            <li key={i} className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
              <span>{src}</span>
            </li>
          )
        )}
      </ul>
    </section>

    <section className="vaultix-glass rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-1">
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{ts.followText}</p>
        <p className="text-xs text-slate-600 dark:text-slate-300">
          {vt.pages.contact.emailLabel}:{' '}
          <a
            href={`mailto:${vt.pages.contact.emailValue}`}
            className="font-mono font-semibold text-sky-700 dark:text-sky-400 hover:underline"
            dir="ltr"
          >
            {vt.pages.contact.emailValue}
          </a>
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <a
          href="https://www.facebook.com/profile.php?id=61596970875600"
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:border-sky-400 dark:hover:border-sky-500 hover:text-sky-700 dark:hover:text-sky-300 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-2 transition-colors"
        >
          <span>{ts.facebookLabel}</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
        </a>
        <a
          href="https://www.instagram.com/vaultixscan"
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:border-sky-400 dark:hover:border-sky-500 hover:text-sky-700 dark:hover:text-sky-300 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-2 transition-colors"
        >
          <span>{ts.instagramLabel}</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
        </a>
      </div>
    </section>

    <section className="rounded-2xl border border-amber-200 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/50 p-6 space-y-2">
      <h2 className="text-sm font-bold text-amber-800 dark:text-amber-300">{vt.pages.about.disclaimerTitle}</h2>
      <p className="text-xs text-amber-900 dark:text-amber-200/90 leading-relaxed">{vt.pages.about.disclaimerBody}</p>
    </section>
  </div>
  );
};

export const LegalPageView: React.FC<{
  title: string;
  subtitle: string;
  lastUpdated?: string;
  sections: Array<{ heading: string; body: string }>;
  resourcesTitle?: string;
  resources?: Array<{ label: string; url: string }>;
  cookieSettingsLabel?: string;
  onOpenCookieSettings?: () => void;
}> = ({
  title,
  subtitle,
  lastUpdated,
  sections,
  resourcesTitle,
  resources,
  cookieSettingsLabel,
  onOpenCookieSettings,
}) => (
  <div className="space-y-6 max-w-4xl mx-auto">
    <section className="vaultix-glass rounded-2xl p-6 md:p-8 space-y-3">
      <h1 className="balance-text text-2xl md:text-3xl font-bold text-slate-900 dark:text-slate-100">{title}</h1>
      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{subtitle}</p>
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        {lastUpdated && <p className="text-xs text-slate-500 dark:text-slate-400">{lastUpdated}</p>}
        {cookieSettingsLabel && onOpenCookieSettings && (
          <button
            type="button"
            onClick={onOpenCookieSettings}
            className="px-3.5 py-2 rounded-lg border border-sky-200 dark:border-sky-700/60 bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900/60 text-xs font-semibold text-sky-700 dark:text-sky-300 inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Cookie className="w-3.5 h-3.5" />
            <span>{cookieSettingsLabel}</span>
          </button>
        )}
      </div>
    </section>
    <div className="space-y-4">
      {(Array.isArray(sections) ? sections : []).map((sec, idx) => (
        <section key={idx} className="vaultix-glass rounded-2xl p-6 space-y-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">{sec.heading}</h2>
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{sec.body}</p>
        </section>
      ))}
    </div>
    {Array.isArray(resources) && resources.length > 0 && (
      <section className="vaultix-glass rounded-2xl p-6 space-y-3">
        {resourcesTitle && (
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">{resourcesTitle}</h2>
        )}
        <ul className="space-y-2.5 text-sm">
          {resources.map((item, idx) => (
            <li key={idx}>
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-700 dark:text-sky-400 hover:underline inline-flex items-center gap-1.5"
              >
                <span>{item.label}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            </li>
          ))}
        </ul>
      </section>
    )}
  </div>
);

export const ContactView: React.FC<{ vt: VaultixTranslations; lang: SupportedLanguage }> = ({
  vt,
  lang,
}) => {
  const ts = getTrustSignalsStrings(lang);

  return (
  <div className="space-y-6 max-w-3xl mx-auto">
    <section className="vaultix-glass rounded-2xl p-6 md:p-8 space-y-4">
      <h1 className="balance-text text-2xl md:text-3xl font-bold text-slate-900 dark:text-slate-100">
        {vt.pages.contact.title}
      </h1>
      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{vt.pages.contact.subtitle}</p>

      <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">{vt.pages.contact.emailLabel}</div>
          <div className="mt-1 font-mono text-base font-semibold text-sky-700 dark:text-sky-400" dir="ltr">
            {vt.pages.contact.emailValue}
          </div>
        </div>
        <a
          href={`mailto:${vt.pages.contact.emailValue}`}
          className="px-4 py-2.5 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
        >
          <Mail className="w-4 h-4" />
          <span>{vt.pages.contact.emailButton}</span>
        </a>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100">{ts.followText}</span>
        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="https://www.facebook.com/profile.php?id=61596970875600"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:border-sky-400 dark:hover:border-sky-500 hover:text-sky-700 dark:hover:text-sky-300 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 transition-colors"
          >
            <span>{ts.facebookLabel}</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>
          <a
            href="https://www.instagram.com/vaultixscan"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:border-sky-400 dark:hover:border-sky-500 hover:text-sky-700 dark:hover:text-sky-300 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 transition-colors"
          >
            <span>{ts.instagramLabel}</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>
        </div>
      </div>

      <div className="space-y-2 pt-2">
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">{vt.pages.contact.scopeTitle}</h2>
        <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
          {(Array.isArray(vt?.pages?.contact?.scopeItems)
            ? vt.pages.contact.scopeItems
            : []
          ).map((item, idx) => (
            <li key={idx}>• {item}</li>
          ))}
        </ul>
      </div>

      <div className="rounded-xl border border-sky-200 dark:border-sky-800/70 bg-sky-50 dark:bg-sky-950/60 p-4 text-xs text-sky-900 dark:text-sky-200">
        {vt.pages.contact.securityNotice}
      </div>
    </section>
  </div>
  );
};
