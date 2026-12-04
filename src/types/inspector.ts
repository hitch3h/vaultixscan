export type SupportedLanguage = 'ar' | 'en' | 'fr' | 'es' | 'tr' | 'de' | 'ru' | 'hi' | 'zh';

export interface SecurityFindingItem {
  id: string;
  severity: 'high' | 'medium' | 'info';
  code:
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
    | 'ACTIVE_CLEAN_EOA';
  networkSlug: string;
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
  family: string;
  explorerAddressUrl: string;
  ok: boolean;
  error?: string;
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
  nativeBalanceRaw: string;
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
  chainFamily: 'evm' | 'tron' | 'bitcoin' | 'solana';
  verdict: 'clean' | 'caution' | 'high_risk';
  findings: SecurityFindingItem[];
  chains: ChainInspectionResult[];
  totalSpamTokens: number;
  eip7702Detected: boolean;
  sweeperRiskDetected: boolean;
  ecdsaWeaknessDetected: boolean;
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
  spenderCategory: string;
  allowanceFormatted: string;
  isUnlimited: boolean;
  isNftApprovalForAll: boolean;
  isFlaggedSpender: boolean;
  riskLevel: 'high' | 'medium' | 'low';
  revokeUrl: string;
  explorerSpenderUrl: string;
}

export interface ApprovalsScanResult {
  address: string;
  chainsScanned: string[];
  approvals: ActiveTokenApproval[];
  unlimitedCount: number;
  flaggedCount: number;
  explorerLinks: Array<{ networkSlug: string; networkName: string; url: string }>;
  scannedAt: string;
}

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

export interface DappCheckReport {
  inputUrl: string;
  extractedFromText: boolean;
  normalizedUrl: string;
  finalUrl: string;
  hostname: string;
  finalHostname: string;
  isShortenedLink: boolean;
  redirectChain: Array<{ url: string; hostname: string; status: number }>;
  verdict: 'clean' | 'caution' | 'high_risk';
  confidenceLevel: 'high' | 'medium' | 'low';
  httpStatus: number | null;
  contentType: string | null;
  pageTitle: string | null;
  metaDescription: string | null;
  dnsRecords: string[];
  tlsInfo: {
    checked: boolean;
    authorized: boolean;
    authorizationError: string | null;
    issuer: string | null;
    subject: string | null;
    validFrom: string | null;
    validTo: string | null;
    daysRemaining: number | null;
  } | null;
  securityHeaders: {
    hsts: boolean;
    csp: boolean;
    xFrameOptions: boolean;
  };
  dataSources: string[];
  failedSources: string[];
  signals: Array<{
    code: DappSignalCode;
    severity: 'high' | 'medium' | 'info';
    source: string;
    detail: string;
  }>;
  detectedWalletMethods: string[];
  embeddedAddresses: Array<{
    address: string;
    networkSlug: string;
    isContract: boolean;
    isEip7702: boolean;
    balanceFormatted: string;
    txCount: number;
    isFlaggedThreat: boolean;
    threatLabel?: string;
  }>;
  fetchError: string | null;
  checkedAt: string;
}

export interface WatchedAddressRecord {
  id: number;
  userId?: number | null;
  sessionKey: string;
  address: string;
  chainFamily: string;
  networkSlugs: string[];
  label: string;
  lastSnapshot: Record<
    string,
    {
      balance: string;
      nonce: number | null;
      codeHash: string;
      isContract: boolean;
      isEip7702: boolean;
      delegateAddress: string | null;
      checkedAt: string;
    }
  > | null;
  riskStatus: 'clean' | 'caution' | 'high_risk';
  isActive: boolean;
  pausedAt: string | null;
  lastCheckedAt: string | null;
  createdAt: string;
}

export type AlertLifecycleStatus = 'new' | 'read' | 'resolved';

export interface AddressAlertRecord {
  id: number;
  watchedAddressId: number;
  userId?: number | null;
  sessionKey: string;
  address: string;
  networkSlug: string;
  alertType: string;
  severity: 'high' | 'medium' | 'info';
  titleKey: string;
  details: Record<string, unknown>;
  dataSource: string;
  status: AlertLifecycleStatus;
  isRead: boolean;
  resolvedAt: string | null;
  createdAt: string;
}

export interface FlaggedThreatRecord {
  id: number;
  threatType: string;
  identifier: string;
  networkScope: string;
  severity: string;
  label: string;
  evidenceSummary: string;
  source: string;
  createdAt: string;
}

export interface InspectorNetworkRecord {
  id: number;
  slug: string;
  name: string;
  symbol: string;
  family: string;
  chainId: number | null;
  status: string;
  lastBlockHeight: string | null;
  lastLatencyMs: number | null;
  lastCheckedAt: string | null;
  explorerUrl: string;
}

export interface ScanLogRecord {
  id: number;
  address: string;
  chainFamily: string;
  verdict: 'clean' | 'caution' | 'high_risk';
  chainsScanned: number;
  findingsCount: number;
  spamTokensCount: number;
  eip7702Detected: boolean;
  summaryData: Record<string, unknown> | null;
  createdAt: string;
}

export interface InspectorHistoryResponse {
  logs: ScanLogRecord[];
  stats: {
    totalScans: number;
    threatsCount: number;
    watchedCount: number;
    unreadAlertsCount: number;
    connectedNetworks: number;
    totalCoreNetworks: number;
  };
}

export interface PlanFeaturesConfig {
  addressScan: boolean;
  dappCheck: boolean;
  approvalsScan: boolean;
  threatRegistry: boolean;
  continuousMonitoring: boolean;
  instantAlerts: boolean;
  alertHistory: boolean;
}

export interface SubscriptionPlanRecord {
  id: number;
  code: 'free' | 'pro' | string;
  name: string;
  description: string;
  priceUsdCents: number;
  currency: string;
  billingInterval: 'forever' | 'month' | string;
  maxWatchedWallets: number;
  monitorIntervalSeconds: number;
  features: PlanFeaturesConfig;
  stripePriceId: string | null;
  isActive: boolean;
  updatedAt: string;
}

export interface UserSubscriptionRecord {
  id: number;
  userId: number;
  planCode: 'free' | 'pro' | string;
  status: 'active' | 'past_due' | 'canceled' | 'incomplete' | 'expired' | string;
  provider: string;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  priceUsdCents: number;
  cancelAtPeriodEnd: boolean;
  startedAt: string | null;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  canceledAt: string | null;
  customMaxWatchedWallets: number | null;
}

export interface PaymentTransactionRecord {
  id: number;
  userId: number;
  subscriptionId: number | null;
  provider: string;
  externalPaymentId: string;
  planCode: string;
  amountCents: number;
  currency: string;
  status: 'paid' | 'failed' | 'pending' | 'refunded' | string;
  paymentMethodSummary: string | null;
  receiptUrl: string | null;
  failureReason: string | null;
  createdAt: string;
}

export interface UserEntitlementsResponse {
  effectivePlanCode: 'free' | 'pro';
  isProActive: boolean;
  subscription: UserSubscriptionRecord;
  plan: SubscriptionPlanRecord;
  limits: {
    maxWatchedWallets: number;
    usedWatchedWallets: number;
    monitorIntervalSeconds: number;
  };
  billingConfigured: boolean;
  paymentHistory: PaymentTransactionRecord[];
}

export interface AuthenticatedUserProfile {
  id: number;
  uid: string;
  email: string;
  role: 'user' | 'admin' | string;
  preferredLanguage: SupportedLanguage | string;
}

export interface AuthMeResponse {
  user: AuthenticatedUserProfile;
  entitlements: UserEntitlementsResponse;
}

export interface PublicPlansResponse {
  plans: SubscriptionPlanRecord[];
  billingConfigured: boolean;
  webhookConfigured: boolean;
  provider: 'stripe';
}

export interface AdminUserOverviewRecord {
  id: number;
  email: string;
  role: string;
  preferredLanguage: string;
  createdAt: string;
  planCode: string;
  subscriptionStatus: string;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  customMaxWatchedWallets: number | null;
  watchedCount: number;
}

