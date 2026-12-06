import type { SupportedLanguage } from '../types/vaultix';

export interface TrustSignalsStrings {
  heroTrustBanner: string;
  aboutIntroParagraph: string;
  followText: string;
  facebookLabel: string;
  instagramLabel: string;
}

const TRUST_SIGNALS_STRINGS: Record<SupportedLanguage, TrustSignalsStrings> = {
  en: {
    heroTrustBanner:
      'We NEVER ask for your Private Key or Seed Phrase. 100% Free & Safe. Your wallet stays in your browser.',
    aboutIntroParagraph:
      'VaultixScan is a free security tool created to help people check if a link or crypto wallet is safe. We do NOT store your addresses, we do NOT ask for private keys, all checks run in your browser.',
    followText: 'Follow VaultixScan on Facebook & Instagram',
    facebookLabel: 'Facebook',
    instagramLabel: 'Instagram',
  },
  ar: {
    heroTrustBanner:
      'نحن لا نطلب أبداً مفتاحك الخاص أو عبارة الاسترداد (Seed Phrase). مجاني وآمن 100%. محفظتك تبقى داخل متصفحك.',
    aboutIntroParagraph:
      'VaultixScan هي أداة أمان مجانية صُممت لمساعدة المستخدمين على التحقق مما إذا كان الرابط أو محفظة العملات الرقمية آمنة. نحن لا نخزّن عناوينك ولا نطلب المفاتيح الخاصة، وتعمل جميع الفحوصات داخل متصفحك.',
    followText: 'تابع VaultixScan على Facebook و Instagram',
    facebookLabel: 'Facebook',
    instagramLabel: 'Instagram',
  },
  fr: {
    heroTrustBanner:
      'Nous ne demandons JAMAIS votre clé privée ni votre phrase secrète. 100% gratuit et sûr. Votre portefeuille reste dans votre navigateur.',
    aboutIntroParagraph:
      'VaultixScan est un outil de sécurité gratuit créé pour aider chacun à vérifier si un lien ou un portefeuille crypto est sûr. Nous ne stockons pas vos adresses, nous ne demandons jamais vos clés privées, toutes les vérifications s’exécutent dans votre navigateur.',
    followText: 'Suivez VaultixScan sur Facebook & Instagram',
    facebookLabel: 'Facebook',
    instagramLabel: 'Instagram',
  },
  es: {
    heroTrustBanner:
      'NUNCA pedimos tu clave privada ni tu frase semilla. 100% gratis y seguro. Tu billetera permanece en tu navegador.',
    aboutIntroParagraph:
      'VaultixScan es una herramienta de seguridad gratuita creada para ayudar a comprobar si un enlace o una billetera cripto es segura. NO almacenamos tus direcciones, NO pedimos claves privadas y todas las verificaciones se ejecutan en tu navegador.',
    followText: 'Sigue a VaultixScan en Facebook & Instagram',
    facebookLabel: 'Facebook',
    instagramLabel: 'Instagram',
  },
  tr: {
    heroTrustBanner:
      'Özel Anahtarınızı veya Kurtarma Cümlenizi ASLA istemiyoruz. %100 Ücretsiz ve Güvenli. Cüzdanınız tarayıcınızda kalır.',
    aboutIntroParagraph:
      'VaultixScan, bir bağlantının veya kripto cüzdanın güvenli olup olmadığını kontrol etmeye yardımcı olmak için oluşturulmuş ücretsiz bir güvenlik aracıdır. Adreslerinizi saklamıyoruz, özel anahtar istemiyoruz; tüm kontroller tarayıcınızda çalışır.',
    followText: 'VaultixScan’ı Facebook & Instagram üzerinden takip edin',
    facebookLabel: 'Facebook',
    instagramLabel: 'Instagram',
  },
  de: {
    heroTrustBanner:
      'Wir fragen NIEMALS nach Ihrem privaten Schlüssel oder Ihrer Seed-Phrase. 100% kostenlos & sicher. Ihre Wallet bleibt in Ihrem Browser.',
    aboutIntroParagraph:
      'VaultixScan ist ein kostenloses Sicherheitstool, das Nutzern hilft zu prüfen, ob ein Link oder eine Krypto-Wallet sicher ist. Wir speichern KEINE Adressen, fragen NICHT nach privaten Schlüsseln und führen alle Prüfungen direkt in Ihrem Browser aus.',
    followText: 'Folgen Sie VaultixScan auf Facebook & Instagram',
    facebookLabel: 'Facebook',
    instagramLabel: 'Instagram',
  },
  ru: {
    heroTrustBanner:
      'Мы НИКОГДА не запрашиваем ваш приватный ключ или сид-фразу. 100% бесплатно и безопасно. Ваш кошелёк остаётся в вашем браузере.',
    aboutIntroParagraph:
      'VaultixScan — это бесплатный инструмент безопасности, созданный для проверки безопасности ссылок и криптокошельков. Мы НЕ сохраняем ваши адреса, НЕ запрашиваем приватные ключи, все проверки выполняются прямо в вашем браузере.',
    followText: 'Подписывайтесь на VaultixScan в Facebook и Instagram',
    facebookLabel: 'Facebook',
    instagramLabel: 'Instagram',
  },
  hi: {
    heroTrustBanner:
      'हम कभी भी आपकी प्राइवेट की या सीड फ़्रेज़ नहीं मांगते। 100% मुफ़्त और सुरक्षित। आपका वॉलेट आपके ब्राउज़र में ही रहता है।',
    aboutIntroParagraph:
      'VaultixScan एक मुफ़्त सुरक्षा टूल है जिसे लोगों की यह जांचने में मदद करने के लिए बनाया गया है कि कोई लिंक या क्रिप्टो वॉलेट सुरक्षित है या नहीं। हम आपके पते सेव नहीं करते, हम प्राइवेट की नहीं मांगते, सभी जांच आपके ब्राउज़र में चलती हैं।',
    followText: 'Facebook और Instagram पर VaultixScan को फ़ॉलो करें',
    facebookLabel: 'Facebook',
    instagramLabel: 'Instagram',
  },
  zh: {
    heroTrustBanner:
      '我们绝不会索取您的私钥或助记词。100% 免费且安全。您的钱包始终保留在您的浏览器中。',
    aboutIntroParagraph:
      'VaultixScan 是一款免费的安全工具，旨在帮助用户检查链接或加密货币钱包是否安全。我们不会存储您的地址，也不会索取私钥，所有检查均在您的浏览器本地运行。',
    followText: '在 Facebook 和 Instagram 上关注 VaultixScan',
    facebookLabel: 'Facebook',
    instagramLabel: 'Instagram',
  },
};

export function getTrustSignalsStrings(lang: SupportedLanguage): TrustSignalsStrings {
  return TRUST_SIGNALS_STRINGS[lang] || TRUST_SIGNALS_STRINGS.en;
}
