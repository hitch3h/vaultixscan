import type { SupportedLanguage } from '../types/inspector';

export const LANGUAGE_META: Array<{
  code: SupportedLanguage;
  nativeName: string;
  dir: 'rtl' | 'ltr';
}> = [
  { code: 'ar', nativeName: 'العربية', dir: 'rtl' },
  { code: 'en', nativeName: 'English', dir: 'ltr' },
  { code: 'fr', nativeName: 'Français', dir: 'ltr' },
  { code: 'es', nativeName: 'Español', dir: 'ltr' },
  { code: 'tr', nativeName: 'Türkçe', dir: 'ltr' },
  { code: 'de', nativeName: 'Deutsch', dir: 'ltr' },
  { code: 'ru', nativeName: 'Русский', dir: 'ltr' },
  { code: 'hi', nativeName: 'हिन्दी', dir: 'ltr' },
  { code: 'zh', nativeName: '简体中文', dir: 'ltr' },
];

export interface InspectorTranslations {
  brandName: string;
  brandSlogan: string;
  brandSubline: string;
  nav: {
    inspector: string;
    approvals: string;
    watchlist: string;
    dappCheck: string;
    registry: string;
  };
  topbar: {
    newScan: string;
    languageLabel: string;
    readOnlyNote: string;
  };
  sidebar: {
    securityNoticeTitle: string;
    securityNoticeBody: string;
    connectedChains: string;
    liveMonitorActive: string;
  };
  verdicts: {
    clean: string;
    caution: string;
    high_risk: string;
  };
  severity: {
    high: string;
    medium: string;
    info: string;
  };
  inspector: {
    title: string;
    subtitle: string;
    addressPlaceholder: string;
    scanButton: string;
    scanningButton: string;
    autoDetected: string;
    quickExamplesLabel: string;
    pinToWatchlist: string;
    checkApprovalsAction: string;
    summaryChainsScanned: string;
    summaryFindings: string;
    summarySpamTokens: string;
    summaryEip7702: string;
    yes: string;
    no: string;
    findingsHeading: string;
    chainsTableHeading: string;
    colNetwork: string;
    colAccountType: string;
    colBalance: string;
    colTxCount: string;
    colTokens: string;
    colStatus: string;
    colAction: string;
    viewExplorer: string;
    tokensSectionHeading: string;
    spamWarningBanner: string;
    recentTxsHeading: string;
    colTxHash: string;
    colDirection: string;
    colCounterparty: string;
    colAmount: string;
    colTime: string;
    emptyTitle: string;
    emptyBody: string;
    accountTypes: {
      eoa: string;
      eip7702_delegated: string;
      smart_contract: string;
      utxo: string;
      tron_account: string;
      solana_account: string;
    };
  };
  findings: Record<
    | 'KNOWN_SWEEPER_ADDRESS'
    | 'INTERACTED_WITH_SWEEPER'
    | 'EIP7702_DELEGATION_ACTIVE'
    | 'CONTRACT_DANGEROUS_SELECTORS'
    | 'SMART_CONTRACT_ACCOUNT'
    | 'SPAM_PHISHING_TOKENS_DETECTED'
    | 'POSSIBLE_SWEEPER_DRAIN_PATTERN'
    | 'TRON_MULTISIG_PERMISSION_RISK'
    | 'ECDSA_NONCE_REUSE_DETECTED'
    | 'UNUSED_ZERO_HISTORY'
    | 'ACTIVE_CLEAN_EOA',
    { title: string; desc: string }
  >;
  approvals: {
    title: string;
    subtitle: string;
    addressPlaceholder: string;
    scanButton: string;
    scanningButton: string;
    totalActive: string;
    unlimitedCount: string;
    flaggedCount: string;
    filterAll: string;
    filterHighRisk: string;
    filterUnlimited: string;
    colNetwork: string;
    colToken: string;
    colSpender: string;
    colAllowance: string;
    colRisk: string;
    colRevoke: string;
    revokeLink: string;
    emptyTitle: string;
    emptyBody: string;
    noApprovalsFound: string;
    explorerRevokeHeading: string;
    explorerRevokeDesc: string;
  };
  watchlist: {
    title: string;
    subtitle: string;
    addressPlaceholder: string;
    labelPlaceholder: string;
    addButton: string;
    addingButton: string;
    checkNow: string;
    remove: string;
    markAllRead: string;
    alertsHeading: string;
    watchedHeading: string;
    emptyWatchedTitle: string;
    emptyWatchedBody: string;
    emptyAlertsTitle: string;
    emptyAlertsBody: string;
    lastChecked: string;
    colAddress: string;
    colLabel: string;
    colNetworks: string;
    colRisk: string;
    colActions: string;
    alertTitles: Record<string, string>;
  };
  dappCheck: {
    title: string;
    subtitle: string;
    urlPlaceholder: string;
    checkButton: string;
    checkingButton: string;
    signalsHeading: string;
    walletMethodsHeading: string;
    embeddedContractsHeading: string;
    inspectContractBtn: string;
    emptyTitle: string;
    emptyBody: string;
    httpStatusLabel: string;
    pageTitleLabel: string;
    noMethodsDetected: string;
    signalTitles: Record<string, string>;
  };
  registry: {
    title: string;
    subtitle: string;
    threatsHeading: string;
    historyHeading: string;
    networksHeading: string;
    probeNetwork: string;
    colIdentifier: string;
    colType: string;
    colSeverity: string;
    colEvidence: string;
    colVerdict: string;
    colChains: string;
    colDate: string;
    colHeight: string;
    colLatency: string;
    emptyHistory: string;
    rescan: string;
  };
}

export const INSPECTOR_TRANSLATIONS: Partial<Record<SupportedLanguage, InspectorTranslations>> = {
  ar: {
    brandName: 'VAULTIX',
    brandSlogan: 'Stay Ahead of Digital Threats.',
    brandSubline: 'أمن المحافظ الرقمية، فحص المواقع، ومراقبة التهديدات',
    nav: {
      inspector: 'فاحص العناوين',
      approvals: 'أذونات العقود',
      watchlist: 'مراقبة العناوين',
      dappCheck: 'فحص المواقع dApp',
      registry: 'سجل التهديدات والشبكات',
    },
    topbar: {
      newScan: 'فحص جديد',
      languageLabel: 'اللغة',
      readOnlyNote: 'فحص قراءة فقط · لا نطلب كلمات السر أبداً',
    },
    sidebar: {
      securityNoticeTitle: 'تنبيه أمان صارم',
      securityNoticeBody:
        'لا تدخل كلمات الاسترداد الـ 12/24 أو المفتاح الخاص في أي موقع. هذا الفاحص يقرأ البيانات العامة من البلوكتشين فقط.',
      connectedChains: 'الشبكات المتصلة',
      liveMonitorActive: 'مراقب التنبيهات نشط',
    },
    verdicts: {
      clean: 'آمن نسبياً',
      caution: 'يستدعي الحذر',
      high_risk: 'خطر مرتفع / مخترق',
    },
    severity: {
      high: 'حرج',
      medium: 'متوسط',
      info: 'معلومة',
    },
    inspector: {
      title: 'فحص أمان العنوان متعدد الشبكات',
      subtitle:
        'أدخل أي عنوان EVM أو TRON أو Bitcoin أو Solana لكشف تفويضات EIP-7702، بوتات السحب الآلي، العملات الوهمية، والأرصدة الحية.',
      addressPlaceholder: 'الصق عنوان المحفظة هنا (0x... أو T... أو bc1... أو Solana)',
      scanButton: 'فحص العنوان الآن',
      scanningButton: 'جاري الفحص عبر الشبكات...',
      autoDetected: 'الصيغة المكتشفة',
      quickExamplesLabel: 'أمثلة سريعة للاختبار:',
      pinToWatchlist: 'إضافة للمراقبة',
      checkApprovalsAction: 'فحص أذونات العقود',
      summaryChainsScanned: 'الشبكات المفحوصة',
      summaryFindings: 'الملاحظات الأمنية',
      summarySpamTokens: 'عملات وهمية Spam',
      summaryEip7702: 'تفويض EIP-7702',
      yes: 'نعم (خطر)',
      no: 'لا يوجد',
      findingsHeading: 'نتائج التحليل الجنائي والأمني',
      chainsTableHeading: 'تفاصيل الشبكات والأرصدة الحية',
      colNetwork: 'الشبكة',
      colAccountType: 'نوع الحساب',
      colBalance: 'الرصيد الأصلي',
      colTxCount: 'المعاملات / Nonce',
      colTokens: 'الرموز المكتشفة',
      colStatus: 'الحالة',
      colAction: 'المستكشف',
      viewExplorer: 'فتح المستكشف',
      tokensSectionHeading: 'الرموز والعملات المكتشفة (مع عزل العملات الوهمية)',
      spamWarningBanner:
        'تحذير: العملات المميزة بعلامة تصيد تحتوي على روابط احتيالية. لا تقم بزيارة روابطها أو التوقيع على أي معاملة تخصها.',
      recentTxsHeading: 'أحدث المعاملات المرصودة',
      colTxHash: 'معرف المعاملة',
      colDirection: 'الاتجاه',
      colCounterparty: 'الطرف المقابل',
      colAmount: 'القيمة',
      colTime: 'التاريخ',
      emptyTitle: 'ابدأ بفحص أي عنوان محفظة مجاناً',
      emptyBody:
        'ألصق عنوانك في الحقل أعلاه للتحقق فوراً من عدم وجود تفويضات EIP-7702، أو تفاعلات مع بوتات سحب، أو عملات تصيد احتيالية.',
      accountTypes: {
        eoa: 'محفظة عادية (EOA)',
        eip7702_delegated: 'محفظة مفوضة EIP-7702',
        smart_contract: 'عقد ذكي',
        utxo: 'عنوان Bitcoin UTXO',
        tron_account: 'حساب TRON',
        solana_account: 'حساب Solana',
      },
    },
    findings: {
      KNOWN_SWEEPER_ADDRESS: {
        title: 'عنوان مسجل كبوت سحب آلي (Sweeper)',
        desc: 'هذا العنوان مطابق لسجل التهديدات المؤكدة كبوت سحب يجمع الأموال المسروقة من محافظ مخترقة.',
      },
      INTERACTED_WITH_SWEEPER: {
        title: 'تم رصد تحويل إلى عنوان سارق / بوت سحب',
        desc: 'أظهرت المعاملات تفاعلاً مباشراً مع عنوان بوت سحب مؤكد. إذا كان هذا عنوانك، فمفتاحه الخاص مكشوف ويجب هجره فوراً.',
      },
      EIP7702_DELEGATION_ACTIVE: {
        title: 'تفويض EIP-7702 نشط على الحساب',
        desc: 'تحمل هذه المحفظة كود تفويض 0xef0100 لعقد خارجي يتحكم بصلاحيات التنفيذ. لا ترسل أموالاً قبل التحقق من عنوان المفوض.',
      },
      CONTRACT_DANGEROUS_SELECTORS: {
        title: 'عقد ذكي يحتوي دوال سحب حساسة',
        desc: 'تم رصد دوال سحب أو تحويل صلاحيات في بايت كود العقد.',
      },
      SMART_CONTRACT_ACCOUNT: {
        title: 'الحساب عبارة عن عقد ذكي على الشبكة',
        desc: 'هذا العنوان ينفذ كوداً برمجياً وليس محفظة مفاتيح تقليدية.',
      },
      SPAM_PHISHING_TOKENS_DETECTED: {
        title: 'رصد عملات تصيد احتيالي (Spam Tokens)',
        desc: 'يحتوي العنوان على رموز عشوائية تحمل روابط ويب أو وعود مطالبة مزيفة. تجاهلها تماماً ولا توقع أي إذن لها.',
      },
      POSSIBLE_SWEEPER_DRAIN_PATTERN: {
        title: 'نمط سحب آلي محتمل للرصيد',
        desc: 'لوحظ دخول رسوم غاز صغيرة متبوعاً بتفريغ الرصيد، وهو نمط شائع لبوتات السحب الآلي.',
      },
      TRON_MULTISIG_PERMISSION_RISK: {
        title: 'تعديل صلاحيات المالك على شبكة TRON (Multi-Sig Hijack)',
        desc: 'صلاحيات المالك في هذا الحساب معدلة أو مشتركة مع عنوان آخر، ما يمنع المالك الأصلي من السحب منفرداً.',
      },
      ECDSA_NONCE_REUSE_DETECTED: {
        title: 'ثغرة تكرار رقم التوقيع ECDSA',
        desc: 'توقيعان يستخدمان نفس القيمة العشوائية r مما يعرض المفتاح الخاص للاستخراج.',
      },
      UNUSED_ZERO_HISTORY: {
        title: 'عنوان جديد أو غير مستخدم على الشبكات المفحوصة',
        desc: 'لا توجد معاملات سابقة أو كود خبيث على السلسلة. تنبيه: الفحص العام لا يكشف إن كانت الكلمات السرية قد سُربت خارج الشبكة دون استخدام.',
      },
      ACTIVE_CLEAN_EOA: {
        title: 'محفظة عادية نشطة بدون مؤشرات خطر على السلسلة',
        desc: 'لم يتم رصد تفويض EIP-7702 أو ارتباط بعناوين بوتات السحب المسجلة ضمن السجل المفحوص.',
      },
    },
    approvals: {
      title: 'فاحص أذونات العقود الذكية (Token Approvals)',
      subtitle:
        'تحقق من العقود التي تملك صلاحية سحب عملاتك (USDT, USDC وغيرها) وألغِ الأذونات غير المحدودة فوراً.',
      addressPlaceholder: 'أدخل عنوان EVM (0x...) لفحص أذونات الإنفاق الحية',
      scanButton: 'فحص الأذونات الحية',
      scanningButton: 'جاري الاستعلام من العقود...',
      totalActive: 'الأذونات النشطة',
      unlimitedCount: 'أذونات غير محدودة',
      flaggedCount: 'أذونات عالية الخطورة',
      filterAll: 'الكل',
      filterHighRisk: 'عالي الخطورة',
      filterUnlimited: 'غير محدود',
      colNetwork: 'الشبكة',
      colToken: 'العملة',
      colSpender: 'العقد المصرح له',
      colAllowance: 'الحد المسموح',
      colRisk: 'مستوى الخطر',
      colRevoke: 'الإلغاء',
      revokeLink: 'إلغاء عبر المستكشف',
      emptyTitle: 'افحص العقود المسموح لها بسحب عملاتك',
      emptyBody:
        'تمنح تطبيقات DeFi عقودها إذن سحب عملاتك. أدخل عنوان EVM لفحص الأرصدة المفتوحة لدى أشهر العقود والأذونات الحديثة.',
      noApprovalsFound: 'لم يتم العثور على أذونات إنفاق نشطة ضمن العقود والسجل الحديث المفحوص.',
      explorerRevokeHeading: 'روابط الإلغاء الرسمية في المستكشفات (لتغطية السجل الكامل تاريخياً)',
      explorerRevokeDesc:
        'يمكنك أيضاً مراجعة كامل السجل التاريخي وإلغاء أي إذن مباشرة عبر أداة Token Approval Checker الرسمية لكل شبكة:',
    },
    watchlist: {
      title: 'مراقبة العناوين والتنبيه الفوري',
      subtitle:
        'أضف عناوينك لمراقبتها آلياً كل 45 ثانية وتلقي تنبيه فوري عند تغير الرصيد أو ارتفاع الـ Nonce أو تغير تفويض EIP-7702.',
      addressPlaceholder: 'العنوان المراد مراقبته (0x... أو T... أو bc1... أو Solana)',
      labelPlaceholder: 'تسمية توضيحية (مثلاً: محفظتي الرئيسية)',
      addButton: 'تفعيل المراقبة',
      addingButton: 'جاري الالتقاط الأولي...',
      checkNow: 'فحص الآن',
      remove: 'إزالة',
      markAllRead: 'تحديد الكل كمقروء',
      alertsHeading: 'التنبيهات المباشرة المرصودة',
      watchedHeading: 'العناوين قيد المراقبة',
      emptyWatchedTitle: 'لا توجد عناوين مراقبة حالياً',
      emptyWatchedBody:
        'أضف أي عنوان أعلاه لحفظ حالته الحالية وتلقي تنبيهات حية عند أي حركة مشبوهة.',
      emptyAlertsTitle: 'لا توجد تنبيهات جديدة',
      emptyAlertsBody: 'سيظهر هنا أي تغير في الرصيد أو المعاملات أو كود EIP-7702 فور حدوثه.',
      lastChecked: 'آخر فحص',
      colAddress: 'العنوان',
      colLabel: 'التسمية',
      colNetworks: 'الشبكات',
      colRisk: 'الحالة',
      colActions: 'إجراءات',
      alertTitles: {
        ALERT_EIP7702_CHANGED: 'تغير حرج: تم رصد تفويض EIP-7702 جديد على العنوان',
        ALERT_CODE_CHANGED: 'تغير في بايت كود الحساب على الشبكة',
        ALERT_BALANCE_DROP_TX: 'تحذير: خروج معاملة جديدة مع هبوط حاد في الرصيد',
        ALERT_NONCE_INCREMENT: 'تنفيذ معاملة صادرة جديدة (ارتفاع Nonce)',
        ALERT_BALANCE_DROP: 'انخفاض في رصيد العنوان',
        ALERT_BALANCE_INCREASE: 'وصول رصيد جديد إلى العنوان',
      },
    },
    dappCheck: {
      title: 'فاحص المواقع والتطبيقات قبل ربط المحفظة (dApp Check)',
      subtitle:
        'افحص أي رابط مشبوه بأمان عبر الخادم لاكتشاف انتحال النطاقات، ونماذج سرقة الكلمات السرية، واستدعاءات التوقيع الخطرة، والعقود المضمنة.',
      urlPlaceholder: 'أدخل رابط الموقع أو التطبيق (مثلاً https://example.com)',
      checkButton: 'فحص الرابط الآن',
      checkingButton: 'جاري تحليل الموقع والعقود...',
      signalsHeading: 'مؤشرات الأمان والاحتيال',
      walletMethodsHeading: 'استدعاءات المحفظة المكتشفة في الكود',
      embeddedContractsHeading: 'العقود والعناوين المستخرجة من كود الموقع',
      inspectContractBtn: 'فحص في فاحص العناوين',
      emptyTitle: 'تحقق من أي رابط قبل الضغط على Connect Wallet',
      emptyBody:
        'يقوم الخادم بفحص النطاق ومصدر الصفحة بأمان دون تعريض محفظتك، ويستخرج أي عناوين عقود للتأكد من خلوها من التهديدات.',
      httpStatusLabel: 'حالة HTTP',
      pageTitleLabel: 'عنوان الصفحة',
      noMethodsDetected: 'لم يتم رصد استدعاءات Web3 واضحة في الحمولة الأولية.',
      signalTitles: {
        FLAGGED_PHISHING_DOMAIN: 'نطاق احتيالي مسجل في قاعدة التهديدات',
        PUNYCODE_HOMOGLYPH: 'نطاق مموه بترميز Punycode',
        HIGH_RISK_TLD: 'امتداد نطاق عالي الخطورة',
        BRAND_IMPERSONATION: 'اشتباه بانتحال اسم علامة تجارية معروفة',
        SEED_PHRASE_FORM_DETECTED: 'تحذير حرج: مؤشرات طلب كلمات الاسترداد السرية',
        DANGEROUS_WALLET_METHODS: 'استدعاءات توقيع عالية الصلاحية',
        WALLET_CONNECT_NO_SEED: 'ربط محفظة قياسي بدون طلب كلمات سر',
        CONTRACT_EMBEDDED: 'عناوين عقود مستخرجة ومفحوصة حياً',
        NO_TLS_HTTPS: 'اتصال غير مشفر HTTP',
      },
    },
    registry: {
      title: 'سجل التهديدات، الفحوصات السابقة، وحالة الشبكات',
      subtitle:
        'استعرض قائمة بوتات السحب والنطاقات الاحتيالية المؤكدة، وسجل فحوصاتك الأخيرة، وحالة اتصال عقد RPC الحية.',
      threatsHeading: 'قاعدة بيانات التهديدات المؤكدة',
      historyHeading: 'أحدث عمليات الفحص',
      networksHeading: 'حالة الشبكات الأساسية التسع',
      probeNetwork: 'اختبار الاتصال',
      colIdentifier: 'العنوان / النطاق',
      colType: 'النوع',
      colSeverity: 'الخطورة',
      colEvidence: 'الأدلة والتفاصيل',
      colVerdict: 'النتيجة',
      colChains: 'الشبكات',
      colDate: 'التاريخ',
      colHeight: 'آخر كتلة',
      colLatency: 'الاستجابة',
      emptyHistory: 'لم تُجرَ فحوصات بعد في هذه الجلسة.',
      rescan: 'إعادة الفحص',
    },
  },

  en: {
    brandName: 'VAULTIX',
    brandSlogan: 'Stay Ahead of Digital Threats.',
    brandSubline: 'Crypto & Web Security Intelligence',
    nav: {
      inspector: 'Address Inspector',
      approvals: 'Token Approvals',
      watchlist: 'Watchlist & Alerts',
      dappCheck: 'dApp URL Check',
      registry: 'Threats & Networks',
    },
    topbar: {
      newScan: 'New Scan',
      languageLabel: 'Language',
      readOnlyNote: 'Read-only inspection · Never asks for seed phrases',
    },
    sidebar: {
      securityNoticeTitle: 'Strict Security Rule',
      securityNoticeBody:
        'Never enter your 12/24-word seed phrase or private key on any website. This inspector only reads public on-chain state.',
      connectedChains: 'Connected Chains',
      liveMonitorActive: 'Watchlist Monitor Active',
    },
    verdicts: {
      clean: 'Low Risk / Clean',
      caution: 'Caution Advised',
      high_risk: 'High Risk / Compromised',
    },
    severity: {
      high: 'Critical',
      medium: 'Medium',
      info: 'Info',
    },
    inspector: {
      title: 'Multi-Chain Address Security Inspector',
      subtitle:
        'Enter any EVM, TRON, Bitcoin, or Solana address to detect EIP-7702 delegations, sweeper bots, phishing spam tokens, and live balances.',
      addressPlaceholder: 'Paste wallet or contract address (0x..., T..., bc1..., or Solana)',
      scanButton: 'Inspect Address',
      scanningButton: 'Scanning Networks...',
      autoDetected: 'Detected Format',
      quickExamplesLabel: 'Quick test formats:',
      pinToWatchlist: 'Add to Watchlist',
      checkApprovalsAction: 'Check Token Approvals',
      summaryChainsScanned: 'Chains Scanned',
      summaryFindings: 'Security Findings',
      summarySpamTokens: 'Spam / Phishing Tokens',
      summaryEip7702: 'EIP-7702 Delegation',
      yes: 'Yes (Risk)',
      no: 'None',
      findingsHeading: 'Forensic & Security Findings',
      chainsTableHeading: 'Live Multi-Chain State & Balances',
      colNetwork: 'Network',
      colAccountType: 'Account Type',
      colBalance: 'Native Balance',
      colTxCount: 'Txs / Nonce',
      colTokens: 'Tokens Found',
      colStatus: 'Status',
      colAction: 'Explorer',
      viewExplorer: 'Open Explorer',
      tokensSectionHeading: 'Discovered Tokens & Spam Isolation',
      spamWarningBanner:
        'Warning: Flagged tokens contain phishing URLs or claim lures. Never visit those sites or sign approvals for them.',
      recentTxsHeading: 'Recent Observed Transactions',
      colTxHash: 'Transaction Hash',
      colDirection: 'Direction',
      colCounterparty: 'Counterparty',
      colAmount: 'Amount',
      colTime: 'Time',
      emptyTitle: 'Inspect any crypto address instantly and for free',
      emptyBody:
        'Paste a wallet address above to verify EIP-7702 code status, sweeper bot interactions, TRON multi-sig hijacks, and spam airdrop tokens.',
      accountTypes: {
        eoa: 'Standard Wallet (EOA)',
        eip7702_delegated: 'EIP-7702 Delegated EOA',
        smart_contract: 'Smart Contract',
        utxo: 'Bitcoin UTXO Address',
        tron_account: 'TRON Account',
        solana_account: 'Solana Account',
      },
    },
    findings: {
      KNOWN_SWEEPER_ADDRESS: {
        title: 'Flagged as Known Automated Sweeper Bot',
        desc: 'This address is recorded in our threat registry as an active sweeper collecting funds from compromised wallets.',
      },
      INTERACTED_WITH_SWEEPER: {
        title: 'Interaction with Flagged Sweeper Address',
        desc: 'Transaction history shows funds sent to a known sweeper. If this is your wallet, consider the private key compromised and abandon it immediately.',
      },
      EIP7702_DELEGATION_ACTIVE: {
        title: 'Active EIP-7702 Delegation Code Detected',
        desc: 'This EOA carries 0xef0100 delegation bytecode pointing execution to an external contract. Do not send funds unless you intentionally configured it.',
      },
      CONTRACT_DANGEROUS_SELECTORS: {
        title: 'Smart Contract Exposes Sensitive Withdraw Selectors',
        desc: 'Contract bytecode includes administrative withdrawal or sweep selectors.',
      },
      SMART_CONTRACT_ACCOUNT: {
        title: 'Account Is a Smart Contract',
        desc: 'Address executes on-chain bytecode rather than a standard private-key EOA.',
      },
      SPAM_PHISHING_TOKENS_DETECTED: {
        title: 'Phishing / Spam Airdrop Tokens Detected',
        desc: 'Wallet holds unsolicited tokens embedding phishing URLs or claim lures. Ignore them completely.',
      },
      POSSIBLE_SWEEPER_DRAIN_PATTERN: {
        title: 'Potential Automated Sweeper Drain Pattern',
        desc: 'Recent activity shows small gas funding followed by full balance drain, a signature of automated sweeper bots.',
      },
      TRON_MULTISIG_PERMISSION_RISK: {
        title: 'TRON Multi-Sig Owner Permission Hijack Risk',
        desc: 'Account owner_permission keys include foreign addresses or threshold > 1, preventing unilateral owner withdrawals.',
      },
      ECDSA_NONCE_REUSE_DETECTED: {
        title: 'ECDSA Nonce (r) Reuse Detected',
        desc: 'Duplicate r-values found across signatures, exposing the private key mathematically.',
      },
      UNUSED_ZERO_HISTORY: {
        title: 'Unused Address with Zero On-Chain History',
        desc: 'No transactions or malicious bytecode appear on-chain. Note: RPC checks cannot detect silent off-chain seed exposure prior to theft.',
      },
      ACTIVE_CLEAN_EOA: {
        title: 'Clean Standard Wallet with No On-Chain Threat Signals',
        desc: 'No EIP-7702 delegation or known sweeper interactions were detected in inspected history.',
      },
    },
    approvals: {
      title: 'Smart Contract Token Approvals Scanner',
      subtitle:
        'Check which contracts can spend your ERC-20 tokens (USDT, USDC, etc.) live on-chain and revoke unlimited allowances.',
      addressPlaceholder: 'Enter an EVM address (0x...) to check live token allowances',
      scanButton: 'Scan Approvals',
      scanningButton: 'Querying Contracts...',
      totalActive: 'Active Approvals',
      unlimitedCount: 'Unlimited Allowances',
      flaggedCount: 'High-Risk Approvals',
      filterAll: 'All',
      filterHighRisk: 'High Risk',
      filterUnlimited: 'Unlimited',
      colNetwork: 'Network',
      colToken: 'Token',
      colSpender: 'Spender Contract',
      colAllowance: 'Allowance',
      colRisk: 'Risk',
      colRevoke: 'Revoke',
      revokeLink: 'Revoke on Explorer',
      emptyTitle: 'Audit active smart contract spending permissions',
      emptyBody:
        'DeFi protocols require token approvals to move funds. Enter any EVM address to query live on-chain allowances.',
      noApprovalsFound: 'No active non-zero allowances found across canonical tokens and recent logs.',
      explorerRevokeHeading: 'Official Block Explorer Approval Checkers (Full History)',
      explorerRevokeDesc:
        'For complete historical log coverage across all contracts, open the official approval checker for each chain:',
    },
    watchlist: {
      title: 'Address Watchlist & Real-Time Alerts',
      subtitle:
        'Pin addresses to monitor every 45 seconds for balance drops, nonce increases, or EIP-7702 bytecode changes.',
      addressPlaceholder: 'Address to watch (0x..., T..., bc1..., or Solana)',
      labelPlaceholder: 'Label (e.g. Main Hardware Vault)',
      addButton: 'Start Monitoring',
      addingButton: 'Capturing Snapshot...',
      checkNow: 'Check Now',
      remove: 'Remove',
      markAllRead: 'Mark All Read',
      alertsHeading: 'Live Security Alerts',
      watchedHeading: 'Monitored Addresses',
      emptyWatchedTitle: 'No addresses are being watched yet',
      emptyWatchedBody:
        'Add an address above to snapshot its current state and receive real-time movement alerts.',
      emptyAlertsTitle: 'No alerts triggered yet',
      emptyAlertsBody: 'Balance drops, new outgoing nonces, and bytecode changes appear here.',
      lastChecked: 'Last checked',
      colAddress: 'Address',
      colLabel: 'Label',
      colNetworks: 'Chains',
      colRisk: 'Status',
      colActions: 'Actions',
      alertTitles: {
        ALERT_EIP7702_CHANGED: 'Critical: EIP-7702 delegation attached or changed',
        ALERT_CODE_CHANGED: 'Account smart-contract bytecode changed on-chain',
        ALERT_BALANCE_DROP_TX: 'Warning: New outgoing transaction with sharp balance drop',
        ALERT_NONCE_INCREMENT: 'New outgoing transaction detected (Nonce incremented)',
        ALERT_BALANCE_DROP: 'Address native balance decreased',
        ALERT_BALANCE_INCREASE: 'Incoming funds detected',
      },
    },
    dappCheck: {
      title: 'Pre-Connect dApp & Phishing URL Inspector',
      subtitle:
        'Safely inspect any Web3 site via server-side checks for brand spoofing, seed-phrase prompts, risky wallet calls, and embedded contracts.',
      urlPlaceholder: 'Enter site or dApp URL (e.g. https://example.com)',
      checkButton: 'Inspect URL',
      checkingButton: 'Analyzing Site & Contracts...',
      signalsHeading: 'Security & Phishing Signals',
      walletMethodsHeading: 'Detected Wallet RPC Methods',
      embeddedContractsHeading: 'Embedded On-Chain Addresses Extracted',
      inspectContractBtn: 'Inspect Address',
      emptyTitle: 'Verify a dApp URL before connecting your wallet',
      emptyBody:
        'Our server safely checks domain spoofing, HTML/JS signing methods, and embedded contract addresses without exposing your wallet.',
      httpStatusLabel: 'HTTP Status',
      pageTitleLabel: 'Page Title',
      noMethodsDetected: 'No explicit Web3 RPC methods found in initial page scripts.',
      signalTitles: {
        FLAGGED_PHISHING_DOMAIN: 'Known Phishing Domain in Threat Registry',
        PUNYCODE_HOMOGLYPH: 'IDN Punycode Spoofing Domain',
        HIGH_RISK_TLD: 'High-Risk Domain Extension',
        BRAND_IMPERSONATION: 'Potential Brand Impersonation',
        SEED_PHRASE_FORM_DETECTED: 'Critical: Seed Phrase / Key Input Detected',
        DANGEROUS_WALLET_METHODS: 'High-Privilege Signing Methods Found',
        WALLET_CONNECT_NO_SEED: 'Standard Wallet Connection Without Seed Prompts',
        CONTRACT_EMBEDDED: 'Embedded Contract Addresses Verified On-Chain',
        NO_TLS_HTTPS: 'Unencrypted HTTP Connection',
      },
    },
    registry: {
      title: 'Threat Registry, Scan History & Network Status',
      subtitle:
        'Review verified sweeper addresses and phishing domains, your recent address scans, and live RPC node connectivity.',
      threatsHeading: 'Verified Threat Intelligence Registry',
      historyHeading: 'Recent Address Scans',
      networksHeading: 'Core 9-Chain RPC Health',
      probeNetwork: 'Test RPC',
      colIdentifier: 'Address / Domain',
      colType: 'Type',
      colSeverity: 'Severity',
      colEvidence: 'Evidence Summary',
      colVerdict: 'Verdict',
      colChains: 'Chains',
      colDate: 'Date',
      colHeight: 'Block Height',
      colLatency: 'Latency',
      emptyHistory: 'No scans recorded in this session yet.',
      rescan: 'Re-Scan',
    },
  },

  fr: {
    brandName: 'VAULTIX',
    brandSlogan: 'Stay Ahead of Digital Threats.',
    brandSubline: 'Intelligence de sécurité crypto & web',
    nav: {
      inspector: 'Inspecteur d’adresse',
      approvals: 'Approbations Jetons',
      watchlist: 'Surveillance & Alertes',
      dappCheck: 'Vérificateur dApp',
      registry: 'Menaces & Réseaux',
    },
    topbar: {
      newScan: 'Nouvelle analyse',
      languageLabel: 'Langue',
      readOnlyNote: 'Lecture seule · Aucune phrase secrète demandée',
    },
    sidebar: {
      securityNoticeTitle: 'Règle de sécurité stricte',
      securityNoticeBody:
        'Ne saisissez jamais votre phrase de récupération (12/24 mots) sur un site web. Cet outil lit uniquement les données publiques on-chain.',
      connectedChains: 'Réseaux connectés',
      liveMonitorActive: 'Moniteur actif',
    },
    verdicts: {
      clean: 'Risque faible',
      caution: 'Prudence requise',
      high_risk: 'Risque élevé / Compromis',
    },
    severity: {
      high: 'Critique',
      medium: 'Moyen',
      info: 'Info',
    },
    inspector: {
      title: 'Inspecteur de sécurité d’adresse multi-chaînes',
      subtitle:
        'Analysez toute adresse EVM, TRON, Bitcoin ou Solana pour détecter délégations EIP-7702, bots draineurs, jetons spam et soldes.',
      addressPlaceholder: 'Collez une adresse (0x..., T..., bc1... ou Solana)',
      scanButton: 'Analyser l’adresse',
      scanningButton: 'Analyse en cours...',
      autoDetected: 'Format détecté',
      quickExamplesLabel: 'Exemples rapides :',
      pinToWatchlist: 'Surveiller',
      checkApprovalsAction: 'Vérifier les approbations',
      summaryChainsScanned: 'Chaînes analysées',
      summaryFindings: 'Alertes trouvées',
      summarySpamTokens: 'Jetons Spam',
      summaryEip7702: 'Délégation EIP-7702',
      yes: 'Oui (Risque)',
      no: 'Aucune',
      findingsHeading: 'Résultats d’analyse de sécurité',
      chainsTableHeading: 'État et soldes multi-chaînes en direct',
      colNetwork: 'Réseau',
      colAccountType: 'Type de compte',
      colBalance: 'Solde natif',
      colTxCount: 'Tx / Nonce',
      colTokens: 'Jetons',
      colStatus: 'État',
      colAction: 'Explorateur',
      viewExplorer: 'Voir l’explorateur',
      tokensSectionHeading: 'Jetons détectés et filtrage Spam',
      spamWarningBanner:
        'Attention : les jetons signalés contiennent des liens d’hameçonnage. Ne visitez pas ces sites et ne signez rien.',
      recentTxsHeading: 'Transactions récentes observées',
      colTxHash: 'Hash de transaction',
      colDirection: 'Direction',
      colCounterparty: 'Contrepartie',
      colAmount: 'Montant',
      colTime: 'Date',
      emptyTitle: 'Inspectez n’importe quelle adresse gratuitement',
      emptyBody:
        'Collez une adresse ci-dessus pour vérifier le statut EIP-7702, les bots draineurs et les jetons frauduleux.',
      accountTypes: {
        eoa: 'Portefeuille standard (EOA)',
        eip7702_delegated: 'EOA délégué EIP-7702',
        smart_contract: 'Contrat intelligent',
        utxo: 'Adresse Bitcoin UTXO',
        tron_account: 'Compte TRON',
        solana_account: 'Compte Solana',
      },
    },
    findings: {
      KNOWN_SWEEPER_ADDRESS: {
        title: 'Adresse signalée comme bot draineur (Sweeper)',
        desc: 'Cette adresse figure dans notre registre comme collecteur automatisé de fonds volés.',
      },
      INTERACTED_WITH_SWEEPER: {
        title: 'Interaction avec un bot draineur signalé',
        desc: 'Des fonds ont été envoyés vers un bot draineur connu. Considérez cette clé comme compromise.',
      },
      EIP7702_DELEGATION_ACTIVE: {
        title: 'Délégation EIP-7702 active détectée',
        desc: 'Ce compte contient le code 0xef0100 déléguant l’exécution à un contrat externe.',
      },
      CONTRACT_DANGEROUS_SELECTORS: {
        title: 'Sélecteurs de retrait sensibles dans le contrat',
        desc: 'Le bytecode expose des fonctions d’administration ou de transfert privilégiées.',
      },
      SMART_CONTRACT_ACCOUNT: {
        title: 'Ce compte est un contrat intelligent',
        desc: 'L’adresse exécute du code on-chain plutôt qu’une simple clé privée.',
      },
      SPAM_PHISHING_TOKENS_DETECTED: {
        title: 'Jetons d’hameçonnage (Spam) détectés',
        desc: 'Des jetons non sollicités contiennent des liens de réclamation frauduleux.',
      },
      POSSIBLE_SWEEPER_DRAIN_PATTERN: {
        title: 'Schéma probable de vidage automatique',
        desc: 'Un petit dépôt de gaz suivi d’un transfert sortant complet évoque un bot draineur.',
      },
      TRON_MULTISIG_PERMISSION_RISK: {
        title: 'Risque de détournement Multi-Sig TRON',
        desc: 'Les permissions owner_permission incluent une adresse externe ou un seuil supérieur à 1.',
      },
      ECDSA_NONCE_REUSE_DETECTED: {
        title: 'Réutilisation du nonce ECDSA (r)',
        desc: 'Deux signatures partagent le même r, exposant la clé privée.',
      },
      UNUSED_ZERO_HISTORY: {
        title: 'Adresse vierge sans historique on-chain',
        desc: 'Aucune transaction détectée. Note : l’exposition hors ligne d’une phrase secrète reste invisible avant vol.',
      },
      ACTIVE_CLEAN_EOA: {
        title: 'Portefeuille standard sans alerte on-chain',
        desc: 'Aucune délégation EIP-7702 ni interaction connue avec un draineur n’a été trouvée.',
      },
    },
    approvals: {
      title: 'Scanner d’approbations de jetons (Token Approvals)',
      subtitle:
        'Vérifiez quels contrats peuvent dépenser vos jetons (USDT, USDC, etc.) et révoquez les autorisations illimitées.',
      addressPlaceholder: 'Entrez une adresse EVM (0x...) pour vérifier les allocations',
      scanButton: 'Scanner les approbations',
      scanningButton: 'Interrogation des contrats...',
      totalActive: 'Approbations actives',
      unlimitedCount: 'Illimitées',
      flaggedCount: 'À haut risque',
      filterAll: 'Toutes',
      filterHighRisk: 'Haut risque',
      filterUnlimited: 'Illimité',
      colNetwork: 'Réseau',
      colToken: 'Jeton',
      colSpender: 'Contrat autorisé',
      colAllowance: 'Allocation',
      colRisk: 'Risque',
      colRevoke: 'Révoquer',
      revokeLink: 'Révoquer sur l’explorateur',
      emptyTitle: 'Auditez vos permissions de dépense actives',
      emptyBody: 'Saisissez une adresse EVM pour interroger les contrats en direct.',
      noApprovalsFound: 'Aucune allocation active trouvée sur les jetons principaux.',
      explorerRevokeHeading: 'Outils officiels de révocation par explorateur',
      explorerRevokeDesc: 'Vérifiez l’historique complet directement sur les explorateurs officiels :',
    },
    watchlist: {
      title: 'Liste de surveillance et alertes en temps réel',
      subtitle:
        'Surveillez vos adresses toutes les 45 secondes pour détecter baisses de solde, hausse de nonce ou changement EIP-7702.',
      addressPlaceholder: 'Adresse à surveiller (0x..., T..., bc1..., Solana)',
      labelPlaceholder: 'Libellé (ex : Coffre principal)',
      addButton: 'Activer la surveillance',
      addingButton: 'Capture initiale...',
      checkNow: 'Vérifier',
      remove: 'Supprimer',
      markAllRead: 'Tout marquer comme lu',
      alertsHeading: 'Alertes de sécurité en direct',
      watchedHeading: 'Adresses surveillées',
      emptyWatchedTitle: 'Aucune adresse surveillée',
      emptyWatchedBody: 'Ajoutez une adresse ci-dessus pour recevoir des alertes automatiques.',
      emptyAlertsTitle: 'Aucune alerte pour le moment',
      emptyAlertsBody: 'Les changements de solde ou de code apparaîtront ici.',
      lastChecked: 'Dernière vérif.',
      colAddress: 'Adresse',
      colLabel: 'Libellé',
      colNetworks: 'Réseaux',
      colRisk: 'Statut',
      colActions: 'Actions',
      alertTitles: {
        ALERT_EIP7702_CHANGED: 'Critique : Délégation EIP-7702 ajoutée ou modifiée',
        ALERT_CODE_CHANGED: 'Le bytecode du compte a changé',
        ALERT_BALANCE_DROP_TX: 'Alerte : Nouvelle transaction avec forte baisse du solde',
        ALERT_NONCE_INCREMENT: 'Nouvelle transaction sortante (Nonce augmenté)',
        ALERT_BALANCE_DROP: 'Baisse du solde natif',
        ALERT_BALANCE_INCREASE: 'Réception de fonds détectée',
      },
    },
    dappCheck: {
      title: 'Vérificateur d’URL dApp avant connexion',
      subtitle:
        'Analysez un site Web3 côté serveur pour repérer l’usurpation de domaine, les formulaires de phrase secrète et les contrats intégrés.',
      urlPlaceholder: 'Entrez l’URL du site (ex : https://exemple.com)',
      checkButton: 'Vérifier l’URL',
      checkingButton: 'Analyse en cours...',
      signalsHeading: 'Signaux de sécurité et phishing',
      walletMethodsHeading: 'Appels portefeuille détectés',
      embeddedContractsHeading: 'Adresses de contrats extraites',
      inspectContractBtn: 'Inspecter l’adresse',
      emptyTitle: 'Vérifiez un lien avant de connecter votre portefeuille',
      emptyBody: 'Analyse sécurisée sans exposer votre navigateur ni votre clé.',
      httpStatusLabel: 'Statut HTTP',
      pageTitleLabel: 'Titre de la page',
      noMethodsDetected: 'Aucune méthode Web3 explicite détectée.',
      signalTitles: {
        FLAGGED_PHISHING_DOMAIN: 'Domaine frauduleux connu',
        PUNYCODE_HOMOGLYPH: 'Domaine usurpé Punycode',
        HIGH_RISK_TLD: 'Extension de domaine à risque',
        BRAND_IMPERSONATION: 'Usurpation possible de marque',
        SEED_PHRASE_FORM_DETECTED: 'Critique : Demande de phrase secrète détectée',
        DANGEROUS_WALLET_METHODS: 'Méthodes de signature à haut privilège',
        WALLET_CONNECT_NO_SEED: 'Connexion portefeuille standard sans phrase secrète',
        CONTRACT_EMBEDDED: 'Contrats intégrés vérifiés on-chain',
        NO_TLS_HTTPS: 'Connexion HTTP non chiffrée',
      },
    },
    registry: {
      title: 'Registre des menaces, historique et réseaux',
      subtitle:
        'Consultez les bots draineurs et domaines signalés, vos analyses récentes et l’état des nœuds RPC.',
      threatsHeading: 'Registre des menaces vérifiées',
      historyHeading: 'Analyses récentes',
      networksHeading: 'État des 9 réseaux principaux',
      probeNetwork: 'Tester RPC',
      colIdentifier: 'Adresse / Domaine',
      colType: 'Type',
      colSeverity: 'Gravité',
      colEvidence: 'Preuves',
      colVerdict: 'Verdict',
      colChains: 'Chaînes',
      colDate: 'Date',
      colHeight: 'Bloc',
      colLatency: 'Latence',
      emptyHistory: 'Aucune analyse enregistrée dans cette session.',
      rescan: 'Réanalyser',
    },
  },

  es: {
    brandName: 'VAULTIX',
    brandSlogan: 'Stay Ahead of Digital Threats.',
    brandSubline: 'Inteligencia de seguridad cripto y web',
    nav: {
      inspector: 'Inspector de direcciones',
      approvals: 'Permisos de tokens',
      watchlist: 'Vigilancia y alertas',
      dappCheck: 'Verificar dApp URL',
      registry: 'Amenazas y redes',
    },
    topbar: {
      newScan: 'Nuevo análisis',
      languageLabel: 'Idioma',
      readOnlyNote: 'Solo lectura · Nunca pedimos tu frase semilla',
    },
    sidebar: {
      securityNoticeTitle: 'Regla estricta de seguridad',
      securityNoticeBody:
        'Nunca ingreses tus 12/24 palabras semilla ni tu clave privada en ningún sitio web. Solo leemos datos públicos.',
      connectedChains: 'Redes conectadas',
      liveMonitorActive: 'Monitor en vivo activo',
    },
    verdicts: {
      clean: 'Riesgo bajo',
      caution: 'Precaución',
      high_risk: 'Alto riesgo / Comprometida',
    },
    severity: {
      high: 'Crítico',
      medium: 'Medio',
      info: 'Info',
    },
    inspector: {
      title: 'Inspector de seguridad de direcciones multi-cadena',
      subtitle:
        'Analiza direcciones EVM, TRON, Bitcoin o Solana para detectar delegaciones EIP-7702, bots sweepers, tokens spam y saldos reales.',
      addressPlaceholder: 'Pega una dirección (0x..., T..., bc1... o Solana)',
      scanButton: 'Inspeccionar dirección',
      scanningButton: 'Escaneando redes...',
      autoDetected: 'Formato detectado',
      quickExamplesLabel: 'Formatos rápidos:',
      pinToWatchlist: 'Vigilar dirección',
      checkApprovalsAction: 'Revisar permisos',
      summaryChainsScanned: 'Redes analizadas',
      summaryFindings: 'Hallazgos',
      summarySpamTokens: 'Tokens Spam',
      summaryEip7702: 'Delegación EIP-7702',
      yes: 'Sí (Riesgo)',
      no: 'Ninguna',
      findingsHeading: 'Hallazgos forenses y de seguridad',
      chainsTableHeading: 'Estado y saldos en tiempo real',
      colNetwork: 'Red',
      colAccountType: 'Tipo de cuenta',
      colBalance: 'Saldo nativo',
      colTxCount: 'Txs / Nonce',
      colTokens: 'Tokens',
      colStatus: 'Estado',
      colAction: 'Explorador',
      viewExplorer: 'Abrir explorador',
      tokensSectionHeading: 'Tokens detectados y aislamiento de spam',
      spamWarningBanner:
        'Advertencia: Los tokens marcados contienen enlaces de phishing. No visites esas URLs ni firmes nada.',
      recentTxsHeading: 'Transacciones recientes observadas',
      colTxHash: 'Hash de transacción',
      colDirection: 'Dirección',
      colCounterparty: 'Contraparte',
      colAmount: 'Cantidad',
      colTime: 'Fecha',
      emptyTitle: 'Inspecciona cualquier dirección gratis y al instante',
      emptyBody:
        'Pega una dirección arriba para revisar estado EIP-7702, interacciones con bots de barrido y tokens falsos.',
      accountTypes: {
        eoa: 'Cartera estándar (EOA)',
        eip7702_delegated: 'EOA delegada EIP-7702',
        smart_contract: 'Contrato inteligente',
        utxo: 'Dirección Bitcoin UTXO',
        tron_account: 'Cuenta TRON',
        solana_account: 'Cuenta Solana',
      },
    },
    findings: {
      KNOWN_SWEEPER_ADDRESS: {
        title: 'Dirección marcada como bot sweeper',
        desc: 'Registrada en nuestra base de amenazas como recolector automático de fondos robados.',
      },
      INTERACTED_WITH_SWEEPER: {
        title: 'Interacción con un bot sweeper conocido',
        desc: 'Se enviaron fondos a una dirección atacante confirmada. Deja de usar esta cartera.',
      },
      EIP7702_DELEGATION_ACTIVE: {
        title: 'Delegación EIP-7702 activa detectada',
        desc: 'Esta cuenta posee bytecode 0xef0100 delegando control a un contrato externo.',
      },
      CONTRACT_DANGEROUS_SELECTORS: {
        title: 'Contrato con funciones sensibles de retiro',
        desc: 'El bytecode expone selectores administrativos de retiro o transferencia.',
      },
      SMART_CONTRACT_ACCOUNT: {
        title: 'La cuenta es un contrato inteligente',
        desc: 'Ejecuta código on-chain en lugar de ser una cartera simple.',
      },
      SPAM_PHISHING_TOKENS_DETECTED: {
        title: 'Tokens spam o phishing detectados',
        desc: 'Contiene tokens no solicitados con enlaces falsos de reclamo.',
      },
      POSSIBLE_SWEEPER_DRAIN_PATTERN: {
        title: 'Posible patrón de vaciado automático',
        desc: 'Pequeño depósito de gas seguido de vaciado total, típico de bots sweepers.',
      },
      TRON_MULTISIG_PERMISSION_RISK: {
        title: 'Riesgo de secuestro Multi-Sig en TRON',
        desc: 'Los permisos owner_permission incluyen claves ajenas o umbral mayor a 1.',
      },
      ECDSA_NONCE_REUSE_DETECTED: {
        title: 'Reutilización de nonce ECDSA (r)',
        desc: 'Valores r repetidos exponen matemáticamente la clave privada.',
      },
      UNUSED_ZERO_HISTORY: {
        title: 'Dirección sin historial on-chain',
        desc: 'Sin transacciones previas. Nota: el robo previo de la frase semilla fuera de la red no es visible hasta que ocurre.',
      },
      ACTIVE_CLEAN_EOA: {
        title: 'Cartera limpia sin señales de amenaza',
        desc: 'Sin delegación EIP-7702 ni interacciones conocidas con bots sweepers.',
      },
    },
    approvals: {
      title: 'Escáner de permisos de tokens (Approvals)',
      subtitle:
        'Comprueba qué contratos pueden gastar tus tokens (USDT, USDC, etc.) y revoca permisos ilimitados.',
      addressPlaceholder: 'Ingresa una dirección EVM (0x...) para revisar permisos',
      scanButton: 'Escanear permisos',
      scanningButton: 'Consultando contratos...',
      totalActive: 'Permisos activos',
      unlimitedCount: 'Ilimitados',
      flaggedCount: 'Riesgo alto',
      filterAll: 'Todos',
      filterHighRisk: 'Alto riesgo',
      filterUnlimited: 'Ilimitado',
      colNetwork: 'Red',
      colToken: 'Token',
      colSpender: 'Contrato autorizado',
      colAllowance: 'Límite',
      colRisk: 'Riesgo',
      colRevoke: 'Revocar',
      revokeLink: 'Revocar en explorador',
      emptyTitle: 'Audita tus permisos activos de gasto',
      emptyBody: 'Ingresa una dirección EVM para consultar asignaciones en vivo.',
      noApprovalsFound: 'No se encontraron permisos activos en los contratos principales.',
      explorerRevokeHeading: 'Verificadores oficiales en exploradores',
      explorerRevokeDesc: 'Consulta también el historial completo directamente en cada explorador:',
    },
    watchlist: {
      title: 'Lista de vigilancia y alertas en vivo',
      subtitle:
        'Monitorea direcciones cada 45 segundos para detectar caídas de saldo, incrementos de nonce o cambios EIP-7702.',
      addressPlaceholder: 'Dirección a vigilar (0x..., T..., bc1..., Solana)',
      labelPlaceholder: 'Etiqueta (ej. Bóveda principal)',
      addButton: 'Activar vigilancia',
      addingButton: 'Capturando estado...',
      checkNow: 'Comprobar ahora',
      remove: 'Eliminar',
      markAllRead: 'Marcar todo leído',
      alertsHeading: 'Alertas en tiempo real',
      watchedHeading: 'Direcciones vigiladas',
      emptyWatchedTitle: 'No hay direcciones vigiladas aún',
      emptyWatchedBody: 'Agrega una dirección arriba para recibir alertas automáticas.',
      emptyAlertsTitle: 'Sin alertas todavía',
      emptyAlertsBody: 'Los movimientos o cambios de código aparecerán aquí.',
      lastChecked: 'Última revisión',
      colAddress: 'Dirección',
      colLabel: 'Etiqueta',
      colNetworks: 'Redes',
      colRisk: 'Estado',
      colActions: 'Acciones',
      alertTitles: {
        ALERT_EIP7702_CHANGED: 'Crítico: Delegación EIP-7702 agregada o modificada',
        ALERT_CODE_CHANGED: 'El código del contrato de la cuenta cambió',
        ALERT_BALANCE_DROP_TX: 'Aviso: Nueva transacción con fuerte caída de saldo',
        ALERT_NONCE_INCREMENT: 'Nueva transacción saliente (Nonce incrementado)',
        ALERT_BALANCE_DROP: 'Disminución de saldo nativo',
        ALERT_BALANCE_INCREASE: 'Ingreso de fondos detectado',
      },
    },
    dappCheck: {
      title: 'Inspector de URL dApp antes de conectar',
      subtitle:
        'Analiza sitios Web3 desde el servidor para detectar suplantación de dominio, formularios de semilla y contratos integrados.',
      urlPlaceholder: 'Ingresa URL del sitio (ej. https://ejemplo.com)',
      checkButton: 'Verificar URL',
      checkingButton: 'Analizando sitio y contratos...',
      signalsHeading: 'Señales de seguridad y phishing',
      walletMethodsHeading: 'Métodos de cartera detectados',
      embeddedContractsHeading: 'Contratos extraídos del sitio',
      inspectContractBtn: 'Inspeccionar dirección',
      emptyTitle: 'Verifica un enlace antes de conectar tu cartera',
      emptyBody: 'Revisión segura sin exponer tu navegador ni claves privadas.',
      httpStatusLabel: 'Estado HTTP',
      pageTitleLabel: 'Título de página',
      noMethodsDetected: 'No se detectaron llamadas Web3 explícitas.',
      signalTitles: {
        FLAGGED_PHISHING_DOMAIN: 'Dominio de phishing confirmado',
        PUNYCODE_HOMOGLYPH: 'Dominio falso con Punycode',
        HIGH_RISK_TLD: 'Extensión de dominio riesgosa',
        BRAND_IMPERSONATION: 'Posible suplantación de marca',
        SEED_PHRASE_FORM_DETECTED: 'Crítico: Solicitud de frase semilla detectada',
        DANGEROUS_WALLET_METHODS: 'Métodos de firma de alto privilegio',
        WALLET_CONNECT_NO_SEED: 'Conexión estándar sin solicitud de semilla',
        CONTRACT_EMBEDDED: 'Contratos extraídos verificados en red',
        NO_TLS_HTTPS: 'Conexión HTTP sin cifrar',
      },
    },
    registry: {
      title: 'Registro de amenazas, historial y redes',
      subtitle:
        'Consulta bots sweepers y dominios confirmados, tus escaneos recientes y el estado RPC en vivo.',
      threatsHeading: 'Registro de amenazas verificadas',
      historyHeading: 'Escaneos recientes',
      networksHeading: 'Salud de las 9 redes principales',
      probeNetwork: 'Probar RPC',
      colIdentifier: 'Dirección / Dominio',
      colType: 'Tipo',
      colSeverity: 'Severidad',
      colEvidence: 'Evidencia',
      colVerdict: 'Veredicto',
      colChains: 'Redes',
      colDate: 'Fecha',
      colHeight: 'Bloque',
      colLatency: 'Latencia',
      emptyHistory: 'No hay escaneos registrados aún en esta sesión.',
      rescan: 'Re-escanear',
    },
  },

  tr: {
    brandName: 'VAULTIX',
    brandSlogan: 'Stay Ahead of Digital Threats.',
    brandSubline: 'Kripto ve Web Güvenlik İstihbaratı',
    nav: {
      inspector: 'Adres Denetçisi',
      approvals: 'Token İzinleri',
      watchlist: 'İzleme ve Uyarılar',
      dappCheck: 'dApp URL Kontrolü',
      registry: 'Tehditler ve Ağlar',
    },
    topbar: {
      newScan: 'Yeni Tarama',
      languageLabel: 'Dil',
      readOnlyNote: 'Salt okunur kontrol · Asla gizli kelime istemeyiz',
    },
    sidebar: {
      securityNoticeTitle: 'Kesin Güvenlik Kuralı',
      securityNoticeBody:
        '12/24 kelimelik kurtarma ifadenizi veya özel anahtarınızı asla hiçbir web sitesine girmeyin. Bu araç yalnızca herkese açık zincir verisini okur.',
      connectedChains: 'Bağlı Ağlar',
      liveMonitorActive: 'İzleme Monitörü Aktif',
    },
    verdicts: {
      clean: 'Düşük Risk / Temiz',
      caution: 'Dikkat Gerektirir',
      high_risk: 'Yüksek Risk / Ele Geçirilmiş',
    },
    severity: {
      high: 'Kritik',
      medium: 'Orta',
      info: 'Bilgi',
    },
    inspector: {
      title: 'Çoklu Ağ Adres Güvenlik Denetçisi',
      subtitle:
        'EIP-7702 yetkilerini, otomatik boşaltma botlarını (sweeper), sahte spam tokenları ve canlı bakiyeleri tespit etmek için adres girin.',
      addressPlaceholder: 'Cüzdan adresini yapıştırın (0x..., T..., bc1... veya Solana)',
      scanButton: 'Adresi İncele',
      scanningButton: 'Ağlar Taranıyor...',
      autoDetected: 'Algılanan Format',
      quickExamplesLabel: 'Hızlı formatlar:',
      pinToWatchlist: 'İzlemeye Al',
      checkApprovalsAction: 'Token İzinlerini Gör',
      summaryChainsScanned: 'Taranan Ağ',
      summaryFindings: 'Güvenlik Bulgusu',
      summarySpamTokens: 'Spam Token',
      summaryEip7702: 'EIP-7702 Yetkisi',
      yes: 'Evet (Risk)',
      no: 'Yok',
      findingsHeading: 'Adli ve Güvenlik Bulguları',
      chainsTableHeading: 'Canlı Çoklu Ağ Bakiyeleri ve Durumu',
      colNetwork: 'Ağ',
      colAccountType: 'Hesap Türü',
      colBalance: 'Yerel Bakiye',
      colTxCount: 'İşlem / Nonce',
      colTokens: 'Tokenlar',
      colStatus: 'Durum',
      colAction: 'Gezgin',
      viewExplorer: 'Gezginde Aç',
      tokensSectionHeading: 'Tespit Edilen Tokenlar ve Spam Koruması',
      spamWarningBanner:
        'Uyarı: İşaretli tokenlar oltalama bağlantıları içerir. Bu siteleri ziyaret etmeyin ve işlem imzalamayın.',
      recentTxsHeading: 'Son Gözlemlenen İşlemler',
      colTxHash: 'İşlem Hash',
      colDirection: 'Yön',
      colCounterparty: 'Karşı Taraf',
      colAmount: 'Tutar',
      colTime: 'Zaman',
      emptyTitle: 'Herhangi bir adresi anında ve ücretsiz inceleyin',
      emptyBody:
        'EIP-7702 kodu, sweeper bot etkileşimleri ve sahte airdrop tokenlarını kontrol etmek için adres yapıştırın.',
      accountTypes: {
        eoa: 'Standart Cüzdan (EOA)',
        eip7702_delegated: 'EIP-7702 Yetkili EOA',
        smart_contract: 'Akıllı Sözleşme',
        utxo: 'Bitcoin UTXO Adresi',
        tron_account: 'TRON Hesabı',
        solana_account: 'Solana Hesabı',
      },
    },
    findings: {
      KNOWN_SWEEPER_ADDRESS: {
        title: 'Bilinen Otomatik Çekim Botu (Sweeper)',
        desc: 'Bu adres tehdit kayıtlarında ele geçirilmiş cüzdanlardan fon toplayan aktif bot olarak kayıtlıdır.',
      },
      INTERACTED_WITH_SWEEPER: {
        title: 'Şüpheli Sweeper Adresi ile Etkileşim',
        desc: 'Bilinen bir saldırgan adresine transfer tespit edildi. Bu adresi kullanmayı hemen bırakın.',
      },
      EIP7702_DELEGATION_ACTIVE: {
        title: 'Aktif EIP-7702 Yetkilendirmesi Algılandı',
        desc: 'Hesap üzerinde harici sözleşmeye yetki veren 0xef0100 kodu bulunuyor.',
      },
      CONTRACT_DANGEROUS_SELECTORS: {
        title: 'Hassas Çekim Fonksiyonları İçeren Sözleşme',
        desc: 'Bytecode içinde yönetici çekim veya transfer fonksiyonları tespit edildi.',
      },
      SMART_CONTRACT_ACCOUNT: {
        title: 'Hesap Bir Akıllı Sözleşmedir',
        desc: 'Standart özel anahtar cüzdanı yerine zincir üzerinde kod çalıştırır.',
      },
      SPAM_PHISHING_TOKENS_DETECTED: {
        title: 'Oltalama / Spam Tokenlar Tespit Edildi',
        desc: 'Sahte ödül veya web bağlantısı içeren istenmeyen tokenlar mevcut.',
      },
      POSSIBLE_SWEEPER_DRAIN_PATTERN: {
        title: 'Olası Otomatik Boşaltma Deseni',
        desc: 'Küçük gas girişi ardından tüm bakiyenin çıkışı sweeper botlarına işaret eder.',
      },
      TRON_MULTISIG_PERMISSION_RISK: {
        title: 'TRON Çoklu İmza (Multi-Sig) Ele Geçirme Riski',
        desc: 'owner_permission yetkileri yabancı adreslere devredilmiş olabilir.',
      },
      ECDSA_NONCE_REUSE_DETECTED: {
        title: 'ECDSA Nonce (r) Tekrarı',
        desc: 'Tekrarlanan r değeri özel anahtarın matematiksel olarak çözülmesine yol açar.',
      },
      UNUSED_ZERO_HISTORY: {
        title: 'İşlem Geçmişi Olmayan Boş Adres',
        desc: 'Zincir üzerinde hareket yok. Not: Çevrimdışı sızdırılan kelimeler işlem olmadan görünmez.',
      },
      ACTIVE_CLEAN_EOA: {
        title: 'Zincir İçi Tehdit Sinyali Olmayan Temiz Cüzdan',
        desc: 'İncelenen geçmişte EIP-7702 veya bilinen sweeper etkileşimi bulunmadı.',
      },
    },
    approvals: {
      title: 'Akıllı Sözleşme Token İzinleri Tarayıcısı',
      subtitle:
        'Hangi sözleşmelerin tokenlarınızı harcama yetkisine sahip olduğunu görün ve sınırsız izinleri iptal edin.',
      addressPlaceholder: 'Canlı izinleri kontrol etmek için EVM adresi (0x...) girin',
      scanButton: 'İzinleri Tara',
      scanningButton: 'Sözleşmeler Sorgulanıyor...',
      totalActive: 'Aktif İzin',
      unlimitedCount: 'Sınırsız İzin',
      flaggedCount: 'Yüksek Riskli',
      filterAll: 'Tümü',
      filterHighRisk: 'Yüksek Risk',
      filterUnlimited: 'Sınırsız',
      colNetwork: 'Ağ',
      colToken: 'Token',
      colSpender: 'Yetkili Sözleşme',
      colAllowance: 'Limit',
      colRisk: 'Risk',
      colRevoke: 'İptal Et',
      revokeLink: 'Gezginde İptal Et',
      emptyTitle: 'Aktif harcama izinlerinizi denetleyin',
      emptyBody: 'Canlı sözleşme limitlerini sorgulamak için bir EVM adresi girin.',
      noApprovalsFound: 'Ana tokenlar ve son kayıtlarda aktif harcama izni bulunamadı.',
      explorerRevokeHeading: 'Resmi Blok Gezgini İzin Kontrol Araçları',
      explorerRevokeDesc: 'Tüm geçmiş izinler için her ağın resmi aracını kullanabilirsiniz:',
    },
    watchlist: {
      title: 'Adres İzleme ve Anlık Uyarılar',
      subtitle:
        'Bakiye düşüşü, nonce artışı veya EIP-7702 değişiklikleri için adresleri her 45 saniyede bir otomatik izleyin.',
      addressPlaceholder: 'İzlenecek adres (0x..., T..., bc1..., Solana)',
      labelPlaceholder: 'Etiket (ör. Ana Cüzdan)',
      addButton: 'İzlemeyi Başlat',
      addingButton: 'Durum Kaydediliyor...',
      checkNow: 'Şimdi Kontrol Et',
      remove: 'Kaldır',
      markAllRead: 'Tümünü Okundu Say',
      alertsHeading: 'Canlı Güvenlik Uyarıları',
      watchedHeading: 'İzlenen Adresler',
      emptyWatchedTitle: 'Henüz izlenen adres yok',
      emptyWatchedBody: 'Anlık hareket uyarıları almak için yukarıdan adres ekleyin.',
      emptyAlertsTitle: 'Henüz uyarı tetiklenmedi',
      emptyAlertsBody: 'Bakiye veya kod değişiklikleri burada görünecektir.',
      lastChecked: 'Son kontrol',
      colAddress: 'Adres',
      colLabel: 'Etiket',
      colNetworks: 'Ağlar',
      colRisk: 'Durum',
      colActions: 'İşlemler',
      alertTitles: {
        ALERT_EIP7702_CHANGED: 'Kritik: EIP-7702 yetkisi eklendi veya değişti',
        ALERT_CODE_CHANGED: 'Hesap akıllı sözleşme kodu değişti',
        ALERT_BALANCE_DROP_TX: 'Uyarı: Keskin bakiye düşüşü ile yeni işlem',
        ALERT_NONCE_INCREMENT: 'Yeni giden işlem algılandı (Nonce arttı)',
        ALERT_BALANCE_DROP: 'Yerel bakiye azaldı',
        ALERT_BALANCE_INCREASE: 'Yeni bakiye girişi algılandı',
      },
    },
    dappCheck: {
      title: 'Cüzdan Bağlamadan Önce dApp URL Denetçisi',
      subtitle:
        'Alan adı taklidi, kurtarma kelimesi formları, riskli cüzdan çağrıları ve gömülü sözleşmeler için bağlantıları sunucu üzerinden güvenle tarayın.',
      urlPlaceholder: 'Site veya dApp bağlantısını girin (ör. https://ornek.com)',
      checkButton: 'Bağlantıyı İncele',
      checkingButton: 'Site ve Sözleşmeler İnceleniyor...',
      signalsHeading: 'Güvenlik ve Oltalama Sinyalleri',
      walletMethodsHeading: 'Tespit Edilen Cüzdan Çağrıları',
      embeddedContractsHeading: 'Site Kodundan Çıkarılan Adresler',
      inspectContractBtn: 'Adresi İncele',
      emptyTitle: 'Cüzdan bağlamadan önce bağlantıyı doğrulayın',
      emptyBody: 'Tarayıcınızı riske atmadan sunucu tarafında güvenli analiz yapılır.',
      httpStatusLabel: 'HTTP Durumu',
      pageTitleLabel: 'Sayfa Başlığı',
      noMethodsDetected: 'İlk betiklerde açık Web3 çağrısı görülmedi.',
      signalTitles: {
        FLAGGED_PHISHING_DOMAIN: 'Kayıtlı Oltalama Alan Adı',
        PUNYCODE_HOMOGLYPH: 'Punycode Taklit Alan Adı',
        HIGH_RISK_TLD: 'Yüksek Riskli Alan Uzantısı',
        BRAND_IMPERSONATION: 'Olası Marka Taklidi',
        SEED_PHRASE_FORM_DETECTED: 'Kritik: Kurtarma İfadesi Girişi Algılandı',
        DANGEROUS_WALLET_METHODS: 'Yüksek Yetkili İmza Çağrıları',
        WALLET_CONNECT_NO_SEED: 'Gizli Kelime İstemeyen Standart Bağlantı',
        CONTRACT_EMBEDDED: 'Gömülü Sözleşmeler Zincirde Doğrulandı',
        NO_TLS_HTTPS: 'Şifresiz HTTP Bağlantısı',
      },
    },
    registry: {
      title: 'Tehdit Kayıtları, Tarama Geçmişi ve Ağ Durumu',
      subtitle:
        'Doğrulanmış sweeper adreslerini, oltalama alan adlarını, son taramalarınızı ve canlı RPC sağlığını inceleyin.',
      threatsHeading: 'Doğrulanmış Tehdit Veritabanı',
      historyHeading: 'Son Taramalar',
      networksHeading: '9 Ana Ağ RPC Durumu',
      probeNetwork: 'RPC Test Et',
      colIdentifier: 'Adres / Alan Adı',
      colType: 'Tür',
      colSeverity: 'Önem',
      colEvidence: 'Kanıt Özeti',
      colVerdict: 'Sonuç',
      colChains: 'Ağlar',
      colDate: 'Tarih',
      colHeight: 'Blok',
      colLatency: 'Gecikme',
      emptyHistory: 'Bu oturumda henüz tarama kaydedilmedi.',
      rescan: 'Yeniden Tara',
    },
  },

  de: {
    brandName: 'VAULTIX',
    brandSlogan: 'Stay Ahead of Digital Threats.',
    brandSubline: 'Krypto- & Web-Sicherheitsanalyse',
    nav: {
      inspector: 'Adressprüfer',
      approvals: 'Token-Freigaben',
      watchlist: 'Watchlist & Alarme',
      dappCheck: 'dApp-URL-Prüfung',
      registry: 'Bedrohungen & Netze',
    },
    topbar: {
      newScan: 'Neuer Scan',
      languageLabel: 'Sprache',
      readOnlyNote: 'Nur-Lese-Prüfung · Niemals Seed-Phrasen eingeben',
    },
    sidebar: {
      securityNoticeTitle: 'Strikte Sicherheitsregel',
      securityNoticeBody:
        'Geben Sie niemals Ihre 12/24 Wörter oder Ihren Private Key auf einer Website ein. Dieses Tool liest ausschließlich öffentliche Blockchain-Daten.',
      connectedChains: 'Verbundene Netze',
      liveMonitorActive: 'Watchlist-Monitor aktiv',
    },
    verdicts: {
      clean: 'Geringes Risiko',
      caution: 'Vorsicht geboten',
      high_risk: 'Hohes Risiko / Kompromittiert',
    },
    severity: {
      high: 'Kritisch',
      medium: 'Mittel',
      info: 'Info',
    },
    inspector: {
      title: 'Multi-Chain-Adresssicherheitsprüfer',
      subtitle:
        'Prüfen Sie EVM-, TRON-, Bitcoin- oder Solana-Adressen auf EIP-7702-Delegationen, Sweeper-Bots, Spam-Token und Live-Guthaben.',
      addressPlaceholder: 'Adresse einfügen (0x..., T..., bc1... oder Solana)',
      scanButton: 'Adresse prüfen',
      scanningButton: 'Scanne Netzwerke...',
      autoDetected: 'Erkanntes Format',
      quickExamplesLabel: 'Schnellformate:',
      pinToWatchlist: 'Zur Watchlist',
      checkApprovalsAction: 'Freigaben prüfen',
      summaryChainsScanned: 'Geprüfte Netze',
      summaryFindings: 'Sicherheitsbefunde',
      summarySpamTokens: 'Spam-Token',
      summaryEip7702: 'EIP-7702 Delegation',
      yes: 'Ja (Risiko)',
      no: 'Keine',
      findingsHeading: 'Forensische & Sicherheitsbefunde',
      chainsTableHeading: 'Live-Status und Guthaben pro Netzwerk',
      colNetwork: 'Netzwerk',
      colAccountType: 'Kontotyp',
      colBalance: 'Natives Guthaben',
      colTxCount: 'Tx / Nonce',
      colTokens: 'Token',
      colStatus: 'Status',
      colAction: 'Explorer',
      viewExplorer: 'Explorer öffnen',
      tokensSectionHeading: 'Gefundene Token & Spam-Erkennung',
      spamWarningBanner:
        'Warnung: Markierte Token enthalten Phishing-Links. Besuchen Sie diese URLs nicht und signieren Sie nichts.',
      recentTxsHeading: 'Letzte beobachtete Transaktionen',
      colTxHash: 'Tx-Hash',
      colDirection: 'Richtung',
      colCounterparty: 'Gegenpartei',
      colAmount: 'Betrag',
      colTime: 'Zeit',
      emptyTitle: 'Prüfen Sie jede Krypto-Adresse sofort und kostenlos',
      emptyBody:
        'Fügen Sie oben eine Adresse ein, um EIP-7702-Code, Sweeper-Bot-Kontakte und Phishing-Token zu erkennen.',
      accountTypes: {
        eoa: 'Standard-Wallet (EOA)',
        eip7702_delegated: 'EIP-7702 delegiertes EOA',
        smart_contract: 'Smart Contract',
        utxo: 'Bitcoin-UTXO-Adresse',
        tron_account: 'TRON-Konto',
        solana_account: 'Solana-Konto',
      },
    },
    findings: {
      KNOWN_SWEEPER_ADDRESS: {
        title: 'Als bekannter Sweeper-Bot markiert',
        desc: 'Diese Adresse ist als automatisierter Abgreifer kompromittierter Wallets registriert.',
      },
      INTERACTED_WITH_SWEEPER: {
        title: 'Interaktion mit bekanntem Sweeper-Bot',
        desc: 'Transaktionen führten zu einem registrierten Angreifer. Private Key als kompromittiert betrachten.',
      },
      EIP7702_DELEGATION_ACTIVE: {
        title: 'Aktive EIP-7702-Delegation erkannt',
        desc: 'Das Konto enthält 0xef0100-Bytecode und delegiert Ausführung an einen externen Vertrag.',
      },
      CONTRACT_DANGEROUS_SELECTORS: {
        title: 'Vertrag enthält kritische Abhebefunktionen',
        desc: 'Der Bytecode enthält administrative Transfer- oder Sweep-Selektoren.',
      },
      SMART_CONTRACT_ACCOUNT: {
        title: 'Konto ist ein Smart Contract',
        desc: 'Diese Adresse führt On-Chain-Code statt einer reinen Key-Wallet aus.',
      },
      SPAM_PHISHING_TOKENS_DETECTED: {
        title: 'Phishing- / Spam-Token erkannt',
        desc: 'Unerwünschte Token mit gefälschten Claim-URLs im Bestand.',
      },
      POSSIBLE_SWEEPER_DRAIN_PATTERN: {
        title: 'Mögliches automatisches Drain-Muster',
        desc: 'Kleine Gas-Einzahlung gefolgt von kompletter Leerung deutet auf Sweeper-Bots hin.',
      },
      TRON_MULTISIG_PERMISSION_RISK: {
        title: 'TRON Multi-Sig-Berechtigungsrisiko',
        desc: 'Die owner_permission-Schlüssel enthalten fremde Adressen oder Schwellwert > 1.',
      },
      ECDSA_NONCE_REUSE_DETECTED: {
        title: 'ECDSA-Nonce-(r)-Wiederverwendung',
        desc: 'Doppelte r-Werte gefährden den privaten Schlüssel mathematisch.',
      },
      UNUSED_ZERO_HISTORY: {
        title: 'Unbenutzte Adresse ohne On-Chain-Verlauf',
        desc: 'Keine Transaktionen vorhanden. Hinweis: Offline-Seed-Leaks sind vor dem Diebstahl nicht sichtbar.',
      },
      ACTIVE_CLEAN_EOA: {
        title: 'Saubere Wallet ohne On-Chain-Warnsignale',
        desc: 'Keine EIP-7702-Delegation oder bekannten Sweeper-Kontakte gefunden.',
      },
    },
    approvals: {
      title: 'Smart-Contract Token-Freigaben prüfen',
      subtitle:
        'Prüfen Sie live, welche Verträge Ihre Token ausgeben dürfen, und widerrufen Sie unbegrenzte Freigaben.',
      addressPlaceholder: 'EVM-Adresse (0x...) für Live-Freigaben eingeben',
      scanButton: 'Freigaben scannen',
      scanningButton: 'Verträge abfragen...',
      totalActive: 'Aktive Freigaben',
      unlimitedCount: 'Unbegrenzt',
      flaggedCount: 'Hohes Risiko',
      filterAll: 'Alle',
      filterHighRisk: 'Hohes Risiko',
      filterUnlimited: 'Unbegrenzt',
      colNetwork: 'Netzwerk',
      colToken: 'Token',
      colSpender: 'Berechtigter Vertrag',
      colAllowance: 'Limit',
      colRisk: 'Risiko',
      colRevoke: 'Widerrufen',
      revokeLink: 'Im Explorer widerrufen',
      emptyTitle: 'Aktive Token-Ausgaberechte prüfen',
      emptyBody: 'Geben Sie eine EVM-Adresse ein, um Live-Allowances abzufragen.',
      noApprovalsFound: 'Keine aktiven Freigaben bei Standard-Token gefunden.',
      explorerRevokeHeading: 'Offizielle Explorer-Widerrufswerkzeuge',
      explorerRevokeDesc: 'Für vollständige historische Logs nutzen Sie den offiziellen Checker:',
    },
    watchlist: {
      title: 'Adress-Watchlist & Echtzeit-Alarme',
      subtitle:
        'Überwachen Sie Adressen alle 45 Sekunden auf Guthabenverluste, Nonce-Anstiege oder EIP-7702-Änderungen.',
      addressPlaceholder: 'Zu überwachende Adresse (0x..., T..., bc1..., Solana)',
      labelPlaceholder: 'Bezeichnung (z. B. Haupt-Vault)',
      addButton: 'Überwachung starten',
      addingButton: 'Snapshot wird erstellt...',
      checkNow: 'Jetzt prüfen',
      remove: 'Entfernen',
      markAllRead: 'Alle gelesen',
      alertsHeading: 'Live-Sicherheitsalarme',
      watchedHeading: 'Überwachte Adressen',
      emptyWatchedTitle: 'Noch keine überwachten Adressen',
      emptyWatchedBody: 'Fügen Sie oben eine Adresse hinzu, um Alarme zu erhalten.',
      emptyAlertsTitle: 'Noch keine Alarme',
      emptyAlertsBody: 'Bewegungen oder Codeänderungen erscheinen hier.',
      lastChecked: 'Zuletzt geprüft',
      colAddress: 'Adresse',
      colLabel: 'Bezeichnung',
      colNetworks: 'Netze',
      colRisk: 'Status',
      colActions: 'Aktionen',
      alertTitles: {
        ALERT_EIP7702_CHANGED: 'Kritisch: EIP-7702-Delegation hinzugefügt oder geändert',
        ALERT_CODE_CHANGED: 'Kontocode auf der Blockchain geändert',
        ALERT_BALANCE_DROP_TX: 'Warnung: Ausgehende Transaktion mit starkem Guthabenabfall',
        ALERT_NONCE_INCREMENT: 'Neue ausgehende Transaktion (Nonce erhöht)',
        ALERT_BALANCE_DROP: 'Natives Guthaben gesunken',
        ALERT_BALANCE_INCREASE: 'Zahlungseingang erkannt',
      },
    },
    dappCheck: {
      title: 'dApp-URL-Prüfer vor Wallet-Verbindung',
      subtitle:
        'Prüfen Sie Web3-Websites serverseitig auf Domain-Spoofing, Seed-Phrase-Formulare und eingebettete Verträge.',
      urlPlaceholder: 'Website- oder dApp-URL eingeben (z. B. https://beispiel.de)',
      checkButton: 'URL prüfen',
      checkingButton: 'Analysiere Website & Verträge...',
      signalsHeading: 'Sicherheits- & Phishing-Signale',
      walletMethodsHeading: 'Erkannte Wallet-Aufrufe',
      embeddedContractsHeading: 'Extrahierte On-Chain-Adressen',
      inspectContractBtn: 'Adresse prüfen',
      emptyTitle: 'URL prüfen, bevor Sie die Wallet verbinden',
      emptyBody: 'Sichere Serverprüfung ohne Risiko für Ihren Browser oder Schlüssel.',
      httpStatusLabel: 'HTTP-Status',
      pageTitleLabel: 'Seitentitel',
      noMethodsDetected: 'Keine expliziten Web3-Methoden gefunden.',
      signalTitles: {
        FLAGGED_PHISHING_DOMAIN: 'Bekannte Phishing-Domain',
        PUNYCODE_HOMOGLYPH: 'Punycode-Spoofing-Domain',
        HIGH_RISK_TLD: 'Riskante Top-Level-Domain',
        BRAND_IMPERSONATION: 'Möglicher Markenmissbrauch',
        SEED_PHRASE_FORM_DETECTED: 'Kritisch: Seed-Phrase-Eingabe erkannt',
        DANGEROUS_WALLET_METHODS: 'Signaturmethoden mit hohen Rechten',
        WALLET_CONNECT_NO_SEED: 'Standard-Verbindung ohne Seed-Abfrage',
        CONTRACT_EMBEDDED: 'Eingebettete Verträge On-Chain geprüft',
        NO_TLS_HTTPS: 'Unverschlüsselte HTTP-Verbindung',
      },
    },
    registry: {
      title: 'Bedrohungsregister, Verlauf & Netzwerkstatus',
      subtitle:
        'Verifizierte Sweeper und Phishing-Domains, aktuelle Scans und RPC-Verfügbarkeit.',
      threatsHeading: 'Verifiziertes Bedrohungsregister',
      historyHeading: 'Letzte Adress-Scans',
      networksHeading: 'Status der 9 Kernnetzwerke',
      probeNetwork: 'RPC testen',
      colIdentifier: 'Adresse / Domain',
      colType: 'Typ',
      colSeverity: 'Schweregrad',
      colEvidence: 'Belege',
      colVerdict: 'Urteil',
      colChains: 'Netze',
      colDate: 'Datum',
      colHeight: 'Blockhöhe',
      colLatency: 'Latenz',
      emptyHistory: 'In dieser Sitzung noch keine Scans.',
      rescan: 'Erneut scannen',
    },
  },

  ru: {
    brandName: 'VAULTIX',
    brandSlogan: 'Stay Ahead of Digital Threats.',
    brandSubline: 'Кибербезопасность криптовалют и веб-приложений',
    nav: {
      inspector: 'Проверка адреса',
      approvals: 'Разрешения токенов',
      watchlist: 'Мониторинг и алерты',
      dappCheck: 'Проверка dApp URL',
      registry: 'Угрозы и сети',
    },
    topbar: {
      newScan: 'Новая проверка',
      languageLabel: 'Язык',
      readOnlyNote: 'Только чтение · Сид-фразы не запрашиваются',
    },
    sidebar: {
      securityNoticeTitle: 'Строгое правило безопасности',
      securityNoticeBody:
        'Никогда не вводите сид-фразу из 12/24 слов или приватный ключ на сайтах. Сервис читает только публичные данные блокчейна.',
      connectedChains: 'Подключено сетей',
      liveMonitorActive: 'Мониторинг активен',
    },
    verdicts: {
      clean: 'Низкий риск / Чисто',
      caution: 'Требует внимания',
      high_risk: 'Высокий риск / Скомпрометирован',
    },
    severity: {
      high: 'Критично',
      medium: 'Средний',
      info: 'Инфо',
    },
    inspector: {
      title: 'Мультичейн-инспектор безопасности адресов',
      subtitle:
        'Проверьте любой адрес EVM, TRON, Bitcoin или Solana на делегирование EIP-7702, ботов-свиперов, спам-токены и реальные балансы.',
      addressPlaceholder: 'Вставьте адрес кошелька (0x..., T..., bc1... или Solana)',
      scanButton: 'Проверить адрес',
      scanningButton: 'Сканирование сетей...',
      autoDetected: 'Определён формат',
      quickExamplesLabel: 'Примеры форматов:',
      pinToWatchlist: 'В мониторинг',
      checkApprovalsAction: 'Проверить разрешения',
      summaryChainsScanned: 'Проверено сетей',
      summaryFindings: 'Найдено фактов',
      summarySpamTokens: 'Спам-токены',
      summaryEip7702: 'Делегация EIP-7702',
      yes: 'Да (Риск)',
      no: 'Нет',
      findingsHeading: 'Результаты криминалистического анализа',
      chainsTableHeading: 'Балансы и статус по сетям',
      colNetwork: 'Сеть',
      colAccountType: 'Тип аккаунта',
      colBalance: 'Баланс',
      colTxCount: 'Транзакции / Nonce',
      colTokens: 'Токены',
      colStatus: 'Статус',
      colAction: 'Обозреватель',
      viewExplorer: 'Открыть обозреватель',
      tokensSectionHeading: 'Обнаруженные токены и фильтр спама',
      spamWarningBanner:
        'Внимание: отмеченные токены содержат фишинговые ссылки. Не переходите по ним и не подписывайте транзакции.',
      recentTxsHeading: 'Последние транзакции',
      colTxHash: 'Хэш транзакции',
      colDirection: 'Направление',
      colCounterparty: 'Контрагент',
      colAmount: 'Сумма',
      colTime: 'Время',
      emptyTitle: 'Бесплатная и мгновенная проверка любого адреса',
      emptyBody:
        'Вставьте адрес выше, чтобы проверить статус EIP-7702, взаимодействия с ботами-свиперами и фишинговые токены.',
      accountTypes: {
        eoa: 'Обычный кошелёк (EOA)',
        eip7702_delegated: 'EIP-7702 делегированный EOA',
        smart_contract: 'Смарт-контракт',
        utxo: 'Bitcoin UTXO адрес',
        tron_account: 'Аккаунт TRON',
        solana_account: 'Аккаунт Solana',
      },
    },
    findings: {
      KNOWN_SWEEPER_ADDRESS: {
        title: 'Адрес отмечен как автоматический свипер-бот',
        desc: 'Зафиксирован в базе угроз как сборщик средств со скомпрометированных кошельков.',
      },
      INTERACTED_WITH_SWEEPER: {
        title: 'Взаимодействие с известным свипер-ботом',
        desc: 'Зафиксирована отправка средств на адрес злоумышленника. Немедленно прекратите использование кошелька.',
      },
      EIP7702_DELEGATION_ACTIVE: {
        title: 'Обнаружена активная делегация EIP-7702',
        desc: 'Аккаунт содержит байткод 0xef0100, передающий управление внешнему контракту.',
      },
      CONTRACT_DANGEROUS_SELECTORS: {
        title: 'Контракт содержит чувствительные функции вывода',
        desc: 'Байткод содержит административные селекторы перевода средств.',
      },
      SMART_CONTRACT_ACCOUNT: {
        title: 'Аккаунт является смарт-контрактом',
        desc: 'На адресе размещён код контракта вместо обычного кошелька.',
      },
      SPAM_PHISHING_TOKENS_DETECTED: {
        title: 'Обнаружены фишинговые спам-токены',
        desc: 'На адресе есть рекламные токены со ссылками на фишинг-сайты.',
      },
      POSSIBLE_SWEEPER_DRAIN_PATTERN: {
        title: 'Возможный шаблон автоматического вывода',
        desc: 'Небольшое пополнение на газ с последующим полным выводом средств.',
      },
      TRON_MULTISIG_PERMISSION_RISK: {
        title: 'Риск подмены прав Multi-Sig в TRON',
        desc: 'В owner_permission присутствуют сторонние ключи или порог > 1.',
      },
      ECDSA_NONCE_REUSE_DETECTED: {
        title: 'Повторное использование nonce ECDSA (r)',
        desc: 'Совпадение r-значений раскрывает приватный ключ математически.',
      },
      UNUSED_ZERO_HISTORY: {
        title: 'Новый адрес без истории в блокчейне',
        desc: 'Транзакций нет. Примечание: утечка сид-фразы вне сети не видна до момента кражи.',
      },
      ACTIVE_CLEAN_EOA: {
        title: 'Чистый кошелёк без угроз в блокчейне',
        desc: 'Делегация EIP-7702 и известные свиперы в истории не найдены.',
      },
    },
    approvals: {
      title: 'Сканер разрешений контрактов (Token Approvals)',
      subtitle:
        'Проверьте, какие контракты могут тратить ваши токены, и отзовите безлимитные разрешения.',
      addressPlaceholder: 'Введите EVM-адрес (0x...) для проверки разрешений',
      scanButton: 'Проверить разрешения',
      scanningButton: 'Запрос контрактов...',
      totalActive: 'Активные разрешения',
      unlimitedCount: 'Безлимитные',
      flaggedCount: 'Высокий риск',
      filterAll: 'Все',
      filterHighRisk: 'Высокий риск',
      filterUnlimited: 'Безлимит',
      colNetwork: 'Сеть',
      colToken: 'Токен',
      colSpender: 'Контракт',
      colAllowance: 'Лимит',
      colRisk: 'Риск',
      colRevoke: 'Отозвать',
      revokeLink: 'Отозвать в обозревателе',
      emptyTitle: 'Проверьте активные права доступа к вашим токенам',
      emptyBody: 'Введите EVM-адрес для прямой проверки разрешений в контрактах.',
      noApprovalsFound: 'Активных разрешений по основным токенам не обнаружено.',
      explorerRevokeHeading: 'Официальные инструменты отзыва в обозревателях',
      explorerRevokeDesc: 'Для полной истории всех контрактов откройте проверку в обозревателе:',
    },
    watchlist: {
      title: 'Мониторинг адресов и уведомления',
      subtitle:
        'Автоматическая проверка каждые 45 секунд на падение баланса, рост nonce или смену EIP-7702.',
      addressPlaceholder: 'Адрес для мониторинга (0x..., T..., bc1..., Solana)',
      labelPlaceholder: 'Метка (например, Основной кошелёк)',
      addButton: 'Добавить в мониторинг',
      addingButton: 'Создание снимка...',
      checkNow: 'Проверить сейчас',
      remove: 'Удалить',
      markAllRead: 'Прочитать все',
      alertsHeading: 'Уведомления безопасности',
      watchedHeading: 'Отслеживаемые адреса',
      emptyWatchedTitle: 'Нет отслеживаемых адресов',
      emptyWatchedBody: 'Добавьте адрес выше, чтобы получать уведомления в реальном времени.',
      emptyAlertsTitle: 'Пока нет уведомлений',
      emptyAlertsBody: 'Изменения баланса или кода появятся здесь автоматически.',
      lastChecked: 'Проверено',
      colAddress: 'Адрес',
      colLabel: 'Метка',
      colNetworks: 'Сети',
      colRisk: 'Статус',
      colActions: 'Действия',
      alertTitles: {
        ALERT_EIP7702_CHANGED: 'Критично: Добавлена или изменена делегация EIP-7702',
        ALERT_CODE_CHANGED: 'Код аккаунта изменился в блокчейне',
        ALERT_BALANCE_DROP_TX: 'Внимание: Новая транзакция с резким падением баланса',
        ALERT_NONCE_INCREMENT: 'Новая исходящая транзакция (рост Nonce)',
        ALERT_BALANCE_DROP: 'Баланс адреса снизился',
        ALERT_BALANCE_INCREASE: 'Обнаружено поступление средств',
      },
    },
    dappCheck: {
      title: 'Проверка сайта dApp до подключения кошелька',
      subtitle:
        'Безопасная серверная проверка домена на подделку, формы ввода сид-фраз, опасные вызовы подписи и встроенные контракты.',
      urlPlaceholder: 'Введите URL сайта или dApp (например, https://example.com)',
      checkButton: 'Проверить URL',
      checkingButton: 'Анализ сайта и контрактов...',
      signalsHeading: 'Сигналы безопасности и фишинга',
      walletMethodsHeading: 'Обнаруженные вызовы кошелька',
      embeddedContractsHeading: 'Найденные адреса контрактов',
      inspectContractBtn: 'Проверить адрес',
      emptyTitle: 'Проверьте ссылку до нажатия Connect Wallet',
      emptyBody: 'Сервер проверяет сайт и контракты без риска для вашего кошелька.',
      httpStatusLabel: 'HTTP статус',
      pageTitleLabel: 'Заголовок',
      noMethodsDetected: 'Явных вызовов Web3 в начальных скриптах не найдено.',
      signalTitles: {
        FLAGGED_PHISHING_DOMAIN: 'Известный фишинговый домен',
        PUNYCODE_HOMOGLYPH: 'Подмена домена через Punycode',
        HIGH_RISK_TLD: 'Рискованная доменная зона',
        BRAND_IMPERSONATION: 'Возможная подделка бренда',
        SEED_PHRASE_FORM_DETECTED: 'Критично: Обнаружен запрос сид-фразы',
        DANGEROUS_WALLET_METHODS: 'Высокорисковые методы подписи',
        WALLET_CONNECT_NO_SEED: 'Стандартное подключение без запроса сид-фразы',
        CONTRACT_EMBEDDED: 'Встроенные контракты проверены в сети',
        NO_TLS_HTTPS: 'Незашифрованное соединение HTTP',
      },
    },
    registry: {
      title: 'База угроз, история проверок и статус сетей',
      subtitle:
        'Подтверждённые адреса свиперов, фишинг-домены, история ваших проверок и состояние RPC-узлов.',
      threatsHeading: 'База подтверждённых угроз',
      historyHeading: 'Последние проверки',
      networksHeading: 'Состояние 9 основных сетей',
      probeNetwork: 'Проверить RPC',
      colIdentifier: 'Адрес / Домен',
      colType: 'Тип',
      colSeverity: 'Уровень',
      colEvidence: 'Доказательства',
      colVerdict: 'Вердикт',
      colChains: 'Сети',
      colDate: 'Дата',
      colHeight: 'Высота блока',
      colLatency: 'Задержка',
      emptyHistory: 'В этой сессии проверок ещё не было.',
      rescan: 'Повторить',
    },
  },

  zh: {
    brandName: 'VAULTIX',
    brandSlogan: 'Stay Ahead of Digital Threats.',
    brandSubline: '加密钱包与 Web 安全威胁情报平台',
    nav: {
      inspector: '地址安全检测',
      approvals: '合约授权检查',
      watchlist: '监控与实时告警',
      dappCheck: 'dApp 网址检测',
      registry: '威胁库与网络',
    },
    topbar: {
      newScan: '新建检测',
      languageLabel: '语言',
      readOnlyNote: '只读链上检测 · 绝不索取助记词或私钥',
    },
    sidebar: {
      securityNoticeTitle: '严格安全原则',
      securityNoticeBody:
        '切勿在任何网站输入 12/24 位助记词或私钥。本工具仅读取公开的区块链状态数据。',
      connectedChains: '已连接网络',
      liveMonitorActive: '实时监控运行中',
    },
    verdicts: {
      clean: '低风险 / 正常',
      caution: '需谨慎注意',
      high_risk: '高风险 / 疑似被盗',
    },
    severity: {
      high: '严重',
      medium: '中等',
      info: '提示',
    },
    inspector: {
      title: '多链地址安全与取证检测',
      subtitle:
        '输入任意 EVM、TRON、Bitcoin 或 Solana 地址，实时检测 EIP-7702 委托、自动盗币机器人、钓鱼垃圾代币与链上余额。',
      addressPlaceholder: '粘贴钱包或合约地址 (0x...、T...、bc1... 或 Solana)',
      scanButton: '立即检测地址',
      scanningButton: '正在扫描多链...',
      autoDetected: '识别格式',
      quickExamplesLabel: '支持格式：',
      pinToWatchlist: '加入监控',
      checkApprovalsAction: '检查代币授权',
      summaryChainsScanned: '已扫描网络',
      summaryFindings: '安全发现',
      summarySpamTokens: '垃圾钓鱼代币',
      summaryEip7702: 'EIP-7702 委托',
      yes: '存在 (高危)',
      no: '无',
      findingsHeading: '安全取证分析结果',
      chainsTableHeading: '多链实时余额与账户状态',
      colNetwork: '网络',
      colAccountType: '账户类型',
      colBalance: '主链余额',
      colTxCount: '交易 / Nonce',
      colTokens: '发现代币',
      colStatus: '状态',
      colAction: '浏览器',
      viewExplorer: '查看区块浏览器',
      tokensSectionHeading: '已发现代币与钓鱼币隔离',
      spamWarningBanner:
        '警告：标红代币名称中包含钓鱼网址或领奖诱饵，切勿访问或签署任何授权交易。',
      recentTxsHeading: '近期链上交易',
      colTxHash: '交易哈希',
      colDirection: '方向',
      colCounterparty: '交互地址',
      colAmount: '数量',
      colTime: '时间',
      emptyTitle: '免费即时检测任意区块链地址',
      emptyBody:
        '在上方粘贴地址即可检测 EIP-7702 委托代码、盗币机器人交互、TRON 多签劫持与垃圾空投代币。',
      accountTypes: {
        eoa: '普通外部钱包 (EOA)',
        eip7702_delegated: 'EIP-7702 委托账户',
        smart_contract: '智能合约',
        utxo: 'Bitcoin UTXO 地址',
        tron_account: 'TRON 账户',
        solana_account: 'Solana 账户',
      },
    },
    findings: {
      KNOWN_SWEEPER_ADDRESS: {
        title: '已被标记为自动盗币归集地址 (Sweeper)',
        desc: '该地址已收录于威胁数据库，专门用于自动归集被盗钱包资产。',
      },
      INTERACTED_WITH_SWEEPER: {
        title: '检测到与已知盗币机器人交互',
        desc: '交易记录显示资金曾转入盗币归集地址，该钱包私钥可能已泄露，请立即停用。',
      },
      EIP7702_DELEGATION_ACTIVE: {
        title: '检测到活跃的 EIP-7702 委托代码',
        desc: '该账户带有 0xef0100 委托字节码，可将控制权转交外部合约，充值前务必核实。',
      },
      CONTRACT_DANGEROUS_SELECTORS: {
        title: '合约包含敏感提币函数选择器',
        desc: '合约字节码中存在管理员提款或批量转移函数。',
      },
      SMART_CONTRACT_ACCOUNT: {
        title: '该地址为智能合约账户',
        desc: '此地址在链上运行合约逻辑，而非普通私钥账户。',
      },
      SPAM_PHISHING_TOKENS_DETECTED: {
        title: '发现钓鱼或垃圾空投代币',
        desc: '地址持有包含虚假领奖网址的垃圾代币，请直接忽略。',
      },
      POSSIBLE_SWEEPER_DRAIN_PATTERN: {
        title: '疑似自动盗币脚本清零模式',
        desc: '监测到少量 Gas 转入后余额被立即清空，属于典型盗币机器人行为。',
      },
      TRON_MULTISIG_PERMISSION_RISK: {
        title: 'TRON 波场多签权限被篡改风险',
        desc: 'owner_permission 包含陌生地址或阈值大于 1，原主人可能无法单独转出资金。',
      },
      ECDSA_NONCE_REUSE_DETECTED: {
        title: 'ECDSA 签名随机数 (r) 重复漏洞',
        desc: '多笔签名复用了相同的 r 值，可从数学上反推私钥。',
      },
      UNUSED_ZERO_HISTORY: {
        title: '链上无历史记录的全新地址',
        desc: '未发现交易与异常代码。提示：若助记词曾在离线/社交软件泄露但尚未动用，链上检测无法提前感知。',
      },
      ACTIVE_CLEAN_EOA: {
        title: '正常活跃钱包，未发现链上威胁',
        desc: '在所检测记录中未发现 EIP-7702 委托或已知盗币地址交互。',
      },
    },
    approvals: {
      title: '智能合约代币授权检查器 (Token Approvals)',
      subtitle:
        '实时查询哪些智能合约拥有动用您代币（USDT、USDC 等）的权限，并及时撤销无限授权。',
      addressPlaceholder: '输入 EVM 地址 (0x...) 查询实时合约授权额度',
      scanButton: '扫描实时授权',
      scanningButton: '正在查询合约...',
      totalActive: '活跃授权',
      unlimitedCount: '无限额度授权',
      flaggedCount: '高风险授权',
      filterAll: '全部',
      filterHighRisk: '高风险',
      filterUnlimited: '无限额度',
      colNetwork: '网络',
      colToken: '代币',
      colSpender: '被授权合约',
      colAllowance: '授权额度',
      colRisk: '风险等级',
      colRevoke: '撤销',
      revokeLink: '前往浏览器撤销',
      emptyTitle: '审计钱包的实时代币支出权限',
      emptyBody: '输入任意 EVM 地址以查询主流代币及近期授权的实时链上额度。',
      noApprovalsFound: '在主流代币与近期日志中未发现非零活跃授权。',
      explorerRevokeHeading: '各链官方区块浏览器授权撤销入口',
      explorerRevokeDesc: '如需查看完整历史授权记录，可直接使用官方工具检查并撤销：',
    },
    watchlist: {
      title: '地址监控列表与实时告警',
      subtitle:
        '每 45 秒自动检查一次关注地址，出现余额骤降、Nonce 增加或 EIP-7702 变更时立即推送告警。',
      addressPlaceholder: '要监控的地址 (0x...、T...、bc1...、Solana)',
      labelPlaceholder: '备注名称（例如：主冷钱包）',
      addButton: '开启监控',
      addingButton: '正在保存初始快照...',
      checkNow: '立即检查',
      remove: '移除',
      markAllRead: '全部标为已读',
      alertsHeading: '实时安全告警记录',
      watchedHeading: '监控中的地址',
      emptyWatchedTitle: '暂无监控地址',
      emptyWatchedBody: '在上方添加地址即可保存状态并接收实时异动告警。',
      emptyAlertsTitle: '暂无新告警',
      emptyAlertsBody: '余额变动、新交易或合约代码变化将在此显示。',
      lastChecked: '上次检查',
      colAddress: '地址',
      colLabel: '备注',
      colNetworks: '网络',
      colRisk: '状态',
      colActions: '操作',
      alertTitles: {
        ALERT_EIP7702_CHANGED: '严重告警：地址新增或变更了 EIP-7702 委托',
        ALERT_CODE_CHANGED: '链上账户字节码发生变更',
        ALERT_BALANCE_DROP_TX: '警告：出现新转出交易且余额大幅下降',
        ALERT_NONCE_INCREMENT: '检测到新的转出交易（Nonce 增加）',
        ALERT_BALANCE_DROP: '主链原生余额减少',
        ALERT_BALANCE_INCREASE: '检测到新资金转入',
      },
    },
    dappCheck: {
      title: '连接钱包前 dApp 网址安全检测',
      subtitle:
        '通过服务端安全抓取网页与脚本，检测域名仿冒、索取助记词表单、高危签名方法以及内嵌合约地址。',
      urlPlaceholder: '输入网站或 dApp 链接（例如 https://example.com）',
      checkButton: '检测网址',
      checkingButton: '正在分析网站与合约...',
      signalsHeading: '安全与钓鱼风险信号',
      walletMethodsHeading: '检测到的钱包交互方法',
      embeddedContractsHeading: '页面代码中提取的链上地址',
      inspectContractBtn: '检测该地址',
      emptyTitle: '在点击 Connect Wallet 前先核验网址',
      emptyBody: '服务端隔离检测域名仿冒与代码风险，保护您的本地钱包环境。',
      httpStatusLabel: 'HTTP 状态',
      pageTitleLabel: '网页标题',
      noMethodsDetected: '初始脚本中未发现显式 Web3 签名调用。',
      signalTitles: {
        FLAGGED_PHISHING_DOMAIN: '威胁库已知钓鱼域名',
        PUNYCODE_HOMOGLYPH: 'Punycode 仿冒欺骗域名',
        HIGH_RISK_TLD: '高风险域名后缀',
        BRAND_IMPERSONATION: '疑似仿冒知名品牌域名',
        SEED_PHRASE_FORM_DETECTED: '严重风险：页面疑似索取助记词或私钥',
        DANGEROUS_WALLET_METHODS: '包含高权限签名方法调用',
        WALLET_CONNECT_NO_SEED: '标准钱包连接（未发现助记词表单）',
        CONTRACT_EMBEDDED: '已提取并实时核验内嵌合约地址',
        NO_TLS_HTTPS: '未加密的 HTTP 连接',
      },
    },
    registry: {
      title: '威胁情报库、检测记录与网络状态',
      subtitle: '查看已确认的盗币地址与钓鱼域名、近期检测历史以及 9 条核心链 RPC 节点健康状态。',
      threatsHeading: '已确认威胁情报库',
      historyHeading: '近期检测记录',
      networksHeading: '9 条核心网络 RPC 状态',
      probeNetwork: '测试连接',
      colIdentifier: '地址 / 域名',
      colType: '类型',
      colSeverity: '严重度',
      colEvidence: '证据摘要',
      colVerdict: '结论',
      colChains: '网络数',
      colDate: '日期',
      colHeight: '区块高度',
      colLatency: '延迟',
      emptyHistory: '当前会话尚无检测记录。',
      rescan: '重新检测',
    },
  },
  hi: {
    brandName: 'VAULTIX',
    brandSlogan: 'Stay Ahead of Digital Threats.',
    brandSubline: 'वॉलेट सुरक्षा, लिंक जांच और लाइव खतरा निगरानी',
    nav: {
      inspector: 'पता निरीक्षक',
      approvals: 'टोकन अनुमतियां',
      watchlist: 'वॉचलिस्ट व अलर्ट',
      dappCheck: 'URL व dApp जांच',
      registry: 'खतरा रजिस्ट्री व नेटवर्क',
    },
    topbar: {
      newScan: 'नई जांच',
      languageLabel: 'भाषा',
      readOnlyNote: 'केवल पठन जांच · कभी सीड फ़्रेज़ नहीं मांगी जाती',
    },
    sidebar: {
      securityNoticeTitle: 'सख्त सुरक्षा नियम',
      securityNoticeBody:
        'किसी भी वेबसाइट पर कभी भी 12/24 शब्दों का सीड फ़्रेज़ या प्राइवेट की दर्ज न करें। यह उपकरण केवल सार्वजनिक ब्लॉकचेन डेटा पढ़ता है।',
      connectedChains: 'जुड़े नेटवर्क',
      liveMonitorActive: 'लाइव मॉनिटर सक्रिय',
    },
    verdicts: {
      clean: 'कम जोखिम / सुरक्षित संकेतक',
      caution: 'सावधानी आवश्यक',
      high_risk: 'उच्च जोखिम / संभावित ख़तरा',
    },
    severity: {
      high: 'गंभीर',
      medium: 'मध्यम',
      info: 'सूचना',
    },
    inspector: {
      title: 'मल्टी-चेन पता सुरक्षा निरीक्षक',
      subtitle:
        'EIP-7702 डेलिगेशन, स्वीपर बॉट्स, फ़िशिंग स्पैम टोकन और लाइव बैलेंस जांचने के लिए कोई भी EVM, TRON, Bitcoin या Solana पता दर्ज करें।',
      addressPlaceholder: 'वॉलेट या कॉन्ट्रैक्ट पता पेस्ट करें (0x..., T..., bc1..., या Solana)',
      scanButton: 'पता जांचें',
      scanningButton: 'नेटवर्क स्कैन हो रहे हैं...',
      autoDetected: 'पहचाना गया प्रारूप',
      quickExamplesLabel: 'त्वरित उदाहरण:',
      pinToWatchlist: 'वॉचलिस्ट में जोड़ें',
      checkApprovalsAction: 'टोकन अनुमतियां जांचें',
      summaryChainsScanned: 'जांचे गए नेटवर्क',
      summaryFindings: 'सुरक्षा निष्कर्ष',
      summarySpamTokens: 'स्पैम / फ़िशिंग टोकन',
      summaryEip7702: 'EIP-7702 डेलिगेशन',
      yes: 'हाँ (जोखिम)',
      no: 'नहीं',
      findingsHeading: 'फ़ोरेंसिक और सुरक्षा विश्लेषण',
      chainsTableHeading: 'लाइव मल्टी-चेन स्थिति और बैलेंस',
      colNetwork: 'नेटवर्क',
      colAccountType: 'खाता प्रकार',
      colBalance: 'नेटिव बैलेंस',
      colTxCount: 'लेन-देन / Nonce',
      colTokens: 'मिले टोकन',
      colStatus: 'स्थिति',
      colAction: 'एक्सप्लोरर',
      viewExplorer: 'एक्सप्लोरर खोलें',
      tokensSectionHeading: 'खोजे गए टोकन और स्पैम अलगाव',
      spamWarningBanner:
        'चेतावनी: चिह्नित टोकन में फ़िशिंग लिंक या लालच संदेश हो सकते हैं। उन साइटों पर न जाएं और न ही कोई स्वीकृति दें।',
      recentTxsHeading: 'हालिया देखे गए लेन-देन',
      colTxHash: 'लेन-देन हैश',
      colDirection: 'दिशा',
      colCounterparty: 'सामने वाला पता',
      colAmount: 'राशि',
      colTime: 'समय',
      emptyTitle: 'किसी भी क्रिप्टो पते को तुरंत और निःशुल्क जांचें',
      emptyBody:
        'EIP-7702 कोड, स्वीपर बॉट संपर्क, TRON मल्टी-सिग जोखिम और स्पैम एयरड्रॉप टोकन जांचने के लिए ऊपर वॉलेट पता पेस्ट करें।',
      accountTypes: {
        eoa: 'सामान्य वॉलेट (EOA)',
        eip7702_delegated: 'EIP-7702 डेलिगेटेड EOA',
        smart_contract: 'स्मार्ट कॉन्ट्रैक्ट',
        utxo: 'Bitcoin UTXO पता',
        tron_account: 'TRON खाता',
        solana_account: 'Solana खाता',
      },
    },
    findings: {
      KNOWN_SWEEPER_ADDRESS: {
        title: 'ज्ञात स्वचालित स्वीपर बॉट के रूप में चिह्नित',
        desc: 'यह पता हमारे खतरा डेटाबेस में समझौता किए गए वॉलेट से धन निकालने वाले सक्रिय स्वीपर के रूप में दर्ज है।',
      },
      INTERACTED_WITH_SWEEPER: {
        title: 'चिह्नित स्वीपर पते के साथ लेन-देन मिला',
        desc: 'लेन-देन इतिहास में ज्ञात स्वीपर पते को भेजी गई राशि दिखती है। यदि यह आपका वॉलेट है तो इसका उपयोग तुरंत बंद करें।',
      },
      EIP7702_DELEGATION_ACTIVE: {
        title: 'सक्रिय EIP-7702 डेलिगेशन कोड मिला',
        desc: 'इस EOA में 0xef0100 डेलिगेशन बाइटकोड है जो बाहरी कॉन्ट्रैक्ट को नियंत्रण देता है। बिना पुष्टि धन न भेजें।',
      },
      CONTRACT_DANGEROUS_SELECTORS: {
        title: 'स्मार्ट कॉन्ट्रैक्ट में संवेदनशील निकासी फ़ंक्शन मिले',
        desc: 'कॉन्ट्रैक्ट बाइटकोड में प्रशासनिक निकासी या स्वीप सेलेक्टर मौजूद हैं।',
      },
      SMART_CONTRACT_ACCOUNT: {
        title: 'खाता एक स्मार्ट कॉन्ट्रैक्ट है',
        desc: 'यह पता सामान्य निजी-कुंजी वॉलेट के बजाय ऑन-चेन कॉन्ट्रैक्ट कोड चलाता है।',
      },
      SPAM_PHISHING_TOKENS_DETECTED: {
        title: 'फ़िशिंग / स्पैम एयरड्रॉप टोकन पाए गए',
        desc: 'वॉलेट में ऐसे अनचाहे टोकन हैं जिनमें फ़िशिंग URL या झूठे क्लेम लिंक शामिल हैं। इन्हें पूरी तरह अनदेखा करें।',
      },
      POSSIBLE_SWEEPER_DRAIN_PATTERN: {
        title: 'संभावित स्वचालित स्वीपर ड्रेन पैटर्न',
        desc: 'हालिया गतिविधि में छोटे गैस जमा के तुरंत बाद पूरी राशि निकलने का पैटर्न दिखा है।',
      },
      TRON_MULTISIG_PERMISSION_RISK: {
        title: 'TRON मल्टी-सिग अनुमति जोखिम',
        desc: 'खाते की owner_permission कुंजियों में बाहरी पते या थ्रेशोल्ड > 1 शामिल है।',
      },
      ECDSA_NONCE_REUSE_DETECTED: {
        title: 'ECDSA Nonce (r) पुनरावृत्ति मिली',
        desc: 'हस्ताक्षरों में डुप्लिकेट r-मान पाए गए, जिससे निजी कुंजी गणितीय रूप से उजागर हो सकती है।',
      },
      UNUSED_ZERO_HISTORY: {
        title: 'बिना ऑन-चेन इतिहास वाला अप्रयुक्त पता',
        desc: 'ऑन-चेन कोई लेन-देन नहीं मिला। ऑफ-चेन सीड लीक की पहचान RPC जांच से नहीं हो सकती।',
      },
      ACTIVE_CLEAN_EOA: {
        title: 'सक्रिय सामान्य वॉलेट (कोई ज्ञात खतरा संकेतक नहीं)',
        desc: 'जांचे गए इतिहास में कोई EIP-7702 डेलिगेशन या स्वीपर संपर्क नहीं मिला।',
      },
    },
    approvals: {
      title: 'स्मार्ट कॉन्ट्रैक्ट टोकन अनुमति स्कैनर',
      subtitle:
        'जांचें कि कौन से कॉन्ट्रैक्ट आपके ERC-20 टोकन (USDT, USDC आदि) खर्च कर सकते हैं और असीमित अनुमतियां रद्द करें।',
      addressPlaceholder: 'लाइव टोकन अनुमतियां जांचने के लिए EVM पता (0x...) दर्ज करें',
      scanButton: 'अनुमतियां जांचें',
      scanningButton: 'कॉन्ट्रैक्ट जांचे जा रहे हैं...',
      totalActive: 'सक्रिय अनुमतियां',
      unlimitedCount: 'असीमित अनुमतियां',
      flaggedCount: 'उच्च जोखिम अनुमतियां',
      filterAll: 'सभी',
      filterHighRisk: 'उच्च जोखिम',
      filterUnlimited: 'असीमित',
      colNetwork: 'नेटवर्क',
      colToken: 'टोकन',
      colSpender: 'खर्च करने वाला कॉन्ट्रैक्ट',
      colAllowance: 'अनुमत सीमा',
      colRisk: 'जोखिम',
      colRevoke: 'रद्द करें',
      revokeLink: 'एक्सप्लोरर पर रद्द करें',
      emptyTitle: 'सक्रिय स्मार्ट कॉन्ट्रैक्ट खर्च अनुमतियों की जांच करें',
      emptyBody: 'लाइव ऑन-चेन अनुमतियां देखने के लिए कोई भी EVM पता दर्ज करें।',
      noApprovalsFound: 'प्रमुख टोकन और हालिया लॉग में कोई सक्रिय गैर-शून्य अनुमति नहीं मिली।',
      explorerRevokeHeading: 'आधिकारिक ब्लॉक एक्सप्लोरर अनुमोदन उपकरण',
      explorerRevokeDesc: 'सभी कॉन्ट्रैक्ट्स के पूर्ण इतिहास के लिए आधिकारिक चेकर खोलें:',
    },
    watchlist: {
      title: 'पता वॉचलिस्ट और रीयल-टाइम अलर्ट',
      subtitle:
        'बैलेंस गिरावट, नए निकासी Nonce या EIP-7702 बदलाव के लिए हर 45 सेकंड में पते की निगरानी करें।',
      addressPlaceholder: 'निगरानी के लिए पता (0x..., T..., bc1..., या Solana)',
      labelPlaceholder: 'नाम / लेबल (जैसे मुख्य वॉलेट)',
      addButton: 'निगरानी शुरू करें',
      addingButton: 'स्नैपशॉट सहेजा जा रहा है...',
      checkNow: 'अभी जांचें',
      remove: 'हटाएं',
      markAllRead: 'सभी पठित चिह्नित करें',
      alertsHeading: 'लाइव सुरक्षा अलर्ट',
      watchedHeading: 'निगरानी में रखे पते',
      emptyWatchedTitle: 'अभी कोई पता निगरानी में नहीं है',
      emptyWatchedBody: 'तुरंत अलर्ट पाने के लिए ऊपर कोई पता जोड़ें।',
      emptyAlertsTitle: 'अभी कोई अलर्ट नहीं मिला',
      emptyAlertsBody: 'बैलेंस में कमी, नए निकासी लेन-देन या कोड बदलाव यहाँ दिखेंगे।',
      lastChecked: 'अंतिम जांच',
      colAddress: 'पता',
      colLabel: 'लेबल',
      colNetworks: 'नेटवर्क',
      colRisk: 'स्थिति',
      colActions: 'कार्रवाई',
      alertTitles: {
        ALERT_EIP7702_CHANGED: 'गंभीर: EIP-7702 डेलिगेशन जोड़ा या बदला गया',
        ALERT_CODE_CHANGED: 'ऑन-चेन खाता बाइटकोड बदल गया',
        ALERT_BALANCE_DROP_TX: 'चेतावनी: तेज बैलेंस गिरावट के साथ नया निकासी लेन-देन',
        ALERT_NONCE_INCREMENT: 'नया निकासी लेन-देन मिला (Nonce बढ़ा)',
        ALERT_BALANCE_DROP: 'पते का नेटिव बैलेंस कम हुआ',
        ALERT_BALANCE_INCREASE: 'नया धन आगमन मिला',
      },
    },
    dappCheck: {
      title: 'लिंक व dApp सुरक्षा स्कैनर',
      subtitle: 'वॉलेट जोड़ने या लिंक खोलने से पहले फ़िशिंग, ब्रांड नकल और डोमेन जोखिम जांचें।',
      urlPlaceholder: 'वेबसाइट या लिंक पेस्ट करें (जैसे https://example.com)',
      checkButton: 'लिंक जांचें',
      checkingButton: 'जांच हो रही है...',
      signalsHeading: 'सुरक्षा और फ़िशिंग संकेतक',
      walletMethodsHeading: 'पाए गए वॉलेट RPC तरीके',
      embeddedContractsHeading: 'पेज में मिले ऑन-चेन पते',
      inspectContractBtn: 'पता जांचें',
      emptyTitle: 'क्लिक करने से पहले किसी भी लिंक को सत्यापित करें',
      emptyBody: 'डोमेन स्पूफिंग और खतरा सूचियों के विरुद्ध तुरंत जांच करें।',
      httpStatusLabel: 'HTTP स्थिति',
      pageTitleLabel: 'पेज शीर्षक',
      noMethodsDetected: 'प्रारंभिक स्क्रिप्ट में कोई Web3 RPC तरीका नहीं मिला।',
      signalTitles: {
        FLAGGED_PHISHING_DOMAIN: 'खतरा रजिस्ट्री में ज्ञात फ़िशिंग डोमेन',
        PUNYCODE_HOMOGLYPH: 'भ्रामक Punycode डोमेन',
        HIGH_RISK_TLD: 'उच्च जोखिम वाला डोमेन एक्सटेंशन',
        BRAND_IMPERSONATION: 'संभावित ब्रांड नकल',
        SEED_PHRASE_FORM_DETECTED: 'गंभीर: सीड फ़्रेज़ या प्राइवेट की मांग मिली',
        DANGEROUS_WALLET_METHODS: 'उच्च विशेषाधिकार हस्ताक्षर तरीके मिले',
        WALLET_CONNECT_NO_SEED: 'मानक वॉलेट कनेक्शन',
        CONTRACT_EMBEDDED: 'एम्बेडेड कॉन्ट्रैक्ट पते सत्यापित',
        NO_TLS_HTTPS: 'गैर-एन्क्रिप्टेड HTTP कनेक्शन',
      },
    },
    registry: {
      title: 'खतरा रजिस्ट्री, जांच इतिहास व नेटवर्क स्थिति',
      subtitle:
        'सत्यापित स्वीपर पते, फ़िशिंग डोमेन, हालिया पता स्कैन और 9 प्रमुख चेन की RPC स्थिति देखें।',
      threatsHeading: 'सत्यापित खतरा डेटाबेस',
      historyHeading: 'हालिया पता जांच',
      networksHeading: '9 प्रमुख नेटवर्क RPC स्थिति',
      probeNetwork: 'RPC जांचें',
      colIdentifier: 'पता / डोमेन',
      colType: 'प्रकार',
      colSeverity: 'गंभीरता',
      colEvidence: 'साक्ष्य सारांश',
      colVerdict: 'निर्णय',
      colChains: 'नेटवर्क',
      colDate: 'दिनांक',
      colHeight: 'ब्लॉक ऊंचाई',
      colLatency: 'विलंबता',
      emptyHistory: 'इस सत्र में अभी कोई जांच दर्ज नहीं हुई है।',
      rescan: 'पुनः जांचें',
    },
  },
};

export function getInspectorTranslations(lang: SupportedLanguage): InspectorTranslations {
  return INSPECTOR_TRANSLATIONS[lang] || INSPECTOR_TRANSLATIONS.en!;
}

