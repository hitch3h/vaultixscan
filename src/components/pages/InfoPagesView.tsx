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
import type { VaultixTranslations } from '../../i18n/types';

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
          className="px-3.5 py-2 rounded-lg border border-[#223149] bg-[#0a1020] hover:border-[#35d5e8]/50 text-xs font-medium text-[#eef4ff] inline-flex items-center gap-2 cursor-pointer"
        >
          <BackArrow className="w-4 h-4" />
          <span>{vt.articles.backToList}</span>
        </button>

        <article className="vaultix-glass rounded-2xl p-6 md:p-8 space-y-5">
          <div className="flex items-center gap-2 text-xs text-[#93a7c7]">
            <span>{selected.category}</span>
            <span aria-hidden="true">·</span>
            <span>{selected.publishedDate}</span>
            <span aria-hidden="true">·</span>
            <span>
              {selected.readMinutes} {vt.articles.readTimeSuffix}
            </span>
          </div>
          <h1 className="balance-text text-2xl md:text-3xl font-bold text-[#eef4ff]">
            {selected.title}
          </h1>
          <div className="space-y-4 text-sm md:text-base text-[#c7d6ee] leading-relaxed">
            {(Array.isArray(selected.paragraphs) ? selected.paragraphs : []).map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>
          <div className="pt-4 border-t border-[#223149] space-y-2.5">
            <h2 className="text-sm font-semibold text-[#35d5e8]">{vt.articles.keyTakeaways}</h2>
            <ul className="space-y-2 text-sm text-[#eef4ff]">
              {(Array.isArray(selected.takeaways) ? selected.takeaways : []).map((tk, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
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
        <h1 className="balance-text text-xl md:text-2xl font-bold text-[#eef4ff] flex items-center gap-2.5">
          <BookOpen className="w-6 h-6 text-[#35d5e8]" />
          <span>{vt.articles.pageTitle}</span>
        </h1>
        <p className="mt-1.5 text-sm text-[#93a7c7] max-w-3xl">{vt.articles.pageSubtitle}</p>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {articleItems.map((item) => (
          <article
            key={item.id}
            onClick={() => setSelectedId(item.id)}
            className="vaultix-glass vaultix-glass-hover rounded-2xl p-5 flex flex-col justify-between space-y-4 cursor-pointer"
          >
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs text-[#93a7c7]">
                <span className="text-[#35d5e8]">{item.category}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {item.readMinutes} {vt.articles.readTimeSuffix}
                </span>
              </div>
              <h2 className="text-base font-bold text-[#eef4ff] leading-snug">{item.title}</h2>
              <p className="text-xs text-[#93a7c7] leading-relaxed">{item.excerpt}</p>
            </div>
            <div className="text-xs font-semibold text-[#35d5e8] pt-2 border-t border-[#223149]/60">
              {vt.articles.readArticle}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};

export const AboutView: React.FC<{ vt: VaultixTranslations }> = ({ vt }) => (
  <div className="space-y-6 max-w-4xl mx-auto">
    <section className="vaultix-glass rounded-2xl p-6 md:p-8 space-y-4">
      <div className="flex items-center gap-2.5 text-[#35d5e8] text-xs font-semibold">
        <ShieldCheck className="w-4 h-4" />
        <span>VAULTIX — {vt.meta.slogan}</span>
      </div>
      <h1 className="balance-text text-2xl md:text-3xl font-bold text-[#eef4ff]">
        {vt.pages.about.title}
      </h1>
      <p className="text-sm text-[#93a7c7] leading-relaxed">{vt.pages.about.subtitle}</p>
    </section>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      <section className="vaultix-glass rounded-2xl p-6 space-y-2.5">
        <h2 className="text-base font-bold text-[#eef4ff]">{vt.pages.about.missionTitle}</h2>
        <p className="text-sm text-[#93a7c7] leading-relaxed">{vt.pages.about.missionBody}</p>
      </section>
      <section className="vaultix-glass rounded-2xl p-6 space-y-2.5">
        <h2 className="text-base font-bold text-[#eef4ff]">{vt.pages.about.architectureTitle}</h2>
        <p className="text-sm text-[#93a7c7] leading-relaxed">{vt.pages.about.architectureBody}</p>
      </section>
    </div>

    <section className="vaultix-glass rounded-2xl p-6 space-y-3">
      <h2 className="text-base font-bold text-[#eef4ff]">{vt.pages.about.sourcesTitle}</h2>
      <ul className="space-y-2 text-sm text-[#c7d6ee]">
        {(Array.isArray(vt?.pages?.about?.sourcesList) ? vt.pages.about.sourcesList : []).map((src, i) => (
          <li key={i} className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#35d5e8] shrink-0 mt-0.5" />
            <span>{src}</span>
          </li>
        ))}
      </ul>
    </section>

    <section className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-6 space-y-2">
      <h2 className="text-sm font-bold text-amber-300">{vt.pages.about.disclaimerTitle}</h2>
      <p className="text-xs text-[#c7d6ee] leading-relaxed">{vt.pages.about.disclaimerBody}</p>
    </section>
  </div>
);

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
      <h1 className="balance-text text-2xl md:text-3xl font-bold text-[#eef4ff]">{title}</h1>
      <p className="text-sm text-[#93a7c7] leading-relaxed">{subtitle}</p>
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        {lastUpdated && (
          <p className="text-xs font-mono text-[#6f84a6]" dir="ltr">
            {lastUpdated}
          </p>
        )}
        {cookieSettingsLabel && onOpenCookieSettings && (
          <button
            type="button"
            onClick={onOpenCookieSettings}
            className="px-3.5 py-2 rounded-lg border border-[#35d5e8]/40 bg-[#0a1020] hover:bg-[#35d5e8]/10 text-xs font-semibold text-[#35d5e8] inline-flex items-center gap-2 cursor-pointer transition-colors"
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
          <h2 className="text-base font-bold text-[#eef4ff]">{sec.heading}</h2>
          <p className="text-sm text-[#c7d6ee] leading-relaxed">{sec.body}</p>
        </section>
      ))}
    </div>
    {Array.isArray(resources) && resources.length > 0 && (
      <section className="vaultix-glass rounded-2xl p-6 space-y-3">
        {resourcesTitle && (
          <h2 className="text-base font-bold text-[#eef4ff]">{resourcesTitle}</h2>
        )}
        <ul className="space-y-2.5 text-sm">
          {resources.map((item, idx) => (
            <li key={idx}>
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#35d5e8] hover:underline inline-flex items-center gap-1.5"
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

export const ContactView: React.FC<{ vt: VaultixTranslations }> = ({ vt }) => (
  <div className="space-y-6 max-w-3xl mx-auto">
    <section className="vaultix-glass rounded-2xl p-6 md:p-8 space-y-4">
      <h1 className="balance-text text-2xl md:text-3xl font-bold text-[#eef4ff]">
        {vt.pages.contact.title}
      </h1>
      <p className="text-sm text-[#93a7c7] leading-relaxed">{vt.pages.contact.subtitle}</p>

      <div className="rounded-xl border border-[#223149] bg-[#060913] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-[#6f84a6]">{vt.pages.contact.emailLabel}</div>
          <div className="mt-1 font-mono text-base font-semibold text-[#35d5e8]" dir="ltr">
            {vt.pages.contact.emailValue}
          </div>
        </div>
        <a
          href={`mailto:${vt.pages.contact.emailValue}`}
          className="px-4 py-2.5 rounded-lg bg-[#35d5e8] text-[#060913] text-xs font-semibold hover:bg-[#5ce0f0] inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          <Mail className="w-4 h-4" />
          <span>{vt.pages.contact.emailButton}</span>
        </a>
      </div>

      <div className="space-y-2 pt-2">
        <h2 className="text-sm font-bold text-[#eef4ff]">{vt.pages.contact.scopeTitle}</h2>
        <ul className="space-y-1.5 text-sm text-[#93a7c7]">
          {(Array.isArray(vt?.pages?.contact?.scopeItems) ? vt.pages.contact.scopeItems : []).map((item, idx) => (
            <li key={idx}>• {item}</li>
          ))}
        </ul>
      </div>

      <div className="rounded-xl border border-[#35d5e8]/30 bg-[#35d5e8]/5 p-4 text-xs text-[#c7d6ee]">
        {vt.pages.contact.securityNotice}
      </div>
    </section>
  </div>
);
