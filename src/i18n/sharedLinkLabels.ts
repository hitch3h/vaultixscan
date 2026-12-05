import type {
  LinkRiskLevel,
  LinkThreatCode,
  LinkVerdict,
  ScanStageId,
} from '../services/clientLinkScanner';
import type { SupportedLanguage } from '../types/vaultix';

export interface SharedLinkScannerStrings {
  navTitle: string;
  badgeTitle: string;
  title: string;
  subtitle: string;
  supportedAppsHint: string;
  inputPlaceholder: string;
  checkButton: string;
  checkingButton: string;
  scanAnotherButton: string;
  copyReportButton: string;
  copiedReportButton: string;
  examplesLabel: string;
  exampleLabels: {
    official: string;
    shortened: string;
    lookalike: string;
    unknown: string;
    chatMsg: string;
  };
  emptyTitle: string;
  emptyBody: string;
  protocolLabel: string;
  unknownError: string;
  validationErrors: {
    EMPTY: string;
    DANGEROUS_SCHEME: string;
    INVALID_FORMAT: string;
  };
  stageLabels: Record<ScanStageId, string>;
  verdicts: Record<
    LinkVerdict,
    {
      label: string;
      summary: string;
    }
  >;
  riskLevels: Record<LinkRiskLevel, string>;
  reportFields: {
    siteOrDomain: string;
    originalUrl: string;
    finalDestination: string;
    unverifiedDestinationFallback: string;
    securityStatus: string;
    riskLevel: string;
    reasonsHeading: string;
    noThreatReasonsNote: string;
    sourcesHeading: string;
    scanDateTime: string;
    dnsRecordsLabel: string;
    dnsUnresolvedNote: string;
    domainAgeLabel: string;
    daysOldSuffix: string;
    registrarLabel: string;
    extractedFromTextNotice: string;
    shortenerNotice: string;
  };
  providerStatuses: {
    checked: string;
    flagged: string;
    failed: string;
    skipped: string;
    unavailable: string;
  };
  privacyNoticeTitle: string;
  privacyNoticeBody: string;
  destinationNotes: {
    unshortened: string;
    shortenedUnverified: string;
    direct: string;
  };
  rdapUnavailableNote: string;
  providerStatusNotes: {
    checked: string;
    flagged: string;
    failed: string;
    unavailable: string;
  };
  providerPrivacyNotes: {
    localFeed: string;
    goplus: string;
    doh: string;
    rdap: string;
    unshorten: string;
  };
  reasonTitles: Record<LinkThreatCode, string>;
}

const EN_STRINGS: SharedLinkScannerStrings = {
  navTitle: 'Link Scanner',
  badgeTitle: 'Link & Website Security Scanner',
  title: 'Link & Website Security Scanner',
  subtitle: 'Check any link before opening it, and uncover phishing, scams, and dangerous websites.',
  supportedAppsHint:
    'Paste links from WhatsApp, Telegram, Facebook, Messenger, Instagram, SMS, Email, or Discord — including long URLs, short links, or full chat messages.',
  inputPlaceholder: 'Paste a URL, shortened link, or chat message containing a link...',
  checkButton: 'SCAN LINK',
  checkingButton: 'Scanning...',
  scanAnotherButton: 'Scan Another Link',
  copyReportButton: 'Copy Report',
  copiedReportButton: 'Report Copied',
  examplesLabel: 'Try illustrative examples:',
  exampleLabels: {
    official: 'Official Site (telegram.org)',
    shortened: 'Short Link (bit.ly)',
    lookalike: 'Lookalike Demo (.example)',
    unknown: 'Unknown Domain (.invalid)',
    chatMsg: 'Chat Message + Link',
  },
  emptyTitle: 'Verify Any Link Before Clicking',
  emptyBody:
    'Everything runs directly in your browser with zero login and zero server storage. Links are never opened, rendered, or executed.',
  protocolLabel: 'Protocol',
  unknownError: 'Unable to scan link.',
  validationErrors: {
    EMPTY: 'Please paste a link or website address to scan.',
    DANGEROUS_SCHEME:
      'Executable or local browser schemes (javascript:, data:, file:) are blocked and unsafe.',
    INVALID_FORMAT: 'Invalid URL or domain format. Please check the link and try again.',
  },
  stageLabels: {
    validate: 'Validating URL format & dangerous schemes...',
    unshorten: 'Checking shortened URL / redirect safety...',
    threat_feeds: 'Scanning OpenPhish, ScamSniffer, MetaMask, Phishing.Database & GoPlus...',
    dns_rdap: 'Resolving public DNS records & checking domain registration age...',
    verdict: 'Calculating final security status...',
  },
  verdicts: {
    SAFE_INDICATORS_NOT_DETECTED: {
      label: 'SAFE INDICATORS NOT DETECTED',
      summary:
        'No known risk indicators were detected across checked feeds and lexical rules. This is not a 100% guarantee — always confirm the domain before entering passwords or connecting a wallet.',
    },
    SUSPICIOUS: {
      label: 'SUSPICIOUS',
      summary:
        'Caution indicators were detected. Verify the exact destination independently and avoid entering passwords, OTP codes, or wallet approvals.',
    },
    DANGEROUS: {
      label: 'DANGEROUS',
      summary:
        'Strong high-risk indicators or a match in a trusted threat intelligence source were found. Do NOT open this link, download files, or enter credentials.',
    },
    UNKNOWN: {
      label: 'UNKNOWN',
      summary:
        'There is not enough verified information to judge this link safely (for example, DNS failed to resolve or too few intelligence sources responded).',
    },
  },
  riskLevels: {
    LOW: 'Low',
    MEDIUM: 'Medium',
    HIGH: 'High',
    UNKNOWN: 'Unknown',
  },
  reportFields: {
    siteOrDomain: 'Website / Domain',
    originalUrl: 'Original URL',
    finalDestination: 'Final Destination',
    unverifiedDestinationFallback:
      'Unable to verify the final destination safely from the browser.',
    securityStatus: 'Security Status',
    riskLevel: 'Risk Level',
    reasonsHeading: 'Classification Reasons & Indicators',
    noThreatReasonsNote: 'No suspicious lexical patterns or threat-list matches were found.',
    sourcesHeading: 'Threat Intelligence & Verification Sources',
    scanDateTime: 'Scan Date & Time',
    dnsRecordsLabel: 'Public DNS Records (DoH)',
    dnsUnresolvedNote: 'No DNS A/AAAA/MX records resolved for this domain.',
    domainAgeLabel: 'Domain Registration Age (RDAP)',
    daysOldSuffix: 'days old',
    registrarLabel: 'Registrar',
    extractedFromTextNotice: 'Link automatically extracted from pasted message text.',
    shortenerNotice: 'Shortened link detected — handled without loading target page content.',
  },
  providerStatuses: {
    checked: 'Checked (Clean)',
    flagged: 'Flagged Risk',
    failed: 'Failed / Unavailable',
    skipped: 'Skipped',
    unavailable: 'Unavailable',
  },
  privacyNoticeTitle: '100% Client-Side Privacy & Provider Disclosure',
  privacyNoticeBody:
    'VAULTIX scans links strictly in your browser with no login and no database logging. Public threat lists (OpenPhish, ScamSniffer, MetaMask, Phishing.Database) are downloaded locally to check your link in memory. When checking a link, the URL or hostname is sent via browser CORS requests to GoPlus Security API, Cloudflare/Google DNS-over-HTTPS, public TLD RDAP servers (when supported), and Unshorten.me (only for shortened URLs). Services requiring secret keys or private backends (such as Google Safe Browsing and VirusTotal) are intentionally omitted in frontend-only mode.',
  destinationNotes: {
    unshortened: 'Shortened URL resolved cleanly from browser.',
    shortenedUnverified:
      'Shortened URL destination could not be expanded safely via browser CORS (target page was never opened).',
    direct: 'Direct URL normalized locally in your browser without opening the site.',
  },
  rdapUnavailableNote: 'Public TLD RDAP lookup is unavailable or restricted in browser CORS for this domain.',
  providerStatusNotes: {
    checked: 'Checked cleanly against this verification source with no risk flags.',
    flagged: 'Matched a phishing, blocklist, or risk indicator in this source.',
    failed: 'Unavailable from browser due to network or CORS rate limits.',
    unavailable: 'Registry data unavailable directly from browser.',
  },
  providerPrivacyNotes: {
    localFeed: 'Public blocklist downloaded to browser memory; your link stays local.',
    goplus: 'Queries only the target URL via HTTPS against GoPlus public Web3 API.',
    doh: 'Resolves hostname only via encrypted Cloudflare/Google DNS-over-HTTPS.',
    rdap: 'Queries only the apex domain against its public TLD registry.',
    unshorten: 'Resolves shortened URL destination via Unshorten.me without loading content.',
  },
  reasonTitles: {
    OPENPHISH_LISTED: 'Listed in OpenPhish Live Phishing Feed',
    SCAMSNIFFER_LISTED: 'Listed in ScamSniffer Malicious Domain Blacklist',
    METAMASK_BLACKLISTED: 'Blocked by MetaMask Eth-Phishing-Detect',
    PHISHING_DB_LISTED: 'Flagged in Phishing.Database Daily Feed',
    GOPLUS_PHISHING_SITE: 'Flagged as Phishing Site by GoPlus Security',
    URL_USERINFO_SPOOFING: 'Deceptive "@" Authority Spoofing in URL',
    DANGEROUS_FILE_DOWNLOAD: 'Suspicious Executable / Installer File Download',
    ARCHIVE_FILE_DOWNLOAD: 'Compressed Archive File Download',
    SEED_PHRASE_LURE: 'Wallet Seed Phrase / Private Key / Airdrop Lure',
    CREDENTIAL_LOGIN_LURE: 'Fake Login / Account Verification Wording',
    BRAND_IMPERSONATION: 'Bank, Payment, or Known Brand Impersonation',
    BRAND_TYPOSQUAT: 'Lookalike Typo Domain Imitating a Protected Brand',
    PUNYCODE_HOMOGLYPH: 'Lookalike Punycode International Domain (xn--)',
    UNICODE_HOMOGLYPH: 'Non-ASCII Lookalike Homoglyph Characters',
    SHORTENED_LINK_UNVERIFIED: 'Shortened URL Whose Final Destination Could Not Be Verified',
    SHORTENED_LINK_RESOLVED: 'Shortened URL Destination Resolved',
    CROSS_DOMAIN_REDIRECT: 'Short Link Redirects to an External Domain',
    NEWLY_REGISTERED_DOMAIN: 'Newly Registered Domain (< 30 Days)',
    YOUNG_DOMAIN_UNDER_90D: 'Recently Registered Domain (< 90 Days)',
    IP_LITERAL_URL: 'Raw IP Address Instead of Domain Name',
    EXCESSIVE_SUBDOMAINS: 'Excessive Nested Subdomains',
    HIGH_RISK_TLD: 'High-Risk Domain Extension',
    NO_TLS_HTTPS: 'Unencrypted HTTP Link (No HTTPS)',
    DNS_UNRESOLVED: 'Domain DNS Records Unresolved',
    INSUFFICIENT_INTEL: 'Insufficient Intelligence Responses',
    TRUSTED_OFFICIAL_DOMAIN: 'Recognized Official Domain',
  },
};

const AR_STRINGS: SharedLinkScannerStrings = {
  navTitle: 'فحص الروابط',
  badgeTitle: 'أداة فحص الروابط والمواقع',
  title: 'أداة فحص الروابط والمواقع',
  subtitle: 'افحص أي رابط قبل فتحه، واكتشف مؤشرات الاحتيال والمواقع الخطرة.',
  supportedAppsHint:
    'ألصق أي رابط يصلك من WhatsApp أو Telegram أو Facebook أو Messenger أو Instagram أو SMS أو البريد الإلكتروني أو Discord — سواء كان رابطاً طويلاً أو مختصراً أو رسالة كاملة.',
  inputPlaceholder: 'ألصق الرابط أو الرسالة المحتوية على الرابط هنا للفحص الآمن...',
  checkButton: 'فحص الرابط',
  checkingButton: 'جارٍ الفحص...',
  scanAnotherButton: 'فحص رابط آخر',
  copyReportButton: 'نسخ التقرير',
  copiedReportButton: 'تم نسخ التقرير',
  examplesLabel: 'أمثلة توضيحية آمنة:',
  exampleLabels: {
    official: 'موقع رسمي (telegram.org)',
    shortened: 'رابط مختصر (bit.ly)',
    lookalike: 'نطاق منتحل تجريبي (.example)',
    unknown: 'نطاق غير معروف (.invalid)',
    chatMsg: 'رسالة دردشة + رابط',
  },
  emptyTitle: 'تحقق من أي رابط قبل النقر عليه',
  emptyBody:
    'يعمل الفحص بالكامل داخل متصفحك بدون تسجيل دخول وبدون حفظ أي رابط في خادم أو قاعدة بيانات. لا يتم فتح الرابط أو تشغيل أي سكربت بداخله.',
  protocolLabel: 'البروتوكول',
  unknownError: 'تعذر فحص الرابط.',
  validationErrors: {
    EMPTY: 'يرجى لصق رابط أو عنوان موقع للفحص.',
    DANGEROUS_SCHEME:
      'تم حظر الصيغ التنفيذية والمحلية الخطرة (javascript: وdata: وfile:) لعدم أمانها.',
    INVALID_FORMAT: 'صيغة الرابط غير صالحة. تأكد من كتابة الرابط بشكل صحيح ثم أعد المحاولة.',
  },
  stageLabels: {
    validate: 'التحقق من صحة الرابط ومنع الصيغ الخطرة...',
    unshorten: 'فحص الروابط المختصرة ومحاولة كشف الوجهة بأمان...',
    threat_feeds: 'مقارنة الرابط مع OpenPhish وScamSniffer وMetaMask وPhishing.Database وGoPlus...',
    dns_rdap: 'فحص سجلات DNS وتاريخ تسجيل النطاق (RDAP)...',
    verdict: 'تقييم الحالة الأمنية وإصدار التقرير...',
  },
  verdicts: {
    SAFE_INDICATORS_NOT_DETECTED: {
      label: 'لم تُكتشف مؤشرات خطر',
      summary:
        'لم يتم العثور على مؤشرات خطر معروفة في المصادر المفحوصة. هذا لا يعني ضماناً بنسبة 100%؛ تحقق دائماً من النطاق قبل إدخال كلمات المرور أو ربط محفظتك.',
    },
    SUSPICIOUS: {
      label: 'مشبوه — يُنصح بالحذر',
      summary:
        'تم العثور على مؤشرات تستدعي الحذر. تحقق من اسم النطاق الفعلي بشكل مستقل وتجنب إدخال بيانات الدخول أو رموز التحقق أو توقيع المعاملات.',
    },
    DANGEROUS: {
      label: 'خطير — موقع احتيالي',
      summary:
        'تم العثور على مؤشرات خطر قوية أو تطابق مع مصدر تهديد موثوق. لا تفتح هذا الرابط ولا تحمّل أي ملف ولا تدخل بياناتك السرية.',
    },
    UNKNOWN: {
      label: 'غير معروف',
      summary:
        'لا توجد معلومات كافية للحكم على الرابط (مثلاً: تعذر حل سجلات DNS أو لم تستجب مصادر كافية من المتصفح).',
    },
  },
  riskLevels: {
    LOW: 'منخفض',
    MEDIUM: 'متوسط',
    HIGH: 'مرتفع',
    UNKNOWN: 'غير معروف',
  },
  reportFields: {
    siteOrDomain: 'اسم الموقع أو النطاق',
    originalUrl: 'الرابط الأصلي',
    finalDestination: 'الوجهة النهائية',
    unverifiedDestinationFallback: 'تعذر التحقق من الوجهة النهائية بأمان من المتصفح.',
    securityStatus: 'الحالة الأمنية',
    riskLevel: 'درجة الخطورة',
    reasonsHeading: 'أسباب التصنيف والمؤشرات المكتشفة',
    noThreatReasonsNote: 'لم تُرصد أنماط احتيالية أو تطابقات في قوائم التهديدات المفحوصة.',
    sourcesHeading: 'مصادر الفحص والتحقق',
    scanDateTime: 'تاريخ ووقت الفحص',
    dnsRecordsLabel: 'سجلات DNS العامة (DoH)',
    dnsUnresolvedNote: 'لم يتم العثور على سجلات DNS (A/AAAA/MX) لهذا النطاق.',
    domainAgeLabel: 'عمر النطاق وتاريخ التسجيل (RDAP)',
    daysOldSuffix: 'يوماً',
    registrarLabel: 'المسجّل',
    extractedFromTextNotice: 'تم استخراج الرابط تلقائياً من نص الرسالة الملصقة.',
    shortenerNotice: 'تم اكتشاف رابط مختصر — تم التعامل معه دون تحميل محتوى الموقع الهدف.',
  },
  providerStatuses: {
    checked: 'تم الفحص (سليم)',
    flagged: 'مرصود / خطر',
    failed: 'فشل / غير متاح',
    skipped: 'غير مطلوب',
    unavailable: 'غير متاح لهذا النطاق',
  },
  privacyNoticeTitle: 'الخصوصية والعمل الكامل من المتصفح',
  privacyNoticeBody:
    'يتم الفحص مباشرة من متصفحك بدون حساب وبدون تخزين الروابط في أي خادم أو قاعدة بيانات. يتم تحميل قوائم OpenPhish وScamSniffer وMetaMask وPhishing.Database محلياً للمقارنة داخل المتصفح، بينما يُرسل الرابط أو اسم النطاق عبر طلبات المتصفح إلى GoPlus Security وCloudflare/Google DNS-over-HTTPS وخوادم RDAP العامة (عند توفرها) وخدمة Unshorten.me (للروابط المختصرة فقط). لم تُضمّن خدمات تتطلب مفاتيح سرية أو خادماً وسيطاً مثل Google Safe Browsing وVirusTotal التزاماً بالبنية الأمامية الخالصة.',
  destinationNotes: {
    unshortened: 'تم فك الرابط المختصر والتحقق من وجهته من المتصفح بأمان.',
    shortenedUnverified:
      'تعذر كشف الوجهة النهائية للرابط المختصر عبر المتصفح بسبب قيود CORS (لم يتم فتح الصفحة الهدف).',
    direct: 'تم تحليل الرابط المباشر محلياً داخل المتصفح دون فتح الموقع.',
  },
  rdapUnavailableNote: 'بيانات عمر النطاق (RDAP) غير متاحة لهذا الامتداد أو مقيدة عبر المتصفح.',
  providerStatusNotes: {
    checked: 'تم الفحص عبر هذا المصدر دون رصد مؤشرات خطر.',
    flagged: 'تم العثور على تطابق في قائمة التصيد أو مؤشر خطر لدى هذا المصدر.',
    failed: 'تعذر الوصول للمصدر من المتصفح بسبب الشبكة أو قيود CORS.',
    unavailable: 'البيانات غير متاحة مباشرة عبر المتصفح.',
  },
  providerPrivacyNotes: {
    localFeed: 'قائمة تهديدات عامة محمّلة داخل الذاكرة؛ الرابط يبقى في جهازك.',
    goplus: 'استعلام مباشر للرابط عبر HTTPS من واجهة GoPlus العامة.',
    doh: 'فحص اسم النطاق فقط عبر DNS-over-HTTPS المشفر.',
    rdap: 'فحص النطاق الرئيسي فقط لدى سجل RDAP العام عند دعمه.',
    unshorten: 'كشف الوجهة المختصرة عبر Unshorten.me دون تحميل الصفحة.',
  },
  reasonTitles: {
    OPENPHISH_LISTED: 'مدرج في تغذية التصيد الحية OpenPhish',
    SCAMSNIFFER_LISTED: 'مدرج في القائمة السوداء لـ ScamSniffer',
    METAMASK_BLACKLISTED: 'محظور في قاعدة MetaMask لمكافحة التصيد',
    PHISHING_DB_LISTED: 'مرصود في قائمة Phishing.Database اليومية',
    GOPLUS_PHISHING_SITE: 'مصنف كموقع تصيد لدى GoPlus Security',
    URL_USERINFO_SPOOFING: 'خدعة الرمز "@" لإخفاء النطاق الحقيقي',
    DANGEROUS_FILE_DOWNLOAD: 'رابط تحميل ملف تنفيذي أو تطبيقي خطير (.apk/.exe)',
    ARCHIVE_FILE_DOWNLOAD: 'رابط تحميل ملف مضغوط مشبوه',
    SEED_PHRASE_LURE: 'استدراج لعبارة الاسترداد (Seed Phrase) أو المفتاح الخاص',
    CREDENTIAL_LOGIN_LURE: 'عبارات تسجيل دخول أو تحقق مزيف لسرقة الحسابات',
    BRAND_IMPERSONATION: 'انتحال اسم بنك أو منصة أو علامة تجارية معروفة',
    BRAND_TYPOSQUAT: 'اسم نطاق متشابه إملائياً لخداع المستخدم (Typosquatting)',
    PUNYCODE_HOMOGLYPH: 'نطاق دولي متشابه الأحرف (Punycode xn--)',
    UNICODE_HOMOGLYPH: 'أحرف متشابهة من لغات أخرى لخداع البصر',
    SHORTENED_LINK_UNVERIFIED: 'رابط مختصر لم نتمكن من التحقق من وجهته النهائية بأمان',
    SHORTENED_LINK_RESOLVED: 'رابط مختصر تم كشف وجهته النهائية',
    CROSS_DOMAIN_REDIRECT: 'الرابط المختصر يحوّل إلى نطاق خارجي مختلف',
    NEWLY_REGISTERED_DOMAIN: 'نطاق حديث التسجيل (أقل من 30 يوماً)',
    YOUNG_DOMAIN_UNDER_90D: 'نطاق مسجل حديثاً (أقل من 90 يوماً)',
    IP_LITERAL_URL: 'رابط يشير إلى عنوان IP مباشر بدلاً من اسم نطاق',
    EXCESSIVE_SUBDOMAINS: 'استخدام نطاقات فرعية متعددة بشكل مضلل',
    HIGH_RISK_TLD: 'امتداد نطاق عالي المخاطر شائع في الاحتيال',
    NO_TLS_HTTPS: 'رابط HTTP غير مشفر (بدون HTTPS)',
    DNS_UNRESOLVED: 'تعذر العثور على سجلات DNS للنطاق',
    INSUFFICIENT_INTEL: 'استجابات المصادر غير كافية لإصدار حكم موثوق',
    TRUSTED_OFFICIAL_DOMAIN: 'نطاق رسمي معروف ولم تُرصد عليه مؤشرات خطر',
  },
};

const FR_STRINGS: SharedLinkScannerStrings = {
  navTitle: 'Scanner liens',
  badgeTitle: 'Scanner de liens & sites web',
  title: 'Scanner de Sécurité des Liens et Sites Web',
  subtitle:
    "Vérifiez tout lien avant de l'ouvrir et détectez le phishing, les arnaques et les sites dangereux.",
  supportedAppsHint:
    'Collez des liens provenant de WhatsApp, Telegram, Facebook, Messenger, Instagram, SMS, E-mail ou Discord — liens longs, raccourcis ou messages complets.',
  inputPlaceholder: 'Collez une URL, un lien raccourci ou un message contenant un lien...',
  checkButton: 'ANALYSER LE LIEN',
  checkingButton: 'Analyse en cours...',
  scanAnotherButton: 'Analyser un autre lien',
  copyReportButton: 'Copier le rapport',
  copiedReportButton: 'Rapport copié',
  examplesLabel: 'Exemples illustratifs :',
  exampleLabels: {
    official: 'Site officiel (telegram.org)',
    shortened: 'Lien raccourci (bit.ly)',
    lookalike: 'Démo usurpation (.example)',
    unknown: 'Domaine inconnu (.invalid)',
    chatMsg: 'Message + lien',
  },
  emptyTitle: 'Vérifiez tout lien avant de cliquer',
  emptyBody:
    "Tout s'exécute directement dans votre navigateur sans connexion ni stockage serveur. Les liens ne sont jamais ouverts ni exécutés.",
  protocolLabel: 'Protocole',
  unknownError: "Impossible d'analyser ce lien.",
  validationErrors: {
    EMPTY: 'Veuillez coller un lien ou une adresse web à analyser.',
    DANGEROUS_SCHEME:
      'Les schémas exécutables ou locaux (javascript:, data:, file:) sont bloqués par sécurité.',
    INVALID_FORMAT: 'Format URL ou domaine invalide. Vérifiez le lien et réessayez.',
  },
  stageLabels: {
    validate: 'Validation du format et blocage des schémas dangereux...',
    unshorten: 'Vérification des liens raccourcis et redirections...',
    threat_feeds: 'Analyse via OpenPhish, ScamSniffer, MetaMask, Phishing.Database et GoPlus...',
    dns_rdap: "Résolution DNS publique et vérification d'âge du domaine (RDAP)...",
    verdict: 'Calcul du statut de sécurité final...',
  },
  verdicts: {
    SAFE_INDICATORS_NOT_DETECTED: {
      label: 'AUCUN INDICATEUR DE DANGER',
      summary:
        'Aucun indicateur de risque connu détecté dans les sources vérifiées. Cela ne garantit pas une sécurité à 100 % : vérifiez toujours le domaine avant toute connexion.',
    },
    SUSPICIOUS: {
      label: 'SUSPECT',
      summary:
        'Des signaux de prudence ont été détectés. Vérifiez la destination exacte et évitez de saisir mots de passe, codes OTP ou signatures.',
    },
    DANGEROUS: {
      label: 'DANGEREUX',
      summary:
        "Forts indicateurs de danger ou correspondance dans une source de menaces fiable. N'ouvrez pas ce lien et ne téléchargez aucun fichier.",
    },
    UNKNOWN: {
      label: 'INCONNU',
      summary:
        'Informations insuffisantes pour juger ce lien en toute fiabilité (DNS introuvable ou trop peu de sources disponibles).',
    },
  },
  riskLevels: {
    LOW: 'Faible',
    MEDIUM: 'Moyen',
    HIGH: 'Élevé',
    UNKNOWN: 'Inconnu',
  },
  reportFields: {
    siteOrDomain: 'Site / Domaine',
    originalUrl: 'URL initiale',
    finalDestination: 'Destination finale',
    unverifiedDestinationFallback:
      'Impossible de vérifier la destination finale en toute sécurité depuis le navigateur.',
    securityStatus: 'Statut de sécurité',
    riskLevel: 'Niveau de risque',
    reasonsHeading: 'Raisons de classification et indicateurs',
    noThreatReasonsNote: 'Aucun motif suspect ou correspondance de menace détecté.',
    sourcesHeading: 'Sources de renseignement vérifiées',
    scanDateTime: 'Date et heure du scan',
    dnsRecordsLabel: 'Enregistrements DNS publics (DoH)',
    dnsUnresolvedNote: 'Aucun enregistrement DNS A/AAAA/MX trouvé pour ce domaine.',
    domainAgeLabel: 'Âge du domaine (RDAP)',
    daysOldSuffix: 'jours',
    registrarLabel: 'Bureau d’enregistrement',
    extractedFromTextNotice: 'Lien extrait automatiquement du texte collé.',
    shortenerNotice: 'Lien raccourci détecté — traité sans charger la page cible.',
  },
  providerStatuses: {
    checked: 'Vérifié (Propre)',
    flagged: 'Risque signalé',
    failed: 'Échec / Indisponible',
    skipped: 'Ignoré',
    unavailable: 'Indisponible',
  },
  privacyNoticeTitle: 'Confidentialité 100 % navigateur & transparence des sources',
  privacyNoticeBody:
    'VAULTIX analyse les liens uniquement dans votre navigateur sans compte ni base de données. Les listes publiques (OpenPhish, ScamSniffer, MetaMask, Phishing.Database) sont téléchargées localement. L’URL ou le domaine est envoyé via CORS à GoPlus Security, Cloudflare/Google DoH, aux serveurs RDAP publics et à Unshorten.me (uniquement pour les liens courts). Google Safe Browsing et VirusTotal sont volontairement omis sans backend.',
  destinationNotes: {
    unshortened: 'Lien raccourci résolu proprement depuis le navigateur.',
    shortenedUnverified:
      'La destination du lien raccourci n’a pas pu être étendue via CORS (page cible jamais ouverte).',
    direct: 'URL directe analysée localement sans charger le site.',
  },
  rdapUnavailableNote: 'L’âge du domaine (RDAP) est indisponible ou restreint via CORS pour ce TLD.',
  providerStatusNotes: {
    checked: 'Vérifié auprès de cette source sans indicateur de menace.',
    flagged: 'Correspondance détectée dans cette source de menaces.',
    failed: 'Indisponible depuis le navigateur (réseau ou limite CORS).',
    unavailable: 'Données non disponibles directement depuis le navigateur.',
  },
  providerPrivacyNotes: {
    localFeed: 'Liste publique chargée en mémoire ; votre lien reste local.',
    goplus: 'Interroge uniquement l’URL cible via HTTPS sur GoPlus.',
    doh: 'Résout uniquement le nom d’hôte via DNS-over-HTTPS chiffré.',
    rdap: 'Interroge uniquement le domaine principal sur le registre RDAP public.',
    unshorten: 'Résout la cible du lien raccourci via Unshorten.me sans charger la page.',
  },
  reasonTitles: {
    OPENPHISH_LISTED: 'Présent dans le flux OpenPhish en direct',
    SCAMSNIFFER_LISTED: 'Présent dans la liste noire ScamSniffer',
    METAMASK_BLACKLISTED: 'Bloqué par MetaMask Eth-Phishing-Detect',
    PHISHING_DB_LISTED: 'Signalé dans Phishing.Database du jour',
    GOPLUS_PHISHING_SITE: 'Signalé comme site de phishing par GoPlus',
    URL_USERINFO_SPOOFING: 'Usurpation trompeuse via "@" dans l’URL',
    DANGEROUS_FILE_DOWNLOAD: 'Téléchargement de fichier exécutable suspect',
    ARCHIVE_FILE_DOWNLOAD: 'Téléchargement d’archive compressée suspecte',
    SEED_PHRASE_LURE: 'Appât pour phrase de récupération / clé privée',
    CREDENTIAL_LOGIN_LURE: 'Formulaire ou texte de fausse connexion',
    BRAND_IMPERSONATION: 'Usurpation de banque, paiement ou marque connue',
    BRAND_TYPOSQUAT: 'Domaine sosie imitant une marque protégée',
    PUNYCODE_HOMOGLYPH: 'Domaine international Punycode trompeur (xn--)',
    UNICODE_HOMOGLYPH: 'Caractères non-ASCII imitant d’autres lettres',
    SHORTENED_LINK_UNVERIFIED: 'Lien raccourci dont la cible n’a pas pu être vérifiée',
    SHORTENED_LINK_RESOLVED: 'Destination du lien raccourci résolue',
    CROSS_DOMAIN_REDIRECT: 'Le lien redirige vers un autre domaine externe',
    NEWLY_REGISTERED_DOMAIN: 'Domaine très récent (< 30 jours)',
    YOUNG_DOMAIN_UNDER_90D: 'Domaine récent (< 90 jours)',
    IP_LITERAL_URL: 'Adresse IP directe au lieu d’un nom de domaine',
    EXCESSIVE_SUBDOMAINS: 'Sous-domaines imbriqués excessifs',
    HIGH_RISK_TLD: 'Extension de domaine à haut risque',
    NO_TLS_HTTPS: 'Connexion HTTP non chiffrée (sans HTTPS)',
    DNS_UNRESOLVED: 'Enregistrements DNS introuvables',
    INSUFFICIENT_INTEL: 'Réponses insuffisantes des sources externes',
    TRUSTED_OFFICIAL_DOMAIN: 'Domaine officiel reconnu',
  },
};

const ES_STRINGS: SharedLinkScannerStrings = {
  navTitle: 'Escáner Enlaces',
  badgeTitle: 'Escáner de Enlaces y Sitios Web',
  title: 'Escáner de Seguridad de Enlaces y Sitios Web',
  subtitle:
    'Verifica cualquier enlace antes de abrirlo y detecta phishing, estafas y sitios peligrosos.',
  supportedAppsHint:
    'Pega enlaces de WhatsApp, Telegram, Facebook, Messenger, Instagram, SMS, Correo o Discord — URLs largas, acortadas o mensajes completos.',
  inputPlaceholder: 'Pega una URL, enlace acortado o mensaje que contenga un enlace...',
  checkButton: 'ESCANEAR ENLACE',
  checkingButton: 'Escaneando...',
  scanAnotherButton: 'Escanear otro enlace',
  copyReportButton: 'Copiar informe',
  copiedReportButton: 'Informe copiado',
  examplesLabel: 'Ejemplos ilustrativos:',
  exampleLabels: {
    official: 'Sitio oficial (telegram.org)',
    shortened: 'Enlace corto (bit.ly)',
    lookalike: 'Demo imitación (.example)',
    unknown: 'Dominio desconocido (.invalid)',
    chatMsg: 'Mensaje + enlace',
  },
  emptyTitle: 'Verifica cualquier enlace antes de hacer clic',
  emptyBody:
    'Todo funciona directamente en tu navegador sin registro ni almacenamiento en servidor. Los enlaces nunca se abren ni se ejecutan.',
  protocolLabel: 'Protocolo',
  unknownError: 'No se pudo escanear el enlace.',
  validationErrors: {
    EMPTY: 'Por favor, pega un enlace o dirección web para analizar.',
    DANGEROUS_SCHEME:
      'Los esquemas ejecutables o locales (javascript:, data:, file:) están bloqueados por seguridad.',
    INVALID_FORMAT: 'Formato de URL o dominio no válido. Revisa el enlace e inténtalo de nuevo.',
  },
  stageLabels: {
    validate: 'Validando formato de URL y bloqueando esquemas peligrosos...',
    unshorten: 'Comprobando enlaces acortados y redirecciones...',
    threat_feeds: 'Consultando OpenPhish, ScamSniffer, MetaMask, Phishing.Database y GoPlus...',
    dns_rdap: 'Resolviendo DNS público y verificando antigüedad del dominio (RDAP)...',
    verdict: 'Calculando estado de seguridad final...',
  },
  verdicts: {
    SAFE_INDICATORS_NOT_DETECTED: {
      label: 'SIN INDICADORES DE RIESGO',
      summary:
        'No se detectaron indicadores de riesgo conocidos en las fuentes consultadas. No es una garantía al 100 %: verifica siempre el dominio antes de ingresar claves.',
    },
    SUSPICIOUS: {
      label: 'SOSPECHOSO',
      summary:
        'Se detectaron señales de precaución. Verifica el destino final de forma independiente y evita ingresar contraseñas o aprobar transacciones.',
    },
    DANGEROUS: {
      label: 'PELIGROSO',
      summary:
        'Se encontraron fuertes señales de riesgo o coincidencia en una fuente confiable de amenazas. NO abras este enlace ni descargues archivos.',
    },
    UNKNOWN: {
      label: 'DESCONOCIDO',
      summary:
        'No hay suficiente información verificada para juzgar este enlace (p. ej., DNS no resuelto o pocas fuentes disponibles).',
    },
  },
  riskLevels: {
    LOW: 'Bajo',
    MEDIUM: 'Medio',
    HIGH: 'Alto',
    UNKNOWN: 'Desconocido',
  },
  reportFields: {
    siteOrDomain: 'Sitio / Dominio',
    originalUrl: 'URL original',
    finalDestination: 'Destino final',
    unverifiedDestinationFallback:
      'No se pudo verificar el destino final de forma segura desde el navegador.',
    securityStatus: 'Estado de seguridad',
    riskLevel: 'Nivel de riesgo',
    reasonsHeading: 'Motivos de clasificación e indicadores',
    noThreatReasonsNote: 'No se hallaron patrones sospechosos ni coincidencias en listas de amenazas.',
    sourcesHeading: 'Fuentes de inteligencia verificadas',
    scanDateTime: 'Fecha y hora del análisis',
    dnsRecordsLabel: 'Registros DNS públicos (DoH)',
    dnsUnresolvedNote: 'No se encontraron registros DNS A/AAAA/MX para este dominio.',
    domainAgeLabel: 'Antigüedad del dominio (RDAP)',
    daysOldSuffix: 'días',
    registrarLabel: 'Registrador',
    extractedFromTextNotice: 'Enlace extraído automáticamente del mensaje pegado.',
    shortenerNotice: 'Enlace acortado detectado — analizado sin cargar la página destino.',
  },
  providerStatuses: {
    checked: 'Verificado (Limpio)',
    flagged: 'Riesgo detectado',
    failed: 'Error / No disponible',
    skipped: 'Omitido',
    unavailable: 'No disponible',
  },
  privacyNoticeTitle: 'Privacidad 100 % en el navegador y transparencia',
  privacyNoticeBody:
    'VAULTIX analiza enlaces directamente en tu navegador sin cuentas ni base de datos. Las listas públicas (OpenPhish, ScamSniffer, MetaMask, Phishing.Database) se descargan localmente. El dominio/URL se consulta mediante CORS en GoPlus Security, Cloudflare/Google DoH, servidores RDAP públicos y Unshorten.me (solo enlaces cortos). Google Safe Browsing y VirusTotal se omiten intencionalmente sin backend.',
  destinationNotes: {
    unshortened: 'Enlace acortado resuelto de forma segura desde el navegador.',
    shortenedUnverified:
      'No se pudo expandir el destino del enlace corto por CORS (nunca se abrió la página).',
    direct: 'URL directa normalizada localmente sin cargar el sitio.',
  },
  rdapUnavailableNote: 'La antigüedad del dominio (RDAP) no está disponible o está restringida por CORS.',
  providerStatusNotes: {
    checked: 'Verificado correctamente sin indicadores de amenaza.',
    flagged: 'Coincidencia detectada en esta fuente de amenazas o riesgo.',
    failed: 'No disponible desde el navegador por red o límite CORS.',
    unavailable: 'Datos del registro no disponibles desde el navegador.',
  },
  providerPrivacyNotes: {
    localFeed: 'Lista pública descargada en memoria; tu enlace permanece local.',
    goplus: 'Consulta únicamente la URL mediante HTTPS en la API pública de GoPlus.',
    doh: 'Resuelve solo el dominio mediante DNS-over-HTTPS cifrado.',
    rdap: 'Consulta únicamente el dominio principal en el registro RDAP público.',
    unshorten: 'Resuelve el destino del enlace corto vía Unshorten.me sin abrir el sitio.',
  },
  reasonTitles: {
    OPENPHISH_LISTED: 'Incluido en el feed en vivo de OpenPhish',
    SCAMSNIFFER_LISTED: 'Incluido en la lista negra de ScamSniffer',
    METAMASK_BLACKLISTED: 'Bloqueado por MetaMask Eth-Phishing-Detect',
    PHISHING_DB_LISTED: 'Reportado en el feed diario de Phishing.Database',
    GOPLUS_PHISHING_SITE: 'Marcado como sitio de phishing por GoPlus',
    URL_USERINFO_SPOOFING: 'Engaño con "@" para ocultar el dominio real',
    DANGEROUS_FILE_DOWNLOAD: 'Descarga directa de archivo ejecutable sospechoso',
    ARCHIVE_FILE_DOWNLOAD: 'Descarga de archivo comprimido sospechoso',
    SEED_PHRASE_LURE: 'Señuelo de frase semilla, clave privada o airdrop',
    CREDENTIAL_LOGIN_LURE: 'Términos falsos de inicio de sesión o verificación',
    BRAND_IMPERSONATION: 'Suplantación de banco, plataforma de pago o marca conocida',
    BRAND_TYPOSQUAT: 'Dominio similar con error tipográfico imitando una marca',
    PUNYCODE_HOMOGLYPH: 'Dominio internacional Punycode engañoso (xn--)',
    UNICODE_HOMOGLYPH: 'Caracteres no ASCII visualmente similares',
    SHORTENED_LINK_UNVERIFIED: 'Enlace acortado cuyo destino no pudo verificarse',
    SHORTENED_LINK_RESOLVED: 'Destino de enlace acortado resuelto',
    CROSS_DOMAIN_REDIRECT: 'El enlace redirige a un dominio externo distinto',
    NEWLY_REGISTERED_DOMAIN: 'Dominio recién registrado (< 30 días)',
    YOUNG_DOMAIN_UNDER_90D: 'Dominio registrado recientemente (< 90 días)',
    IP_LITERAL_URL: 'Dirección IP directa en lugar de dominio',
    EXCESSIVE_SUBDOMAINS: 'Exceso de subdominios anidados',
    HIGH_RISK_TLD: 'Extensión de dominio de alto riesgo',
    NO_TLS_HTTPS: 'Conexión HTTP sin cifrado HTTPS',
    DNS_UNRESOLVED: 'Sin registros DNS resueltos',
    INSUFFICIENT_INTEL: 'Respuestas insuficientes de las fuentes externas',
    TRUSTED_OFFICIAL_DOMAIN: 'Dominio oficial reconocido',
  },
};

const TR_STRINGS: SharedLinkScannerStrings = {
  navTitle: 'Bağlantı Tarayıcı',
  badgeTitle: 'Bağlantı ve Web Sitesi Tarayıcısı',
  title: 'Bağlantı ve Web Sitesi Güvenlik Tarayıcısı',
  subtitle:
    'Herhangi bir bağlantıyı açmadan önce tarayın; oltalama, dolandırıcılık ve tehlikeli siteleri tespit edin.',
  supportedAppsHint:
    'WhatsApp, Telegram, Facebook, Messenger, Instagram, SMS, E-posta veya Discord üzerinden gelen uzun, kısa bağlantıları veya mesaj metinlerini yapıştırın.',
  inputPlaceholder: 'Bağlantı, kısaltılmış URL veya bağlantı içeren mesajı yapıştırın...',
  checkButton: 'BAĞLANTIYI TARA',
  checkingButton: 'Taranıyor...',
  scanAnotherButton: 'Başka Bağlantı Tara',
  copyReportButton: 'Raporu Kopyala',
  copiedReportButton: 'Rapor Kopyalandı',
  examplesLabel: 'Örnek testler:',
  exampleLabels: {
    official: 'Resmî Site (telegram.org)',
    shortened: 'Kısa Link (bit.ly)',
    lookalike: 'Taklit Demo (.example)',
    unknown: 'Bilinmeyen Alan (.invalid)',
    chatMsg: 'Mesaj + Bağlantı',
  },
  emptyTitle: 'Tıklamadan Önce Her Bağlantıyı Doğrulayın',
  emptyBody:
    'Tüm taramalar tarayıcınızda hesap gerektirmeden ve sunucuya kaydedilmeden çalışır. Bağlantılar asla açılmaz veya çalıştırılmaz.',
  protocolLabel: 'Protokol',
  unknownError: 'Bağlantı taranamadı.',
  validationErrors: {
    EMPTY: 'Lütfen taramak için bir bağlantı veya web adresi yapıştırın.',
    DANGEROUS_SCHEME:
      'Çalıştırılabilir veya yerel tarayıcı şemaları (javascript:, data:, file:) güvenlik nedeniyle engellendi.',
    INVALID_FORMAT: 'Geçersiz URL veya alan adı biçimi. Kontrol edip tekrar deneyin.',
  },
  stageLabels: {
    validate: 'URL biçimi ve tehlikeli şemalar doğrulanıyor...',
    unshorten: 'Kısaltılmış URL ve yönlendirme güvenliği kontrol ediliyor...',
    threat_feeds: 'OpenPhish, ScamSniffer, MetaMask, Phishing.Database ve GoPlus taranıyor...',
    dns_rdap: 'Genel DNS kayıtları ve alan adı kayıt yaşı (RDAP) kontrol ediliyor...',
    verdict: 'Son güvenlik durumu hesaplanıyor...',
  },
  verdicts: {
    SAFE_INDICATORS_NOT_DETECTED: {
      label: 'TEHLİKE GÖSTERGESİ YOK',
      summary:
        'Kontrol edilen listelerde bilinen bir risk göstergesi bulunmadı. %100 garanti değildir; şifre girmeden veya cüzdan bağlamadan önce alan adını doğrulayın.',
    },
    SUSPICIOUS: {
      label: 'ŞÜPHELİ',
      summary:
        'Dikkat gerektiren göstergeler tespit edildi. Hedef alan adını bağımsız olarak doğrulayın ve şifre/OTP/imza vermeyin.',
    },
    DANGEROUS: {
      label: 'TEHLİKELİ',
      summary:
        'Güçlü tehlike göstergeleri veya güvenilir bir tehdit kaynağında eşleşme tespit edildi. Bu bağlantıyı AÇMAYIN ve dosya indirmeyin.',
    },
    UNKNOWN: {
      label: 'BİLİNMİYOR',
      summary:
        'Bu bağlantıyı güvenle değerlendirmek için yeterli doğrulanmış bilgi yok (ör. DNS çözülemedi veya yeterli kaynak yanıt vermedi).',
    },
  },
  riskLevels: {
    LOW: 'Düşük',
    MEDIUM: 'Orta',
    HIGH: 'Yüksek',
    UNKNOWN: 'Bilinmiyor',
  },
  reportFields: {
    siteOrDomain: 'Web Sitesi / Alan Adı',
    originalUrl: 'Orijinal URL',
    finalDestination: 'Son Hedef',
    unverifiedDestinationFallback: 'Son hedef tarayıcıdan güvenli şekilde doğrulanamadı.',
    securityStatus: 'Güvenlik Durumu',
    riskLevel: 'Risk Seviyesi',
    reasonsHeading: 'Sınıflandırma Nedenleri ve Göstergeler',
    noThreatReasonsNote: 'Şüpheli kalıp veya tehdit listesi eşleşmesi bulunamadı.',
    sourcesHeading: 'Tehdit İstihbaratı ve Doğrulama Kaynakları',
    scanDateTime: 'Tarama Tarihi ve Saati',
    dnsRecordsLabel: 'Genel DNS Kayıtları (DoH)',
    dnsUnresolvedNote: 'Bu alan adı için DNS A/AAAA/MX kaydı bulunamadı.',
    domainAgeLabel: 'Alan Adı Kayıt Yaşı (RDAP)',
    daysOldSuffix: 'günlük',
    registrarLabel: 'Kayıt Kuruluşu',
    extractedFromTextNotice: 'Bağlantı yapıştırılan mesaj metninden otomatik çıkarıldı.',
    shortenerNotice: 'Kısaltılmış link algılandı — hedef sayfa içeriği yüklenmeden incelendi.',
  },
  providerStatuses: {
    checked: 'Kontrol Edildi (Temiz)',
    flagged: 'Risk İşaretlendi',
    failed: 'Başarısız / Erişilemez',
    skipped: 'Atlandı',
    unavailable: 'Kullanılamıyor',
  },
  privacyNoticeTitle: '%100 Tarayıcı İçi Gizlilik ve Kaynak Açıklaması',
  privacyNoticeBody:
    'VAULTIX taramaları giriş gerektirmeden ve sunucu veritabanına kaydetmeden doğrudan tarayıcınızda yapar. OpenPhish, ScamSniffer, MetaMask ve Phishing.Database listeleri yerel olarak indirilir; URL/alan adı ise yalnızca GoPlus, Cloudflare/Google DoH, genel RDAP ve Unshorten.me (sadece kısa linkler) servislerine CORS üzerinden gönderilir. Gizli anahtar gerektiren Google Safe Browsing ve VirusTotal ön uç mimarisi gereği hariç tutulmuştur.',
  destinationNotes: {
    unshortened: 'Kısaltılmış bağlantı tarayıcıdan güvenli şekilde çözüldü.',
    shortenedUnverified:
      'Kısaltılmış bağlantının hedefi CORS kısıtı nedeniyle çözülemedi (sayfa açılmadı).',
    direct: 'Doğrudan URL tarayıcı içinde yerel olarak incelendi.',
  },
  rdapUnavailableNote: 'Bu alan adı için genel RDAP kayıt yaşı tarayıcıdan alınamıyor.',
  providerStatusNotes: {
    checked: 'Bu kaynakta risk göstergesi olmadan kontrol edildi.',
    flagged: 'Bu kaynakta oltalama veya risk eşleşmesi tespit edildi.',
    failed: 'Ağ veya CORS kısıtlaması nedeniyle tarayıcıdan erişilemedi.',
    unavailable: 'Kayıt verisi doğrudan tarayıcıdan alınamıyor.',
  },
  providerPrivacyNotes: {
    localFeed: 'Genel liste belleğe indirildi; bağlantınız cihazınızda kalır.',
    goplus: 'Yalnızca hedef URL HTTPS üzerinden GoPlus API’sine sorgulanır.',
    doh: 'Yalnızca alan adı şifreli DNS-over-HTTPS üzerinden sorgulanır.',
    rdap: 'Yalnızca kök alan adı genel RDAP kaydında sorgulanır.',
    unshorten: 'Kısa bağlantı hedefi içerik yüklenmeden Unshorten.me ile çözülür.',
  },
  reasonTitles: {
    OPENPHISH_LISTED: 'OpenPhish Canlı Oltalama Listesinde Kayıtlı',
    SCAMSNIFFER_LISTED: 'ScamSniffer Kara Listesinde Kayıtlı',
    METAMASK_BLACKLISTED: 'MetaMask Eth-Phishing-Detect Tarafından Engelli',
    PHISHING_DB_LISTED: 'Phishing.Database Günlük Listesinde İşaretli',
    GOPLUS_PHISHING_SITE: 'GoPlus Tarafından Oltalama Sitesi Olarak İşaretli',
    URL_USERINFO_SPOOFING: 'URL İçinde Yanıltıcı "@" Alan Adı Gizleme Hilesi',
    DANGEROUS_FILE_DOWNLOAD: 'Şüpheli Çalıştırılabilir / Kurulum Dosyası İndirme',
    ARCHIVE_FILE_DOWNLOAD: 'Sıkıştırılmış Arşiv Dosyası İndirme Bağlantısı',
    SEED_PHRASE_LURE: 'Cüzdan Kurtarma İfadesi / Özel Anahtar Tuzağı',
    CREDENTIAL_LOGIN_LURE: 'Sahte Giriş veya Hesap Doğrulama İfadeleri',
    BRAND_IMPERSONATION: 'Banka, Ödeme veya Bilinen Marka Taklidi',
    BRAND_TYPOSQUAT: 'Korunan Bir Markayı Taklit Eden Benzer Yazım',
    PUNYCODE_HOMOGLYPH: 'Yanıltıcı Punycode Uluslararası Alan Adı (xn--)',
    UNICODE_HOMOGLYPH: 'Görsel Olarak Benzer ASCII Dışı Karakterler',
    SHORTENED_LINK_UNVERIFIED: 'Son Hedefi Doğrulanamayan Kısaltılmış Bağlantı',
    SHORTENED_LINK_RESOLVED: 'Kısaltılmış Bağlantı Hedefi Çözüldü',
    CROSS_DOMAIN_REDIRECT: 'Kısa Bağlantı Harici Başka Bir Alan Adına Yönlendiriyor',
    NEWLY_REGISTERED_DOMAIN: 'Yeni Kaydedilmiş Alan Adı (< 30 Gün)',
    YOUNG_DOMAIN_UNDER_90D: 'Yakın Zamanda Kaydedilmiş Alan Adı (< 90 Gün)',
    IP_LITERAL_URL: 'Alan Adı Yerine Doğrudan IP Adresi',
    EXCESSIVE_SUBDOMAINS: 'Aşırı İç İçe Alt Alan Adı Kullanımı',
    HIGH_RISK_TLD: 'Yüksek Riskli Alan Adı Uzantısı',
    NO_TLS_HTTPS: 'Şifrelenmemiş HTTP Bağlantısı (HTTPS Yok)',
    DNS_UNRESOLVED: 'Alan Adı DNS Kayıtları Çözülemedi',
    INSUFFICIENT_INTEL: 'Yetersiz İstihbarat Kaynağı Yanıtı',
    TRUSTED_OFFICIAL_DOMAIN: 'Tanınan Resmî Alan Adı',
  },
};

const DE_STRINGS: SharedLinkScannerStrings = {
  navTitle: 'Link-Scanner',
  badgeTitle: 'Link- & Website-Scanner',
  title: 'Link- & Website-Sicherheitsscanner',
  subtitle:
    'Prüfen Sie jeden Link vor dem Öffnen und erkennen Sie Phishing, Betrug und gefährliche Websites.',
  supportedAppsHint:
    'Fügen Sie Links aus WhatsApp, Telegram, Facebook, Messenger, Instagram, SMS, E-Mail oder Discord ein — lange URLs, Kurzlinks oder ganze Nachrichten.',
  inputPlaceholder: 'URL, Kurzlink oder Nachricht mit Link einfügen...',
  checkButton: 'LINK PRÜFEN',
  checkingButton: 'Wird geprüft...',
  scanAnotherButton: 'Weiteren Link prüfen',
  copyReportButton: 'Bericht kopieren',
  copiedReportButton: 'Bericht kopiert',
  examplesLabel: 'Beispieltests:',
  exampleLabels: {
    official: 'Offizielle Website (telegram.org)',
    shortened: 'Kurzlink (bit.ly)',
    lookalike: 'Nachahmungs-Demo (.example)',
    unknown: 'Unbekannte Domain (.invalid)',
    chatMsg: 'Chat-Nachricht + Link',
  },
  emptyTitle: 'Prüfen Sie jeden Link vor dem Klicken',
  emptyBody:
    'Alles läuft direkt in Ihrem Browser ohne Anmeldung und ohne Serverspeicherung. Links werden niemals geöffnet oder ausgeführt.',
  protocolLabel: 'Protokoll',
  unknownError: 'Link konnte nicht geprüft werden.',
  validationErrors: {
    EMPTY: 'Bitte fügen Sie einen Link oder eine Website-Adresse zum Prüfen ein.',
    DANGEROUS_SCHEME:
      'Ausführbare oder lokale Browser-Schemata (javascript:, data:, file:) sind aus Sicherheitsgründen blockiert.',
    INVALID_FORMAT: 'Ungültiges URL- oder Domain-Format. Bitte prüfen und erneut versuchen.',
  },
  stageLabels: {
    validate: 'URL-Format und gefährliche Schemata werden geprüft...',
    unshorten: 'Kurzlink- und Weiterleitungssicherheit wird geprüft...',
    threat_feeds: 'Abgleich mit OpenPhish, ScamSniffer, MetaMask, Phishing.Database & GoPlus...',
    dns_rdap: 'Öffentliche DNS-Einträge & Domain-Registrierungsalter (RDAP) werden geprüft...',
    verdict: 'Endgültiger Sicherheitsstatus wird berechnet...',
  },
  verdicts: {
    SAFE_INDICATORS_NOT_DETECTED: {
      label: 'KEINE RISIKOHINWEISE',
      summary:
        'Keine bekannten Risikoindikatoren in den geprüften Quellen gefunden. Dies ist keine 100-%-Garantie – prüfen Sie stets die Domain vor Eingabe von Zugangsdaten.',
    },
    SUSPICIOUS: {
      label: 'VERDÄCHTIG',
      summary:
        'Vorsichtshinweise erkannt. Prüfen Sie das genaue Ziel unabhängig und geben Sie keine Passwörter, OTP-Codes oder Wallet-Freigaben ein.',
    },
    DANGEROUS: {
      label: 'GEFÄHRLICH',
      summary:
        'Starke Risikoindikatoren oder Treffer in einer vertrauenswürdigen Bedrohungsquelle gefunden. Öffnen Sie diesen Link NICHT und laden Sie keine Dateien herunter.',
    },
    UNKNOWN: {
      label: 'UNBEKANNT',
      summary:
        'Nicht genügend verifizierte Informationen für eine sichere Bewertung (z. B. kein DNS-Eintrag oder zu wenige Antworten externer Quellen).',
    },
  },
  riskLevels: {
    LOW: 'Niedrig',
    MEDIUM: 'Mittel',
    HIGH: 'Hoch',
    UNKNOWN: 'Unbekannt',
  },
  reportFields: {
    siteOrDomain: 'Website / Domain',
    originalUrl: 'Ursprüngliche URL',
    finalDestination: 'Endgültiges Ziel',
    unverifiedDestinationFallback:
      'Endgültiges Ziel konnte vom Browser aus nicht sicher verifiziert werden.',
    securityStatus: 'Sicherheitsstatus',
    riskLevel: 'Risikostufe',
    reasonsHeading: 'Klassifizierungsgründe & Indikatoren',
    noThreatReasonsNote: 'Keine verdächtigen Muster oder Treffer in Bedrohungslisten gefunden.',
    sourcesHeading: 'Geprüfte Bedrohungs- & Verifizierungsquellen',
    scanDateTime: 'Prüfdatum & Uhrzeit',
    dnsRecordsLabel: 'Öffentliche DNS-Einträge (DoH)',
    dnsUnresolvedNote: 'Keine DNS-A/AAAA/MX-Einträge für diese Domain gefunden.',
    domainAgeLabel: 'Domain-Registrierungsalter (RDAP)',
    daysOldSuffix: 'Tage alt',
    registrarLabel: 'Registrar',
    extractedFromTextNotice: 'Link automatisch aus dem eingefügten Nachrichtentext extrahiert.',
    shortenerNotice: 'Kurzlink erkannt — geprüft ohne Laden der Zielseite.',
  },
  providerStatuses: {
    checked: 'Geprüft (Unauffällig)',
    flagged: 'Risiko gemeldet',
    failed: 'Fehlgeschlagen / Nicht verfügbar',
    skipped: 'Übersprungen',
    unavailable: 'Nicht verfügbar',
  },
  privacyNoticeTitle: '100 % Browser-Datenschutz & Quellenoffenlegung',
  privacyNoticeBody:
    'VAULTIX prüft Links direkt im Browser ohne Login und ohne Datenbank-Speicherung. Öffentliche Listen (OpenPhish, ScamSniffer, MetaMask, Phishing.Database) werden lokal geladen. URL bzw. Hostname gehen per CORS nur an GoPlus, Cloudflare/Google DoH, öffentliche RDAP-Server und Unshorten.me (nur bei Kurzlinks). Google Safe Browsing und VirusTotal werden im reinen Frontend-Modus bewusst nicht verwendet.',
  destinationNotes: {
    unshortened: 'Kurzlink sicher im Browser aufgelöst.',
    shortenedUnverified:
      'Ziel des Kurzlinks konnte per Browser-CORS nicht aufgelöst werden (Seite wurde nie geöffnet).',
    direct: 'Direkte URL lokal im Browser normalisiert ohne Website-Aufruf.',
  },
  rdapUnavailableNote: 'Öffentliche RDAP-Abfrage für diese Domain per Browser-CORS nicht verfügbar.',
  providerStatusNotes: {
    checked: 'Ohne Risiko-Treffer über diese Quelle geprüft.',
    flagged: 'Phishing- oder Risikoeintrag in dieser Quelle gefunden.',
    failed: 'Aus dem Browser wegen Netzwerk oder CORS nicht erreichbar.',
    unavailable: 'Registrierungsdaten nicht direkt im Browser verfügbar.',
  },
  providerPrivacyNotes: {
    localFeed: 'Öffentliche Sperrliste im Arbeitsspeicher; Ihre URL bleibt lokal.',
    goplus: 'Fragt nur die Ziel-URL per HTTPS über die öffentliche GoPlus-API ab.',
    doh: 'Löst nur den Hostnamen verschlüsselt über DNS-over-HTTPS auf.',
    rdap: 'Fragt nur die Hauptdomain beim öffentlichen RDAP-Register ab.',
    unshorten: 'Löst Kurzlink-Ziele über Unshorten.me auf ohne Inhalte zu laden.',
  },
  reasonTitles: {
    OPENPHISH_LISTED: 'Im Live-Feed von OpenPhish gelistet',
    SCAMSNIFFER_LISTED: 'Auf der ScamSniffer-Sperrliste',
    METAMASK_BLACKLISTED: 'Durch MetaMask Eth-Phishing-Detect blockiert',
    PHISHING_DB_LISTED: 'Im heutigen Phishing.Database-Feed gemeldet',
    GOPLUS_PHISHING_SITE: 'Von GoPlus Security als Phishing-Seite markiert',
    URL_USERINFO_SPOOFING: 'Irreführende "@"-Täuschung in der URL',
    DANGEROUS_FILE_DOWNLOAD: 'Verdächtiger Download einer ausführbaren Datei',
    ARCHIVE_FILE_DOWNLOAD: 'Download eines komprimierten Archivs',
    SEED_PHRASE_LURE: 'Köder für Seed-Phrase, Private Key oder Airdrop',
    CREDENTIAL_LOGIN_LURE: 'Gefälschte Login- oder Verifizierungsformulierung',
    BRAND_IMPERSONATION: 'Nachahmung einer Bank oder bekannten Marke',
    BRAND_TYPOSQUAT: 'Tippfehler-Domain zur Nachahmung einer Marke',
    PUNYCODE_HOMOGLYPH: 'Täuschende Punycode-IDN-Domain (xn--)',
    UNICODE_HOMOGLYPH: 'Visuell ähnliche Nicht-ASCII-Zeichen',
    SHORTENED_LINK_UNVERIFIED: 'Kurzlink ohne sicher verifizierbares Ziel',
    SHORTENED_LINK_RESOLVED: 'Kurzlink-Ziel aufgelöst',
    CROSS_DOMAIN_REDIRECT: 'Weiterleitung auf eine andere externe Domain',
    NEWLY_REGISTERED_DOMAIN: 'Neu registrierte Domain (< 30 Tage)',
    YOUNG_DOMAIN_UNDER_90D: 'Kürzlich registrierte Domain (< 90 Tage)',
    IP_LITERAL_URL: 'Direkte IP-Adresse statt Domainname',
    EXCESSIVE_SUBDOMAINS: 'Übermäßig verschachtelte Subdomains',
    HIGH_RISK_TLD: 'Domain-Endung mit erhöhtem Missbrauchsrisiko',
    NO_TLS_HTTPS: 'Unverschlüsselte HTTP-Verbindung (kein HTTPS)',
    DNS_UNRESOLVED: 'Domain-DNS-Einträge nicht auflösbar',
    INSUFFICIENT_INTEL: 'Unzureichende Antworten externer Quellen',
    TRUSTED_OFFICIAL_DOMAIN: 'Anerkannte offizielle Domain',
  },
};

const RU_STRINGS: SharedLinkScannerStrings = {
  navTitle: 'Сканер ссылок',
  badgeTitle: 'Сканер ссылок и сайтов',
  title: 'Сканер безопасности ссылок и сайтов',
  subtitle:
    'Проверьте любую ссылку перед открытием и выявите признаки фишинга, мошенничества и угроз.',
  supportedAppsHint:
    'Вставьте ссылки из WhatsApp, Telegram, Facebook, Messenger, Instagram, SMS, Email или Discord — длинные URL, короткие ссылки или целые сообщения.',
  inputPlaceholder: 'Вставьте URL, короткую ссылку или сообщение со ссылкой...',
  checkButton: 'ПРОВЕРИТЬ ССЫЛКУ',
  checkingButton: 'Проверка...',
  scanAnotherButton: 'Проверить другую ссылку',
  copyReportButton: 'Копировать отчёт',
  copiedReportButton: 'Отчёт скопирован',
  examplesLabel: 'Примеры для проверки:',
  exampleLabels: {
    official: 'Официальный сайт (telegram.org)',
    shortened: 'Короткая ссылка (bit.ly)',
    lookalike: 'Демо подмены (.example)',
    unknown: 'Неизвестный домен (.invalid)',
    chatMsg: 'Сообщение + ссылка',
  },
  emptyTitle: 'Проверьте любую ссылку перед переходом',
  emptyBody:
    'Проверка выполняется прямо в вашем браузере без входа и без сохранения на сервере. Ссылки никогда не открываются и не запускаются.',
  protocolLabel: 'Протокол',
  unknownError: 'Не удалось проверить ссылку.',
  validationErrors: {
    EMPTY: 'Пожалуйста, вставьте ссылку или адрес сайта для проверки.',
    DANGEROUS_SCHEME:
      'Исполняемые и локальные схемы (javascript:, data:, file:) заблокированы в целях безопасности.',
    INVALID_FORMAT: 'Неверный формат URL или домена. Проверьте ссылку и повторите попытку.',
  },
  stageLabels: {
    validate: 'Проверка формата URL и блокировка опасных схем...',
    unshorten: 'Проверка сокращённой ссылки и безопасности переадресации...',
    threat_feeds: 'Проверка по OpenPhish, ScamSniffer, MetaMask, Phishing.Database и GoPlus...',
    dns_rdap: 'Проверка публичных DNS-записей и возраста домена (RDAP)...',
    verdict: 'Формирование итогового статуса безопасности...',
  },
  verdicts: {
    SAFE_INDICATORS_NOT_DETECTED: {
      label: 'УГРОЗ НЕ ОБНАРУЖЕНО',
      summary:
        'В проверенных источниках известных признаков риска не найдено. Это не 100% гарантия — всегда сверяйте домен перед вводом паролей или подключением кошелька.',
    },
    SUSPICIOUS: {
      label: 'ПОДОЗРИТЕЛЬНО',
      summary:
        'Обнаружены признаки, требующие осторожности. Независимо проверьте конечный домен и не вводите пароли или коды подтверждения.',
    },
    DANGEROUS: {
      label: 'ОПАСНО',
      summary:
        'Обнаружены серьёзные признаки угрозы или совпадение с надёжным источником угроз. НЕ открывайте ссылку и не скачивайте файлы.',
    },
    UNKNOWN: {
      label: 'НЕИЗВЕСТНО',
      summary:
        'Недостаточно подтверждённых данных для оценки ссылки (например, DNS не разрешён или слишком мало источников ответило).',
    },
  },
  riskLevels: {
    LOW: 'Низкий',
    MEDIUM: 'Средний',
    HIGH: 'Высокий',
    UNKNOWN: 'Неизвестно',
  },
  reportFields: {
    siteOrDomain: 'Сайт / Домен',
    originalUrl: 'Исходный URL',
    finalDestination: 'Конечный адрес',
    unverifiedDestinationFallback:
      'Не удалось безопасно подтвердить конечный адрес из браузера.',
    securityStatus: 'Статус безопасности',
    riskLevel: 'Уровень риска',
    reasonsHeading: 'Причины классификации и индикаторы',
    noThreatReasonsNote: 'Подозрительных шаблонов или совпадений в базах угроз не найдено.',
    sourcesHeading: 'Проверенные источники анализа угроз',
    scanDateTime: 'Дата и время проверки',
    dnsRecordsLabel: 'Публичные DNS-записи (DoH)',
    dnsUnresolvedNote: 'Для этого домена не найдены записи DNS A/AAAA/MX.',
    domainAgeLabel: 'Возраст домена (RDAP)',
    daysOldSuffix: 'дн.',
    registrarLabel: 'Регистратор',
    extractedFromTextNotice: 'Ссылка автоматически извлечена из вставленного сообщения.',
    shortenerNotice: 'Обнаружена короткая ссылка — проверена без загрузки целевой страницы.',
  },
  providerStatuses: {
    checked: 'Проверено (Чисто)',
    flagged: 'Обнаружен риск',
    failed: 'Ошибка / Недоступно',
    skipped: 'Пропущено',
    unavailable: 'Недоступно',
  },
  privacyNoticeTitle: '100% приватность в браузере и раскрытие источников',
  privacyNoticeBody:
    'VAULTIX проверяет ссылки только в браузере без авторизации и серверной базы данных. Публичные списки (OpenPhish, ScamSniffer, MetaMask, Phishing.Database) загружаются локально. URL или домен отправляется по CORS только в GoPlus, Cloudflare/Google DoH, публичный RDAP и Unshorten.me (только для коротких ссылок). Google Safe Browsing и VirusTotal намеренно не используются без бэкенда.',
  destinationNotes: {
    unshortened: 'Короткая ссылка безопасно раскрыта прямо в браузере.',
    shortenedUnverified:
      'Не удалось раскрыть конечный адрес короткой ссылки через CORS (сайт не открывался).',
    direct: 'Прямой URL проанализирован локально без открытия целевой страницы.',
  },
  rdapUnavailableNote: 'Данные возраста домена (RDAP) недоступны через CORS для этого домена.',
  providerStatusNotes: {
    checked: 'Проверено по этому источнику — угроз не найдено.',
    flagged: 'Обнаружено совпадение с фишингом или базой угроз.',
    failed: 'Источник недоступен из браузера (сеть или ограничения CORS).',
    unavailable: 'Данные реестра недоступны напрямую из браузера.',
  },
  providerPrivacyNotes: {
    localFeed: 'Публичный список загружен в память браузера; ссылка остаётся локальной.',
    goplus: 'Передаёт только проверяемый URL по HTTPS в публичный API GoPlus.',
    doh: 'Разрешает только имя хоста через зашифрованный DNS-over-HTTPS.',
    rdap: 'Запрашивает только основной домен в публичном реестре RDAP.',
    unshorten: 'Определяет цель короткой ссылки через Unshorten.me без загрузки страницы.',
  },
  reasonTitles: {
    OPENPHISH_LISTED: 'Включён в живую базу фишинга OpenPhish',
    SCAMSNIFFER_LISTED: 'Включён в чёрный список ScamSniffer',
    METAMASK_BLACKLISTED: 'Заблокирован в MetaMask Eth-Phishing-Detect',
    PHISHING_DB_LISTED: 'Отмечен в сегодняшней ленте Phishing.Database',
    GOPLUS_PHISHING_SITE: 'Помечен GoPlus как фишинговый сайт',
    URL_USERINFO_SPOOFING: 'Маскировка домена через символ "@"',
    DANGEROUS_FILE_DOWNLOAD: 'Прямая загрузка потенциально опасного исполняемого файла',
    ARCHIVE_FILE_DOWNLOAD: 'Загрузка сжатого архива',
    SEED_PHRASE_LURE: 'Приманка для кражи Seed-фразы или приватного ключа',
    CREDENTIAL_LOGIN_LURE: 'Признаки поддельной формы входа или проверки аккаунта',
    BRAND_IMPERSONATION: 'Имитация банка, платёжного сервиса или известного бренда',
    BRAND_TYPOSQUAT: 'Домен-опечатка, маскирующийся под известный бренд',
    PUNYCODE_HOMOGLYPH: 'Поддельный международный домен Punycode (xn--)',
    UNICODE_HOMOGLYPH: 'Похожие символы не-ASCII для обмана зрения',
    SHORTENED_LINK_UNVERIFIED: 'Короткая ссылка, конечный адрес которой не удалось проверить',
    SHORTENED_LINK_RESOLVED: 'Конечный адрес короткой ссылки определён',
    CROSS_DOMAIN_REDIRECT: 'Короткая ссылка ведёт на внешний сторонний домен',
    NEWLY_REGISTERED_DOMAIN: 'Недавно зарегистрированный домен (< 30 дней)',
    YOUNG_DOMAIN_UNDER_90D: 'Молодой домен (< 90 дней)',
    IP_LITERAL_URL: 'Прямой IP-адрес вместо доменного имени',
    EXCESSIVE_SUBDOMAINS: 'Чрезмерное количество вложенных поддоменов',
    HIGH_RISK_TLD: 'Доменная зона повышенного риска',
    NO_TLS_HTTPS: 'Нешифрованное HTTP-соединение (без HTTPS)',
    DNS_UNRESOLVED: 'DNS-записи домена не найдены',
    INSUFFICIENT_INTEL: 'Недостаточно ответов от внешних источников',
    TRUSTED_OFFICIAL_DOMAIN: 'Подтверждённый официальный домен',
  },
};

const HI_STRINGS: SharedLinkScannerStrings = {
  navTitle: 'लिंक स्कैनर',
  badgeTitle: 'लिंक और वेबसाइट सुरक्षा स्कैनर',
  title: 'लिंक और वेबसाइट सुरक्षा स्कैनर',
  subtitle:
    'खोलने से पहले किसी भी लिंक की जाँच करें और फ़िशिंग, घोटाले तथा ख़तरनाक साइटों का पता लगाएँ।',
  supportedAppsHint:
    'WhatsApp, Telegram, Facebook, Messenger, Instagram, SMS, ईमेल या Discord से आए लंबे, छोटे लिंक या पूरे चैट संदेश यहाँ पेस्ट करें।',
  inputPlaceholder: 'URL, शॉर्ट लिंक या लिंक वाला संदेश यहाँ पेस्ट करें...',
  checkButton: 'लिंक स्कैन करें',
  checkingButton: 'स्कैन हो रहा है...',
  scanAnotherButton: 'दूसरा लिंक स्कैन करें',
  copyReportButton: 'रिपोर्ट कॉपी करें',
  copiedReportButton: 'रिपोर्ट कॉपी हो गई',
  examplesLabel: 'सुरक्षित उदाहरण आज़माएँ:',
  exampleLabels: {
    official: 'आधिकारिक साइट (telegram.org)',
    shortened: 'शॉर्ट लिंक (bit.ly)',
    lookalike: 'नकली डोमेन डेमो (.example)',
    unknown: 'अज्ञात डोमेन (.invalid)',
    chatMsg: 'चैट संदेश + लिंक',
  },
  emptyTitle: 'क्लिक करने से पहले हर लिंक सत्यापित करें',
  emptyBody:
    'सब कुछ बिना लॉगिन और बिना सर्वर स्टोरेज के सीधे आपके ब्राउज़र में चलता है। लिंक कभी खोले या चलाए नहीं जाते।',
  protocolLabel: 'प्रोटोकॉल',
  unknownError: 'लिंक स्कैन नहीं किया जा सका।',
  validationErrors: {
    EMPTY: 'कृपया स्कैन करने के लिए कोई लिंक या वेबसाइट पता पेस्ट करें।',
    DANGEROUS_SCHEME:
      'निष्पादन योग्य या स्थानीय ब्राउज़र स्कीम (javascript:, data:, file:) सुरक्षा के लिए अवरुद्ध हैं।',
    INVALID_FORMAT: 'अमान्य URL या डोमेन प्रारूप। कृपया लिंक जांचें और पुनः प्रयास करें।',
  },
  stageLabels: {
    validate: 'URL प्रारूप और खतरनाक स्कीम की जांच हो रही है...',
    unshorten: 'शॉर्ट लिंक और रीडायरेक्ट सुरक्षा की जांच हो रही है...',
    threat_feeds: 'OpenPhish, ScamSniffer, MetaMask, Phishing.Database और GoPlus से मिलान...',
    dns_rdap: 'सार्वजनिक DNS रिकॉर्ड और डोमेन आयु (RDAP) जांची जा रही है...',
    verdict: 'अंतिम सुरक्षा स्थिति की गणना हो रही है...',
  },
  verdicts: {
    SAFE_INDICATORS_NOT_DETECTED: {
      label: 'कोई जोखिम संकेतक नहीं मिला',
      summary:
        'जांचे गए स्रोतों में कोई ज्ञात जोखिम संकेतक नहीं मिला। यह 100% गारंटी नहीं है — पासवर्ड या वॉलेट जोड़ने से पहले डोमेन अवश्य जांचें।',
    },
    SUSPICIOUS: {
      label: 'संदिग्ध',
      summary:
        'सावधानी वाले संकेतक मिले हैं। अंतिम गंतव्य को स्वतंत्र रूप से जांचें और पासवर्ड, OTP या वॉलेट स्वीकृति न दें।',
    },
    DANGEROUS: {
      label: 'ख़तरनाक',
      summary:
        'मजबूत खतरे के संकेतक या विश्वसनीय थ्रेट स्रोत से मिलान मिला है। इस लिंक को न खोलें और कोई फ़ाइल डाउनलोड न करें।',
    },
    UNKNOWN: {
      label: 'अज्ञात',
      summary:
        'इस लिंक का सुरक्षित निर्णय लेने के लिए पर्याप्त सत्यापित जानकारी उपलब्ध नहीं है (जैसे DNS हल न होना)।',
    },
  },
  riskLevels: {
    LOW: 'कम',
    MEDIUM: 'मध्यम',
    HIGH: 'उच्च',
    UNKNOWN: 'अज्ञात',
  },
  reportFields: {
    siteOrDomain: 'वेबसाइट / डोमेन',
    originalUrl: 'मूल URL',
    finalDestination: 'अंतिम गंतव्य',
    unverifiedDestinationFallback: 'ब्राउज़र से अंतिम गंतव्य को सुरक्षित रूप से सत्यापित नहीं किया जा सका।',
    securityStatus: 'सुरक्षा स्थिति',
    riskLevel: 'जोखिम स्तर',
    reasonsHeading: 'वर्गीकरण कारण और संकेतक',
    noThreatReasonsNote: 'कोई संदिग्ध पैटर्न या थ्रेट-लिस्ट मिलान नहीं मिला।',
    sourcesHeading: 'खतरा खुफिया और सत्यापन स्रोत',
    scanDateTime: 'स्कैन दिनांक और समय',
    dnsRecordsLabel: 'सार्वजनिक DNS रिकॉर्ड (DoH)',
    dnsUnresolvedNote: 'इस डोमेन के लिए कोई DNS A/AAAA/MX रिकॉर्ड नहीं मिला।',
    domainAgeLabel: 'डोमेन पंजीकरण आयु (RDAP)',
    daysOldSuffix: 'दिन पुराना',
    registrarLabel: 'रजिस्ट्रार',
    extractedFromTextNotice: 'पेस्ट किए गए संदेश पाठ से लिंक स्वतः निकाला गया।',
    shortenerNotice: 'शॉर्ट लिंक मिला — लक्ष्य पृष्ठ लोड किए बिना जांचा गया।',
  },
  providerStatuses: {
    checked: 'जांचा गया (सुरक्षित)',
    flagged: 'जोखिम चिह्नित',
    failed: 'विफल / अनुपलब्ध',
    skipped: 'छोड़ा गया',
    unavailable: 'अनुपलब्ध',
  },
  privacyNoticeTitle: '100% ब्राउज़र गोपनीयता और स्रोत प्रकटीकरण',
  privacyNoticeBody:
    'VAULTIX बिना लॉगिन और बिना डेटाबेस लॉगिंग के सीधे आपके ब्राउज़र में लिंक स्कैन करता है। OpenPhish, ScamSniffer, MetaMask और Phishing.Database सूचियां स्थानीय रूप से जांची जाती हैं। URL/डोमेन केवल GoPlus, Cloudflare/Google DoH, सार्वजनिक RDAP और Unshorten.me (केवल शॉर्ट लिंक के लिए) को CORS से भेजा जाता है। गुप्त कुंजी वाले Google Safe Browsing व VirusTotal को फ्रंटएंड-ओनली नियम के तहत छोड़ा गया है।',
  destinationNotes: {
    unshortened: 'शॉर्ट लिंक को ब्राउज़र से सुरक्षित रूप से हल किया गया।',
    shortenedUnverified:
      'CORS सीमा के कारण शॉर्ट लिंक का अंतिम गंतव्य नहीं खुल सका (साइट कभी खोली नहीं गई)।',
    direct: 'सीधे URL को साइट खोले बिना ब्राउज़र में स्थानीय रूप से जांचा गया।',
  },
  rdapUnavailableNote: 'इस डोमेन के लिए सार्वजनिक RDAP आयु जानकारी ब्राउज़र से उपलब्ध नहीं है।',
  providerStatusNotes: {
    checked: 'बिना किसी जोखिम संकेत के सफलतापूर्वक जांचा गया।',
    flagged: 'इस स्रोत में फ़िशिंग या जोखिम मिलान पाया गया।',
    failed: 'नेटवर्क या CORS सीमा के कारण ब्राउज़र से अनुपलब्ध।',
    unavailable: 'रजिस्ट्री डेटा सीधे ब्राउज़र से उपलब्ध नहीं है।',
  },
  providerPrivacyNotes: {
    localFeed: 'सार्वजनिक सूची ब्राउज़र मेमोरी में लोड हुई; आपका लिंक स्थानीय रहता है।',
    goplus: 'केवल लक्ष्य URL को GoPlus सार्वजनिक API पर HTTPS से जांचता है।',
    doh: 'एन्क्रिप्टेड DNS-over-HTTPS द्वारा केवल होस्टनाम हल करता है।',
    rdap: 'सार्वजनिक RDAP रजिस्ट्री से केवल मुख्य डोमेन की जांच करता है।',
    unshorten: 'पृष्ठ लोड किए बिना Unshorten.me द्वारा शॉर्ट लिंक गंतव्य जांचता है।',
  },
  reasonTitles: {
    OPENPHISH_LISTED: 'OpenPhish लाइव फ़िशिंग फ़ीड में सूचीबद्ध',
    SCAMSNIFFER_LISTED: 'ScamSniffer ब्लैकलिस्ट में सूचीबद्ध',
    METAMASK_BLACKLISTED: 'MetaMask Eth-Phishing-Detect द्वारा अवरुद्ध',
    PHISHING_DB_LISTED: 'Phishing.Database दैनिक फ़ीड में चिह्नित',
    GOPLUS_PHISHING_SITE: 'GoPlus द्वारा फ़िशिंग साइट चिह्नित',
    URL_USERINFO_SPOOFING: 'URL में भ्रामक "@" डोमेन स्पूफिंग',
    DANGEROUS_FILE_DOWNLOAD: 'संदिग्ध निष्पादन योग्य फ़ाइल डाउनलोड',
    ARCHIVE_FILE_DOWNLOAD: 'संपीड़ित संग्रह फ़ाइल डाउनलोड',
    SEED_PHRASE_LURE: 'वॉलेट सीड फ़्रेज़ / प्राइवेट की / एयरड्रॉप लालच',
    CREDENTIAL_LOGIN_LURE: 'नकली लॉगिन या खाता सत्यापन शब्दावली',
    BRAND_IMPERSONATION: 'बैंक, भुगतान या ज्ञात ब्रांड की नकल',
    BRAND_TYPOSQUAT: 'ब्रांड की नकल करने वाला टाइपो डोमेन',
    PUNYCODE_HOMOGLYPH: 'भ्रामक Punycode अंतर्राष्ट्रीय डोमेन (xn--)',
    UNICODE_HOMOGLYPH: 'दिखने में समान गैर-ASCII अक्षर',
    SHORTENED_LINK_UNVERIFIED: 'शॉर्ट लिंक जिसका अंतिम गंतव्य सत्यापित नहीं हो सका',
    SHORTENED_LINK_RESOLVED: 'शॉर्ट लिंक का गंतव्य प्राप्त हुआ',
    CROSS_DOMAIN_REDIRECT: 'शॉर्ट लिंक बाहरी डोमेन पर रीडायरेक्ट करता है',
    NEWLY_REGISTERED_DOMAIN: 'नया पंजीकृत डोमेन (< 30 दिन)',
    YOUNG_DOMAIN_UNDER_90D: 'हाल ही में पंजीकृत डोमेन (< 90 दिन)',
    IP_LITERAL_URL: 'डोमेन नाम के बजाय सीधा IP पता',
    EXCESSIVE_SUBDOMAINS: 'अत्यधिक नेस्टेड सबडोमेन',
    HIGH_RISK_TLD: 'उच्च जोखिम वाला डोमेन एक्सटेंशन',
    NO_TLS_HTTPS: 'गैर-एन्क्रिप्टेड HTTP लिंक (बिना HTTPS)',
    DNS_UNRESOLVED: 'डोमेन DNS रिकॉर्ड हल नहीं हुए',
    INSUFFICIENT_INTEL: 'अपर्याप्त स्रोत प्रतिक्रियाएं',
    TRUSTED_OFFICIAL_DOMAIN: 'मान्यता प्राप्त आधिकारिक डोमेन',
  },
};

const ZH_STRINGS: SharedLinkScannerStrings = {
  navTitle: '链接检测',
  badgeTitle: '链接与网站安全检测器',
  title: '链接与网站安全检测器',
  subtitle: '打开前先检测任何链接，发现钓鱼、诈骗与危险网站迹象。',
  supportedAppsHint:
    '可粘贴来自 WhatsApp、Telegram、Facebook、Messenger、Instagram、短信、邮件或 Discord 的长链接、短链接或完整聊天文本。',
  inputPlaceholder: '粘贴网址、短链接或包含链接的消息文本...',
  checkButton: '检测链接',
  checkingButton: '正在检测...',
  scanAnotherButton: '检测另一个链接',
  copyReportButton: '复制报告',
  copiedReportButton: '已复制报告',
  examplesLabel: '安全示例演示：',
  exampleLabels: {
    official: '官方网站 (telegram.org)',
    shortened: '短链接 (bit.ly)',
    lookalike: '仿冒演示 (.example)',
    unknown: '未知域名 (.invalid)',
    chatMsg: '消息文本 + 链接',
  },
  emptyTitle: '点击前先核验任何链接',
  emptyBody:
    '所有检测均在您的浏览器本地直接运行，无需登录，也不会将链接保存至任何服务器或数据库，且绝不会打开或执行目标页面。',
  protocolLabel: '传输协议',
  unknownError: '无法检测该链接。',
  validationErrors: {
    EMPTY: '请粘贴需要检测的链接或网站地址。',
    DANGEROUS_SCHEME:
      '出于安全原因，已拦截可执行或本地协议（javascript:、data:、file:）。',
    INVALID_FORMAT: 'URL 或域名格式无效，请检查后重试。',
  },
  stageLabels: {
    validate: '正在校验链接格式与危险协议...',
    unshorten: '正在检测短链接与跳转安全性...',
    threat_feeds: '正在比对 OpenPhish、ScamSniffer、MetaMask、Phishing.Database 与 GoPlus...',
    dns_rdap: '正在解析公开 DNS 记录并查询域名注册时长 (RDAP)...',
    verdict: '正在生成最终安全评估...',
  },
  verdicts: {
    SAFE_INDICATORS_NOT_DETECTED: {
      label: '未发现已知威胁指标',
      summary:
        '在已检测的情报源中未发现已知风险指标。这不代表 100% 安全保证——在输入密码或连接钱包前请务必核对域名。',
    },
    SUSPICIOUS: {
      label: '可疑 — 请谨慎核实',
      summary:
        '检测到需要警惕的异常指标。请独立核实最终目标域名，避免输入密码、验证码或签署钱包授权。',
    },
    DANGEROUS: {
      label: '危险 — 高风险网站',
      summary:
        '检测到高危风险信号或命中可信威胁情报库。请勿打开此链接、下载文件或输入任何敏感凭据。',
    },
    UNKNOWN: {
      label: '未知',
      summary:
        '缺乏足够的已验证信息来判断该链接的安全性（例如 DNS 未解析或可用情报源不足）。',
    },
  },
  riskLevels: {
    LOW: '低',
    MEDIUM: '中',
    HIGH: '高',
    UNKNOWN: '未知',
  },
  reportFields: {
    siteOrDomain: '网站 / 域名',
    originalUrl: '原始链接',
    finalDestination: '最终目标',
    unverifiedDestinationFallback: '无法在浏览器中安全核实最终跳转目标。',
    securityStatus: '安全状态',
    riskLevel: '风险等级',
    reasonsHeading: '分类原因与风险指标',
    noThreatReasonsNote: '未发现可疑词法特征或威胁库命中记录。',
    sourcesHeading: '威胁情报与验证来源',
    scanDateTime: '检测日期与时间',
    dnsRecordsLabel: '公开 DNS 记录 (DoH)',
    dnsUnresolvedNote: '未解析到该域名的 DNS A/AAAA/MX 记录。',
    domainAgeLabel: '域名注册时长 (RDAP)',
    daysOldSuffix: '天',
    registrarLabel: '注册商',
    extractedFromTextNotice: '已自动从粘贴的消息文本中提取链接。',
    shortenerNotice: '检测到短链接 — 已在不加载目标页面内容的情况下进行安全处理。',
  },
  providerStatuses: {
    checked: '已检测（正常）',
    flagged: '发现风险',
    failed: '失败 / 不可用',
    skipped: '已跳过',
    unavailable: '不可用',
  },
  privacyNoticeTitle: '100% 纯前端隐私保护与数据源说明',
  privacyNoticeBody:
    'VAULTIX 完全在浏览器内执行检测，无需登录且不写入服务器数据库。OpenPhish、ScamSniffer、MetaMask 与 Phishing.Database 黑名单下载至本地比对；URL 或域名仅通过 CORS 请求发送至 GoPlus、Cloudflare/Google DoH、公开 RDAP 服务及 Unshorten.me（仅限短链接）。因纯前端架构限制，未引入需要私钥的 Google Safe Browsing 与 VirusTotal。',
  destinationNotes: {
    unshortened: '已直接在浏览器内安全解析短链接目标。',
    shortenedUnverified: '受浏览器 CORS 限制，无法展开短链接目标（未打开目标页面）。',
    direct: '已在浏览器本地规范化直链，未访问目标网站。',
  },
  rdapUnavailableNote: '该域名的公开 RDAP 注册时长在浏览器跨域模式下暂不可用。',
  providerStatusNotes: {
    checked: '已通过该情报源核验，未发现风险标记。',
    flagged: '在该情报源中命中钓鱼或风险记录。',
    failed: '因网络或浏览器 CORS 限制暂不可访问。',
    unavailable: '浏览器无法直接获取该注册局数据。',
  },
  providerPrivacyNotes: {
    localFeed: '公开黑名单仅下载至浏览器内存；您的链接保留在本地。',
    goplus: '仅通过 HTTPS 向 GoPlus 公开接口查询目标网址。',
    doh: '仅通过加密的 DNS-over-HTTPS 解析主机名。',
    rdap: '仅向公开 RDAP 注册局查询主域名注册信息。',
    unshorten: '通过 Unshorten.me 解析短链接去向，不加载网页内容。',
  },
  reasonTitles: {
    OPENPHISH_LISTED: '已被 OpenPhish 实时钓鱼情报收录',
    SCAMSNIFFER_LISTED: '已被 ScamSniffer 恶意域名黑名单收录',
    METAMASK_BLACKLISTED: '已被 MetaMask 防钓鱼配置拦截',
    PHISHING_DB_LISTED: '已被 Phishing.Database 今日新增清单标记',
    GOPLUS_PHISHING_SITE: '已被 GoPlus 安全接口标记为钓鱼网站',
    URL_USERINFO_SPOOFING: '链接含欺骗性 "@" 域名伪装',
    DANGEROUS_FILE_DOWNLOAD: '指向可执行或安装包文件的危险下载链接',
    ARCHIVE_FILE_DOWNLOAD: '压缩包下载链接',
    SEED_PHRASE_LURE: '含钱包助记词、私钥或空投诱骗词',
    CREDENTIAL_LOGIN_LURE: '含仿冒登录或账户验证诱导词',
    BRAND_IMPERSONATION: '仿冒银行、支付平台或知名品牌',
    BRAND_TYPOSQUAT: '模仿受保护品牌的拼写混淆域名',
    PUNYCODE_HOMOGLYPH: 'Punycode 国际化字符仿冒域名 (xn--)',
    UNICODE_HOMOGLYPH: '含非 ASCII 视觉相似欺骗字符',
    SHORTENED_LINK_UNVERIFIED: '短链接的最终目标无法安全验证',
    SHORTENED_LINK_RESOLVED: '短链接目标已安全解析',
    CROSS_DOMAIN_REDIRECT: '短链接跳转至其他外部域名',
    NEWLY_REGISTERED_DOMAIN: '新近注册的域名（不足 30 天）',
    YOUNG_DOMAIN_UNDER_90D: '近期注册的域名（不足 90 天）',
    IP_LITERAL_URL: '直接使用 IP 地址而非域名',
    EXCESSIVE_SUBDOMAINS: '过多嵌套子域名用于混淆主域名',
    HIGH_RISK_TLD: '高风险常用诈骗域名后缀',
    NO_TLS_HTTPS: '未加密的 HTTP 链接（无 HTTPS）',
    DNS_UNRESOLVED: '无法解析域名的 DNS 记录',
    INSUFFICIENT_INTEL: '外部情报源返回不足，无法可靠判定',
    TRUSTED_OFFICIAL_DOMAIN: '已识别的知名官方域名',
  },
};

const ALL_SHARED_LINK_STRINGS: Record<SupportedLanguage, SharedLinkScannerStrings> = {
  en: EN_STRINGS,
  ar: AR_STRINGS,
  fr: FR_STRINGS,
  es: ES_STRINGS,
  tr: TR_STRINGS,
  de: DE_STRINGS,
  ru: RU_STRINGS,
  hi: HI_STRINGS,
  zh: ZH_STRINGS,
};

export function getSharedLinkStrings(lang: SupportedLanguage): SharedLinkScannerStrings {
  return ALL_SHARED_LINK_STRINGS[lang] || EN_STRINGS;
}
