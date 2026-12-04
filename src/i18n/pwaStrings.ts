import type { SupportedLanguage } from '../types/inspector';

export interface PwaStrings {
  installApp: string;
  installIos: string;
  iosTitle: string;
  iosStep1: string;
  iosStep2: string;
  close: string;
}

const PWA_STRINGS: Record<SupportedLanguage, PwaStrings> = {
  en: {
    installApp: 'Install App',
    installIos: 'Install App',
    iosTitle: 'Install VaultixScan on iPhone / iPad',
    iosStep1: '1. Tap the Share button in the Safari toolbar.',
    iosStep2: '2. Scroll down and tap Add to Home Screen.',
    close: 'Close',
  },
  ar: {
    installApp: 'تثبيت التطبيق',
    installIos: 'تثبيت التطبيق',
    iosTitle: 'تثبيت VaultixScan على iPhone / iPad',
    iosStep1: '1. اضغط على زر المشاركة (Share) في شريط متصفح Safari.',
    iosStep2: '2. مرر للأسفل واختر إضافة إلى الشاشة الرئيسية (Add to Home Screen).',
    close: 'إغلاق',
  },
  fr: {
    installApp: 'Installer l’app',
    installIos: 'Installer l’app',
    iosTitle: 'Installer VaultixScan sur iPhone / iPad',
    iosStep1: '1. Appuyez sur le bouton Partager dans la barre Safari.',
    iosStep2: '2. Faites défiler et sélectionnez Sur l’écran d’accueil.',
    close: 'Fermer',
  },
  es: {
    installApp: 'Instalar app',
    installIos: 'Instalar app',
    iosTitle: 'Instalar VaultixScan en iPhone / iPad',
    iosStep1: '1. Pulsa el botón Compartir en la barra de Safari.',
    iosStep2: '2. Desplázate y pulsa Añadir a pantalla de inicio.',
    close: 'Cerrar',
  },
  tr: {
    installApp: 'Uygulamayı Yükle',
    installIos: 'Uygulamayı Yükle',
    iosTitle: 'VaultixScan’ı iPhone / iPad’e Yükle',
    iosStep1: '1. Safari araç çubuğundaki Paylaş düğmesine dokunun.',
    iosStep2: '2. Aşağı kaydırıp Ana Ekrana Ekle seçeneğine dokunun.',
    close: 'Kapat',
  },
  de: {
    installApp: 'App installieren',
    installIos: 'App installieren',
    iosTitle: 'VaultixScan auf iPhone / iPad installieren',
    iosStep1: '1. Tippen Sie in Safari auf das Teilen-Symbol.',
    iosStep2: '2. Scrollen Sie nach unten und wählen Sie Zum Home-Bildschirm.',
    close: 'Schließen',
  },
  ru: {
    installApp: 'Установить',
    installIos: 'Установить',
    iosTitle: 'Установить VaultixScan на iPhone / iPad',
    iosStep1: '1. Нажмите кнопку «Поделиться» на панели Safari.',
    iosStep2: '2. Прокрутите вниз и выберите «На экран “Домой”».',
    close: 'Закрыть',
  },
  hi: {
    installApp: 'ऐप इंस्टॉल करें',
    installIos: 'ऐप इंस्टॉल करें',
    iosTitle: 'iPhone / iPad पर VaultixScan इंस्टॉल करें',
    iosStep1: '1. Safari टूलबार में Share बटन पर टैप करें।',
    iosStep2: '2. नीचे स्क्रॉल करें और Add to Home Screen चुनें।',
    close: 'बंद करें',
  },
  zh: {
    installApp: '安装应用',
    installIos: '安装应用',
    iosTitle: '在 iPhone / iPad 上安装 VaultixScan',
    iosStep1: '1. 点击 Safari 工具栏中的“分享”按钮。',
    iosStep2: '2. 向下滑动并点击“添加到主屏幕”。',
    close: '关闭',
  },
};

export function getPwaStrings(lang: SupportedLanguage): PwaStrings {
  return PWA_STRINGS[lang] || PWA_STRINGS.en;
}
