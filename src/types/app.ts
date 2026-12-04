export interface NetworkCapabilities {
  canMonitor: boolean;
  canInspectTx: boolean;
  canLiveScan: boolean;
  canSendNative: boolean;
  canSendTokens: boolean;
}

export interface NetworkItem {
  id: number;
  slug: string;
  name: string;
  symbol: string;
  family: string;
  chainId: number | null;
  rpcUrl: string;
  fallbackRpcUrl: string | null;
  explorerUrl: string;
  explorerTxPath: string;
  explorerAddressPath: string;
  capabilities?: NetworkCapabilities | null;
  isEnabled: boolean;
  status: 'untested' | 'connected' | 'degraded' | 'disconnected';
  lastBlockHeight: string | null;
  lastLatencyMs: number | null;
  lastCheckedAt: string | null;
  lastError: string | null;
  txAnalyzedCount: number;
  addressesStudiedCount: number;
}

export interface NetworkCursorItem {
  id: number;
  networkSlug: string;
  latestScannedBlock: string | null;
  latestBlockHash: string | null;
  historicalCursorBlock: string | null;
  finalizedBlock: string | null;
  reorgCount: number;
  lastCheckpointAt: string | null;
  updatedAt: string;
}

export type RecoveryAssessmentLabel =
  | 'unknown'
  | 'not_feasible'
  | 'protocol_path'
  | 'admin_rescue_possible'
  | 'proven';

export interface RecoveryCaseItem {
  id: number;
  txHash: string;
  networkSlug: string;
  sourceAddress: string;
  destinationAddress: string;
  tokenContract: string | null;
  tokenSymbol: string;
  amountRaw: string;
  amountFormatted: string;
  usdEstimate: string | null;
  txDate: string | null;
  lastActivity: string | null;
  detectionCategories: string[];
  evidence: Record<string, unknown>;
  currentBalance: string | null;
  isSpendable: boolean;
  recoveryStatus:
    | 'under_study'
    | 'recoverable_proven'
    | 'unrecoverable_currently'
    | 'recovered_confirmed'
    | 'recovery_failed';
  technicalAnalysis: string;
  recoveryMethod: string | null;
  confidenceLevel: 'high' | 'medium' | 'low' | 'none';
  stuckProbability: number;
  recoveryProbability: number;
  heuristicStuckScore?: number;
  recoveryAssessmentLabel?: RecoveryAssessmentLabel;
  assessmentReasons?: string[];
  evidenceSources?: string[];
  movedLaterTxHash?: string | null;
  aiModuleReports: Record<string, unknown> | null;
  explorerUrl: string;
  recoveryTxHash: string | null;
  recoveredAt?: string | null;
  createdAt: string;
}

export interface EngineLogItem {
  id: number;
  networkSlug: string | null;
  level: 'info' | 'warn' | 'error' | 'finding';
  module: string;
  message: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface ScanJobItem {
  id: number;
  networkSlug: string;
  jobType: string;
  targetRef: string | null;
  status: 'queued' | 'running' | 'completed' | 'failed' | 'paused' | 'dead_letter';
  priority: number;
  attempts: number;
  maxAttempts?: number;
  nextRetryAt?: string | null;
  deadLetterReason?: string | null;
  resultSummary: Record<string, unknown> | null;
  errorMessage: string | null;
  createdAt: string;
  completedAt: string | null;
}

export type EngineState = 'stopped' | 'running' | 'stopping' | 'error' | 'reconnecting';

export interface EngineConfigItem {
  id: number;
  isRunning: boolean;
  engineState?: EngineState;
  scanIntervalSeconds: number;
  activeModules: {
    liveBlockMonitor: boolean;
    historicalForensics: boolean;
    cryptoNonceAudit: boolean;
    smartContractInspector: boolean;
  };
  alertsEnabled: boolean;
  lastStartedAt?: string | null;
  lastStoppedAt?: string | null;
  stopReason?: string | null;
  lastError?: string | null;
  lastHeartbeatAt?: string | null;
  activeWorkerId?: string | null;
  updatedAt: string;
}

export interface PublicEngineStatus {
  isRunning: boolean;
  engineState: EngineState;
  isEffectivelyActive: boolean;
  heartbeatAgeSeconds: number | null;
  lastHeartbeatAt: string | null;
  scanIntervalSeconds: number;
  connectedNetworks: number;
  totalNetworks: number;
  totalTxAnalyzed: number;
  totalAddressesStudied: number;
  totalCasesDiscovered: number;
  recoverableProvenCount: number;
  lastCheckpoint: string | null;
}

export interface WalletTokenBalance {
  contractAddress: string;
  symbol: string;
  decimals: number;
  balance: string;
  isCustom?: boolean;
}

export interface WalletAccountItem {
  id: number;
  walletId: number;
  networkSlug: string;
  accountIndex?: number;
  address: string;
  derivationPath: string;
  publicKeyHex: string;
  cachedBalance: string;
  tokenBalances?: WalletTokenBalance[] | null;
  lastSyncedAt: string | null;
}

export interface WalletTxItem {
  id: number;
  walletId: number;
  networkSlug: string;
  txHash: string;
  direction: 'in' | 'out';
  fromAddress: string;
  toAddress: string;
  amount: string;
  tokenSymbol: string;
  feePaid: string | null;
  status: string;
  explorerUrl: string;
  timestamp: string;
}

export interface RecoveryDestinationItem {
  id: number;
  networkSlug: string;
  assetSymbol: string;
  address: string;
  label: string;
  isDefault: boolean;
  isValidated: boolean;
  validationDetails: string | null;
  createdAt: string;
}

export interface RecoveryTransferItem {
  id: number;
  caseId: number | null;
  walletAccountId: number | null;
  destinationId: number;
  idempotencyKey?: string | null;
  networkSlug: string;
  assetSymbol: string;
  tokenContract?: string | null;
  decimals?: number;
  toAddress?: string | null;
  amount: string;
  estimatedFee: string;
  status:
    | 'prepared'
    | 'awaiting_approval'
    | 'approved'
    | 'broadcast'
    | 'broadcasted'
    | 'pending'
    | 'confirmed'
    | 'failed'
    | 'reverted'
    | 'rejected';
  txHash: string | null;
  explorerUrl: string | null;
  blockConfirmations?: number;
  receiptStatus?: string | null;
  errorMessage: string | null;
  createdAt: string;
}

export interface RecoveredAssetItem {
  id: string;
  caseId: number | null;
  transferId: number | null;
  assetName: string;
  assetSymbol: string;
  networkName: string;
  networkSlug: string;
  recoveredAmount: string;
  estimatedUsdValue: string | null;
  recoveryDate: string;
  confirmationStatus: 'Confirmed On-Chain';
  recoveryTxHash: string;
  explorerUrl: string;
  destinationWalletAddress: string;
  walletAccountId: number | null;
  availableWalletBalance: string;
  tokenContract: string | null;
  decimals: number;
  transferable: boolean;
  transferDisabledReason: string | null;
}

export interface DashboardOverviewData {
  metrics: {
    connectedNetworks: number;
    totalNetworks: number;
    totalTxAnalyzed: number;
    totalAddressesStudied: number;
    totalCasesDiscovered: number;
    activeScanJobsCount?: number;
    underStudyCount: number;
    recoverableProvenCount: number;
    unrecoverableCount: number;
    recoveredConfirmedCount: number;
    lastCheckpoint?: string | null;
  };
  theoreticalValuation: {
    stuckBySymbol: Record<string, number>;
    recoverableProvenBySymbol: Record<string, number>;
    recoveredConfirmedBySymbol: Record<string, number>;
  };
  actualWalletBalances: Array<{
    networkSlug: string;
    address: string;
    balance: string;
    tokenBalances?: WalletTokenBalance[];
    lastSyncedAt: string | null;
  }>;
  recoveredAssets?: RecoveredAssetItem[];
  networks: NetworkItem[];
  networkCursors?: NetworkCursorItem[];
  recentCases: RecoveryCaseItem[];
  aiFindings: RecoveryCaseItem[];
  recentLogs: EngineLogItem[];
  engineConfig: EngineConfigItem | null;
}

export interface InvalidPersonalAddressDiagnostic {
  id: string;
  networkSlug: string;
  networkName: string;
  assetSymbol: string;
  submittedAddress: string;
  issueCode: 'truncated_hex' | 'wrong_chain_format';
  reasonAr: string;
  reasonEn: string;
  expectedFormat: string;
}

export interface PersonalTargetBalanceItem {
  destinationId: number;
  networkSlug: string;
  networkName: string;
  assetSymbol: string;
  address: string;
  label: string;
  nativeBalance: string;
  nativeSymbol: string;
  txCount: number | null;
  error?: string;
}

export interface HeldInAppAssetItem {
  id: string;
  walletAccountId: number;
  networkSlug: string;
  networkName: string;
  fromAddress: string;
  assetSymbol: string;
  tokenContract: string | null;
  decimals: number;
  balance: string;
  nativeGasBalance: string;
  nativeSymbol: string;
  isCustom: boolean;
  canSendChain: boolean;
  autoRoutingStatus: 'ready_draft' | 'needs_destination' | 'needs_gas' | 'manual_only';
  autoRoutingNote: string;
  matchingDestinationsCount: number;
}

export interface RoutingSummaryPayload {
  destinations: RecoveryDestinationItem[];
  diagnostics: InvalidPersonalAddressDiagnostic[];
  targetBalances: PersonalTargetBalanceItem[] | null;
  heldInAppAssets?: HeldInAppAssetItem[];
  transferStats: {
    awaitingApprovalCount: number;
    pendingBroadcastCount: number;
    confirmedSentCount: number;
    failedOrRejectedCount: number;
  };
  recentTransfers: RecoveryTransferItem[];
}

