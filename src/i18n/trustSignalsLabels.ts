import type { SupportedLanguage } from '../types/vaultix';

export interface TrustSignalsStrings {
  heroTrustBanner: string;
  aboutIntroParagraph: string;
  followText: string;
  facebookLabel: string;
  instagramLabel: string;
  themeLightLabel: string;
  themeDarkLabel: string;
  themeSwitchToDark: string;
  themeSwitchToLight: string;
}

const TRUST_SIGNALS_STRINGS: Record<SupportedLanguage, TrustSignalsStrings> = {
  en: {
    heroTrustBanner:
      'We NEVER ask for your Private Key or Seed Phrase. 100% Free & Safe.',
    aboutIntroParagraph:
      'VaultixScan is a free security tool created to help people check if a link or crypto wallet is safe. We do NOT store your addresses, we do NOT ask for private keys, all checks run in your browser.',
    followText: 'Follow VaultixScan on Facebook & Instagram',
    facebookLabel: 'Facebook',
    instagramLabel: 'Instagram',
    themeLightLabel: 'Light',
    themeDarkLabel: 'Dark',
    themeSwitchToDark: 'Switch to Dark Mode',
    themeSwitchToLight: 'Switch to Light Mode',
  },
  ar: {
    heroTrustBanner:
      'نحن لا نطلب أبداً مفتاحك الخاص أو عبارة الاسترداد (Seed Phrase). مجاني وآمن 100%.',
    aboutIntroParagraph:
      'VaultixScan هي أداة أمان مجانية صُممت لمساعدة المستخدمين على التحقق مما إذا كان الرابط أو محفظة العملات الرقمية آمنة. نحن لا نخزّن عناوينك ولا نطلب المفاتيح الخاصة، وتعمل جميع الفحوصات داخل متصفحك.',
    followText: 'تابع VaultixScan على Facebook و Instagram',
    facebookLabel: 'Facebook',
    instagramLabel: 'Instagram',
    themeLightLabel: 'فاتح',
    themeDarkLabel: 'داكن',
    themeSwitchToDark: 'التبديل إلى الوضع الداكن',
    themeSwitchToLight: 'التبديل إلى الوضع الفاتح',
  },
  fr: {
    heroTrustBanner:
      'Nous ne demandons JAMAIS votre clé privée ni votre phrase secrète. 100% gratuit et sûr.',
    aboutIntroParagraph:
      'VaultixScan est un outil de sécurité gratuit créé pour aider chacun à vérifier si un lien ou un portefeuille crypto est sûr. Nous ne stockons pas vos adresses, nous ne demandons jamais vos clés privées, toutes les vérifications s’exécutent dans votre navigateur.',
    followText: 'Suivez VaultixScan sur Facebook & Instagram',
    facebookLabel: 'Facebook',
    instagramLabel: 'Instagram',
    themeLightLabel: 'Clair',
    themeDarkLabel: 'Sombre',
    themeSwitchToDark: 'Passer au mode sombre',
    themeSwitchToLight: 'Passer au mode clair',
  },
  es: {
    heroTrustBanner:
      'NUNCA pedimos tu clave privada ni tu frase semilla. 100% gratis y seguro.',
    aboutIntroParagraph:
      'VaultixScan es una herramienta de seguridad gratuita creada para ayudar a comprobar si un enlace o una billetera cripto es segura. NO almacenamos tus direcciones, NO pedimos claves privadas y todas las verificaciones se ejecutan en tu navegador.',
    followText: 'Sigue a VaultixScan en Facebook & Instagram',
    facebookLabel: 'Facebook',
    instagramLabel: 'Instagram',
    themeLightLabel: 'Claro',
    themeDarkLabel: 'Oscuro',
    themeSwitchToDark: 'Cambiar a modo oscuro',
    themeSwitchToLight: 'Cambiar a modo claro',
  },
  tr: {
    heroTrustBanner:
      'Özel Anahtarınızı veya Kurtarma Cümlenizi ASLA istemiyoruz. %100 Ücretsiz ve Güvenli.',
    aboutIntroParagraph:
      'VaultixScan, bir bağlantının veya kripto cüzdanın güvenli olup olmadığını kontrol etmeye yardımcı olmak için oluşturulmuş ücretsiz bir güvenlik aracıdır. Adreslerinizi saklamıyoruz, özel anahtar istemiyoruz; tüm kontroller tarayıcınızda çalışır.',
    followText: 'VaultixScan’ı Facebook & Instagram üzerinden takip edin',
    facebookLabel: 'Facebook',
    instagramLabel: 'Instagram',
    themeLightLabel: 'Açık',
    themeDarkLabel: 'Koyu',
    themeSwitchToDark: 'Koyu moda geç',
    themeSwitchToLight: 'Açık moda geç',
  },
  de: {
    heroTrustBanner:
      'Wir fragen NIEMALS nach Ihrem privaten Schlüssel oder Ihrer Seed-Phrase. 100% kostenlos & sicher.',
    aboutIntroParagraph:
      'VaultixScan ist ein kostenloses Sicherheitstool, das Nutzern hilft zu prüfen, ob ein Link oder eine Krypto-Wallet sicher ist. Wir speichern KEINE Adressen, fragen NICHT nach privaten Schlüsseln und führen alle Prüfungen direkt in Ihrem Browser aus.',
    followText: 'Folgen Sie VaultixScan auf Facebook & Instagram',
    facebookLabel: 'Facebook',
    instagramLabel: 'Instagram',
    themeLightLabel: 'Hell',
    themeDarkLabel: 'Dunkel',
    themeSwitchToDark: 'Zum dunklen Modus wechseln',
    themeSwitchToLight: 'Zum hellen Modus wechseln',
  },
  ru: {
    heroTrustBanner:
      'Мы НИКОГДА не запрашиваем ваш приватный ключ или сид-фразу. 100% бесплатно и безопасно.',
    aboutIntroParagraph:
      'VaultixScan — это бесплатный инструмент безопасности, созданный для проверки безопасности ссылок и криптокошельков. Мы НЕ сохраняем ваши адреса, НЕ запрашиваем приватные ключи, все проверки выполняются прямо в вашем браузере.',
    followText: 'Подписывайтесь на VaultixScan в Facebook и Instagram',
    facebookLabel: 'Facebook',
    instagramLabel: 'Instagram',
    themeLightLabel: 'Светлая',
    themeDarkLabel: 'Тёмная',
    themeSwitchToDark: 'Включить тёмную тему',
    themeSwitchToLight: 'Включить светлую тему',
  },
  hi: {
    heroTrustBanner:
      'हम कभी भी आपकी प्राइवेट की या सीड फ़्रेज़ नहीं मांगते। 100% मुफ़्त और सुरक्षित।',
    aboutIntroParagraph:
      'VaultixScan एक मुफ़्त सुरक्षा टूल है जिसे लोगों की यह जांचने में मदद करने के लिए बनाया गया है कि कोई लिंक या क्रिप्टो वॉलेट सुरक्षित है या नहीं। हम आपके पते सेव नहीं करते, हम प्राइवेट की नहीं मांगते, सभी जांच आपके ब्राउज़र में चलती हैं।',
    followText: 'Facebook और Instagram पर VaultixScan को फ़ॉलो करें',
    facebookLabel: 'Facebook',
    instagramLabel: 'Instagram',
    themeLightLabel: 'लाइट',
    themeDarkLabel: 'डार्क',
    themeSwitchToDark: 'डार्क मोड पर स्विच करें',
    themeSwitchToLight: 'लाइट मोड पर स्विच करें',
  },
  zh: {
    heroTrustBanner:
      '我们绝不会索取您的私钥或助记词。100% 免费且安全。',
    aboutIntroParagraph:
      'VaultixScan 是一款免费的安全工具，旨在帮助用户检查链接或加密货币钱包是否安全。我们不会存储您的地址，也不会索取私钥，所有检查均在您的浏览器本地运行。',
    followText: '在 Facebook 和 Instagram 上关注 VaultixScan',
    facebookLabel: 'Facebook',
    instagramLabel: 'Instagram',
    themeLightLabel: '浅色',
    themeDarkLabel: '深色',
    themeSwitchToDark: '切换到深色模式',
    themeSwitchToLight: '切换到浅色模式',
  },
};

export function getTrustSignalsStrings(lang: SupportedLanguage): TrustSignalsStrings {
  return TRUST_SIGNALS_STRINGS[lang] || TRUST_SIGNALS_STRINGS.en;
}
