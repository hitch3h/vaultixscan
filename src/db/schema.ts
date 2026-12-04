import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export interface NetworkCapabilities {
  canMonitor: boolean;
  canInspectTx: boolean;
  canLiveScan: boolean;
  canSendNative: boolean;
  canSendTokens: boolean;
}

export interface WalletTokenBalance {
  symbol: string;
  contractAddress: string;
  balance: string;
  decimals: number;
  isCustom?: boolean;
}

// Users linked to Firebase Auth UID (platform access control only; wallet keys are isolated)
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  role: text('role').notNull().default('user'), // 'user' | 'admin'
  stripeCustomerId: text('stripe_customer_id'),
  preferredLanguage: text('preferred_language').notNull().default('en'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Extensible registry of blockchain networks & independent RPC/indexer endpoints
export const networks = pgTable('networks', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  symbol: text('symbol').notNull(),
  family: text('family').notNull(), // 'evm' | 'utxo' | 'solana' | 'tron' | 'xrpl' | 'cardano'
  chainId: integer('chain_id'),
  rpcUrl: text('rpc_url').notNull(),
  fallbackRpcUrl: text('fallback_rpc_url'),
  explorerUrl: text('explorer_url').notNull(),
  explorerTxPath: text('explorer_tx_path').notNull().default('/tx/'),
  explorerAddressPath: text('explorer_address_path').notNull().default('/address/'),
  isEnabled: boolean('is_enabled').notNull().default(true),
  status: text('status').notNull().default('untested'), // 'untested' | 'connected' | 'degraded' | 'disconnected'
  capabilities: jsonb('capabilities')
    .$type<NetworkCapabilities>()
    .notNull()
    .default({
      canMonitor: true,
      canInspectTx: false,
      canLiveScan: false,
      canSendNative: false,
      canSendTokens: false,
    }),
  lastBlockHeight: text('last_block_height'),
  lastLatencyMs: integer('last_latency_ms'),
  lastCheckedAt: timestamp('last_checked_at'),
  lastError: text('last_error'),
  txAnalyzedCount: integer('tx_analyzed_count').notNull().default(0),
  addressesStudiedCount: integer('addresses_studied_count').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Per-network block scan cursors & reorg tracking
export const networkScanCursors = pgTable('network_scan_cursors', {
  id: serial('id').primaryKey(),
  networkSlug: text('network_slug').notNull().unique(),
  latestScannedBlock: text('latest_scanned_block'),
  latestBlockHash: text('latest_block_hash'),
  historicalCursorBlock: text('historical_cursor_block'),
  finalizedBlock: text('finalized_block'),
  reorgCount: integer('reorg_count').notNull().default(0),
  lastCheckpointAt: timestamp('last_checkpoint_at'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Persistent 24/7 background job queue
export const scanJobs = pgTable(
  'scan_jobs',
  {
    id: serial('id').primaryKey(),
    networkSlug: text('network_slug').notNull(),
    jobType: text('job_type').notNull(), // 'live_block_scan' | 'historical_backfill' | 'tx_forensic_audit' | 'address_study' | 'crypto_research'
    targetRef: text('target_ref'),
    status: text('status').notNull().default('queued'), // 'queued' | 'running' | 'completed' | 'failed' | 'paused' | 'dead_letter'
    priority: integer('priority').notNull().default(5),
    attempts: integer('attempts').notNull().default(0),
    maxAttempts: integer('max_attempts').notNull().default(3),
    nextRetryAt: timestamp('next_retry_at'),
    deadLetterReason: text('dead_letter_reason'),
    payload: jsonb('payload').$type<Record<string, unknown>>(),
    resultSummary: jsonb('result_summary').$type<Record<string, unknown>>(),
    errorMessage: text('error_message'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    startedAt: timestamp('started_at'),
    completedAt: timestamp('completed_at'),
  },
  (table) => [index('idx_scan_jobs_queue').on(table.status, table.priority, table.id)]
);

// Discovered lost/stuck crypto research cases (full transparency & auditability)
export const recoveryCases = pgTable(
  'recovery_cases',
  {
    id: serial('id').primaryKey(),
    txHash: text('tx_hash').notNull(),
    networkSlug: text('network_slug').notNull(),
    sourceAddress: text('source_address').notNull(),
    destinationAddress: text('destination_address').notNull(),
    tokenContract: text('token_contract'),
    tokenSymbol: text('token_symbol').notNull(),
    amountRaw: text('amount_raw').notNull(),
    amountFormatted: text('amount_formatted').notNull(),
    usdEstimate: numeric('usd_estimate', { precision: 18, scale: 2 }),
    txDate: timestamp('tx_date'),
    lastActivity: timestamp('last_activity'),
    detectionCategories: jsonb('detection_categories').$type<string[]>().notNull(),
    evidence: jsonb('evidence').$type<Record<string, unknown>>().notNull(),
    currentBalance: text('current_balance'),
    isSpendable: boolean('is_spendable').notNull().default(false),
    recoveryStatus: text('recovery_status').notNull().default('under_study'),
    // 'under_study' | 'recoverable_proven' | 'unrecoverable_currently' | 'recovered_confirmed' | 'recovery_failed'
    technicalAnalysis: text('technical_analysis').notNull(),
    recoveryMethod: text('recovery_method'),
    confidenceLevel: text('confidence_level').notNull().default('medium'), // 'high' | 'medium' | 'low' | 'none'
    stuckProbability: integer('stuck_probability').notNull().default(0),
    recoveryProbability: integer('recovery_probability').notNull().default(0),
    heuristicStuckScore: integer('heuristic_stuck_score').notNull().default(0),
    recoveryAssessmentLabel: text('recovery_assessment_label').notNull().default('unknown'),
    // 'unknown' | 'not_feasible' | 'protocol_path' | 'admin_rescue_possible' | 'proven'
    assessmentReasons: jsonb('assessment_reasons').$type<string[]>().notNull().default([]),
    evidenceSources: jsonb('evidence_sources').$type<string[]>().notNull().default([]),
    movedLaterTxHash: text('moved_later_tx_hash'),
    recoveredAt: timestamp('recovered_at'),
    aiModuleReports: jsonb('ai_module_reports').$type<Record<string, unknown>>(),
    explorerUrl: text('explorer_url').notNull(),
    recoveryTxHash: text('recovery_tx_hash'),
    createdByUid: text('created_by_uid'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('uq_recovery_cases_net_tx').on(table.networkSlug, table.txHash),
    index('idx_recovery_cases_status_created').on(table.recoveryStatus, table.createdAt),
  ]
);

// Audit log for case re-evaluations and recovery status transitions
export const caseAuditLogs = pgTable(
  'case_audit_logs',
  {
    id: serial('id').primaryKey(),
    caseId: integer('case_id')
      .references(() => recoveryCases.id)
      .notNull(),
    previousStatus: text('previous_status'),
    newStatus: text('new_status').notNull(),
    previousScore: integer('previous_score'),
    newScore: integer('new_score'),
    reason: text('reason').notNull(),
    evidenceSnapshot: jsonb('evidence_snapshot').$type<Record<string, unknown>>(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_case_audit_case_id').on(table.caseId)]
);

// Indexed ECDSA signatures for cross-transaction duplicate r detection
export const ecdsaSignatures = pgTable(
  'ecdsa_signatures',
  {
    id: serial('id').primaryKey(),
    networkSlug: text('network_slug').notNull(),
    txHash: text('tx_hash').notNull(),
    signerAddress: text('signer_address'),
    rHex: text('r_hex').notNull(),
    sHex: text('s_hex').notNull(),
    zHex: text('z_hex'),
    blockNumber: text('block_number'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('uq_ecdsa_sig_net_tx').on(table.networkSlug, table.txHash),
    index('idx_ecdsa_r_net').on(table.rHex, table.networkSlug),
  ]
);

// Independent encrypted Multi-Chain Recovery Wallet (never stores funds/keys in Google/AI Studio)
export const wallets = pgTable('wallets', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  label: text('label').notNull().default('Primary Recovery Vault'),
  encryptedMnemonic: text('encrypted_mnemonic').notNull(),
  encryptionIv: text('encryption_iv').notNull(),
  encryptionAuthTag: text('encryption_auth_tag').notNull(),
  kdfSalt: text('kdf_salt').notNull(),
  pinHash: text('pin_hash').notNull(),
  pinSalt: text('pin_salt').notNull(),
  keyVersion: integer('key_version').notNull().default(2),
  totpSecretEncrypted: text('totp_secret_encrypted'),
  failedPinAttempts: integer('failed_pin_attempts').notNull().default(0),
  lockedUntil: timestamp('locked_until'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Real derived addresses per chain for each wallet
export const walletAccounts = pgTable(
  'wallet_accounts',
  {
    id: serial('id').primaryKey(),
    walletId: integer('wallet_id')
      .references(() => wallets.id)
      .notNull(),
    networkSlug: text('network_slug').notNull(),
    accountIndex: integer('account_index').notNull().default(0),
    address: text('address').notNull(),
    derivationPath: text('derivation_path').notNull(),
    publicKeyHex: text('public_key_hex').notNull(),
    cachedBalance: text('cached_balance').notNull().default('0'),
    tokenBalances: jsonb('token_balances')
      .$type<WalletTokenBalance[]>()
      .notNull()
      .default([]),
    lastSyncedAt: timestamp('last_synced_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_wallet_accounts_wallet_net').on(table.walletId, table.networkSlug)]
);

// Real wallet transaction ledger
export const walletTransactions = pgTable(
  'wallet_transactions',
  {
    id: serial('id').primaryKey(),
    walletId: integer('wallet_id')
      .references(() => wallets.id)
      .notNull(),
    networkSlug: text('network_slug').notNull(),
    txHash: text('tx_hash').notNull(),
    direction: text('direction').notNull(), // 'in' | 'out'
    fromAddress: text('from_address').notNull(),
    toAddress: text('to_address').notNull(),
    amount: text('amount').notNull(),
    tokenSymbol: text('token_symbol').notNull(),
    feePaid: text('fee_paid'),
    status: text('status').notNull().default('pending'), // 'pending' | 'confirmed' | 'failed' | 'reverted'
    explorerUrl: text('explorer_url').notNull(),
    timestamp: timestamp('timestamp').defaultNow().notNull(),
  },
  (table) => [index('idx_wallet_tx_status').on(table.status, table.networkSlug)]
);

// Recovery Destination Manager
export const recoveryDestinations = pgTable('recovery_destinations', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  networkSlug: text('network_slug').notNull(),
  assetSymbol: text('asset_symbol').notNull(),
  address: text('address').notNull(),
  label: text('label').notNull(),
  isDefault: boolean('is_default').notNull().default(false),
  isValidated: boolean('is_validated').notNull().default(false),
  validationDetails: text('validation_details'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Explicit Approval & Execution Queue for Recovered Assets
export const recoveryTransfers = pgTable(
  'recovery_transfers',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id)
      .notNull(),
    caseId: integer('case_id').references(() => recoveryCases.id),
    walletAccountId: integer('wallet_account_id').references(() => walletAccounts.id),
    destinationId: integer('destination_id')
      .references(() => recoveryDestinations.id)
      .notNull(),
    idempotencyKey: text('idempotency_key').unique(),
    networkSlug: text('network_slug').notNull(),
    assetSymbol: text('asset_symbol').notNull(),
    tokenContract: text('token_contract'),
    decimals: integer('decimals').notNull().default(18),
    toAddress: text('to_address'),
    amount: text('amount').notNull(),
    estimatedFee: text('estimated_fee').notNull(),
    status: text('status').notNull().default('awaiting_approval'),
    // 'prepared' | 'awaiting_approval' | 'broadcast' | 'pending' | 'confirmed' | 'failed' | 'reverted' | 'rejected'
    txHash: text('tx_hash'),
    explorerUrl: text('explorer_url'),
    blockConfirmations: integer('block_confirmations').notNull().default(0),
    receiptStatus: text('receipt_status'),
    errorMessage: text('error_message'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    approvedAt: timestamp('approved_at'),
    confirmedAt: timestamp('confirmed_at'),
  },
  (table) => [
    index('idx_recovery_transfers_user_status').on(table.userId, table.status),
    index('idx_recovery_transfers_status_created').on(table.status, table.createdAt),
  ]
);

// Persistent Engine & Research Logs
export const engineLogs = pgTable(
  'engine_logs',
  {
    id: serial('id').primaryKey(),
    networkSlug: text('network_slug'),
    level: text('level').notNull().default('info'), // 'info' | 'warn' | 'error' | 'finding'
    module: text('module').notNull(),
    message: text('message').notNull(),
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_engine_logs_created').on(table.createdAt),
    index('idx_engine_logs_net_created').on(table.networkSlug, table.createdAt),
  ]
);

// Engine Runtime Configuration & Search State Machine
export const engineConfig = pgTable('engine_config', {
  id: serial('id').primaryKey(),
  isRunning: boolean('is_running').notNull().default(true),
  engineState: text('engine_state').notNull().default('running'), // 'running' | 'stopping' | 'stopped' | 'error' | 'reconnecting'
  scanIntervalSeconds: integer('scan_interval_seconds').notNull().default(45),
  activeModules: jsonb('active_modules')
    .$type<{
      liveBlockMonitor: boolean;
      historicalForensics: boolean;
      cryptoNonceAudit: boolean;
      smartContractInspector: boolean;
    }>()
    .notNull(),
  alertsEnabled: boolean('alerts_enabled').notNull().default(true),
  lastStartedAt: timestamp('last_started_at'),
  lastStoppedAt: timestamp('last_stopped_at'),
  stopReason: text('stop_reason'),
  lastError: text('last_error'),
  lastHeartbeatAt: timestamp('last_heartbeat_at'),
  activeWorkerId: text('active_worker_id'),
  startedByUid: text('started_by_uid'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// AI Token & Quota Observability Logs
export const aiUsageLogs = pgTable(
  'ai_usage_logs',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id),
    moduleName: text('module_name').notNull(),
    modelUsed: text('model_used').notNull(),
    promptTokens: integer('prompt_tokens').notNull().default(0),
    outputTokens: integer('output_tokens').notNull().default(0),
    totalTokens: integer('total_tokens').notNull().default(0),
    status: text('status').notNull(), // 'success' | 'error' | 'rate_limited'
    latencyMs: integer('latency_ms').notNull().default(0),
    errorMessage: text('error_message'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_ai_usage_user_created').on(table.userId, table.createdAt)]
);

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  wallets: many(wallets),
  destinations: many(recoveryDestinations),
  transfers: many(recoveryTransfers),
}));

export const walletsRelations = relations(wallets, ({ one, many }) => ({
  owner: one(users, {
    fields: [wallets.userId],
    references: [users.id],
  }),
  accounts: many(walletAccounts),
  transactions: many(walletTransactions),
}));

export const walletAccountsRelations = relations(walletAccounts, ({ one }) => ({
  wallet: one(wallets, {
    fields: [walletAccounts.walletId],
    references: [wallets.id],
  }),
}));

export const walletTransactionsRelations = relations(walletTransactions, ({ one }) => ({
  wallet: one(wallets, {
    fields: [walletTransactions.walletId],
    references: [wallets.id],
  }),
}));

export const recoveryDestinationsRelations = relations(recoveryDestinations, ({ one }) => ({
  owner: one(users, {
    fields: [recoveryDestinations.userId],
    references: [users.id],
  }),
}));

// ---------------------------------------------------------------------------
// Multi-Chain Address Security Inspector Tables
// ---------------------------------------------------------------------------

export interface WatchedChainSnapshot {
  balance: string;
  nonce: number | null;
  codeHash: string;
  isContract: boolean;
  isEip7702: boolean;
  delegateAddress: string | null;
  checkedAt: string;
}

export const watchedAddresses = pgTable(
  'watched_addresses',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
    sessionKey: text('session_key').notNull().default('public'),
    address: text('address').notNull(),
    chainFamily: text('chain_family').notNull(), // 'evm' | 'tron' | 'bitcoin' | 'solana'
    networkSlugs: jsonb('network_slugs').$type<string[]>().notNull(),
    label: text('label').notNull(),
    lastSnapshot: jsonb('last_snapshot').$type<Record<string, WatchedChainSnapshot>>(),
    riskStatus: text('risk_status').notNull().default('clean'), // 'clean' | 'caution' | 'high_risk'
    isActive: boolean('is_active').notNull().default(true),
    pausedAt: timestamp('paused_at'),
    lastCheckedAt: timestamp('last_checked_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_watched_addresses_session').on(table.sessionKey, table.isActive),
    index('idx_watched_addresses_user').on(table.userId, table.isActive),
    index('idx_watched_addresses_addr').on(table.address),
  ]
);

export const addressAlerts = pgTable(
  'address_alerts',
  {
    id: serial('id').primaryKey(),
    watchedAddressId: integer('watched_address_id')
      .references(() => watchedAddresses.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
    sessionKey: text('session_key').notNull().default('public'),
    address: text('address').notNull(),
    networkSlug: text('network_slug').notNull(),
    alertType: text('alert_type').notNull(),
    // 'balance_drop' | 'balance_increase' | 'nonce_increment' | 'eip7702_delegation_changed' | 'contract_code_changed' | 'sweeper_interaction' | 'risk_status_changed'
    severity: text('severity').notNull().default('medium'), // 'high' | 'medium' | 'info'
    titleKey: text('title_key').notNull(),
    details: jsonb('details').$type<Record<string, unknown>>().notNull(),
    dataSource: text('data_source').notNull().default('rpc_live_poller'),
    status: text('status').notNull().default('new'), // 'new' | 'read' | 'resolved'
    isRead: boolean('is_read').notNull().default(false),
    resolvedAt: timestamp('resolved_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_address_alerts_session_read').on(table.sessionKey, table.isRead, table.createdAt),
    index('idx_address_alerts_user_status').on(table.userId, table.status, table.createdAt),
  ]
);

export const flaggedThreats = pgTable(
  'flagged_threats',
  {
    id: serial('id').primaryKey(),
    threatType: text('threat_type').notNull(), // 'sweeper_eoa' | 'drainer_contract' | 'phishing_domain' | 'spam_token'
    identifier: text('identifier').notNull().unique(),
    networkScope: text('network_scope').notNull().default('all'),
    severity: text('severity').notNull().default('high'), // 'high' | 'medium'
    label: text('label').notNull(),
    evidenceSummary: text('evidence_summary').notNull(),
    source: text('source').notNull().default('verified_forensic'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_flagged_threats_type').on(table.threatType)]
);

export const addressScanLogs = pgTable(
  'address_scan_logs',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    sessionKey: text('session_key').notNull().default('public'),
    address: text('address').notNull(),
    chainFamily: text('chain_family').notNull(),
    verdict: text('verdict').notNull(), // 'clean' | 'caution' | 'high_risk'
    chainsScanned: integer('chains_scanned').notNull().default(0),
    findingsCount: integer('findings_count').notNull().default(0),
    spamTokensCount: integer('spam_tokens_count').notNull().default(0),
    eip7702Detected: boolean('eip7702_detected').notNull().default(false),
    summaryData: jsonb('summary_data').$type<Record<string, unknown>>(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_address_scan_logs_session').on(table.sessionKey, table.createdAt),
    index('idx_address_scan_logs_user').on(table.userId, table.createdAt),
  ]
);

// ---------------------------------------------------------------------------
// VAULTIX Subscriptions, Dynamic Plan Limits & Global Billing Tables
// ---------------------------------------------------------------------------

export interface PlanFeaturesConfig {
  addressScan: boolean;
  dappCheck: boolean;
  approvalsScan: boolean;
  threatRegistry: boolean;
  continuousMonitoring: boolean;
  instantAlerts: boolean;
  alertHistory: boolean;
}

export const subscriptionPlans = pgTable('subscription_plans', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(), // 'free' | 'pro'
  name: text('name').notNull(),
  description: text('description').notNull(),
  priceUsdCents: integer('price_usd_cents').notNull().default(0),
  currency: text('currency').notNull().default('usd'),
  billingInterval: text('billing_interval').notNull().default('month'), // 'forever' | 'month'
  maxWatchedWallets: integer('max_watched_wallets').notNull().default(0),
  monitorIntervalSeconds: integer('monitor_interval_seconds').notNull().default(45),
  features: jsonb('features').$type<PlanFeaturesConfig>().notNull(),
  stripePriceId: text('stripe_price_id'),
  isActive: boolean('is_active').notNull().default(true),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const subscriptions = pgTable(
  'subscriptions',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull()
      .unique(),
    planCode: text('plan_code').notNull().default('free'), // 'free' | 'pro'
    status: text('status').notNull().default('active'), // 'active' | 'past_due' | 'canceled' | 'incomplete' | 'expired'
    provider: text('provider').notNull().default('stripe'),
    stripeCustomerId: text('stripe_customer_id'),
    stripeSubscriptionId: text('stripe_subscription_id').unique(),
    priceUsdCents: integer('price_usd_cents').notNull().default(0),
    cancelAtPeriodEnd: boolean('cancel_at_period_end').notNull().default(false),
    startedAt: timestamp('started_at'),
    currentPeriodStart: timestamp('current_period_start'),
    currentPeriodEnd: timestamp('current_period_end'),
    canceledAt: timestamp('canceled_at'),
    customMaxWatchedWallets: integer('custom_max_watched_wallets'),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_subscriptions_status').on(table.planCode, table.status)]
);

export const paymentTransactions = pgTable(
  'payment_transactions',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    subscriptionId: integer('subscription_id').references(() => subscriptions.id, {
      onDelete: 'set null',
    }),
    provider: text('provider').notNull().default('stripe'),
    externalPaymentId: text('external_payment_id').notNull().unique(),
    stripeEventId: text('stripe_event_id').unique(),
    planCode: text('plan_code').notNull().default('pro'),
    amountCents: integer('amount_cents').notNull(),
    currency: text('currency').notNull().default('usd'),
    status: text('status').notNull(), // 'paid' | 'failed' | 'pending' | 'refunded'
    paymentMethodSummary: text('payment_method_summary'),
    receiptUrl: text('receipt_url'),
    failureReason: text('failure_reason'),
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_payment_tx_user_created').on(table.userId, table.createdAt)]
);

export const webhookEvents = pgTable('webhook_events', {
  id: serial('id').primaryKey(),
  provider: text('provider').notNull().default('stripe'),
  eventId: text('event_id').notNull().unique(),
  eventType: text('event_type').notNull(),
  processedAt: timestamp('processed_at').defaultNow().notNull(),
});


