import React from 'react';
import type { SupportedLanguage } from '../types/vaultix';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

const ERROR_COPY: Record<
  SupportedLanguage,
  { title: string; body: string; reload: string; fallbackMsg: string; dir: 'ltr' | 'rtl' }
> = {
  en: {
    title: 'VAULTIX — Interface Recovery',
    body: 'An unexpected rendering error occurred. Reload to restore the workspace.',
    reload: 'Reload Interface',
    fallbackMsg: 'Unexpected rendering error',
    dir: 'ltr',
  },
  ar: {
    title: 'VAULTIX — استعادة الواجهة',
    body: 'حدث خطأ غير متوقع أثناء العرض. أعد تحميل الصفحة لاستعادة المساحة.',
    reload: 'إعادة تحميل الواجهة',
    fallbackMsg: 'خطأ غير متوقع أثناء العرض',
    dir: 'rtl',
  },
  fr: {
    title: 'VAULTIX — Récupération de l’interface',
    body: 'Une erreur d’affichage inattendue s’est produite. Rechargez pour restaurer l’espace.',
    reload: 'Recharger l’interface',
    fallbackMsg: 'Erreur d’affichage inattendue',
    dir: 'ltr',
  },
  es: {
    title: 'VAULTIX — Recuperación de la interfaz',
    body: 'Se produjo un error inesperado al mostrar la página. Recarga para restaurarla.',
    reload: 'Recargar interfaz',
    fallbackMsg: 'Error inesperado al mostrar la página',
    dir: 'ltr',
  },
  tr: {
    title: 'VAULTIX — Arayüz Kurtarma',
    body: 'Beklenmeyen bir görüntüleme hatası oluştu. Sayfayı yeniden yükleyin.',
    reload: 'Arayüzü Yenile',
    fallbackMsg: 'Beklenmeyen görüntüleme hatası',
    dir: 'ltr',
  },
  de: {
    title: 'VAULTIX — Oberflächenwiederherstellung',
    body: 'Ein unerwarteter Darstellungsfehler ist aufgetreten. Laden Sie die Seite neu.',
    reload: 'Oberfläche neu laden',
    fallbackMsg: 'Unerwarteter Darstellungsfehler',
    dir: 'ltr',
  },
  ru: {
    title: 'VAULTIX — Восстановление интерфейса',
    body: 'Произошла непредвиденная ошибка отображения. Перезагрузите страницу.',
    reload: 'Перезагрузить',
    fallbackMsg: 'Непредвиденная ошибка отображения',
    dir: 'ltr',
  },
  hi: {
    title: 'VAULTIX — इंटरफ़ेस रिकवरी',
    body: 'अप्रत्याशित रेंडरिंग त्रुटि हुई। कार्यक्षेत्र पुनर्स्थापित करने के लिए रीलोड करें।',
    reload: 'रीलोड करें',
    fallbackMsg: 'अप्रत्याशित त्रुटि',
    dir: 'ltr',
  },
  zh: {
    title: 'VAULTIX — 界面恢复',
    body: '发生意外渲染错误。请重新加载页面以恢复工作区。',
    reload: '重新加载界面',
    fallbackMsg: '意外渲染错误',
    dir: 'ltr',
  },
};

function getStoredLang(): SupportedLanguage {
  try {
    const val = localStorage.getItem('chainguard_inspector_lang') as SupportedLanguage | null;
    if (val && val in ERROR_COPY) return val;
  } catch {
    // ignore storage denial
  }
  return 'en';
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || '',
    };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('UI ErrorBoundary caught:', error, info.componentStack);
  }

  override render() {
    if (this.state.hasError) {
      const copy = ERROR_COPY[getStoredLang()];
      return (
        <div
          dir={copy.dir}
          className="min-h-screen bg-slate-50 dark:bg-[#08101d] text-slate-900 dark:text-slate-100 flex items-center justify-center p-6"
        >
          <div className="max-w-md w-full rounded-xl border border-red-200 dark:border-red-800/70 bg-white dark:bg-[#0f1b2e] shadow-sm p-6 space-y-4">
            <div className="text-sm font-semibold text-red-700 dark:text-red-400">{copy.title}</div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{copy.body}</p>
            <div
              dir="ltr"
              className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-[11px] text-slate-700 dark:text-slate-300 break-all"
            >
              {this.state.message || copy.fallbackMsg}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 cursor-pointer transition-colors"
            >
              {copy.reload}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
