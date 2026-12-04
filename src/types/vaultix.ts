export type SupportedLanguage =
  | 'en'
  | 'ar'
  | 'fr'
  | 'es'
  | 'tr'
  | 'de'
  | 'ru'
  | 'hi'
  | 'zh';

export type AppRoute =
  | 'home'
  | 'security'
  | 'markets'
  | 'assetDetail'
  | 'articles'
  | 'about'
  | 'privacy'
  | 'terms'
  | 'contact';

export type SecuritySubTab =
  | 'address'
  | 'approvals'
  | 'dapp'
  | 'threats'
  | 'history';

export type MarketCategory =
  | 'all'
  | 'crypto'
  | 'metals'
  | 'forex'
  | 'equities'
  | 'commodities'
  | 'compare'
  | 'gainers'
  | 'losers'
  | 'trending'
  | 'favorites';

export type ChartPeriod = 'daily' | 'monthly' | 'yearly';

export type ChainFamily = 'evm' | 'tron' | 'bitcoin' | 'solana';
export type RiskVerdict = 'clean' | 'caution' | 'high_risk' | 'unavailable';

export interface SecurityFinding {
  id: string;
  severity: 'high' | 'medium' | 'info';
  code:
    | 'KNOWN_THREAT_ADDRESS'
    | 'INTERACTED_WITH_THREAT'
    | 'GOPLUS_RISK_FLAG'
    | 'EIP7702_DELEGATION_ACTIVE'
    | 'CONTRACT_DANGEROUS_SELECTORS'
    | 'SMART_CONTRACT_ACCOUNT'
    | 'SPAM_PHISHING_TOKENS_DETECTED'
    | 'POSSIBLE_SWEEPER_DRAIN_PATTERN'
    | 'TRON_MULTISIG_PERMISSION_RISK'
    | 'NO_KNOWN_INDICATORS_FOUND'
    | 'SOURCE_UNAVAILABLE_PARTIAL';
  networkSlug: string;
  source: string;
  data: Record<string, string | number | boolean | null>;
}

export interface DiscoveredTokenBalance {
  symbol: string;
  name: string;
  contractAddress: string;
  balance: string;
  decimals: number;
  isSpam: boolean;
  spamReason?: string;
}

export interface RecentTxSummary {
  txHash: string;
  direction: 'in' | 'out' | 'self' | 'contract';
  from: string;
  to: string;
  valueFormatted: string;
  symbol: string;
  timestamp: string | null;
  isFlaggedCounterparty: boolean;
  explorerUrl: string;
}

export interface ChainInspectionResult {
  networkSlug: string;
  networkName: string;
  symbol: string;
  family: ChainFamily;
  explorerAddressUrl: string;
  ok: boolean;
  error?: string;
  dataSources: string[];
  accountType:
    | 'eoa'
    | 'eip7702_delegated'
    | 'smart_contract'
    | 'utxo'
    | 'tron_account'
    | 'solana_account';
  delegateAddress: string | null;
  implementationAddress: string | null;
  dangerousSelectors: string[];
  nativeBalance: string;
  txCount: number | null;
  tokens: DiscoveredTokenBalance[];
  spamTokensCount: number;
  recentTxs: RecentTxSummary[];
  sweeperPatternDetected: boolean;
  tronOwnerThresholdRisk: boolean;
  tronOwnerAddresses: string[];
  flaggedCounterparties: Array<{ address: string; label: string; txHash: string }>;
}

export interface AddressInspectionReport {
  address: string;
  normalizedAddress: string;
  chainFamily: ChainFamily;
  verdict: RiskVerdict;
  confidenceLevel: 'high' | 'medium' | 'low';
  findings: SecurityFinding[];
  chains: ChainInspectionResult[];
  totalSpamTokens: number;
  eip7702Detected: boolean;
  sweeperRiskDetected: boolean;
  dataSources: string[];
  failedSources: string[];
  scannedAt: string;
}

export interface ActiveTokenApproval {
  id: string;
  networkSlug: string;
  networkName: string;
  tokenAddress: string;
  tokenSymbol: string;
  spenderAddress: string;
  spenderLabel: string;
  allowanceFormatted: string;
  isUnlimited: boolean;
  isNftApprovalForAll: boolean;
  isFlaggedSpender: boolean;
  riskLevel: 'high' | 'medium' | 'low';
  source: string;
  revokeUrl: string;
  explorerSpenderUrl: string;
}

export interface ApprovalsScanResult {
  address: string;
  chainsScanned: string[];
  failedChains: string[];
  approvals: ActiveTokenApproval[];
  unlimitedCount: number;
  flaggedCount: number;
  dataSources: string[];
  explorerLinks: Array<{ networkSlug: string; networkName: string; url: string }>;
  scannedAt: string;
}

export interface DappRiskSignal {
  code:
    | 'FLAGGED_PHISHING_DOMAIN'
    | 'GOPLUS_PHISHING_SITE'
    | 'PUNYCODE_HOMOGLYPH'
    | 'HIGH_RISK_TLD'
    | 'BRAND_IMPERSONATION'
    | 'NO_TLS_HTTPS'
    | 'DNS_UNRESOLVED'
    | 'DNS_VERIFIED';
  severity: 'high' | 'medium' | 'info';
  source: string;
  detail: string;
}

export interface DappCheckReport {
  inputUrl: string;
  normalizedUrl: string;
  hostname: string;
  verdict: RiskVerdict;
  confidenceLevel: 'high' | 'medium' | 'low';
  dnsRecords: string[];
  signals: DappRiskSignal[];
  dataSources: string[];
  failedSources: string[];
  checkedAt: string;
}

export interface ThreatFeedEntry {
  id: string;
  identifier: string;
  threatType: 'phishing_domain' | 'drainer_address' | 'sweeper_eoa';
  severity: 'high' | 'medium';
  source: string;
  summary: string;
}

export interface LocalScanHistoryItem {
  id: string;
  kind: 'address' | 'url' | 'approvals';
  target: string;
  verdict: RiskVerdict;
  summary: string;
  scannedAt: string;
}

export interface MarketAsset {
  id: string;
  symbol: string;
  name: string;
  category: 'crypto' | 'metals' | 'forex' | 'equities' | 'commodities';
  price: number | null;
  currency: string;
  changePercent24h: number | null;
  changeAmount24h: number | null;
  high24h: number | null;
  low24h: number | null;
  volume24h: number | null;
  marketCap: number | null;
  sourceName: string;
  updatedAt: string | null;
  freshness: 'live' | 'delayed';
  supportsHistory: boolean;
  historySourceNote?: string;
  coingeckoId?: string;
  binanceSymbol?: string;
  forexTarget?: string;
  isTrending?: boolean;
}

export interface ChartPoint {
  time: number; // Unix seconds
  value: number;
}

export interface AssetChartSeries {
  assetId: string;
  period: ChartPeriod;
  points: ChartPoint[];
  high: number;
  low: number;
  changePercent: number;
  changeAmount: number;
  sourceName: string;
  freshness: 'live' | 'delayed';
  updatedAt: string;
}
