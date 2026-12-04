import dns from 'node:dns/promises';
import net from 'node:net';
import tls from 'node:tls';
import { ethers } from 'ethers';
import { db } from '../../db/index.ts';
import { flaggedThreats, networks } from '../../db/schema.ts';
import { createEvmProvider, withNetworkFailover, type NetworkRecord } from '../blockchain/adapters.ts';

export type DappSignalCode =
  | 'FLAGGED_PHISHING_DOMAIN'
  | 'OPENPHISH_LISTED'
  | 'GOPLUS_PHISHING_SITE'
  | 'PUNYCODE_HOMOGLYPH'
  | 'HIGH_RISK_TLD'
  | 'BRAND_IMPERSONATION'
  | 'URL_USERINFO_SPOOFING'
  | 'IP_LITERAL_URL'
  | 'EXCESSIVE_SUBDOMAINS'
  | 'SHORTENED_LINK'
  | 'CROSS_DOMAIN_REDIRECT'
  | 'SUSPICIOUS_FILE_DOWNLOAD'
  | 'CREDENTIAL_HARVESTING_FORM'
  | 'SEED_PHRASE_FORM_DETECTED'
  | 'DANGEROUS_WALLET_METHODS'
  | 'WALLET_CONNECT_NO_SEED'
  | 'CONTRACT_EMBEDDED'
  | 'NO_TLS_HTTPS'
  | 'TLS_CERT_ISSUE'
  | 'DNS_UNRESOLVED'
  | 'SUSPICIOUS_CLIENT_REDIRECT';

export interface DappRiskSignal {
  code: DappSignalCode;
  severity: 'high' | 'medium' | 'info';
  source: string;
  detail: string;
}

export interface RedirectHop {
  url: string;
  hostname: string;
  status: number;
}

export interface TlsCertificateInfo {
  checked: boolean;
  authorized: boolean;
  authorizationError: string | null;
  issuer: string | null;
  subject: string | null;
  validFrom: string | null;
  validTo: string | null;
  daysRemaining: number | null;
}

export interface EmbeddedContractCheck {
  address: string;
  networkSlug: string;
  isContract: boolean;
  isEip7702: boolean;
  balanceFormatted: string;
  txCount: number;
  isFlaggedThreat: boolean;
  threatLabel?: string;
}

export interface DappCheckReport {
  inputUrl: string;
  extractedFromText: boolean;
  normalizedUrl: string;
  finalUrl: string;
  hostname: string;
  finalHostname: string;
  isShortenedLink: boolean;
  redirectChain: RedirectHop[];
  verdict: 'clean' | 'caution' | 'high_risk';
  confidenceLevel: 'high' | 'medium' | 'low';
  httpStatus: number | null;
  contentType: string | null;
  pageTitle: string | null;
  metaDescription: string | null;
  dnsRecords: string[];
  tlsInfo: TlsCertificateInfo | null;
  securityHeaders: {
    hsts: boolean;
    csp: boolean;
    xFrameOptions: boolean;
  };
  dataSources: string[];
  failedSources: string[];
  signals: DappRiskSignal[];
  detectedWalletMethods: string[];
  embeddedAddresses: EmbeddedContractCheck[];
  fetchError: string | null;
  checkedAt: string;
}

const HIGH_RISK_TLDS = new Set([
  'top',
  'cfd',
  'tk',
  'ml',
  'ga',
  'cf',
  'gq',
  'click',
  'claims',
  'gift',
  'win',
  'loan',
  'xyz',
  'icu',
  'buzz',
  'rest',
  'sbs',
  'shop',
  'vip',
]);

const URL_SHORTENER_DOMAINS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'rb.gy',
  'cutt.ly',
  'is.gd',
  'shorturl.at',
  'rebrand.ly',
  'ow.ly',
  'goo.gl',
  't.ly',
  'tiny.cc',
  'v.gd',
  'clck.ru',
  's.id',
  'buff.ly',
  'lnkd.in',
  'adf.ly',
  'short.io',
  'bl.ink',
]);

const DANGEROUS_DOWNLOAD_EXTS = [
  '.apk',
  '.exe',
  '.scr',
  '.bat',
  '.cmd',
  '.msi',
  '.dmg',
  '.iso',
  '.vbs',
  '.ps1',
  '.jar',
  '.hta',
  '.rar',
  '.zip',
];

const KNOWN_BRAND_DOMAINS: Array<{ keyword: string; officialDomains: string[] }> = [
  // Web3 & Wallets
  { keyword: 'metamask', officialDomains: ['metamask.io'] },
  { keyword: 'uniswap', officialDomains: ['uniswap.org', 'app.uniswap.org'] },
  { keyword: 'pancakeswap', officialDomains: ['pancakeswap.finance'] },
  { keyword: 'etherscan', officialDomains: ['etherscan.io'] },
  { keyword: 'bscscan', officialDomains: ['bscscan.com'] },
  { keyword: 'binance', officialDomains: ['binance.com', 'binance.us', 'bnbchain.org'] },
  { keyword: 'trustwallet', officialDomains: ['trustwallet.com'] },
  { keyword: 'phantom', officialDomains: ['phantom.app', 'phantom.com'] },
  { keyword: 'ledger', officialDomains: ['ledger.com'] },
  { keyword: 'trezor', officialDomains: ['trezor.io'] },
  { keyword: 'revoke', officialDomains: ['revoke.cash'] },
  { keyword: 'opensea', officialDomains: ['opensea.io'] },
  { keyword: 'coinbase', officialDomains: ['coinbase.com'] },
  // Messaging, Finance & Everyday Platforms Abused in Shared Links
  { keyword: 'telegram', officialDomains: ['telegram.org', 't.me', 'web.telegram.org'] },
  { keyword: 'whatsapp', officialDomains: ['whatsapp.com', 'wa.me', 'web.whatsapp.com'] },
  { keyword: 'paypal', officialDomains: ['paypal.com', 'paypal.me'] },
  { keyword: 'payoneer', officialDomains: ['payoneer.com'] },
  { keyword: 'redotpay', officialDomains: ['redotpay.com'] },
  { keyword: 'wise', officialDomains: ['wise.com'] },
  { keyword: 'google', officialDomains: ['google.com', 'accounts.google.com', 'workspace.google.com'] },
  { keyword: 'apple', officialDomains: ['apple.com', 'icloud.com'] },
  { keyword: 'microsoft', officialDomains: ['microsoft.com', 'live.com', 'office.com'] },
  { keyword: 'instagram', officialDomains: ['instagram.com'] },
  { keyword: 'facebook', officialDomains: ['facebook.com', 'fb.com'] },
  { keyword: 'amazon', officialDomains: ['amazon.com', 'amazon.fr', 'amazon.co.uk', 'amazon.de'] },
  { keyword: 'netflix', officialDomains: ['netflix.com'] },
];

// External Phishing Feed Cache (30-min TTL)
interface ExternalFeedCache {
  fetchedAt: number;
  metamaskBlacklist: Set<string>;
  scamsnifferDomains: Set<string>;
  openphishUrls: Set<string>;
  openphishHosts: Set<string>;
}

let externalFeedCache: ExternalFeedCache | null = null;
const FEED_CACHE_TTL_MS = 30 * 60 * 1000;

async function fetchExternalPhishingFeeds(): Promise<{
  cache: ExternalFeedCache;
  activeSources: string[];
  failedSources: string[];
}> {
  const now = Date.now();
  if (externalFeedCache && now - externalFeedCache.fetchedAt < FEED_CACHE_TTL_MS) {
    return {
      cache: externalFeedCache,
      activeSources: [
        ...(externalFeedCache.metamaskBlacklist.size > 0 ? ['MetaMask Phishing DB'] : []),
        ...(externalFeedCache.scamsnifferDomains.size > 0 ? ['ScamSniffer'] : []),
        ...(externalFeedCache.openphishHosts.size > 0 ? ['OpenPhish'] : []),
      ],
      failedSources: [],
    };
  }

  const metamaskBlacklist = new Set<string>();
  const scamsnifferDomains = new Set<string>();
  const openphishUrls = new Set<string>();
  const openphishHosts = new Set<string>();
  const activeSources: string[] = [];
  const failedSources: string[] = [];

  const fetchJsonOrText = async (url: string, timeoutMs = 4500) => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } finally {
      clearTimeout(timer);
    }
  };

  const results = await Promise.allSettled([
    fetchJsonOrText(
      'https://raw.githubusercontent.com/MetaMask/eth-phishing-detect/main/src/config.json'
    ).then((txt) => {
      const data = JSON.parse(txt) as { blacklist?: string[] };
      for (const d of data.blacklist || []) {
        metamaskBlacklist.add(String(d).toLowerCase());
      }
      activeSources.push('MetaMask Phishing DB');
    }),
    fetchJsonOrText(
      'https://raw.githubusercontent.com/scamsniffer/scam-database/main/blacklist/domains.json'
    ).then((txt) => {
      const arr = JSON.parse(txt) as string[];
      for (const d of arr || []) {
        scamsnifferDomains.add(String(d).toLowerCase());
      }
      activeSources.push('ScamSniffer');
    }),
    fetchJsonOrText('https://openphish.com/feed.txt').then((txt) => {
      const lines = txt.split(/\r?\n/).filter(Boolean);
      for (const line of lines) {
        const clean = line.trim().toLowerCase();
        openphishUrls.add(clean);
        try {
          const u = new URL(clean);
          openphishHosts.add(u.hostname.toLowerCase());
        } catch {
          // ignore malformed feed line
        }
      }
      activeSources.push('OpenPhish');
    }),
  ]);

  if (results[0].status === 'rejected') failedSources.push('MetaMask Phishing DB');
  if (results[1].status === 'rejected') failedSources.push('ScamSniffer');
  if (results[2].status === 'rejected') failedSources.push('OpenPhish');

  externalFeedCache = {
    fetchedAt: now,
    metamaskBlacklist,
    scamsnifferDomains,
    openphishUrls,
    openphishHosts,
  };

  return { cache: externalFeedCache, activeSources, failedSources };
}

function isPrivateOrBlockedIp(ip: string): boolean {
  if (!net.isIP(ip)) return true;
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    const [a, b] = parts;
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  const lower = ip.toLowerCase();
  if (lower.startsWith('::ffff:')) {
    const v4 = lower.slice(7);
    if (net.isIPv4(v4)) return isPrivateOrBlockedIp(v4);
  }
  if (
    lower === '::1' ||
    lower === '::' ||
    lower.startsWith('fc') ||
    lower.startsWith('fd') ||
    lower.startsWith('fe80')
  ) {
    return true;
  }
  return false;
}

async function assertPublicUrlTarget(target: URL): Promise<void> {
  if (target.protocol !== 'http:' && target.protocol !== 'https:') {
    throw new Error('Only HTTP/HTTPS URLs are allowed.');
  }
  const hostname = target.hostname.toLowerCase();
  if (
    !hostname ||
    hostname === 'localhost' ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.localhost') ||
    (net.isIP(hostname) && isPrivateOrBlockedIp(hostname))
  ) {
    throw new Error('Internal or private network targets cannot be inspected.');
  }
  const addrs = await dns.lookup(hostname, { all: true }).catch(() => []);
  if (addrs.some((a) => isPrivateOrBlockedIp(a.address))) {
    throw new Error('Target domain resolves to a restricted IP address.');
  }
}

function extractUrlFromInput(raw: string): { candidate: string; extractedFromText: boolean } {
  const trimmed = raw.trim();
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    throw new Error('Dangerous URL scheme is blocked.');
  }
  const explicitMatch = trimmed.match(/https?:\/\/[^\s<>"'`]+/i);
  if (explicitMatch) {
    const cleaned = explicitMatch[0].replace(/[),.;!?]+$/, '');
    return {
      candidate: cleaned,
      extractedFromText: cleaned !== trimmed,
    };
  }
  // If user pasted a chat message with a bare domain like "check bit.ly/abc now"
  if (/\s/.test(trimmed)) {
    const domainToken = trimmed.match(/\b([a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s<>"'`]*)?/i);
    if (domainToken) {
      return {
        candidate: domainToken[0].replace(/[),.;!?]+$/, ''),
        extractedFromText: true,
      };
    }
  }
  return { candidate: trimmed, extractedFromText: false };
}

async function safeFetchWithRedirectTrace(
  url: string,
  maxBytes = 420_000,
  timeoutMs = 7000
): Promise<{
  status: number;
  text: string;
  finalUrl: string;
  redirectChain: RedirectHop[];
  contentType: string | null;
  contentDisposition: string | null;
  securityHeaders: { hsts: boolean; csp: boolean; xFrameOptions: boolean };
}> {
  let currentUrl = new URL(url);
  const redirectChain: RedirectHop[] = [];

  for (let hop = 0; hop <= 6; hop++) {
    await assertPublicUrlTarget(currentUrl);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(currentUrl.toString(), {
        signal: ctrl.signal,
        redirect: 'manual',
        headers: {
          'User-Agent': 'VAULTIX-Link-Inspector/2.0',
          Accept: 'text/html,application/xhtml+xml,application/javascript,text/javascript,*/*',
        },
      });

      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get('location');
        if (!loc) throw new Error('Redirect without Location header');
        const nextUrl = new URL(loc, currentUrl.origin);
        redirectChain.push({
          url: currentUrl.toString(),
          hostname: currentUrl.hostname.toLowerCase(),
          status: res.status,
        });
        currentUrl = nextUrl;
        continue;
      }

      const contentType = res.headers.get('content-type');
      const contentDisposition = res.headers.get('content-disposition');
      const securityHeaders = {
        hsts: Boolean(res.headers.get('strict-transport-security')),
        csp: Boolean(res.headers.get('content-security-policy')),
        xFrameOptions: Boolean(res.headers.get('x-frame-options')),
      };

      const isText =
        !contentType ||
        /text|html|json|javascript|xml/i.test(contentType);

      let text = '';
      if (isText) {
        const buf = await res.arrayBuffer();
        const sliced = buf.byteLength > maxBytes ? buf.slice(0, maxBytes) : buf;
        text = new TextDecoder().decode(sliced);
      }

      return {
        status: res.status,
        text,
        finalUrl: currentUrl.toString(),
        redirectChain,
        contentType,
        contentDisposition,
        securityHeaders,
      };
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error('Too many HTTP redirects (> 6 hops).');
}

async function inspectTlsCertificate(hostname: string): Promise<TlsCertificateInfo> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (info: TlsCertificateInfo) => {
      if (settled) return;
      settled = true;
      resolve(info);
    };

    const timer = setTimeout(() => {
      finish({
        checked: false,
        authorized: false,
        authorizationError: 'TLS handshake timeout',
        issuer: null,
        subject: null,
        validFrom: null,
        validTo: null,
        daysRemaining: null,
      });
    }, 3500);

    try {
      const socket = tls.connect(
        {
          host: hostname,
          port: 443,
          servername: net.isIP(hostname) ? undefined : hostname,
          rejectUnauthorized: false,
        },
        () => {
          try {
            const cert = socket.getPeerCertificate();
            const validTo = cert?.valid_to || null;
            const daysRemaining = validTo
              ? Math.floor((new Date(validTo).getTime() - Date.now()) / 86_400_000)
              : null;
            const issuer =
              typeof cert?.issuer?.O === 'string'
                ? cert.issuer.O
                : typeof cert?.issuer?.CN === 'string'
                ? cert.issuer.CN
                : null;
            const subject = typeof cert?.subject?.CN === 'string' ? cert.subject.CN : null;
            clearTimeout(timer);
            socket.end();
            finish({
              checked: Boolean(cert && Object.keys(cert).length > 0),
              authorized: socket.authorized,
              authorizationError: socket.authorizationError
                ? String(socket.authorizationError)
                : null,
              issuer,
              subject,
              validFrom: cert?.valid_from || null,
              validTo,
              daysRemaining,
            });
          } catch {
            clearTimeout(timer);
            socket.end();
            finish({
              checked: false,
              authorized: false,
              authorizationError: 'Unable to parse peer certificate',
              issuer: null,
              subject: null,
              validFrom: null,
              validTo: null,
              daysRemaining: null,
            });
          }
        }
      );

      socket.on('error', (err) => {
        clearTimeout(timer);
        finish({
          checked: false,
          authorized: false,
          authorizationError: err.message,
          issuer: null,
          subject: null,
          validFrom: null,
          validTo: null,
          daysRemaining: null,
        });
      });
    } catch (err) {
      clearTimeout(timer);
      finish({
        checked: false,
        authorized: false,
        authorizationError: err instanceof Error ? err.message : 'TLS error',
        issuer: null,
        subject: null,
        validFrom: null,
        validTo: null,
        daysRemaining: null,
      });
    }
  });
}

async function queryGoPlusDappSecurity(targetUrl: string): Promise<{
  ok: boolean;
  isPhishing: boolean;
  detail: string | null;
}> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 4500);
  try {
    const res = await fetch(
      `https://api.gopluslabs.io/api/v1/dapp_security?url=${encodeURIComponent(targetUrl)}`,
      { signal: ctrl.signal }
    );
    if (!res.ok) return { ok: false, isPhishing: false, detail: null };
    const data = (await res.json()) as {
      code?: number;
      result?: {
        is_audit?: number;
        project_name?: string;
        phishing_site?: number;
        contracts_security?: unknown[];
      };
    };
    const isPhishing = Number(data?.result?.phishing_site) === 1;
    return {
      ok: true,
      isPhishing,
      detail: isPhishing
        ? 'GoPlus dApp Security flagged this URL as a phishing or malicious site.'
        : null,
    };
  } catch {
    return { ok: false, isPhishing: false, detail: null };
  } finally {
    clearTimeout(timer);
  }
}

function checkHostnamePatterns(
  hostname: string,
  fullUrl: string,
  threatMap: Map<string, typeof flaggedThreats.$inferSelect>,
  feedCache: ExternalFeedCache,
  signals: DappRiskSignal[],
  seenKeys: Set<string>
) {
  const addSignal = (sig: DappRiskSignal) => {
    const key = `${sig.code}:${sig.detail}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    signals.push(sig);
  };

  const bareHost = hostname.replace(/^www\./, '');
  const parts = bareHost.split('.');
  const rootDomain = parts.length >= 2 ? parts.slice(-2).join('.') : bareHost;

  // Local VAULTIX DB
  const domainThreat =
    threatMap.get(hostname) || threatMap.get(bareHost) || threatMap.get(rootDomain);
  if (domainThreat) {
    addSignal({
      code: 'FLAGGED_PHISHING_DOMAIN',
      severity: 'high',
      source: 'VAULTIX Threat Registry',
      detail: `${domainThreat.label}: ${domainThreat.evidenceSummary}`,
    });
  }

  // MetaMask & ScamSniffer feeds
  if (
    feedCache.metamaskBlacklist.has(hostname) ||
    feedCache.metamaskBlacklist.has(bareHost) ||
    feedCache.metamaskBlacklist.has(rootDomain)
  ) {
    addSignal({
      code: 'FLAGGED_PHISHING_DOMAIN',
      severity: 'high',
      source: 'MetaMask Phishing DB',
      detail: `Domain "${bareHost}" is listed in MetaMask Eth-Phishing-Detect blacklist.`,
    });
  }

  if (
    feedCache.scamsnifferDomains.has(hostname) ||
    feedCache.scamsnifferDomains.has(bareHost) ||
    feedCache.scamsnifferDomains.has(rootDomain)
  ) {
    addSignal({
      code: 'FLAGGED_PHISHING_DOMAIN',
      severity: 'high',
      source: 'ScamSniffer',
      detail: `Domain "${bareHost}" is flagged in ScamSniffer scam database.`,
    });
  }

  // OpenPhish (Web2 + Web3)
  if (
    feedCache.openphishUrls.has(fullUrl.toLowerCase()) ||
    feedCache.openphishHosts.has(hostname) ||
    feedCache.openphishHosts.has(bareHost)
  ) {
    addSignal({
      code: 'OPENPHISH_LISTED',
      severity: 'high',
      source: 'OpenPhish',
      detail: `URL or domain "${bareHost}" appears in active OpenPhish phishing feed.`,
    });
  }

  // IP literal host
  if (net.isIP(hostname)) {
    addSignal({
      code: 'IP_LITERAL_URL',
      severity: 'high',
      source: 'URL Structure',
      detail: `Link points directly to raw IP address (${hostname}) instead of a registered domain name.`,
    });
  }

  // Punycode homoglyph
  if (hostname.includes('xn--')) {
    addSignal({
      code: 'PUNYCODE_HOMOGLYPH',
      severity: 'high',
      source: 'IDN Heuristic',
      detail: 'Domain uses IDN Punycode (xn--) encoding often used in lookalike character phishing.',
    });
  }

  // Excessive subdomains
  if (!net.isIP(hostname) && parts.length >= 4) {
    addSignal({
      code: 'EXCESSIVE_SUBDOMAINS',
      severity: 'medium',
      source: 'URL Structure',
      detail: `Domain contains ${parts.length - 2} nested subdomains (${hostname}), often used to disguise the real root domain.`,
    });
  }

  // Risky TLD
  const tld = hostname.split('.').pop() || '';
  if (HIGH_RISK_TLDS.has(tld)) {
    addSignal({
      code: 'HIGH_RISK_TLD',
      severity: 'medium',
      source: 'TLD Reputation',
      detail: `Top-level domain .${tld} is frequently abused in phishing links sent via messaging apps.`,
    });
  }

  // Brand impersonation (Web2 + Web3)
  for (const brand of KNOWN_BRAND_DOMAINS) {
    if (hostname.includes(brand.keyword)) {
      const isOfficial = brand.officialDomains.some(
        (od) => hostname === od || hostname.endsWith(`.${od}`)
      );
      if (!isOfficial) {
        addSignal({
          code: 'BRAND_IMPERSONATION',
          severity: 'high',
          source: 'Brand Protection',
          detail: `Domain references "${brand.keyword}" but is NOT an official domain (${brand.officialDomains.join(', ')}).`,
        });
      }
    }
  }
}

export async function inspectDappUrl(rawInput: string): Promise<DappCheckReport> {
  const rawTrimmed = (rawInput || '').trim();
  if (!rawTrimmed) throw new Error('Please provide a URL or link to inspect.');

  const { candidate, extractedFromText } = extractUrlFromInput(rawTrimmed);
  const withProto = /^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`;

  let parsed: URL;
  try {
    parsed = new URL(withProto);
  } catch {
    throw new Error('Invalid URL format.');
  }

  await assertPublicUrlTarget(parsed);

  const hostname = parsed.hostname.toLowerCase();
  const bareInitialHost = hostname.replace(/^www\./, '');
  const isShortenedLink = URL_SHORTENER_DOMAINS.has(bareInitialHost);

  const [threats, externalFeeds] = await Promise.all([
    db.select().from(flaggedThreats),
    fetchExternalPhishingFeeds(),
  ]);
  const threatMap = new Map(threats.map((t) => [t.identifier.toLowerCase(), t]));

  const signals: DappRiskSignal[] = [];
  const seenKeys = new Set<string>();
  const dataSources: string[] = ['VAULTIX Threat Registry', ...externalFeeds.activeSources];
  const failedSources: string[] = [...externalFeeds.failedSources];

  const pushSignal = (sig: DappRiskSignal) => {
    const key = `${sig.code}:${sig.detail}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    signals.push(sig);
  };

  if (parsed.protocol === 'http:') {
    pushSignal({
      code: 'NO_TLS_HTTPS',
      severity: 'medium',
      source: 'Transport Security',
      detail: 'Link uses unencrypted HTTP instead of HTTPS.',
    });
  }

  if (parsed.username || parsed.password || parsed.href.includes('@')) {
    const beforeFirstSlash = parsed.href.replace(/^https?:\/\//i, '').split('/')[0];
    if (beforeFirstSlash.includes('@')) {
      pushSignal({
        code: 'URL_USERINFO_SPOOFING',
        severity: 'high',
        source: 'URL Structure',
        detail: 'URL contains "@" before the destination host — a classic trick to hide the real target domain.',
      });
    }
  }

  if (isShortenedLink) {
    pushSignal({
      code: 'SHORTENED_LINK',
      severity: 'medium',
      source: 'Redirect Tracer',
      detail: `Shortened URL (${bareInitialHost}) hides the true destination; tracing full redirect path.`,
    });
  }

  const lowerPath = parsed.pathname.toLowerCase();
  const matchedExt = DANGEROUS_DOWNLOAD_EXTS.find((ext) => lowerPath.endsWith(ext));
  if (matchedExt) {
    pushSignal({
      code: 'SUSPICIOUS_FILE_DOWNLOAD',
      severity: 'high',
      source: 'Download Safety',
      detail: `Link points directly to a downloadable executable or archive (${matchedExt}). Do not open unexpected files sent by strangers.`,
    });
  }

  // Check initial hostname patterns
  checkHostnamePatterns(
    hostname,
    parsed.toString(),
    threatMap,
    externalFeeds.cache,
    signals,
    seenKeys
  );

  // Fetch & trace redirects safely
  let httpStatus: number | null = null;
  let contentType: string | null = null;
  let pageTitle: string | null = null;
  let metaDescription: string | null = null;
  let fetchError: string | null = null;
  let finalUrl = parsed.toString();
  let finalHostname = hostname;
  let redirectChain: RedirectHop[] = [];
  let securityHeaders = { hsts: false, csp: false, xFrameOptions: false };
  const detectedWalletMethods = new Set<string>();
  const rawAddresses = new Set<string>();

  try {
    const htmlRes = await safeFetchWithRedirectTrace(parsed.toString());
    httpStatus = htmlRes.status;
    contentType = htmlRes.contentType;
    finalUrl = htmlRes.finalUrl;
    redirectChain = htmlRes.redirectChain;
    securityHeaders = htmlRes.securityHeaders;
    const finalParsed = new URL(finalUrl);
    finalHostname = finalParsed.hostname.toLowerCase();

    if (finalParsed.protocol === 'http:' && parsed.protocol === 'https:') {
      pushSignal({
        code: 'NO_TLS_HTTPS',
        severity: 'high',
        source: 'Transport Security',
        detail: 'HTTPS link redirected to an unencrypted HTTP destination.',
      });
    }

    if (
      redirectChain.length > 0 &&
      finalHostname.replace(/^www\./, '') !== bareInitialHost
    ) {
      pushSignal({
        code: 'CROSS_DOMAIN_REDIRECT',
        severity: isShortenedLink ? 'info' : 'medium',
        source: 'Redirect Tracer',
        detail: `Link redirected across ${redirectChain.length} hop(s) from ${hostname} to ${finalHostname}.`,
      });
      checkHostnamePatterns(
        finalHostname,
        finalUrl,
        threatMap,
        externalFeeds.cache,
        signals,
        seenKeys
      );
    }

    if (
      htmlRes.contentDisposition &&
      /attachment/i.test(htmlRes.contentDisposition)
    ) {
      pushSignal({
        code: 'SUSPICIOUS_FILE_DOWNLOAD',
        severity: 'high',
        source: 'HTTP Headers',
        detail: `Server forced a file download (${htmlRes.contentDisposition.slice(0, 80)}).`,
      });
    }

    const html = htmlRes.text;
    if (html) {
      const titleMatch = html.match(/<title[^>]*>([\s\S]{1,160}?)<\/title>/i);
      if (titleMatch) {
        pageTitle = titleMatch[1].replace(/\s+/g, ' ').trim();
      }

      const descMatch = html.match(
        /<meta[^>]+name=["']description["'][^>]+content=["']([^"']{1,240})["']/i
      );
      if (descMatch) {
        metaDescription = descMatch[1].replace(/\s+/g, ' ').trim();
      }

      // Check meta refresh / hidden JS redirect
      if (/<meta[^>]+http-equiv=["']refresh["']/i.test(html)) {
        pushSignal({
          code: 'SUSPICIOUS_CLIENT_REDIRECT',
          severity: 'medium',
          source: 'HTML Inspection',
          detail: 'Page contains an automatic HTML meta-refresh redirect.',
        });
      }

      let combinedCode = html;
      const scriptMatches = Array.from(html.matchAll(/<script[^>]+src=["']([^"']+)["']/gi))
        .map((m) => m[1])
        .slice(0, 4);

      for (const src of scriptMatches) {
        try {
          const scriptUrl = new URL(src, finalParsed.origin);
          if (scriptUrl.hostname.toLowerCase() === finalHostname) {
            const jsRes = await safeFetchWithRedirectTrace(scriptUrl.toString(), 280_000, 4000);
            combinedCode += '\n' + jsRes.text;
          }
        } catch {
          // ignore sub-bundle fetch error
        }
      }

      const seedPatterns =
        /\b(seed\s*phrase|recovery\s*phrase|12\s*words|24\s*words|import\s*mnemonic|enter\s*private\s*key)\b/i;
      if (seedPatterns.test(combinedCode)) {
        pushSignal({
          code: 'SEED_PHRASE_FORM_DETECTED',
          severity: 'high',
          source: 'Content Inspection',
          detail:
            'Page or script contains seed-phrase / private-key entry prompts. Never enter recovery phrases on any website.',
        });
      }

      // Credential harvesting check for general shared links
      const hasPasswordInput = /<input[^>]+type=["']password["']/i.test(html);
      const hasUrgentLoginText =
        /\b(verify your account|suspended|confirm identity|enter otp|credit card|cvv|unlock wallet|claim reward|airdrop claim)\b/i.test(
          html
        );
      if (
        hasPasswordInput &&
        (signals.some((s) => s.code === 'BRAND_IMPERSONATION' || s.code === 'HIGH_RISK_TLD' || s.code === 'IP_LITERAL_URL') ||
          hasUrgentLoginText)
      ) {
        pushSignal({
          code: 'CREDENTIAL_HARVESTING_FORM',
          severity: 'high',
          source: 'Form Inspection',
          detail:
            'Page renders a password/verification form alongside suspicious domain or urgency cues.',
        });
      }

      const walletMethodsList = [
        'eth_requestAccounts',
        'eth_sendTransaction',
        'eth_sign',
        'eth_signTypedData_v4',
        'personal_sign',
        'setApprovalForAll',
        'increaseAllowance',
        'Permit2',
        'seaport',
      ];
      for (const method of walletMethodsList) {
        if (combinedCode.includes(method)) {
          detectedWalletMethods.add(method);
        }
      }

      const dangerousCalls = ['eth_sign', 'setApprovalForAll', 'Permit2', 'seaport'].filter((m) =>
        detectedWalletMethods.has(m)
      );
      if (dangerousCalls.length > 0) {
        pushSignal({
          code: 'DANGEROUS_WALLET_METHODS',
          severity: 'medium',
          source: 'Script Inspection',
          detail: `High-privilege wallet signatures detected in client bundle: ${dangerousCalls.join(', ')}`,
        });
      } else if (
        detectedWalletMethods.has('eth_requestAccounts') &&
        !seedPatterns.test(combinedCode)
      ) {
        pushSignal({
          code: 'WALLET_CONNECT_NO_SEED',
          severity: 'info',
          source: 'Script Inspection',
          detail:
            'Standard EIP-1193 wallet connection detected with no seed-phrase prompts found in initial scripts.',
        });
      }

      const addrMatches = combinedCode.match(/0x[a-fA-F0-9]{40}/g) || [];
      for (const rawAddr of addrMatches) {
        if (
          rawAddr === '0x0000000000000000000000000000000000000000' ||
          rawAddr.toLowerCase() === '0x000000000000000000000000000000000000dead'
        ) {
          continue;
        }
        try {
          rawAddresses.add(ethers.getAddress(rawAddr));
          if (rawAddresses.size >= 5) break;
        } catch {
          // ignore
        }
      }
    }
  } catch (err) {
    fetchError = err instanceof Error ? err.message : 'Unable to fetch target URL';
  }

  // Parallel DNS + TLS + GoPlus checks on the final resolved domain
  const [dnsRes, tlsInfo, goplusRes] = await Promise.all([
    (async () => {
      const records: string[] = [];
      const [a4, a6, mx] = await Promise.allSettled([
        dns.resolve4(finalHostname),
        dns.resolve6(finalHostname),
        dns.resolveMx(finalHostname),
      ]);
      if (a4.status === 'fulfilled') records.push(...a4.value.map((ip) => `A: ${ip}`));
      if (a6.status === 'fulfilled') records.push(...a6.value.slice(0, 2).map((ip) => `AAAA: ${ip}`));
      if (mx.status === 'fulfilled') records.push(...mx.value.slice(0, 2).map((m) => `MX: ${m.exchange}`));
      return records;
    })(),
    finalUrl.startsWith('https://') ? inspectTlsCertificate(finalHostname) : Promise.resolve(null),
    queryGoPlusDappSecurity(finalUrl),
  ]);

  if (dnsRes.length > 0) {
    dataSources.push('DNS Resolution');
  } else if (!net.isIP(finalHostname)) {
    pushSignal({
      code: 'DNS_UNRESOLVED',
      severity: 'medium',
      source: 'DNS Resolution',
      detail: `Public DNS records did not resolve cleanly for ${finalHostname}.`,
    });
  }

  if (tlsInfo) {
    dataSources.push('TLS Certificate');
    if (tlsInfo.checked && (!tlsInfo.authorized || (tlsInfo.daysRemaining !== null && tlsInfo.daysRemaining < 0))) {
      pushSignal({
        code: 'TLS_CERT_ISSUE',
        severity: 'high',
        source: 'TLS Certificate',
        detail: `SSL/TLS certificate warning: ${tlsInfo.authorizationError || 'Invalid or expired certificate'}.`,
      });
    }
  }

  if (goplusRes.ok) {
    dataSources.push('GoPlus dApp Security');
    if (goplusRes.isPhishing && goplusRes.detail) {
      pushSignal({
        code: 'GOPLUS_PHISHING_SITE',
        severity: 'high',
        source: 'GoPlus dApp Security',
        detail: goplusRes.detail,
      });
    }
  } else {
    failedSources.push('GoPlus dApp Security');
  }

  // Live RPC verification of embedded EVM addresses on BSC & Ethereum
  const embeddedAddresses: EmbeddedContractCheck[] = [];
  if (rawAddresses.size > 0) {
    const netRows = await db.select().from(networks);
    const bscNet = netRows.find((n) => n.slug === 'bsc');
    const ethNet = netRows.find((n) => n.slug === 'ethereum');
    const checkNets = [bscNet, ethNet].filter((n): n is typeof netRows[number] => Boolean(n));

    for (const addr of Array.from(rawAddresses)) {
      const threat = threatMap.get(addr.toLowerCase());
      let recorded = false;
      for (const n of checkNets) {
        try {
          const augNet: NetworkRecord = {
            ...(n as NetworkRecord),
            fallbackRpcUrl:
              n.slug === 'bsc' ? 'https://bsc-dataseed.binance.org' : n.fallbackRpcUrl,
          };
          const res = await withNetworkFailover(augNet, async (endpoint) => {
            const p = createEvmProvider(endpoint, n.chainId);
            const [bal, nonce, code] = await Promise.all([
              p.getBalance(addr),
              p.getTransactionCount(addr),
              p.getCode(addr),
            ]);
            return { bal, nonce, code };
          });

          if (res.code !== '0x' || res.bal > 0n || res.nonce > 0 || threat) {
            const isEip7702 = res.code.toLowerCase().startsWith('0xef0100') && res.code.length === 48;
            embeddedAddresses.push({
              address: addr,
              networkSlug: n.slug,
              isContract: res.code !== '0x' && !isEip7702,
              isEip7702,
              balanceFormatted: `${Number(ethers.formatEther(res.bal)).toFixed(6)} ${n.symbol}`,
              txCount: res.nonce,
              isFlaggedThreat: Boolean(threat),
              threatLabel: threat?.label,
            });
            recorded = true;
            break;
          }
        } catch {
          // ignore
        }
      }
      if (!recorded && threat) {
        embeddedAddresses.push({
          address: addr,
          networkSlug: 'ethereum',
          isContract: false,
          isEip7702: false,
          balanceFormatted: '0 ETH',
          txCount: 0,
          isFlaggedThreat: true,
          threatLabel: threat.label,
        });
      }
    }

    if (embeddedAddresses.some((e) => e.isFlaggedThreat)) {
      pushSignal({
        code: 'CONTRACT_EMBEDDED',
        severity: 'high',
        source: 'On-Chain Verification',
        detail: 'Embedded address matches a verified sweeper/drainer threat in our registry.',
      });
    } else if (embeddedAddresses.length > 0) {
      pushSignal({
        code: 'CONTRACT_EMBEDDED',
        severity: 'info',
        source: 'On-Chain Verification',
        detail: `Extracted & verified ${embeddedAddresses.length} on-chain address(es) referenced in site code.`,
      });
    }
  }

  const hasHigh = signals.some((s) => s.severity === 'high');
  const hasMedium = signals.some((s) => s.severity === 'medium');
  const verdict: 'clean' | 'caution' | 'high_risk' = hasHigh
    ? 'high_risk'
    : hasMedium
    ? 'caution'
    : 'clean';

  const confidenceLevel: 'high' | 'medium' | 'low' =
    dataSources.length >= 4 ? 'high' : dataSources.length >= 2 ? 'medium' : 'low';

  return {
    inputUrl: rawTrimmed,
    extractedFromText,
    normalizedUrl: parsed.toString(),
    finalUrl,
    hostname,
    finalHostname,
    isShortenedLink,
    redirectChain,
    verdict,
    confidenceLevel,
    httpStatus,
    contentType,
    pageTitle,
    metaDescription,
    dnsRecords: dnsRes,
    tlsInfo,
    securityHeaders,
    dataSources,
    failedSources,
    signals,
    detectedWalletMethods: Array.from(detectedWalletMethods),
    embeddedAddresses,
    fetchError,
    checkedAt: new Date().toISOString(),
  };
}
