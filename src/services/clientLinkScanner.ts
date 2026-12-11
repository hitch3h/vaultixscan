export type LinkVerdict =
  | 'SAFE_INDICATORS_NOT_DETECTED'
  | 'SUSPICIOUS'
  | 'DANGEROUS'
  | 'UNKNOWN';

export type LinkRiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'UNKNOWN';

export type LinkThreatCode =
  | 'OPENPHISH_LISTED'
  | 'SCAMSNIFFER_LISTED'
  | 'METAMASK_BLACKLISTED'
  | 'PHISHING_DB_LISTED'
  | 'GOPLUS_PHISHING_SITE'
  | 'URL_USERINFO_SPOOFING'
  | 'DANGEROUS_FILE_DOWNLOAD'
  | 'ARCHIVE_FILE_DOWNLOAD'
  | 'SEED_PHRASE_LURE'
  | 'CREDENTIAL_LOGIN_LURE'
  | 'BRAND_IMPERSONATION'
  | 'BRAND_TYPOSQUAT'
  | 'PUNYCODE_HOMOGLYPH'
  | 'UNICODE_HOMOGLYPH'
  | 'SHORTENED_LINK_UNVERIFIED'
  | 'SHORTENED_LINK_RESOLVED'
  | 'CROSS_DOMAIN_REDIRECT'
  | 'NEWLY_REGISTERED_DOMAIN'
  | 'YOUNG_DOMAIN_UNDER_90D'
  | 'IP_LITERAL_URL'
  | 'EXCESSIVE_SUBDOMAINS'
  | 'HIGH_RISK_TLD'
  | 'NO_TLS_HTTPS'
  | 'DNS_UNRESOLVED'
  | 'INSUFFICIENT_INTEL'
  | 'TRUSTED_OFFICIAL_DOMAIN';

export interface ProviderCheckStatus {
  id: string;
  name: string;
  category: 'threat_feed' | 'dns' | 'rdap' | 'unshortener';
  status: 'checked' | 'flagged' | 'failed' | 'skipped' | 'unavailable';
  detail: string;
  sendsTargetUrlToThirdParty: boolean;
  privacyNote: string;
}

export interface LinkThreatReason {
  code: LinkThreatCode;
  severity: 'high' | 'medium' | 'low' | 'info';
  source: string;
  detail: string;
}

export interface DomainAgeResult {
  status: 'available' | 'unavailable';
  registeredAt: string | null;
  ageDays: number | null;
  registrar: string | null;
  rdapServer: string | null;
  note: string;
}

export interface ClientLinkScanReport {
  inputRaw: string;
  extractedFromText: boolean;
  originalUrl: string;
  finalUrl: string;
  finalDestinationVerified: boolean;
  destinationVerificationNote: string;
  originalHostname: string;
  finalHostname: string;
  apexDomain: string;
  scheme: 'http' | 'https';
  isShortenedLink: boolean;
  unshortenerUsed: boolean;
  crossDomainRedirect: boolean;
  verdict: LinkVerdict;
  riskLevel: LinkRiskLevel;
  reasons: LinkThreatReason[];
  providers: ProviderCheckStatus[];
  dnsRecords: string[];
  dnsResolved: boolean | null;
  domainAge: DomainAgeResult;
  matchedBrands: string[];
  officialMatchedBrand: string | null;
  checkedAt: string;
}

export type ScanStageId =
  | 'validate'
  | 'unshorten'
  | 'threat_feeds'
  | 'dns_rdap'
  | 'verdict';

export interface ScanProgressUpdate {
  stage: ScanStageId;
  percent: number;
}

export class LinkValidationError extends Error {
  readonly reasonCode: 'EMPTY' | 'DANGEROUS_SCHEME' | 'INVALID_FORMAT';

  constructor(reasonCode: 'EMPTY' | 'DANGEROUS_SCHEME' | 'INVALID_FORMAT', message: string) {
    super(message);
    this.reasonCode = reasonCode;
  }
}

interface BrandDefinition {
  brand: string;
  officialDomains: string[];
  category: 'crypto' | 'bank_payment' | 'social_tech';
}

const PROTECTED_BRANDS: BrandDefinition[] = [
  { brand: 'metamask', officialDomains: ['metamask.io'], category: 'crypto' },
  { brand: 'uniswap', officialDomains: ['uniswap.org'], category: 'crypto' },
  { brand: 'binance', officialDomains: ['binance.com', 'binance.us', 'bnbchain.org'], category: 'crypto' },
  { brand: 'coinbase', officialDomains: ['coinbase.com'], category: 'crypto' },
  { brand: 'trustwallet', officialDomains: ['trustwallet.com'], category: 'crypto' },
  { brand: 'phantom', officialDomains: ['phantom.app', 'phantom.com'], category: 'crypto' },
  { brand: 'ledger', officialDomains: ['ledger.com'], category: 'crypto' },
  { brand: 'trezor', officialDomains: ['trezor.io'], category: 'crypto' },
  { brand: 'bybit', officialDomains: ['bybit.com'], category: 'crypto' },
  { brand: 'okx', officialDomains: ['okx.com'], category: 'crypto' },
  { brand: 'kraken', officialDomains: ['kraken.com'], category: 'crypto' },
  { brand: 'pancakeswap', officialDomains: ['pancakeswap.finance'], category: 'crypto' },
  { brand: 'opensea', officialDomains: ['opensea.io'], category: 'crypto' },
  { brand: 'etherscan', officialDomains: ['etherscan.io'], category: 'crypto' },
  { brand: 'walletconnect', officialDomains: ['walletconnect.com', 'walletconnect.network', 'reown.com'], category: 'crypto' },
  { brand: 'paypal', officialDomains: ['paypal.com', 'paypal.me'], category: 'bank_payment' },
  { brand: 'payoneer', officialDomains: ['payoneer.com'], category: 'bank_payment' },
  { brand: 'wise', officialDomains: ['wise.com'], category: 'bank_payment' },
  { brand: 'redotpay', officialDomains: ['redotpay.com'], category: 'bank_payment' },
  { brand: 'revolut', officialDomains: ['revolut.com'], category: 'bank_payment' },
  { brand: 'stripe', officialDomains: ['stripe.com'], category: 'bank_payment' },
  { brand: 'chase', officialDomains: ['chase.com'], category: 'bank_payment' },
  { brand: 'hsbc', officialDomains: ['hsbc.com'], category: 'bank_payment' },
  { brand: 'barclays', officialDomains: ['barclays.co.uk', 'barclays.com'], category: 'bank_payment' },
  { brand: 'citibank', officialDomains: ['citi.com', 'citibank.com'], category: 'bank_payment' },
  { brand: 'societegenerale', officialDomains: ['societegenerale.com', 'societegenerale.fr'], category: 'bank_payment' },
  { brand: 'telegram', officialDomains: ['telegram.org', 't.me', 'web.telegram.org'], category: 'social_tech' },
  { brand: 'whatsapp', officialDomains: ['whatsapp.com', 'wa.me', 'web.whatsapp.com'], category: 'social_tech' },
  { brand: 'instagram', officialDomains: ['instagram.com'], category: 'social_tech' },
  { brand: 'facebook', officialDomains: ['facebook.com', 'fb.com', 'messenger.com'], category: 'social_tech' },
  { brand: 'discord', officialDomains: ['discord.com', 'discord.gg', 'discordapp.com'], category: 'social_tech' },
  { brand: 'google', officialDomains: ['google.com', 'accounts.google.com', 'gmail.com'], category: 'social_tech' },
  { brand: 'microsoft', officialDomains: ['microsoft.com', 'live.com', 'outlook.com', 'office.com'], category: 'social_tech' },
  { brand: 'apple', officialDomains: ['apple.com', 'icloud.com'], category: 'social_tech' },
  { brand: 'amazon', officialDomains: ['amazon.com', 'amazon.co.uk', 'amazon.de', 'amazon.fr'], category: 'social_tech' },
  { brand: 'netflix', officialDomains: ['netflix.com'], category: 'social_tech' },
  { brand: 'dhl', officialDomains: ['dhl.com'], category: 'social_tech' },
  { brand: 'aramex', officialDomains: ['aramex.com'], category: 'social_tech' },
];

const SHORTENER_HOSTS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'is.gd',
  'v.gd',
  'cutt.ly',
  'rb.gy',
  'shorturl.at',
  'rebrand.ly',
  'ow.ly',
  'buff.ly',
  'lnkd.in',
  'goo.gl',
  'tiny.cc',
  'clk.im',
  's.id',
  'x.co',
  'clck.ru',
  'short.io',
  't2m.io',
  'qr.ae',
  'bl.ink',
  'shrtco.de',
]);

const HIGH_RISK_TLDS = new Set([
  'top',
  'cfd',
  'xyz',
  'tk',
  'ml',
  'ga',
  'cf',
  'gq',
  'icu',
  'buzz',
  'click',
  'cam',
  'rest',
  'work',
  'sbs',
  'cyou',
  'monster',
  'support',
  'zip',
  'mov',
]);

const EXECUTABLE_EXTENSIONS = [
  '.apk',
  '.exe',
  '.scr',
  '.bat',
  '.cmd',
  '.msi',
  '.dmg',
  '.iso',
  '.ps1',
  '.vbs',
  '.jar',
  '.hta',
  '.pif',
  '.com',
];

const ARCHIVE_EXTENSIONS = ['.zip', '.rar', '.7z', '.tar.gz', '.tgz', '.cab'];

const FEED_CACHE_TTL_MS = 10 * 60 * 1000;
const FEED_FAIL_COOLDOWN_MS = 60 * 1000;

interface FeedCache {
  openPhishUrls?: { fetchedAt: number; urls: Set<string>; hosts: Set<string> };
  scamSniffer?: { fetchedAt: number; domains: Set<string> };
  metamask?: {
    fetchedAt: number;
    whitelist: Set<string>;
    blacklist: Set<string>;
    fuzzylist: string[];
  };
  phishingDbToday?: { fetchedAt: number; domains: Set<string> };
  ianaRdap?: { fetchedAt: number; tldMap: Map<string, string> };
}

const feedCache: FeedCache = {};
const feedInFlight: Partial<Record<keyof FeedCache, Promise<unknown>>> = {};
const feedFailedAt: Partial<Record<keyof FeedCache, number>> = {};

function runCachedWithDedupe<K extends keyof FeedCache, T>(
  key: K,
  ttlMs: number,
  getCached: () => { fetchedAt: number; value: T } | null,
  loader: () => Promise<T>
): Promise<T> {
  const now = Date.now();
  const cached = getCached();
  if (cached && now - cached.fetchedAt < ttlMs) {
    return Promise.resolve(cached.value);
  }
  const lastFail = feedFailedAt[key];
  if (lastFail && now - lastFail < FEED_FAIL_COOLDOWN_MS) {
    return Promise.reject(new Error('Feed in short cooldown after previous timeout'));
  }
  const existing = feedInFlight[key] as Promise<T> | undefined;
  if (existing) {
    return existing;
  }
  const p = loader()
    .then((res) => {
      delete feedFailedAt[key];
      return res;
    })
    .catch((err) => {
      feedFailedAt[key] = Date.now();
      throw err;
    })
    .finally(() => {
      delete feedInFlight[key];
    });
  feedInFlight[key] = p;
  return p;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 4500
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
  } finally {
    clearTimeout(timer);
  }
}

function getApexDomain(hostname: string): string {
  const clean = hostname.toLowerCase().replace(/\.$/, '');
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(clean) || clean.includes(':')) return clean;
  const parts = clean.split('.').filter(Boolean);
  if (parts.length <= 2) return clean;
  const secondLevelCc = new Set(['co', 'com', 'org', 'net', 'gov', 'edu', 'ac']);
  const last = parts[parts.length - 1];
  const secondLast = parts[parts.length - 2];
  if (last.length === 2 && secondLevelCc.has(secondLast) && parts.length >= 3) {
    return parts.slice(-3).join('.');
  }
  return parts.slice(-2).join('.');
}

function domainOrParentMatches(hostname: string, set: Set<string>): boolean {
  const parts = hostname.toLowerCase().split('.').filter(Boolean);
  for (let i = 0; i < parts.length - 1; i++) {
    const candidate = parts.slice(i).join('.');
    if (set.has(candidate)) return true;
  }
  return set.has(hostname.toLowerCase());
}

function isOfficialDomainForBrand(hostname: string, brandDef: BrandDefinition): boolean {
  const lower = hostname.toLowerCase();
  return brandDef.officialDomains.some(
    (official) => lower === official || lower.endsWith(`.${official}`)
  );
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
      }
      prev = temp;
    }
  }
  return dp[n];
}

function normalizeLeetspeak(label: string): string {
  return label
    .replace(/0/g, 'o')
    .replace(/1/g, 'l')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/rn/g, 'm')
    .replace(/vv/g, 'w');
}

export function extractAndValidateUrl(rawInput: string): {
  extractedFromText: boolean;
  rawToken: string;
  normalizedUrl: string;
  parsed: URL;
  hasUserinfoAt: boolean;
  hasUnicodeHomoglyph: boolean;
} {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new LinkValidationError('EMPTY', 'Please paste a link or website address to scan.');
  }

  // Reject dangerous script/local schemes immediately
  if (/^(javascript|data|vbscript|file|blob|about)\s*:/i.test(trimmed)) {
    throw new LinkValidationError(
      'DANGEROUS_SCHEME',
      'Executable or local browser schemes (javascript:, data:, file:) are blocked and unsafe.'
    );
  }

  // Extract explicit URL from pasted WhatsApp / Telegram / Email / SMS chat messages
  const explicitHttpMatch = trimmed.match(/https?:\/\/[^\s<>"'`]+/i);
  let candidate = '';
  let extractedFromText = false;

  if (explicitHttpMatch) {
    candidate = explicitHttpMatch[0].replace(/[),.;!?]+$/, '');
    extractedFromText = candidate.length < trimmed.length;
  } else if (trimmed.includes(' ') || trimmed.includes('\n')) {
    const bareMatch = trimmed.match(
      /(?:^|\s)((?:[a-z0-9-]+\.)+[a-z]{2,24}(?:\/[^\s<>"'`]*)?)/i
    );
    if (bareMatch) {
      candidate = bareMatch[1].replace(/[),.;!?]+$/, '');
      extractedFromText = true;
    }
  } else {
    candidate = trimmed;
  }

  if (!candidate) {
    throw new LinkValidationError(
      'INVALID_FORMAT',
      'No valid HTTP/HTTPS link or domain was detected in the input.'
    );
  }

  if (/^(javascript|data|vbscript|file|blob|about)\s*:/i.test(candidate)) {
    throw new LinkValidationError(
      'DANGEROUS_SCHEME',
      'Unsafe non-web link scheme detected and rejected.'
    );
  }

  const withScheme = /^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`;
  if (withScheme.includes(' ') || /\s/.test(withScheme)) {
    throw new LinkValidationError('INVALID_FORMAT', 'URL contains invalid whitespace characters.');
  }

  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    throw new LinkValidationError('INVALID_FORMAT', 'Invalid URL syntax. Check the link and try again.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new LinkValidationError('INVALID_FORMAT', 'Only http:// and https:// links are supported.');
  }

  const host = parsed.hostname.toLowerCase();
  const isIpv4 = /^(?:\d{1,3}\.){3}\d{1,3}$/.test(host);
  if (isIpv4) {
    const octets = host.split('.').map(Number);
    if (octets.some((o) => Number.isNaN(o) || o < 0 || o > 255)) {
      throw new LinkValidationError('INVALID_FORMAT', 'Invalid IPv4 address in URL.');
    }
  } else if (!host.includes('.')) {
    throw new LinkValidationError(
      'INVALID_FORMAT',
      'Invalid hostname: missing top-level domain extension.'
    );
  } else {
    const labels = host.split('.');
    const tld = labels[labels.length - 1];
    if (!/^(?:[a-z]{2,24}|xn--[a-z0-9]{2,50})$/i.test(tld)) {
      throw new LinkValidationError('INVALID_FORMAT', 'Invalid domain extension (TLD).');
    }
    if (labels.some((l) => !l || l.length > 63 || !/^[a-z0-9-]+$/i.test(l))) {
      throw new LinkValidationError('INVALID_FORMAT', 'Invalid characters in domain name.');
    }
  }

  // Detect deceptive '@' before host in authority section
  const authorityPart = withScheme.replace(/^https?:\/\//i, '').split(/[/?#]/)[0];
  const hasUserinfoAt = authorityPart.includes('@') || Boolean(parsed.username || parsed.password);

  // Detect raw non-ASCII lookalike characters (e.g., Cyrillic/Greek mixed homoglyphs) before Punycode
  const rawHostPart = authorityPart.split('@').pop()?.split(':')[0] || '';
  const hasUnicodeHomoglyph = /[^\x00-\x7F]/.test(rawHostPart);

  return {
    extractedFromText,
    rawToken: candidate,
    normalizedUrl: parsed.href,
    parsed,
    hasUserinfoAt,
    hasUnicodeHomoglyph,
  };
}

function getOpenPhishSet(): Promise<{ urls: Set<string>; hosts: Set<string> }> {
  return runCachedWithDedupe(
    'openPhishUrls',
    FEED_CACHE_TTL_MS,
    () => (feedCache.openPhishUrls ? { fetchedAt: feedCache.openPhishUrls.fetchedAt, value: feedCache.openPhishUrls } : null),
    async () => {
      const res = await fetchWithTimeout('https://openphish.com/feed.txt', {}, 2400);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      const urls = new Set<string>();
      const hosts = new Set<string>();
      for (const line of text.split(/\r?\n/)) {
        const clean = line.trim();
        if (!clean) continue;
        urls.add(clean.toLowerCase().replace(/\/+$/, ''));
        try {
          const u = new URL(clean);
          hosts.add(u.hostname.toLowerCase());
        } catch {
          // skip malformed line
        }
      }
      const entry = { fetchedAt: Date.now(), urls, hosts };
      feedCache.openPhishUrls = entry;
      return entry;
    }
  );
}

async function fetchJsonWithFallback(urls: string[], timeoutMs: number): Promise<unknown> {
  let lastErr: unknown;
  for (const url of urls) {
    try {
      const res = await fetchWithTimeout(url, {}, timeoutMs);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('All feed mirrors failed');
}

function getScamSnifferSet(): Promise<Set<string>> {
  return runCachedWithDedupe(
    'scamSniffer',
    FEED_CACHE_TTL_MS,
    () => (feedCache.scamSniffer ? { fetchedAt: feedCache.scamSniffer.fetchedAt, value: feedCache.scamSniffer.domains } : null),
    async () => {
      const arr = await fetchJsonWithFallback(
        [
          'https://cdn.jsdelivr.net/gh/scamsniffer/scam-database@main/blacklist/domains.json',
          'https://raw.githubusercontent.com/scamsniffer/scam-database/main/blacklist/domains.json',
        ],
        2600
      );
      if (!Array.isArray(arr)) throw new Error('Invalid ScamSniffer format');
      const domains = new Set<string>();
      for (let i = 0; i < arr.length; i++) {
        const item = arr[i];
        if (typeof item === 'string' && item) {
          domains.add(item.trim().toLowerCase());
        }
      }
      feedCache.scamSniffer = { fetchedAt: Date.now(), domains };
      return domains;
    }
  );
}

function getMetaMaskConfig(): Promise<{
  whitelist: Set<string>;
  blacklist: Set<string>;
  fuzzylist: string[];
}> {
  return runCachedWithDedupe(
    'metamask',
    FEED_CACHE_TTL_MS,
    () => (feedCache.metamask ? { fetchedAt: feedCache.metamask.fetchedAt, value: feedCache.metamask } : null),
    async () => {
      const json = (await fetchJsonWithFallback(
        [
          'https://cdn.jsdelivr.net/gh/MetaMask/eth-phishing-detect@main/src/config.json',
          'https://raw.githubusercontent.com/MetaMask/eth-phishing-detect/main/src/config.json',
        ],
        2500
      )) as {
        whitelist?: string[];
        blacklist?: string[];
        fuzzylist?: string[];
      };
      const whitelist = new Set(
        (Array.isArray(json?.whitelist) ? json.whitelist : []).map((s) => String(s).toLowerCase())
      );
      const blacklist = new Set(
        (Array.isArray(json?.blacklist) ? json.blacklist : []).map((s) => String(s).toLowerCase())
      );
      const fuzzylist = (Array.isArray(json?.fuzzylist) ? json.fuzzylist : []).map((s) =>
        String(s).toLowerCase()
      );
      const entry = { fetchedAt: Date.now(), whitelist, blacklist, fuzzylist };
      feedCache.metamask = entry;
      return entry;
    }
  );
}

function getPhishingDbTodaySet(): Promise<Set<string>> {
  return runCachedWithDedupe(
    'phishingDbToday',
    FEED_CACHE_TTL_MS,
    () =>
      feedCache.phishingDbToday
        ? { fetchedAt: feedCache.phishingDbToday.fetchedAt, value: feedCache.phishingDbToday.domains }
        : null,
    async () => {
      const res = await fetchWithTimeout(
        'https://cdn.jsdelivr.net/gh/mitchellkrogza/Phishing.Database@master/phishing-domains-NEW-today.txt',
        {},
        2400
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      const domains = new Set<string>();
      for (const line of text.split(/\r?\n/)) {
        const clean = line.trim().toLowerCase();
        if (clean && !clean.startsWith('#')) {
          domains.add(clean);
        }
      }
      feedCache.phishingDbToday = { fetchedAt: Date.now(), domains };
      return domains;
    }
  );
}

export function prefetchLinkSecurityFeeds(): void {
  void Promise.allSettled([
    getPhishingDbTodaySet(),
    getOpenPhishSet(),
    getMetaMaskConfig(),
    getScamSnifferSet(),
    getIanaRdapTldMap(),
  ]);
}

async function queryGoPlusDapp(urlToCheck: string): Promise<{
  checked: boolean;
  isPhishing: boolean;
  isTrustList: boolean;
  error?: string;
}> {
  try {
    const endpoint = `https://api.gopluslabs.io/api/v1/dapp_security?url=${encodeURIComponent(
      urlToCheck
    )}`;
    const res = await fetchWithTimeout(endpoint, {}, 2200);
    if (!res.ok) return { checked: false, isPhishing: false, isTrustList: false, error: `HTTP ${res.status}` };
    const data = (await res.json()) as {
      code?: number;
      message?: string;
      result?: {
        phishing_site?: number | string;
        trust_list?: number | string;
      };
    };
    if (data.code !== 1 || !data.result) {
      return {
        checked: false,
        isPhishing: false,
        isTrustList: false,
        error: data.message || 'No GoPlus result',
      };
    }
    return {
      checked: true,
      isPhishing: Number(data.result.phishing_site) === 1,
      isTrustList: Number(data.result.trust_list) === 1,
    };
  } catch (err) {
    return {
      checked: false,
      isPhishing: false,
      isTrustList: false,
      error: err instanceof Error ? err.message : 'Request failed',
    };
  }
}

async function resolveDnsDoh(hostname: string): Promise<{
  checked: boolean;
  resolved: boolean | null;
  records: string[];
  providerName: string;
  detail: string;
}> {
  const dohEndpoints = [
    {
      name: 'Cloudflare DNS-over-HTTPS',
      buildUrl: (type: string) =>
        `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(hostname)}&type=${type}`,
    },
    {
      name: 'Google Public DNS-over-HTTPS',
      buildUrl: (type: string) =>
        `https://dns.google/resolve?name=${encodeURIComponent(hostname)}&type=${type}`,
    },
  ];

  const queryProvider = async (endpoint: (typeof dohEndpoints)[number]) => {
    const [aRes, aaaaRes, mxRes] = await Promise.all([
      fetchWithTimeout(endpoint.buildUrl('A'), { headers: { Accept: 'application/dns-json' } }, 2200),
      fetchWithTimeout(endpoint.buildUrl('AAAA'), { headers: { Accept: 'application/dns-json' } }, 2200).catch(() => null),
      fetchWithTimeout(endpoint.buildUrl('MX'), { headers: { Accept: 'application/dns-json' } }, 2200).catch(() => null),
    ]);

    if (!aRes.ok) throw new Error(`HTTP ${aRes.status}`);
    const aJson = (await aRes.json()) as { Status?: number; Answer?: Array<{ data?: string }> };
    const aaaaJson = aaaaRes && aaaaRes.ok
      ? ((await aaaaRes.json()) as { Answer?: Array<{ data?: string }> })
      : {};
    const mxJson = mxRes && mxRes.ok ? ((await mxRes.json()) as { Answer?: Array<{ data?: string }> }) : {};

    const recs: string[] = [];
    let sawNx = aJson?.Status === 3;
    for (const ans of Array.isArray(aJson?.Answer) ? aJson.Answer : []) {
      if (ans?.data) recs.push(`A: ${ans.data}`);
    }
    for (const ans of Array.isArray(aaaaJson?.Answer) ? aaaaJson.Answer : []) {
      if (ans?.data) recs.push(`AAAA: ${ans.data}`);
    }
    for (const ans of Array.isArray(mxJson?.Answer) ? mxJson.Answer : []) {
      if (ans?.data) recs.push(`MX: ${ans.data}`);
    }
    if (recs.length === 0) sawNx = true;
    return { providerName: endpoint.name, recs, sawNx };
  };

  try {
    // Race Cloudflare and Google DoH in parallel so first fast response wins immediately
    const winner = await Promise.any(dohEndpoints.map((ep) => queryProvider(ep)));
    const deduped = Array.from(new Set(winner.recs)).slice(0, 8);
    return {
      checked: true,
      resolved: deduped.length > 0 && !winner.sawNx ? true : deduped.length > 0,
      records: deduped,
      providerName: winner.providerName,
      detail:
        deduped.length > 0
          ? `Resolved ${deduped.length} public DNS record(s).`
          : 'No DNS A/AAAA/MX records resolved for this domain (NXDOMAIN / empty).',
    };
  } catch {
    return {
      checked: false,
      resolved: null,
      records: [],
      providerName: 'Cloudflare / Google DoH',
      detail: 'DNS-over-HTTPS lookup failed in browser.',
    };
  }
}

const FAST_RDAP_TLD_SERVERS: Record<string, string> = {
  com: 'https://rdap.verisign.com/com/v1/',
  net: 'https://rdap.verisign.com/net/v1/',
  org: 'https://rdap.publicinterestregistry.org/rdap/',
  io: 'https://rdap.nic.io/',
  app: 'https://pubapi.registry.google/rdap/',
  dev: 'https://pubapi.registry.google/rdap/',
  xyz: 'https://rdap.centralnic.com/xyz/',
  me: 'https://rdap.identitydigital.services/rdap/',
  info: 'https://rdap.identitydigital.services/rdap/',
  co: 'https://rdap.registry.co/',
};

function getIanaRdapTldMap(): Promise<Map<string, string>> {
  return runCachedWithDedupe(
    'ianaRdap',
    60 * 60 * 1000,
    () => (feedCache.ianaRdap ? { fetchedAt: feedCache.ianaRdap.fetchedAt, value: feedCache.ianaRdap.tldMap } : null),
    async () => {
      const res = await fetchWithTimeout('https://data.iana.org/rdap/dns.json', {}, 2400);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { services?: Array<[string[], string[]]> };
      const tldMap = new Map<string, string>();
      for (const entry of Array.isArray(data?.services) ? data.services : []) {
        if (!Array.isArray(entry) || entry.length < 2) continue;
        const [tlds, urls] = entry;
        if (!Array.isArray(tlds) || !Array.isArray(urls)) continue;
        const httpsUrl = urls.find((u) => typeof u === 'string' && u.startsWith('https://')) || urls[0];
        if (!httpsUrl || typeof httpsUrl !== 'string') continue;
        const normalizedBase = httpsUrl.endsWith('/') ? httpsUrl : `${httpsUrl}/`;
        for (const tld of tlds) {
          if (typeof tld === 'string') tldMap.set(tld.toLowerCase(), normalizedBase);
        }
      }
      feedCache.ianaRdap = { fetchedAt: Date.now(), tldMap };
      return tldMap;
    }
  );
}

async function lookupDomainAgeRdap(apexDomain: string): Promise<DomainAgeResult> {
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(apexDomain) || apexDomain.includes(':')) {
    return {
      status: 'unavailable',
      registeredAt: null,
      ageDays: null,
      registrar: null,
      rdapServer: null,
      note: 'RDAP domain registration age applies only to domain names, not raw IP addresses.',
    };
  }

  const tld = apexDomain.split('.').pop()?.toLowerCase() || '';
  if (!tld || tld === 'example' || tld === 'invalid' || tld === 'test' || tld === 'localhost') {
    return {
      status: 'unavailable',
      registeredAt: null,
      ageDays: null,
      registrar: null,
      rdapServer: null,
      note: 'Reserved/documentation TLD has no public RDAP registration record.',
    };
  }

  try {
    let baseUrl: string | undefined = FAST_RDAP_TLD_SERVERS[tld];
    if (!baseUrl) {
      const tldMap = await getIanaRdapTldMap();
      baseUrl = tldMap.get(tld);
    }
    if (!baseUrl || !baseUrl.startsWith('https://')) {
      return {
        status: 'unavailable',
        registeredAt: null,
        ageDays: null,
        registrar: null,
        rdapServer: null,
        note: `No HTTPS RDAP registry endpoint published for .${tld}.`,
      };
    }

    const res = await fetchWithTimeout(`${baseUrl}domain/${encodeURIComponent(apexDomain)}`, {}, 2400);
    if (!res.ok) {
      return {
        status: 'unavailable',
        registeredAt: null,
        ageDays: null,
        registrar: null,
        rdapServer: baseUrl,
        note:
          res.status === 404
            ? 'Domain has no active registration record in authoritative RDAP registry.'
            : `Registry RDAP returned HTTP ${res.status}.`,
      };
    }

    const rdap = (await res.json()) as {
      events?: Array<{ eventAction?: string; eventDate?: string }>;
      entities?: Array<{
        roles?: string[];
        vcardArray?: [string, Array<[string, Record<string, unknown>, string, string]>];
      }>;
    };

    const eventsList = Array.isArray(rdap?.events) ? rdap.events : [];
    const entitiesList = Array.isArray(rdap?.entities) ? rdap.entities : [];
    const regEvent = eventsList.find((e) => e?.eventAction === 'registration');
    const registrarEntity = entitiesList.find(
      (ent) => Array.isArray(ent?.roles) && ent.roles.includes('registrar')
    );
    let registrar: string | null = null;
    const vcardRows = Array.isArray(registrarEntity?.vcardArray?.[1])
      ? registrarEntity.vcardArray[1]
      : [];
    const fnProp = vcardRows.find((p) => Array.isArray(p) && p[0] === 'fn');
    if (fnProp && typeof fnProp[3] === 'string') {
      registrar = fnProp[3];
    }

    if (!regEvent?.eventDate) {
      return {
        status: 'unavailable',
        registeredAt: null,
        ageDays: null,
        registrar,
        rdapServer: baseUrl,
        note: 'RDAP record accessible, but registration timestamp was omitted by registry.',
      };
    }

    const regTime = Date.parse(regEvent.eventDate);
    if (Number.isNaN(regTime)) {
      return {
        status: 'unavailable',
        registeredAt: null,
        ageDays: null,
        registrar,
        rdapServer: baseUrl,
        note: 'Unable to parse RDAP registration timestamp.',
      };
    }

    const ageDays = Math.max(0, Math.floor((Date.now() - regTime) / (1000 * 60 * 60 * 24)));
    return {
      status: 'available',
      registeredAt: new Date(regTime).toISOString(),
      ageDays,
      registrar,
      rdapServer: baseUrl,
      note: `Verified via authoritative RDAP (${new Date(regTime).toISOString().slice(0, 10)}).`,
    };
  } catch {
    return {
      status: 'unavailable',
      registeredAt: null,
      ageDays: null,
      registrar: null,
      rdapServer: null,
      note: 'RDAP registry blocked browser CORS or timed out for this TLD.',
    };
  }
}

async function resolveShortLinkViaUnshorten(url: string): Promise<{
  used: boolean;
  verified: boolean;
  resolvedUrl: string | null;
  detail: string;
}> {
  try {
    const endpoint = `https://unshorten.me/json/${encodeURIComponent(url)}`;
    const res = await fetchWithTimeout(endpoint, {}, 2000);
    if (!res.ok) {
      return {
        used: true,
        verified: false,
        resolvedUrl: null,
        detail: `Unshorten service returned HTTP ${res.status}; final destination remains unverified.`,
      };
    }
    const json = (await res.json()) as {
      success?: boolean;
      resolved_url?: string;
      error?: string;
      remaining_calls?: number;
    };
    if (!json.success || !json.resolved_url) {
      return {
        used: true,
        verified: false,
        resolvedUrl: null,
        detail: json.error
          ? `Unshorten failed (${json.error}); final destination could not be verified.`
          : 'Could not verify final destination from unshortener.',
      };
    }
    const validated = extractAndValidateUrl(json.resolved_url);
    return {
      used: true,
      verified: true,
      resolvedUrl: validated.normalizedUrl,
      detail: `Final destination resolved safely via Unshorten.me (remaining quota: ${
        json.remaining_calls ?? 'N/A'
      }).`,
    };
  } catch {
    return {
      used: true,
      verified: false,
      resolvedUrl: null,
      detail: 'Unshorten lookup failed or timed out; destination remains unverified.',
    };
  }
}

function analyzeLexicalAndBrand(
  parsed: URL,
  hasUserinfoAt: boolean,
  hasUnicodeHomoglyph: boolean
): {
  reasons: LinkThreatReason[];
  matchedBrands: string[];
  officialMatchedBrand: string | null;
  isShortened: boolean;
} {
  const reasons: LinkThreatReason[] = [];
  const hostname = parsed.hostname.toLowerCase();
  const fullLower = parsed.href.toLowerCase();
  const pathLower = `${parsed.pathname}${parsed.search}`.toLowerCase();
  const tld = hostname.split('.').pop() || '';
  const isIpv4 = /^(?:\d{1,3}\.){3}\d{1,3}$/.test(hostname);
  const isShortened = SHORTENER_HOSTS.has(hostname);

  if (hasUserinfoAt) {
    reasons.push({
      code: 'URL_USERINFO_SPOOFING',
      severity: 'high',
      source: 'VAULTIX URL Parser',
      detail: 'Contains "@" authority spoofing designed to disguise the real destination host.',
    });
  }

  if (isIpv4 || hostname.includes(':')) {
    reasons.push({
      code: 'IP_LITERAL_URL',
      severity: 'medium',
      source: 'VAULTIX URL Parser',
      detail: `Link points directly to a raw IP address (${hostname}) instead of a registered domain.`,
    });
  }

  if (parsed.protocol === 'http:') {
    reasons.push({
      code: 'NO_TLS_HTTPS',
      severity: 'medium',
      source: 'VAULTIX URL Parser',
      detail: 'Unencrypted HTTP link without TLS encryption.',
    });
  }

  if (hostname.includes('xn--')) {
    reasons.push({
      code: 'PUNYCODE_HOMOGLYPH',
      severity: 'medium',
      source: 'VAULTIX IDN Guard',
      detail: `Internationalized Punycode domain (${hostname}) may imitate Latin brand letters.`,
    });
  }

  if (hasUnicodeHomoglyph) {
    reasons.push({
      code: 'UNICODE_HOMOGLYPH',
      severity: 'high',
      source: 'VAULTIX IDN Guard',
      detail: 'Non-ASCII lookalike characters detected in hostname.',
    });
  }

  const labelCount = hostname.split('.').length;
  if (!isIpv4 && labelCount >= 5) {
    reasons.push({
      code: 'EXCESSIVE_SUBDOMAINS',
      severity: 'medium',
      source: 'VAULTIX Lexical Engine',
      detail: `Domain uses ${labelCount} nested levels, a common tactic to hide the true apex domain.`,
    });
  }

  if (!isIpv4 && HIGH_RISK_TLDS.has(tld)) {
    reasons.push({
      code: 'HIGH_RISK_TLD',
      severity: 'medium',
      source: 'VAULTIX Lexical Engine',
      detail: `Top-level domain ".${tld}" is frequently abused in phishing campaigns.`,
    });
  }

  // File downloads
  const matchedExecExt = EXECUTABLE_EXTENSIONS.find(
    (ext) => parsed.pathname.toLowerCase().endsWith(ext) && !(ext === '.com' && parsed.pathname === '/')
  );
  if (matchedExecExt && parsed.pathname.length > 1) {
    reasons.push({
      code: 'DANGEROUS_FILE_DOWNLOAD',
      severity: 'high',
      source: 'VAULTIX Payload Guard',
      detail: `Direct link to executable/installer file (${matchedExecExt}).`,
    });
  } else {
    const matchedArchive = ARCHIVE_EXTENSIONS.find((ext) => parsed.pathname.toLowerCase().endsWith(ext));
    if (matchedArchive) {
      reasons.push({
        code: 'ARCHIVE_FILE_DOWNLOAD',
        severity: 'medium',
        source: 'VAULTIX Payload Guard',
        detail: `Link triggers download of compressed archive (${matchedArchive}).`,
      });
    }
  }

  // Seed / Credential lure patterns
  const seedPattern =
    /(seed[-_]?phrase|mnemonic|private[-_]?key|recovery[-_]?phrase|import[-_]?wallet|sync[-_]?wallet|claim[-_]?airdrop|wallet[-_]?drain|validate[-_]?wallet)/i;
  const loginPattern =
    /(verify[-_]?account|account[-_]?suspended|update[-_]?kyc|security[-_]?alert|login[-_]?verify|password[-_]?reset|billing[-_]?update|confirm[-_]?identity)/i;

  const hasSeedLure = seedPattern.test(fullLower);
  const hasLoginLure = loginPattern.test(fullLower) || /(login|signin|verify|auth|claim)/i.test(pathLower);

  if (hasSeedLure) {
    reasons.push({
      code: 'SEED_PHRASE_LURE',
      severity: 'high',
      source: 'VAULTIX Lexical Engine',
      detail: 'URL contains wallet recovery, seed phrase, or airdrop-claim lure wording.',
    });
  } else if (hasLoginLure && !isShortened) {
    // Only warn on login lure if not already trusted official domain
    // Adjusted below once official brand check finishes
  }

  // Brand impersonation & typosquatting
  const matchedBrands: string[] = [];
  let officialMatchedBrand: string | null = null;
  const hostLabels = hostname
    .replace(/\.[^.]+$/, '')
    .split(/[.-]/)
    .filter((x) => x.length >= 3)
    .map(normalizeLeetspeak);

  for (const def of PROTECTED_BRANDS) {
    if (isOfficialDomainForBrand(hostname, def)) {
      officialMatchedBrand = def.brand;
      continue;
    }

    const hostNormalized = normalizeLeetspeak(hostname);
    if (hostNormalized.includes(def.brand)) {
      matchedBrands.push(def.brand);
      const strongSpoof =
        hasSeedLure ||
        hasLoginLure ||
        HIGH_RISK_TLDS.has(tld) ||
        labelCount >= 4 ||
        def.category === 'bank_payment' ||
        def.category === 'crypto';
      reasons.push({
        code: 'BRAND_IMPERSONATION',
        severity: strongSpoof ? 'high' : 'medium',
        source: 'VAULTIX Brand Guard',
        detail: `References protected brand "${def.brand}" on non-official domain "${hostname}" (official: ${def.officialDomains[0]}).`,
      });
      continue;
    }

    // Check subtle 1-2 character typosquatting on main domain labels
    if (def.brand.length >= 5) {
      for (const label of hostLabels) {
        if (Math.abs(label.length - def.brand.length) <= 1) {
          const dist = levenshtein(label, def.brand);
          if (dist === 1 || (def.brand.length >= 7 && dist === 2)) {
            matchedBrands.push(def.brand);
            reasons.push({
              code: 'BRAND_TYPOSQUAT',
              severity: 'high',
              source: 'VAULTIX Typosquat Detector',
              detail: `Domain segment "${label}" closely mimics "${def.brand}" (${dist} char difference; official: ${def.officialDomains[0]}).`,
            });
            break;
          }
        }
      }
    }
  }

  if (hasLoginLure && !officialMatchedBrand && !isShortened) {
    reasons.push({
      code: 'CREDENTIAL_LOGIN_LURE',
      severity: matchedBrands.length > 0 ? 'high' : 'medium',
      source: 'VAULTIX Lexical Engine',
      detail: 'URL uses login/verification lure phrasing often seen in credential harvesting links.',
    });
  }

  return {
    reasons,
    matchedBrands: Array.from(new Set(matchedBrands)),
    officialMatchedBrand,
    isShortened,
  };
}

export async function scanLinkClientSide(
  rawInput: string,
  onProgress?: (update: ScanProgressUpdate) => void
): Promise<ClientLinkScanReport> {
  onProgress?.({ stage: 'validate', percent: 12 });
  const validated = extractAndValidateUrl(rawInput);

  const originalUrl = validated.normalizedUrl;
  const originalHostname = validated.parsed.hostname.toLowerCase();
  const isShortenedLink = SHORTENER_HOSTS.has(originalHostname);

  let finalParsed = validated.parsed;
  let finalUrl = originalUrl;
  let finalDestinationVerified = !isShortenedLink;
  let destinationVerificationNote = isShortenedLink
    ? 'Checking shortened URL target...'
    : 'Direct URL analyzed without server-side HTML fetching; browser CORS prevents silently probing cross-origin HTTP 301/302 chains without opening the site.';
  let unshortenerUsed = false;
  let crossDomainRedirect = false;

  const providers: ProviderCheckStatus[] = [];
  const reasons: LinkThreatReason[] = [];

  // Stage 2: Unshorten only if domain is a recognized shortener (while pre-warming public feeds in parallel)
  if (isShortenedLink) {
    onProgress?.({ stage: 'unshorten', percent: 22 });
    prefetchLinkSecurityFeeds();
    const unshort = await resolveShortLinkViaUnshorten(originalUrl);
    unshortenerUsed = true;
    if (unshort.verified && unshort.resolvedUrl) {
      finalDestinationVerified = true;
      finalUrl = unshort.resolvedUrl;
      finalParsed = new URL(unshort.resolvedUrl);
      const origApex = getApexDomain(originalHostname);
      const finalApex = getApexDomain(finalParsed.hostname);
      crossDomainRedirect = origApex !== finalApex;
      destinationVerificationNote = unshort.detail;
      reasons.push({
        code: 'SHORTENED_LINK_RESOLVED',
        severity: 'low',
        source: 'Unshorten.me',
        detail: `Shortened URL resolves to: ${finalUrl}`,
      });
      if (crossDomainRedirect) {
        reasons.push({
          code: 'CROSS_DOMAIN_REDIRECT',
          severity: 'medium',
          source: 'Unshorten.me',
          detail: `Redirects from ${originalHostname} to external domain ${finalParsed.hostname}.`,
        });
      }
      providers.push({
        id: 'unshorten',
        name: 'Unshorten.me Redirect Resolver',
        category: 'unshortener',
        status: 'checked',
        detail: unshort.detail,
        sendsTargetUrlToThirdParty: true,
        privacyNote: 'Receives the shortened URL only to resolve its public HTTP redirect target.',
      });
    } else {
      finalDestinationVerified = false;
      destinationVerificationNote = unshort.detail;
      reasons.push({
        code: 'SHORTENED_LINK_UNVERIFIED',
        severity: 'medium',
        source: 'VAULTIX Shortener Guard',
        detail: unshort.detail,
      });
      providers.push({
        id: 'unshorten',
        name: 'Unshorten.me Redirect Resolver',
        category: 'unshortener',
        status: 'failed',
        detail: unshort.detail,
        sendsTargetUrlToThirdParty: true,
        privacyNote: 'Attempted to resolve shortened URL without exposing browser cookies.',
      });
    }
  } else {
    providers.push({
      id: 'unshorten',
      name: 'Unshorten.me Redirect Resolver',
      category: 'unshortener',
      status: 'skipped',
      detail: 'Not needed — input is not a known URL shortener domain.',
      sendsTargetUrlToThirdParty: false,
      privacyNote: 'Not contacted for non-shortened URLs.',
    });
  }

  const finalHostname = finalParsed.hostname.toLowerCase();
  const apexDomain = getApexDomain(finalHostname);

  // Lexical & brand inspection on original + final destination
  const origLex = analyzeLexicalAndBrand(
    validated.parsed,
    validated.hasUserinfoAt,
    validated.hasUnicodeHomoglyph
  );
  const finalLex =
    finalUrl !== originalUrl
      ? analyzeLexicalAndBrand(finalParsed, false, false)
      : origLex;

  const seenReasonKey = new Set<string>();
  for (const r of [...origLex.reasons, ...finalLex.reasons]) {
    const key = `${r.code}:${r.detail}`;
    if (!seenReasonKey.has(key)) {
      seenReasonKey.add(key);
      reasons.push(r);
    }
  }

  const matchedBrands = Array.from(
    new Set([...origLex.matchedBrands, ...finalLex.matchedBrands])
  );
  const officialMatchedBrand = finalLex.officialMatchedBrand || origLex.officialMatchedBrand;

  // Stage 3 & 4: Run CORS Threat Intelligence Feeds AND DNS/RDAP in parallel with live step-by-step progress
  onProgress?.({ stage: 'threat_feeds', percent: 28 });

  const progressSteps = [28, 40, 52, 63, 74, 84, 92, 96];
  let settledChecks = 0;
  const trackProgress = <T,>(promise: Promise<T>): Promise<T> =>
    promise.finally(() => {
      settledChecks = Math.min(settledChecks + 1, progressSteps.length - 1);
      const stage: ScanStageId = settledChecks >= 5 ? 'dns_rdap' : 'threat_feeds';
      onProgress?.({ stage, percent: progressSteps[settledChecks] });
    });

  const [openPhishRes, scamSnifferRes, metamaskRes, phishingDbRes, goPlusRes, dnsRes, rdapRes] =
    await Promise.all([
      Promise.allSettled([
        trackProgress(getOpenPhishSet()),
        trackProgress(getScamSnifferSet()),
        trackProgress(getMetaMaskConfig()),
        trackProgress(getPhishingDbTodaySet()),
        trackProgress(queryGoPlusDapp(finalUrl)),
      ]),
      trackProgress(resolveDnsDoh(finalHostname)),
      trackProgress(lookupDomainAgeRdap(apexDomain)),
    ]).then(([feedSettled, dns, rdap]) => [...feedSettled, dns, rdap] as const);

  const normalizedOriginalNoSlash = originalUrl.toLowerCase().replace(/\/+$/, '');
  const normalizedFinalNoSlash = finalUrl.toLowerCase().replace(/\/+$/, '');
  let trustedFeedChecksCount = 0;
  let officialWhitelisted = false;

  // 1. OpenPhish
  if (openPhishRes.status === 'fulfilled') {
    trustedFeedChecksCount += 1;
    const { urls, hosts } = openPhishRes.value;
    const hit =
      urls.has(normalizedOriginalNoSlash) ||
      urls.has(normalizedFinalNoSlash) ||
      hosts.has(originalHostname) ||
      hosts.has(finalHostname);
    if (hit) {
      reasons.push({
        code: 'OPENPHISH_LISTED',
        severity: 'high',
        source: 'OpenPhish Community Feed',
        detail: `Matched active phishing URL/host in OpenPhish live feed (${finalHostname}).`,
      });
    }
    providers.push({
      id: 'openphish',
      name: 'OpenPhish Community Feed',
      category: 'threat_feed',
      status: hit ? 'flagged' : 'checked',
      detail: hit
        ? 'Matched active phishing feed entry.'
        : `Checked locally against ${urls.size} live OpenPhish phishing URLs.`,
      sendsTargetUrlToThirdParty: false,
      privacyNote: 'Feed list downloaded to browser; your URL is checked locally in memory.',
    });
  } else {
    providers.push({
      id: 'openphish',
      name: 'OpenPhish Community Feed',
      category: 'threat_feed',
      status: 'failed',
      detail: 'Feed unavailable from browser (network/CORS timeout).',
      sendsTargetUrlToThirdParty: false,
      privacyNote: 'Local list download failed.',
    });
  }

  // 2. ScamSniffer
  if (scamSnifferRes.status === 'fulfilled') {
    trustedFeedChecksCount += 1;
    const domains = scamSnifferRes.value;
    const hit =
      domainOrParentMatches(originalHostname, domains) ||
      domainOrParentMatches(finalHostname, domains);
    if (hit) {
      reasons.push({
        code: 'SCAMSNIFFER_LISTED',
        severity: 'high',
        source: 'ScamSniffer Database',
        detail: `Domain (${finalHostname}) is listed in ScamSniffer Web3 phishing blacklist.`,
      });
    }
    providers.push({
      id: 'scamsniffer',
      name: 'ScamSniffer Phishing Blacklist',
      category: 'threat_feed',
      status: hit ? 'flagged' : 'checked',
      detail: hit
        ? 'Flagged in ScamSniffer blacklist.'
        : `Checked locally against ${domains.size.toLocaleString()} ScamSniffer malicious domains.`,
      sendsTargetUrlToThirdParty: false,
      privacyNote: 'Blocklist downloaded via GitHub Raw and matched locally in browser.',
    });
  } else {
    providers.push({
      id: 'scamsniffer',
      name: 'ScamSniffer Phishing Blacklist',
      category: 'threat_feed',
      status: 'failed',
      detail: 'Could not load ScamSniffer domain list.',
      sendsTargetUrlToThirdParty: false,
      privacyNote: 'Local list download failed.',
    });
  }

  // 3. MetaMask Eth-Phishing-Detect
  if (metamaskRes.status === 'fulfilled') {
    trustedFeedChecksCount += 1;
    const mm = metamaskRes.value;
    const isWhite =
      domainOrParentMatches(finalHostname, mm.whitelist) && matchedBrands.length === 0;
    if (isWhite) officialWhitelisted = true;

    const hit =
      domainOrParentMatches(originalHostname, mm.blacklist) ||
      domainOrParentMatches(finalHostname, mm.blacklist);
    if (hit) {
      reasons.push({
        code: 'METAMASK_BLACKLISTED',
        severity: 'high',
        source: 'MetaMask Eth-Phishing-Detect',
        detail: `Domain (${finalHostname}) is explicitly blocked in MetaMask phishing config.`,
      });
    }
    providers.push({
      id: 'metamask',
      name: 'MetaMask Eth-Phishing-Detect',
      category: 'threat_feed',
      status: hit ? 'flagged' : 'checked',
      detail: hit
        ? 'Flagged in MetaMask phishing blacklist.'
        : isWhite
        ? `Present in MetaMask official allowlist (${mm.blacklist.size.toLocaleString()} blocked domains checked).`
        : `Checked locally against ${mm.blacklist.size.toLocaleString()} blocked domains.`,
      sendsTargetUrlToThirdParty: false,
      privacyNote: 'Config downloaded from GitHub and evaluated locally.',
    });
  } else {
    providers.push({
      id: 'metamask',
      name: 'MetaMask Eth-Phishing-Detect',
      category: 'threat_feed',
      status: 'failed',
      detail: 'Could not load MetaMask phishing config.',
      sendsTargetUrlToThirdParty: false,
      privacyNote: 'Local list download failed.',
    });
  }

  // 4. Phishing.Database Today
  if (phishingDbRes.status === 'fulfilled') {
    trustedFeedChecksCount += 1;
    const db = phishingDbRes.value;
    const hit =
      domainOrParentMatches(originalHostname, db) || domainOrParentMatches(finalHostname, db);
    if (hit) {
      reasons.push({
        code: 'PHISHING_DB_LISTED',
        severity: 'high',
        source: 'Phishing.Database (Daily)',
        detail: `Domain (${finalHostname}) appeared in today's newly discovered phishing domains feed.`,
      });
    }
    providers.push({
      id: 'phishingdb',
      name: 'Phishing.Database (Today)',
      category: 'threat_feed',
      status: hit ? 'flagged' : 'checked',
      detail: hit
        ? 'Matched in today’s phishing feed.'
        : `Checked locally against ${db.size} domains flagged today.`,
      sendsTargetUrlToThirdParty: false,
      privacyNote: 'Daily feed downloaded via jsDelivr CDN and matched locally.',
    });
  } else {
    providers.push({
      id: 'phishingdb',
      name: 'Phishing.Database (Today)',
      category: 'threat_feed',
      status: 'failed',
      detail: 'Daily feed unreachable.',
      sendsTargetUrlToThirdParty: false,
      privacyNote: 'Local list download failed.',
    });
  }

  // 5. GoPlus dApp Security API
  if (goPlusRes.status === 'fulfilled' && goPlusRes.value.checked) {
    trustedFeedChecksCount += 1;
    const gp = goPlusRes.value;
    if (gp.isPhishing) {
      reasons.push({
        code: 'GOPLUS_PHISHING_SITE',
        severity: 'high',
        source: 'GoPlus Security API',
        detail: `GoPlus Security classified ${finalUrl} as a phishing/malicious website.`,
      });
    }
    if (gp.isTrustList && matchedBrands.length === 0) {
      officialWhitelisted = true;
    }
    providers.push({
      id: 'goplus',
      name: 'GoPlus Web3 / dApp Security',
      category: 'threat_feed',
      status: gp.isPhishing ? 'flagged' : 'checked',
      detail: gp.isPhishing
        ? 'Flagged as phishing site by GoPlus.'
        : gp.isTrustList
        ? 'Verified in GoPlus trusted dApp/website list.'
        : 'Checked via GoPlus API; no phishing flag returned.',
      sendsTargetUrlToThirdParty: true,
      privacyNote: 'Receives the checked URL via HTTPS query parameter.',
    });
  } else {
    providers.push({
      id: 'goplus',
      name: 'GoPlus Web3 / dApp Security',
      category: 'threat_feed',
      status: 'failed',
      detail:
        goPlusRes.status === 'fulfilled'
          ? goPlusRes.value.error || 'GoPlus query failed.'
          : 'GoPlus request failed.',
      sendsTargetUrlToThirdParty: true,
      privacyNote: 'GoPlus API query failed or returned no record.',
    });
  }

  // Stage 4: DNS & RDAP Domain Age (already resolved in parallel above)
  onProgress?.({ stage: 'dns_rdap', percent: 97 });

  providers.push({
    id: 'doh',
    name: dnsRes.providerName,
    category: 'dns',
    status: dnsRes.checked ? (dnsRes.resolved ? 'checked' : 'flagged') : 'failed',
    detail: dnsRes.detail,
    sendsTargetUrlToThirdParty: true,
    privacyNote: 'Resolves hostname only (not full URL path) via encrypted DNS-over-HTTPS.',
  });

  if (dnsRes.checked && dnsRes.resolved === false) {
    reasons.push({
      code: 'DNS_UNRESOLVED',
      severity: 'medium',
      source: dnsRes.providerName,
      detail: `Domain "${finalHostname}" does not currently resolve to public DNS A/AAAA/MX records.`,
    });
  }

  providers.push({
    id: 'rdap',
    name: 'Authoritative TLD RDAP',
    category: 'rdap',
    status: rdapRes.status === 'available' ? 'checked' : 'unavailable',
    detail: rdapRes.note,
    sendsTargetUrlToThirdParty: rdapRes.rdapServer !== null,
    privacyNote:
      'Queries only the apex domain against its public TLD registry when supported over CORS.',
  });

  if (rdapRes.status === 'available' && rdapRes.ageDays !== null) {
    if (rdapRes.ageDays < 30) {
      reasons.push({
        code: 'NEWLY_REGISTERED_DOMAIN',
        severity: 'high',
        source: 'Authoritative RDAP',
        detail: `Domain registered only ${rdapRes.ageDays} day(s) ago (${rdapRes.registeredAt?.slice(
          0,
          10
        )}). Fresh domains carry higher phishing risk.`,
      });
    } else if (rdapRes.ageDays < 90) {
      reasons.push({
        code: 'YOUNG_DOMAIN_UNDER_90D',
        severity: 'medium',
        source: 'Authoritative RDAP',
        detail: `Domain is relatively new (${rdapRes.ageDays} days old, registered ${rdapRes.registeredAt?.slice(
          0,
          10
        )}).`,
      });
    }
  }

  // Stage 5: Honest Final Verdict Computation
  onProgress?.({ stage: 'verdict', percent: 100 });

  const hasFeedMaliciousMatch = reasons.some((r) =>
    [
      'OPENPHISH_LISTED',
      'SCAMSNIFFER_LISTED',
      'METAMASK_BLACKLISTED',
      'PHISHING_DB_LISTED',
      'GOPLUS_PHISHING_SITE',
    ].includes(r.code)
  );

  const hasCriticalLexicalThreat = reasons.some((r) =>
    [
      'URL_USERINFO_SPOOFING',
      'DANGEROUS_FILE_DOWNLOAD',
      'SEED_PHRASE_LURE',
      'UNICODE_HOMOGLYPH',
    ].includes(r.code)
  );

  const hasHighBrandThreat = reasons.some(
    (r) => (r.code === 'BRAND_IMPERSONATION' || r.code === 'BRAND_TYPOSQUAT') && r.severity === 'high'
  );

  const hasModerateSuspicion = reasons.some((r) =>
    [
      'SHORTENED_LINK_UNVERIFIED',
      'CROSS_DOMAIN_REDIRECT',
      'NEWLY_REGISTERED_DOMAIN',
      'YOUNG_DOMAIN_UNDER_90D',
      'PUNYCODE_HOMOGLYPH',
      'IP_LITERAL_URL',
      'EXCESSIVE_SUBDOMAINS',
      'HIGH_RISK_TLD',
      'NO_TLS_HTTPS',
      'ARCHIVE_FILE_DOWNLOAD',
      'CREDENTIAL_LOGIN_LURE',
      'BRAND_IMPERSONATION',
    ].includes(r.code)
  );

  let verdict: LinkVerdict;
  let riskLevel: LinkRiskLevel;

  if (hasFeedMaliciousMatch || hasCriticalLexicalThreat || hasHighBrandThreat) {
    verdict = 'DANGEROUS';
    riskLevel = 'HIGH';
  } else if (hasModerateSuspicion) {
    verdict = 'SUSPICIOUS';
    riskLevel = 'MEDIUM';
  } else if (
    (dnsRes.checked && dnsRes.resolved === false) ||
    trustedFeedChecksCount < 2 ||
    (!dnsRes.checked && !officialMatchedBrand && !officialWhitelisted)
  ) {
    verdict = 'UNKNOWN';
    riskLevel = 'UNKNOWN';
    if (trustedFeedChecksCount < 2) {
      reasons.push({
        code: 'INSUFFICIENT_INTEL',
        severity: 'info',
        source: 'VAULTIX Integrity Guard',
        detail:
          'Too few external threat intelligence sources responded to evaluate this link reliably.',
      });
    }
  } else {
    verdict = 'SAFE_INDICATORS_NOT_DETECTED';
    riskLevel = 'LOW';
    if (officialMatchedBrand || officialWhitelisted) {
      reasons.push({
        code: 'TRUSTED_OFFICIAL_DOMAIN',
        severity: 'info',
        source: 'VAULTIX Domain Check',
        detail: `Matches recognized official domain (${finalHostname}) with zero threat flags.`,
      });
    }
  }

  return {
    inputRaw: rawInput.trim(),
    extractedFromText: validated.extractedFromText,
    originalUrl,
    finalUrl,
    finalDestinationVerified,
    destinationVerificationNote,
    originalHostname,
    finalHostname,
    apexDomain,
    scheme: finalParsed.protocol === 'http:' ? 'http' : 'https',
    isShortenedLink,
    unshortenerUsed,
    crossDomainRedirect,
    verdict,
    riskLevel,
    reasons,
    providers,
    dnsRecords: dnsRes.records,
    dnsResolved: dnsRes.resolved,
    domainAge: rdapRes,
    matchedBrands,
    officialMatchedBrand,
    checkedAt: new Date().toISOString(),
  };
}
