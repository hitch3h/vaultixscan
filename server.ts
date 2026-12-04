import crypto from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { and, asc, desc, eq, gte, inArray } from 'drizzle-orm';
import { ethers } from 'ethers';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { WebSocketServer } from 'ws';
import { db, pool } from './src/db/index.ts';
import {
  addressAlerts,
  addressScanLogs,
  caseAuditLogs,
  ecdsaSignatures,
  engineConfig,
  engineLogs,
  flaggedThreats,
  networks,
  networkScanCursors,
  recoveryCases,
  recoveryDestinations,
  recoveryTransfers,
  scanJobs,
  walletAccounts,
  wallets,
  walletTransactions,
  watchedAddresses,
  type NetworkCapabilities,
  type PlanFeaturesConfig,
  type WalletTokenBalance,
} from './src/db/schema.ts';
import { setUserPreferredLanguage } from './src/db/users.ts';
import {
  type AuthRequest,
  optionalAuth,
  requireAdmin,
  requireAuth,
} from './src/middleware/auth.ts';
import {
  runMultiModuleAiInvestigation,
  runStandaloneModuleQuery,
} from './src/services/ai/engines.ts';
import {
  createEvmProvider,
  fetchAddressState,
  fetchTransactionDetails,
  probeNetwork,
  validateChainAddress,
  withNetworkFailover,
  type NetworkRecord,
} from './src/services/blockchain/adapters.ts';
import { analyzeTransactionForensics } from './src/services/blockchain/analyzer.ts';
import {
  analyzeAddressTypoAndChecksum,
  auditEcdsaNonceReuse,
  runIsolatedNonceReuseLabTest,
} from './src/services/blockchain/cryptoMath.ts';
import {
  defaultCapabilitiesForFamily,
  seedInitialNetworksIfEmpty,
} from './src/services/blockchain/networks.ts';
import { intelligenceEngine } from './src/services/engine/worker.ts';
import {
  createOrImportWallet,
  estimateNetworkTransferFee,
  executeSignedRecoveryTransfer,
  queryEvmTokenBalance,
  scanWalletDerivationPaths,
  syncWalletBalances,
  trackCustomEvmTokenInWallet,
  verifyPinAndDecryptMnemonic,
} from './src/services/wallet/cryptoWallet.ts';
import {
  autoPreparePayoutsToPersonalDestinations,
  fetchPersonalDestinationBalances,
  getActiveAddressDiagnostics,
  getInAppCustodyInventory,
  seedVerifiedPersonalDestinations,
} from './src/services/wallet/personalRouting.ts';
import {
  CORE_INSPECTOR_SLUGS,
  inspectAddressMultiChain,
  seedInitialThreatsIfEmpty,
} from './src/services/inspector/addressInspector.ts';
import { scanEvmTokenApprovals } from './src/services/inspector/approvalsScanner.ts';
import { inspectDappUrl } from './src/services/inspector/dappChecker.ts';
import { watchlistMonitor } from './src/services/inspector/watchlistMonitor.ts';
import { getAssetChartSeries, getMarketsOverview } from './src/services/markets/marketService.ts';
import {
  adminListUsersOverview,
  adminSetUserWalletLimit,
  adminUpdatePlan,
  cancelUserSubscription,
  createBillingPortalForUser,
  createCheckoutSessionForUser,
  getPublicPlans,
  getUserEntitlements,
  handleStripeWebhook,
  reactivateUserSubscription,
  seedDefaultPlansIfEmpty,
  verifyCheckoutSessionForUser,
} from './src/services/billing/subscriptionService.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Lightweight in-memory per-user AI rate limiter (max 12 calls / 60s)
const aiRateWindow = new Map<number, number[]>();
function checkAiRateLimit(userId: number): boolean {
  const now = Date.now();
  const timestamps = (aiRateWindow.get(userId) || []).filter((t) => now - t < 60_000);
  if (timestamps.length >= 12) {
    aiRateWindow.set(userId, timestamps);
    return false;
  }
  timestamps.push(now);
  aiRateWindow.set(userId, timestamps);
  return true;
}

export interface RecoveredAssetRecord {
  id: string;
  caseId: number | null;
  transferId: number | null;
  assetName: string;
  assetSymbol: string;
  networkName: string;
  networkSlug: string;
  recoveredAmount: string;
  estimatedUsdValue: string | null; // null unless verified price feed exists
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

async function buildRecoveredAssetsForUser(userId: number): Promise<RecoveredAssetRecord[]> {
  const [confirmedCases, confirmedTransfers, allNets, userWallets] = await Promise.all([
    db
      .select()
      .from(recoveryCases)
      .where(eq(recoveryCases.recoveryStatus, 'recovered_confirmed'))
      .orderBy(desc(recoveryCases.recoveredAt), desc(recoveryCases.updatedAt)),
    db
      .select()
      .from(recoveryTransfers)
      .where(and(eq(recoveryTransfers.userId, userId), eq(recoveryTransfers.status, 'confirmed')))
      .orderBy(desc(recoveryTransfers.confirmedAt)),
    db.select().from(networks),
    db.select().from(wallets).where(eq(wallets.userId, userId)).limit(1),
  ]);

  const netMap = new Map(allNets.map((n) => [n.slug, n]));
  const accMap = new Map<string, typeof walletAccounts.$inferSelect>();
  if (userWallets.length > 0) {
    const accs = await db
      .select()
      .from(walletAccounts)
      .where(eq(walletAccounts.walletId, userWallets[0].id));
    for (const a of accs) {
      accMap.set(a.networkSlug, a);
    }
  }

  const records: RecoveredAssetRecord[] = [];
  const seenHashes = new Set<string>();

  for (const c of confirmedCases) {
    const txHash = c.recoveryTxHash || c.txHash;
    seenHashes.add(`${c.networkSlug}:${txHash}`);
    const net = netMap.get(c.networkSlug);
    const acc = accMap.get(c.networkSlug);
    const caps = net?.capabilities as NetworkCapabilities | undefined;
    const isToken = Boolean(c.tokenContract);

    let availableBal = acc?.cachedBalance ?? '0';
    if (isToken && acc?.tokenBalances) {
      const tb = (acc.tokenBalances as WalletTokenBalance[]).find(
        (t) => t.contractAddress.toLowerCase() === c.tokenContract!.toLowerCase()
      );
      if (tb) availableBal = tb.balance;
    }

    const canSendChain = isToken ? Boolean(caps?.canSendTokens) : Boolean(caps?.canSendNative);
    const hasBalance = Number(availableBal) > 0;
    const transferable = Boolean(acc && canSendChain && hasBalance);
    let reason: string | null = null;
    if (!acc) reason = 'No derived wallet account initialized for this network';
    else if (!canSendChain) reason = `Direct send is not enabled on ${net?.name || c.networkSlug}`;
    else if (!hasBalance) reason = 'Confirmed recovered wallet balance is 0 (already transferred or held externally)';

    records.push({
      id: `case-${c.id}`,
      caseId: c.id,
      transferId: null,
      assetName: c.tokenSymbol === net?.symbol ? net.name : c.tokenSymbol,
      assetSymbol: c.tokenSymbol,
      networkName: net?.name || c.networkSlug,
      networkSlug: c.networkSlug,
      recoveredAmount: c.amountFormatted,
      estimatedUsdValue: c.usdEstimate ?? null,
      recoveryDate: (c.recoveredAt || c.updatedAt).toISOString(),
      confirmationStatus: 'Confirmed On-Chain',
      recoveryTxHash: txHash,
      explorerUrl: net
        ? `${net.explorerUrl.replace(/\/$/, '')}${net.explorerTxPath}${txHash}`
        : c.explorerUrl,
      destinationWalletAddress: acc?.address || c.destinationAddress,
      walletAccountId: acc?.id ?? null,
      availableWalletBalance: availableBal,
      tokenContract: c.tokenContract,
      decimals: 18,
      transferable,
      transferDisabledReason: reason,
    });
  }

  for (const tr of confirmedTransfers) {
    if (!tr.txHash) continue;
    const key = `${tr.networkSlug}:${tr.txHash}`;
    if (seenHashes.has(key)) continue;
    const net = netMap.get(tr.networkSlug);
    const acc = accMap.get(tr.networkSlug);
    const caps = net?.capabilities as NetworkCapabilities | undefined;
    const isToken = Boolean(tr.tokenContract);

    const availableBal = acc?.cachedBalance ?? '0';
    const canSendChain = isToken ? Boolean(caps?.canSendTokens) : Boolean(caps?.canSendNative);
    const transferable = Boolean(acc && canSendChain && Number(availableBal) > 0);

    records.push({
      id: `transfer-${tr.id}`,
      caseId: tr.caseId,
      transferId: tr.id,
      assetName: tr.assetSymbol === net?.symbol ? net.name : tr.assetSymbol,
      assetSymbol: tr.assetSymbol,
      networkName: net?.name || tr.networkSlug,
      networkSlug: tr.networkSlug,
      recoveredAmount: tr.amount,
      estimatedUsdValue: null,
      recoveryDate: (tr.confirmedAt || tr.createdAt).toISOString(),
      confirmationStatus: 'Confirmed On-Chain',
      recoveryTxHash: tr.txHash,
      explorerUrl:
        tr.explorerUrl ||
        (net ? `${net.explorerUrl.replace(/\/$/, '')}${net.explorerTxPath}${tr.txHash}` : '#'),
      destinationWalletAddress: tr.toAddress || acc?.address || '',
      walletAccountId: acc?.id ?? tr.walletAccountId ?? null,
      availableWalletBalance: availableBal,
      tokenContract: tr.tokenContract ?? null,
      decimals: tr.decimals ?? 18,
      transferable,
      transferDisabledReason: transferable
        ? null
        : !canSendChain
        ? `Direct send is not enabled on ${net?.name || tr.networkSlug}`
        : 'No spendable balance in recovery vault account',
    });
  }

  return records;
}

async function startServer() {
  const app = express();

  // Stripe Webhook MUST receive raw Buffer BEFORE express.json() parses body
  app.post(
    '/api/billing/webhook',
    express.raw({ type: 'application/json' }),
    async (req, res) => {
      const signature = req.headers['stripe-signature'];
      if (!signature || typeof signature !== 'string') {
        return res.status(400).json({ error: 'Missing stripe-signature header.' });
      }
      try {
        const result = await handleStripeWebhook(req.body as Buffer, signature);
        res.json(result);
      } catch (err: unknown) {
        console.error('Stripe webhook verification failed:', err);
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Webhook signature verification failed.',
        });
      }
    }
  );

  app.use(express.json({ limit: '2mb' }));

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });
  intelligenceEngine.attachWebSocketServer(wss);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'vaultix-security-intelligence' });
  });

  const resolveSafeRedirectOrigin = (req: express.Request): string => {
    const originHeader = req.headers.origin;
    if (typeof originHeader === 'string' && /^https?:\/\/[^/]+$/i.test(originHeader)) {
      return originHeader;
    }
    const host = (req.headers['x-forwarded-host'] as string) || req.headers.host;
    const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
    if (host) {
      return `${proto}://${host}`;
    }
    return process.env.APP_URL || 'http://localhost:3000';
  };

  // ---------------------------------------------------------------------------
  // 0. Public Zero-Login Multi-Chain Address Security Inspector Endpoints
  // ---------------------------------------------------------------------------
  const getSessionKey = (req: express.Request): string => {
    const raw =
      (req.headers['x-session-key'] as string | undefined) ||
      (req.query.sessionKey as string | undefined) ||
      (req.body?.sessionKey as string | undefined) ||
      'public';
    return raw.trim().slice(0, 80) || 'public';
  };

  app.get('/api/inspector/networks', async (_req, res) => {
    try {
      const rows = await db
        .select()
        .from(networks)
        .where(inArray(networks.slug, [...CORE_INSPECTOR_SLUGS]))
        .orderBy(asc(networks.id));
      res.json(rows);
    } catch {
      res.status(500).json({ error: 'Failed to load inspector networks.' });
    }
  });

  app.post('/api/inspector/networks/:slug/probe', async (req, res) => {
    try {
      const [net] = await db
        .select()
        .from(networks)
        .where(eq(networks.slug, req.params.slug))
        .limit(1);
      if (!net) return res.status(404).json({ error: 'Network not found' });

      const probe = await probeNetwork(net as NetworkRecord);
      const [updated] = await db
        .update(networks)
        .set({
          status: probe.status,
          lastBlockHeight: probe.blockHeight ?? net.lastBlockHeight,
          lastLatencyMs: probe.latencyMs,
          lastCheckedAt: new Date(),
          lastError: probe.error,
        })
        .where(eq(networks.id, net.id))
        .returning();
      res.json({ network: updated, probe });
    } catch {
      res.status(500).json({ error: 'Network probe failed.' });
    }
  });

  app.post('/api/inspector/scan-address', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const { address, networkSlugs } = req.body as {
        address?: string;
        networkSlugs?: string[];
      };
      if (!address || !address.trim()) {
        return res.status(400).json({ error: 'Blockchain address is required.' });
      }
      const sessionKey = getSessionKey(req);
      const report = await inspectAddressMultiChain(address, networkSlugs);

      await db.insert(addressScanLogs).values({
        userId: req.dbUser?.id ?? null,
        sessionKey,
        address: report.normalizedAddress,
        chainFamily: report.chainFamily,
        verdict: report.verdict,
        chainsScanned: report.chains.length,
        findingsCount: report.findings.length,
        spamTokensCount: report.totalSpamTokens,
        eip7702Detected: report.eip7702Detected,
        summaryData: {
          sweeperRiskDetected: report.sweeperRiskDetected,
          topFinding: report.findings[0]?.code || null,
        },
      });

      res.json(report);
    } catch (error: unknown) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Address scan failed.',
      });
    }
  });

  app.post('/api/inspector/scan-approvals', async (req, res) => {
    try {
      const { address, networkSlugs } = req.body as {
        address?: string;
        networkSlugs?: string[];
      };
      if (!address || !address.trim()) {
        return res.status(400).json({ error: 'EVM address is required.' });
      }
      const result = await scanEvmTokenApprovals(address, networkSlugs);
      res.json(result);
    } catch (error: unknown) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Approvals scan failed.',
      });
    }
  });

  app.post('/api/inspector/check-dapp', async (req, res) => {
    try {
      const { url } = req.body as { url?: string };
      if (!url || !url.trim()) {
        return res.status(400).json({ error: 'URL is required.' });
      }
      const result = await inspectDappUrl(url);
      res.json(result);
    } catch (error: unknown) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'URL security check failed.',
      });
    }
  });

  app.get('/api/markets/overview', async (_req, res) => {
    try {
      const assets = await getMarketsOverview();
      res.json({ assets, updatedAt: new Date().toISOString() });
    } catch {
      res.status(500).json({ error: 'Failed to load market prices.' });
    }
  });

  app.get('/api/markets/chart/:assetId', async (req, res) => {
    try {
      const periodRaw = String(req.query.period || 'daily');
      const period =
        periodRaw === 'monthly' || periodRaw === 'yearly' ? periodRaw : 'daily';
      const series = await getAssetChartSeries(req.params.assetId, period);
      if (!series) {
        return res.status(404).json({ error: 'Historical chart unavailable for this asset.' });
      }
      res.json(series);
    } catch {
      res.status(500).json({ error: 'Failed to load asset chart history.' });
    }
  });

  // ---------------------------------------------------------------------------
  // 0.1 User Identity, Subscriptions, Billing & Admin Plan Management
  // ---------------------------------------------------------------------------
  app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const entitlements = await getUserEntitlements(req.dbUser!.id);
      res.json({
        user: {
          id: req.dbUser!.id,
          uid: req.dbUser!.uid,
          email: req.dbUser!.email,
          role: req.dbUser!.role,
          preferredLanguage: req.dbUser!.preferredLanguage,
        },
        entitlements,
      });
    } catch {
      res.status(500).json({ error: 'Failed to load user profile and subscription.' });
    }
  });

  app.patch('/api/auth/preferences', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { preferredLanguage } = req.body as { preferredLanguage?: string };
      const allowed = ['en', 'ar', 'fr', 'es', 'tr', 'de', 'ru', 'hi', 'zh'];
      if (!preferredLanguage || !allowed.includes(preferredLanguage)) {
        return res.status(400).json({ error: 'Invalid language code.' });
      }
      await setUserPreferredLanguage(req.dbUser!.id, preferredLanguage);
      res.json({ ok: true, preferredLanguage });
    } catch {
      res.status(500).json({ error: 'Failed to save language preference.' });
    }
  });

  app.get('/api/billing/plans', async (_req, res) => {
    try {
      const data = await getPublicPlans();
      res.json(data);
    } catch {
      res.status(500).json({ error: 'Failed to load subscription plans.' });
    }
  });

  app.get('/api/billing/subscription', requireAuth, async (req: AuthRequest, res) => {
    try {
      const entitlements = await getUserEntitlements(req.dbUser!.id);
      res.json(entitlements);
    } catch {
      res.status(500).json({ error: 'Failed to load subscription details.' });
    }
  });

  app.post('/api/billing/checkout-session', requireAuth, async (req: AuthRequest, res) => {
    try {
      const origin = resolveSafeRedirectOrigin(req);
      const session = await createCheckoutSessionForUser(req.dbUser!, origin);
      res.json(session);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to start checkout session.';
      const status = message.includes('not configured') ? 503 : 400;
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/billing/verify-session', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { sessionId } = req.body as { sessionId?: string };
      if (!sessionId) return res.status(400).json({ error: 'sessionId is required.' });
      const entitlements = await verifyCheckoutSessionForUser(req.dbUser!.id, sessionId);
      res.json(entitlements);
    } catch (err: unknown) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Failed to verify payment session.',
      });
    }
  });

  app.post('/api/billing/cancel', requireAuth, async (req: AuthRequest, res) => {
    try {
      const entitlements = await cancelUserSubscription(req.dbUser!.id);
      res.json(entitlements);
    } catch (err: unknown) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Failed to cancel subscription.',
      });
    }
  });

  app.post('/api/billing/reactivate', requireAuth, async (req: AuthRequest, res) => {
    try {
      const entitlements = await reactivateUserSubscription(req.dbUser!.id);
      res.json(entitlements);
    } catch (err: unknown) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Failed to reactivate subscription.',
      });
    }
  });

  app.post('/api/billing/portal', requireAuth, async (req: AuthRequest, res) => {
    try {
      const origin = resolveSafeRedirectOrigin(req);
      const portal = await createBillingPortalForUser(req.dbUser!, `${origin}/?tab=subscription`);
      res.json(portal);
    } catch (err: unknown) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Failed to open billing portal.',
      });
    }
  });

  // Admin Plan & Limits Control Endpoints
  app.get('/api/admin/plans', requireAuth, requireAdmin, async (_req, res) => {
    try {
      const [plansData, usersOverview] = await Promise.all([
        getPublicPlans(),
        adminListUsersOverview(),
      ]);
      res.json({ ...plansData, users: usersOverview });
    } catch {
      res.status(500).json({ error: 'Failed to load admin plan configuration.' });
    }
  });

  app.patch('/api/admin/plans/:code', requireAuth, requireAdmin, async (req, res) => {
    try {
      const { code } = req.params;
      if (code !== 'free' && code !== 'pro') {
        return res.status(400).json({ error: 'Invalid plan code.' });
      }
      const body = req.body as {
        maxWatchedWallets?: number;
        monitorIntervalSeconds?: number;
        priceUsdCents?: number;
        stripePriceId?: string | null;
        description?: string;
        isActive?: boolean;
        features?: Partial<PlanFeaturesConfig>;
      };
      const updated = await adminUpdatePlan(code, body);
      res.json(updated);
    } catch (err: unknown) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Failed to update plan settings.',
      });
    }
  });

  app.patch('/api/admin/users/:id/limits', requireAuth, requireAdmin, async (req, res) => {
    try {
      const targetUserId = Number(req.params.id);
      if (!Number.isFinite(targetUserId)) {
        return res.status(400).json({ error: 'Invalid user ID.' });
      }
      const { customMaxWatchedWallets } = req.body as {
        customMaxWatchedWallets: number | null;
      };
      const updated = await adminSetUserWalletLimit(
        targetUserId,
        customMaxWatchedWallets === null || customMaxWatchedWallets === undefined
          ? null
          : Number(customMaxWatchedWallets)
      );
      res.json(updated);
    } catch (err: unknown) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Failed to update user wallet limit.',
      });
    }
  });

  // ---------------------------------------------------------------------------
  // 0.2 Authenticated & PRO-Protected Watchlist & Alerts (Strictly User-Isolated)
  // ---------------------------------------------------------------------------
  app.get('/api/inspector/watchlist', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.dbUser!.id;
      const [entitlements, items, alerts] = await Promise.all([
        getUserEntitlements(userId),
        db
          .select()
          .from(watchedAddresses)
          .where(eq(watchedAddresses.userId, userId))
          .orderBy(desc(watchedAddresses.createdAt)),
        db
          .select()
          .from(addressAlerts)
          .where(eq(addressAlerts.userId, userId))
          .orderBy(desc(addressAlerts.createdAt))
          .limit(100),
      ]);
      res.json({ items, alerts, entitlements });
    } catch {
      res.status(500).json({ error: 'Failed to fetch watchlist.' });
    }
  });

  app.post('/api/inspector/watchlist', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.dbUser!.id;
      const entitlements = await getUserEntitlements(userId);
      if (!entitlements.isProActive || !entitlements.plan.features.continuousMonitoring) {
        return res.status(403).json({
          error: 'VAULTIX PRO subscription is required for 24/7 wallet monitoring.',
          code: 'PRO_REQUIRED',
        });
      }

      const { address, label, networkSlugs } = req.body as {
        address?: string;
        label?: string;
        networkSlugs?: string[];
      };
      if (!address || !address.trim()) {
        return res.status(400).json({ error: 'Public wallet address is required.' });
      }

      // Check if address already exists for this user (updates don't consume extra slot)
      const existingRows = await db
        .select({ id: watchedAddresses.id, address: watchedAddresses.address })
        .from(watchedAddresses)
        .where(eq(watchedAddresses.userId, userId));

      const alreadyWatched = existingRows.some(
        (r) => r.address.toLowerCase() === address.trim().toLowerCase()
      );

      if (!alreadyWatched && existingRows.length >= entitlements.limits.maxWatchedWallets) {
        return res.status(403).json({
          error: `Watchlist limit reached (${existingRows.length}/${entitlements.limits.maxWatchedWallets} wallets).`,
          code: 'WALLET_LIMIT_REACHED',
        });
      }

      const created = await watchlistMonitor.addWatchedAddress({
        userId,
        sessionKey: getSessionKey(req),
        address,
        label: label || 'Monitored Wallet',
        networkSlugs,
      });
      res.status(201).json(created);
    } catch (error: unknown) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Failed to add watched address.',
      });
    }
  });

  app.patch('/api/inspector/watchlist/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) return res.status(400).json({ error: 'Invalid ID' });
      const userId = req.dbUser!.id;
      const { isActive, label } = req.body as { isActive?: boolean; label?: string };

      if (typeof isActive === 'boolean') {
        if (isActive) {
          const entitlements = await getUserEntitlements(userId);
          if (!entitlements.isProActive) {
            return res.status(403).json({
              error: 'Active VAULTIX PRO subscription required to resume monitoring.',
              code: 'PRO_REQUIRED',
            });
          }
        }
        const updated = await watchlistMonitor.toggleWatchedAddressActive(userId, id, isActive);
        if (typeof label === 'string' && label.trim()) {
          const [withLabel] = await db
            .update(watchedAddresses)
            .set({ label: label.trim().slice(0, 60) })
            .where(and(eq(watchedAddresses.id, id), eq(watchedAddresses.userId, userId)))
            .returning();
          return res.json(withLabel || updated);
        }
        return res.json(updated);
      }

      if (typeof label === 'string' && label.trim()) {
        const [updated] = await db
          .update(watchedAddresses)
          .set({ label: label.trim().slice(0, 60) })
          .where(and(eq(watchedAddresses.id, id), eq(watchedAddresses.userId, userId)))
          .returning();
        if (!updated) return res.status(404).json({ error: 'Watched address not found.' });
        return res.json(updated);
      }

      res.status(400).json({ error: 'Nothing to update.' });
    } catch (err: unknown) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Failed to update watched wallet.',
      });
    }
  });

  app.post('/api/inspector/watchlist/:id/check-now', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) return res.status(400).json({ error: 'Invalid ID' });
      const userId = req.dbUser!.id;
      const entitlements = await getUserEntitlements(userId);
      if (!entitlements.isProActive) {
        return res.status(403).json({
          error: 'VAULTIX PRO subscription required.',
          code: 'PRO_REQUIRED',
        });
      }
      const result = await watchlistMonitor.checkWatchedAddressById(id, userId);
      res.json(result);
    } catch (error: unknown) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Live check failed.',
      });
    }
  });

  app.delete('/api/inspector/watchlist/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) return res.status(400).json({ error: 'Invalid ID' });
      await db
        .delete(watchedAddresses)
        .where(and(eq(watchedAddresses.id, id), eq(watchedAddresses.userId, req.dbUser!.id)));
      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'Failed to remove watched address.' });
    }
  });

  app.patch('/api/inspector/alerts/:id/status', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) return res.status(400).json({ error: 'Invalid alert ID' });
      const { status } = req.body as { status?: 'new' | 'read' | 'resolved' };
      if (!status || !['new', 'read', 'resolved'].includes(status)) {
        return res.status(400).json({ error: 'Invalid alert status.' });
      }
      const [updated] = await db
        .update(addressAlerts)
        .set({
          status,
          isRead: status !== 'new',
          resolvedAt: status === 'resolved' ? new Date() : null,
        })
        .where(and(eq(addressAlerts.id, id), eq(addressAlerts.userId, req.dbUser!.id)))
        .returning();
      if (!updated) return res.status(404).json({ error: 'Alert not found.' });
      res.json(updated);
    } catch {
      res.status(500).json({ error: 'Failed to update alert status.' });
    }
  });

  app.post('/api/inspector/alerts/mark-read', requireAuth, async (req: AuthRequest, res) => {
    try {
      await db
        .update(addressAlerts)
        .set({ isRead: true, status: 'read' })
        .where(
          and(
            eq(addressAlerts.userId, req.dbUser!.id),
            eq(addressAlerts.status, 'new')
          )
        );
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to mark alerts read.' });
    }
  });

  app.get('/api/inspector/threats', async (_req, res) => {
    try {
      const rows = await db
        .select()
        .from(flaggedThreats)
        .orderBy(desc(flaggedThreats.createdAt));
      res.json(rows);
    } catch {
      res.status(500).json({ error: 'Failed to load flagged threats.' });
    }
  });

  app.get('/api/inspector/history', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const sessionKey = getSessionKey(req);
      const userId = req.dbUser?.id ?? null;

      const [logs, threats, netRows, watchedRows, unreadAlerts] = await Promise.all([
        userId
          ? db
              .select()
              .from(addressScanLogs)
              .where(eq(addressScanLogs.userId, userId))
              .orderBy(desc(addressScanLogs.createdAt))
              .limit(30)
          : db
              .select()
              .from(addressScanLogs)
              .where(eq(addressScanLogs.sessionKey, sessionKey))
              .orderBy(desc(addressScanLogs.createdAt))
              .limit(30),
        db.select().from(flaggedThreats),
        db.select().from(networks).where(inArray(networks.slug, [...CORE_INSPECTOR_SLUGS])),
        userId
          ? db.select().from(watchedAddresses).where(eq(watchedAddresses.userId, userId))
          : Promise.resolve([]),
        userId
          ? db
              .select()
              .from(addressAlerts)
              .where(and(eq(addressAlerts.userId, userId), eq(addressAlerts.isRead, false)))
          : Promise.resolve([]),
      ]);

      res.json({
        logs,
        stats: {
          totalScans: logs.length,
          threatsCount: threats.length,
          watchedCount: watchedRows.length,
          unreadAlertsCount: unreadAlerts.length,
          connectedNetworks: netRows.filter((n) => n.status === 'connected' || n.status === 'degraded').length,
          totalCoreNetworks: netRows.length,
        },
      });
    } catch {
      res.status(500).json({ error: 'Failed to fetch scan history.' });
    }
  });

  // Safe unauthenticated live radar telemetry (no user, wallet, or private case payloads)
  app.get('/api/engine/public-status', async (_req, res) => {
    try {
      const [cfgRows, allNets, allCases, cursors] = await Promise.all([
        db.select().from(engineConfig).limit(1),
        db.select({
          slug: networks.slug,
          status: networks.status,
          isEnabled: networks.isEnabled,
          txAnalyzedCount: networks.txAnalyzedCount,
          addressesStudiedCount: networks.addressesStudiedCount,
        }).from(networks),
        db.select({
          recoveryStatus: recoveryCases.recoveryStatus,
        }).from(recoveryCases),
        db.select({
          networkSlug: networkScanCursors.networkSlug,
          latestScannedBlock: networkScanCursors.latestScannedBlock,
        }).from(networkScanCursors).orderBy(desc(networkScanCursors.updatedAt)).limit(1),
      ]);

      const cfg = cfgRows[0] ?? null;
      const heartbeatMs = cfg?.lastHeartbeatAt ? new Date(cfg.lastHeartbeatAt).getTime() : 0;
      const heartbeatAgeSeconds = heartbeatMs > 0 ? Math.max(0, Math.round((Date.now() - heartbeatMs) / 1000)) : null;
      const engineState = cfg?.engineState || (cfg?.isRunning ? 'running' : 'stopped');
      const isEffectivelyActive = Boolean(
        cfg?.isRunning &&
          (engineState === 'running' || engineState === 'reconnecting') &&
          (heartbeatAgeSeconds === null || heartbeatAgeSeconds <= Math.max(180, (cfg?.scanIntervalSeconds ?? 45) * 4))
      );

      res.json({
        isRunning: Boolean(cfg?.isRunning),
        engineState,
        isEffectivelyActive,
        heartbeatAgeSeconds,
        lastHeartbeatAt: cfg?.lastHeartbeatAt ?? null,
        scanIntervalSeconds: cfg?.scanIntervalSeconds ?? 20,
        connectedNetworks: allNets.filter((n) => n.status === 'connected' || n.status === 'degraded').length,
        totalNetworks: allNets.length,
        totalTxAnalyzed: allNets.reduce((sum, n) => sum + n.txAnalyzedCount, 0),
        totalAddressesStudied: allNets.reduce((sum, n) => sum + n.addressesStudiedCount, 0),
        totalCasesDiscovered: allCases.length,
        recoverableProvenCount: allCases.filter((c) => c.recoveryStatus === 'recoverable_proven').length,
        lastCheckpoint: cursors[0]
          ? `${cursors[0].networkSlug.toUpperCase()} #${cursors[0].latestScannedBlock || '—'}`
          : null,
      });
    } catch {
      res.status(500).json({
        isRunning: false,
        engineState: 'error',
        isEffectivelyActive: false,
      });
    }
  });

  // ---------------------------------------------------------------------------
  // 1. Dashboard Overview & Recovered Assets
  // ---------------------------------------------------------------------------
  app.get('/api/dashboard/overview', requireAuth, async (req: AuthRequest, res) => {
    try {
      const [allNets, allCases, recentLogs, userWallets, cfgRows, cursors, activeJobs, recoveredAssets] =
        await Promise.all([
          db.select().from(networks).orderBy(asc(networks.id)),
          db.select().from(recoveryCases).orderBy(desc(recoveryCases.createdAt)),
          db.select().from(engineLogs).orderBy(desc(engineLogs.createdAt)).limit(40),
          db.select().from(wallets).where(eq(wallets.userId, req.dbUser!.id)),
          db.select().from(engineConfig).limit(1),
          db.select().from(networkScanCursors).orderBy(desc(networkScanCursors.updatedAt)),
          db
            .select()
            .from(scanJobs)
            .where(inArray(scanJobs.status, ['queued', 'running'])),
          buildRecoveredAssetsForUser(req.dbUser!.id),
        ]);

      const connectedNetworks = allNets.filter(
        (n) => n.status === 'connected' || n.status === 'degraded'
      ).length;
      const totalTxAnalyzed = allNets.reduce((acc, n) => acc + n.txAnalyzedCount, 0);
      const totalAddressesStudied = allNets.reduce(
        (acc, n) => acc + n.addressesStudiedCount,
        0
      );

      let underStudyCount = 0;
      let recoverableProvenCount = 0;
      let unrecoverableCount = 0;
      let recoveredConfirmedCount = 0;

      const theoreticalStuckBySymbol: Record<string, number> = {};
      const theoreticalRecoverableBySymbol: Record<string, number> = {};
      const confirmedRecoveredBySymbol: Record<string, number> = {};

      for (const c of allCases) {
        const rawAmt = Number(c.amountFormatted || '0');
        const amt = Number.isFinite(rawAmt) && Math.abs(rawAmt) < 1e15 ? rawAmt : 0;
        const sym = c.tokenSymbol || 'ASSET';

        if (c.recoveryStatus === 'under_study') {
          underStudyCount++;
          theoreticalStuckBySymbol[sym] = (theoreticalStuckBySymbol[sym] || 0) + amt;
        } else if (c.recoveryStatus === 'recoverable_proven') {
          recoverableProvenCount++;
          theoreticalRecoverableBySymbol[sym] =
            (theoreticalRecoverableBySymbol[sym] || 0) + amt;
        } else if (c.recoveryStatus === 'unrecoverable_currently') {
          unrecoverableCount++;
          theoreticalStuckBySymbol[sym] = (theoreticalStuckBySymbol[sym] || 0) + amt;
        } else if (c.recoveryStatus === 'recovered_confirmed') {
          recoveredConfirmedCount++;
          confirmedRecoveredBySymbol[sym] =
            (confirmedRecoveredBySymbol[sym] || 0) + amt;
        }
      }

      const actualWalletBalances: Array<{
        networkSlug: string;
        address: string;
        balance: string;
        tokenBalances: WalletTokenBalance[];
        lastSyncedAt: Date | null;
      }> = [];

      if (userWallets.length > 0) {
        const accs = await db
          .select()
          .from(walletAccounts)
          .where(eq(walletAccounts.walletId, userWallets[0].id));
        for (const a of accs) {
          actualWalletBalances.push({
            networkSlug: a.networkSlug,
            address: a.address,
            balance: a.cachedBalance,
            tokenBalances: (a.tokenBalances as WalletTokenBalance[]) || [],
            lastSyncedAt: a.lastSyncedAt,
          });
        }
      }

      const aiFindings = allCases
        .filter((c) => Boolean(c.aiModuleReports))
        .slice(0, 6);

      const latestCursor = cursors[0] ?? null;

      res.json({
        metrics: {
          connectedNetworks,
          totalNetworks: allNets.length,
          totalTxAnalyzed,
          totalAddressesStudied,
          totalCasesDiscovered: allCases.length,
          activeScanJobsCount: activeJobs.length,
          underStudyCount,
          recoverableProvenCount,
          unrecoverableCount,
          recoveredConfirmedCount: Math.max(recoveredConfirmedCount, recoveredAssets.length),
          lastCheckpoint: latestCursor
            ? `${latestCursor.networkSlug.toUpperCase()} #${latestCursor.latestScannedBlock || '—'}`
            : null,
        },
        theoreticalValuation: {
          stuckBySymbol: theoreticalStuckBySymbol,
          recoverableProvenBySymbol: theoreticalRecoverableBySymbol,
          recoveredConfirmedBySymbol: confirmedRecoveredBySymbol,
        },
        actualWalletBalances,
        recoveredAssets,
        networks: allNets,
        networkCursors: cursors,
        recentCases: allCases.slice(0, 12),
        aiFindings,
        recentLogs,
        engineConfig: cfgRows[0] ?? null,
      });
    } catch (error: unknown) {
      console.error('Overview error:', error);
      res.status(500).json({ error: 'Failed to load dashboard overview.' });
    }
  });

  app.get('/api/recovered-assets', requireAuth, async (req: AuthRequest, res) => {
    try {
      const assets = await buildRecoveredAssetsForUser(req.dbUser!.id);
      res.json(assets);
    } catch (error) {
      console.error('Fetch recovered assets error:', error);
      res.status(500).json({ error: 'Failed to fetch confirmed recovered assets.' });
    }
  });

  // ---------------------------------------------------------------------------
  // 2. Blockchain Networks Registry & Live Probes
  // ---------------------------------------------------------------------------
  app.get('/api/networks', requireAuth, async (_req, res) => {
    try {
      const rows = await db.select().from(networks).orderBy(asc(networks.id));
      res.json(rows);
    } catch (error) {
      console.error('Fetch networks error:', error);
      res.status(500).json({ error: 'Failed to load networks.' });
    }
  });

  app.post('/api/networks', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { slug, name, symbol, family, chainId, rpcUrl, fallbackRpcUrl, explorerUrl } =
        req.body as {
          slug: string;
          name: string;
          symbol: string;
          family: string;
          chainId?: number | null;
          rpcUrl: string;
          fallbackRpcUrl?: string | null;
          explorerUrl: string;
        };

      if (!slug || !name || !symbol || !family || !rpcUrl || !explorerUrl) {
        return res.status(400).json({ error: 'All required network fields must be provided.' });
      }

      const cleanSlug = slug.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '');
      const probe = await probeNetwork({
        id: 0,
        slug: cleanSlug,
        name,
        symbol,
        family,
        chainId: chainId ?? null,
        rpcUrl: rpcUrl.trim(),
        fallbackRpcUrl: fallbackRpcUrl?.trim() || null,
        explorerUrl: explorerUrl.trim(),
        explorerTxPath: '/tx/',
        explorerAddressPath: '/address/',
        isEnabled: true,
      });

      if (probe.status === 'disconnected') {
        return res.status(400).json({
          error: `Live connectivity probe failed: ${probe.error}. Network cannot be marked supported until RPC responds.`,
        });
      }

      const [inserted] = await db
        .insert(networks)
        .values({
          slug: cleanSlug,
          name: name.trim(),
          symbol: symbol.trim().toUpperCase(),
          family,
          chainId: chainId ?? null,
          rpcUrl: rpcUrl.trim(),
          fallbackRpcUrl: fallbackRpcUrl?.trim() || null,
          explorerUrl: explorerUrl.trim(),
          capabilities: defaultCapabilitiesForFamily(family),
          status: probe.status,
          lastBlockHeight: probe.blockHeight,
          lastLatencyMs: probe.latencyMs,
          lastCheckedAt: new Date(),
          lastError: probe.error,
        })
        .returning();

      await intelligenceEngine.appendLog({
        networkSlug: inserted.slug,
        level: 'info',
        module: 'NetworkRegistry',
        message: `Added & verified live network ${inserted.name} at height ${probe.blockHeight} (${probe.latencyMs}ms).`,
      });

      res.status(201).json(inserted);
    } catch (error: unknown) {
      console.error('Add network error:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to register network.',
      });
    }
  });

  app.patch('/api/networks/:id', requireAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const { isEnabled, rpcUrl, fallbackRpcUrl } = req.body as {
        isEnabled?: boolean;
        rpcUrl?: string;
        fallbackRpcUrl?: string | null;
      };

      const updates: Record<string, unknown> = {};
      if (typeof isEnabled === 'boolean') updates.isEnabled = isEnabled;
      if (rpcUrl) updates.rpcUrl = rpcUrl.trim();
      if (fallbackRpcUrl !== undefined) updates.fallbackRpcUrl = fallbackRpcUrl?.trim() || null;

      const [updated] = await db
        .update(networks)
        .set(updates)
        .where(eq(networks.id, id))
        .returning();

      if (!updated) return res.status(404).json({ error: 'Network not found' });
      res.json(updated);
    } catch (error) {
      console.error('Update network error:', error);
      res.status(500).json({ error: 'Failed to update network.' });
    }
  });

  app.post('/api/networks/:slug/probe', requireAuth, async (req, res) => {
    try {
      const [net] = await db
        .select()
        .from(networks)
        .where(eq(networks.slug, req.params.slug))
        .limit(1);

      if (!net) return res.status(404).json({ error: 'Network not found' });

      const probe = await probeNetwork(net as NetworkRecord);
      const [updated] = await db
        .update(networks)
        .set({
          status: probe.status,
          lastBlockHeight: probe.blockHeight ?? net.lastBlockHeight,
          lastLatencyMs: probe.latencyMs,
          lastCheckedAt: new Date(),
          lastError: probe.error,
        })
        .where(eq(networks.id, net.id))
        .returning();

      res.json({ network: updated, probe });
    } catch (error: unknown) {
      console.error('Probe error:', error);
      res.status(500).json({ error: 'Network probe failed.' });
    }
  });

  // ---------------------------------------------------------------------------
  // 3. Real On-Chain Forensic Analysis & Cases
  // ---------------------------------------------------------------------------
  app.get('/api/cases', requireAuth, async (req, res) => {
    try {
      const networkFilter = req.query.network as string | undefined;
      const statusFilter = req.query.status as string | undefined;
      const minScore = Number(req.query.minScore || 0);
      const sortMode = (req.query.sort as string | undefined) || 'recent';
      const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 100));
      const offset = Math.max(0, Number(req.query.offset) || 0);

      const conditions = [];
      if (networkFilter && networkFilter !== 'all') {
        conditions.push(eq(recoveryCases.networkSlug, networkFilter));
      }
      if (statusFilter && statusFilter !== 'all') {
        conditions.push(eq(recoveryCases.recoveryStatus, statusFilter));
      }
      if (Number.isFinite(minScore) && minScore > 0) {
        conditions.push(gte(recoveryCases.heuristicStuckScore, minScore));
      }

      const rows = await db
        .select()
        .from(recoveryCases)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(
          ...(sortMode === 'score'
            ? [desc(recoveryCases.heuristicStuckScore), desc(recoveryCases.createdAt)]
            : [desc(recoveryCases.createdAt)])
        )
        .limit(limit)
        .offset(offset);

      res.json(rows);
    } catch (error) {
      console.error('Fetch cases error:', error);
      res.status(500).json({ error: 'Failed to fetch cases.' });
    }
  });

  app.post('/api/cases/:id/verify-claim', requireAuth, async (req: AuthRequest, res) => {
    try {
      const caseId = Number(req.params.id);
      const [caseRow] = await db
        .select()
        .from(recoveryCases)
        .where(eq(recoveryCases.id, caseId))
        .limit(1);
      if (!caseRow) return res.status(404).json({ error: 'Case not found.' });

      const [net] = await db
        .select()
        .from(networks)
        .where(eq(networks.slug, caseRow.networkSlug))
        .limit(1);
      if (!net) return res.status(404).json({ error: 'Network not found.' });

      const userWallets = await db
        .select()
        .from(wallets)
        .where(eq(wallets.userId, req.dbUser!.id))
        .limit(1);
      const vaultAccounts =
        userWallets.length > 0
          ? await db
              .select()
              .from(walletAccounts)
              .where(eq(walletAccounts.walletId, userWallets[0].id))
          : [];

      const vaultAddrSet = new Set(vaultAccounts.map((a) => a.address.toLowerCase()));
      const vaultMatchesDestination = vaultAddrSet.has(caseRow.destinationAddress.toLowerCase());
      const vaultMatchesSource = vaultAddrSet.has(caseRow.sourceAddress.toLowerCase());

      let contractOwnerAddress: string | null = null;
      let liveDestinationAssetBalance = caseRow.currentBalance || '0';
      let isEip7702DelegatedEoa = false;

      if (net.family === 'evm' && ethers.isAddress(caseRow.destinationAddress)) {
        const probeResult = await withNetworkFailover(net as NetworkRecord, async (endpoint) => {
          const provider = createEvmProvider(endpoint, net.chainId);
          const code = await provider.getCode(caseRow.destinationAddress).catch(() => '0x');
          const codeLower = code.toLowerCase();
          let eip7702Flag = false;
          let foundOwner: string | null = null;

          if (codeLower.length === 48 && codeLower.startsWith('0xef0100')) {
            eip7702Flag = true;
          } else if (code && code !== '0x') {
            const ownerContract = new ethers.Contract(
              caseRow.destinationAddress,
              [
                'function owner() view returns (address)',
                'function admin() view returns (address)',
              ],
              provider
            );
            try {
              const ownerRes = (await ownerContract.owner()) as string;
              if (ethers.isAddress(ownerRes)) foundOwner = ethers.getAddress(ownerRes);
            } catch {
              try {
                const adminRes = (await ownerContract.admin()) as string;
                if (ethers.isAddress(adminRes)) foundOwner = ethers.getAddress(adminRes);
              } catch {
                foundOwner = null;
              }
            }
          }
          return { eip7702Flag, foundOwner };
        }).catch(() => null);

        if (probeResult) {
          isEip7702DelegatedEoa = probeResult.eip7702Flag;
          contractOwnerAddress = probeResult.foundOwner;
        }

        if (caseRow.tokenContract && ethers.isAddress(caseRow.tokenContract)) {
          try {
            const tok = await queryEvmTokenBalance(
              net as NetworkRecord,
              caseRow.destinationAddress,
              caseRow.tokenContract
            );
            liveDestinationAssetBalance = `${tok.balance} ${tok.symbol}`;
          } catch {
            // fallback to existing currentBalance
          }
        }
      }

      const vaultMatchesContractOwner = Boolean(
        contractOwnerAddress && vaultAddrSet.has(contractOwnerAddress.toLowerCase())
      );

      // Verify whether any ECDSA duplicate-r collision exists for the source signer
      const sigRows = await db
        .select()
        .from(ecdsaSignatures)
        .where(
          and(
            eq(ecdsaSignatures.networkSlug, caseRow.networkSlug),
            eq(ecdsaSignatures.signerAddress, caseRow.sourceAddress)
          )
        );
      const sigAudit =
        sigRows.length >= 2
          ? auditEcdsaNonceReuse(
              sigRows.map((s) => ({
                txHash: s.txHash,
                r: s.rHex,
                s: s.sHex,
                z: s.zHex ?? undefined,
              }))
            )
          : null;
      const ecdsaKeyRecovered = Boolean(
        sigAudit?.duplicateRDetected && sigAudit.collisions.some((c) => c.verified)
      );

      const canWithdraw =
        vaultMatchesDestination || vaultMatchesContractOwner || ecdsaKeyRecovered;

      let reasonAr = '';
      let reasonEn = '';
      if (canWithdraw) {
        reasonAr = vaultMatchesDestination
          ? 'العنوان المستلم يطابق محفظة الاسترداد الخاصة بك! يمكنك إرسال الرصيد الآن من تبويب المحفظة.'
          : vaultMatchesContractOwner
          ? `عنوان محفظتك هو مالك العقد (${contractOwnerAddress}) ويمكنه تنفيذ السحب بتوقيعك.`
          : 'تم إثبات ثغرة ECDSA رياضياً لهذا العنوان ويمكنك المتابعة من المحفظة.';
        reasonEn = 'Vault ownership or mathematical key recovery verified on-chain.';
      } else if (isEip7702DelegatedEoa) {
        reasonAr =
          'فشل تحقق السحب: العنوان المستلم هو محفظة مستخدم عادية بصيغة EIP-7702 (وليس عقداً محتجزاً). الأموال مملوكة لصاحب تلك المحفظة ولا يمكن سحبها بدون مفتاحه الخاص.';
        reasonEn =
          'Cannot withdraw: destination is a user-owned EIP-7702 delegated EOA wallet, not a trapped contract.';
      } else {
        const ownerPartAr = contractOwnerAddress
          ? `مالك العقد على الشبكة هو (${contractOwnerAddress})`
          : 'العقد أو العنوان الخارجي لا يطابق أي عنوان في محفظتك';
        reasonAr = `لا يمكن سحب هذه الحالة إلى عناوينك: ${ownerPartAr}، ولا يوجد تكرار في nonce (r) لتوقيعات ECDSA، ولا تطابق بين عنوان محفظة التطبيق (${vaultAccounts[0]?.address || 'N/A'}) وعنوان الهدف (${caseRow.destinationAddress}). إجماع الشبكة يمنع أي معاملة سحب بدون المفتاح الخاص بالمالك.`;
        reasonEn = `Withdrawal blocked by blockchain consensus: recovery vault does not own destination (${caseRow.destinationAddress})${contractOwnerAddress ? ` or contract owner (${contractOwnerAddress})` : ''}, and no ECDSA r-reuse vulnerability exists.`;
      }

      res.json({
        caseId: caseRow.id,
        canWithdraw,
        vaultMatchesDestination,
        vaultMatchesSource,
        vaultMatchesContractOwner,
        contractOwnerAddress,
        isEip7702DelegatedEoa,
        ecdsaKeyRecovered,
        liveDestinationAssetBalance,
        vaultAddressChecked: vaultAccounts.find((a) => a.networkSlug === caseRow.networkSlug)?.address || null,
        reasonAr,
        reasonEn,
      });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Claim verification failed.',
      });
    }
  });

  app.post('/api/forensics/analyze-tx', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { networkSlug, txHash, runAi, language } = req.body as {
        networkSlug: string;
        txHash: string;
        runAi?: boolean;
        language?: 'ar' | 'en' | 'fr';
      };

      if (!networkSlug || !txHash) {
        return res.status(400).json({ error: 'networkSlug and txHash are required.' });
      }

      const [net] = await db
        .select()
        .from(networks)
        .where(eq(networks.slug, networkSlug))
        .limit(1);
      if (!net) return res.status(404).json({ error: 'Network not found.' });

      const tx = await fetchTransactionDetails(net as NetworkRecord, txHash.trim());
      if (!tx.found) {
        return res.status(404).json({
          error: `Transaction ${txHash} was not found on ${net.name} RPC/Indexer.`,
        });
      }

      const analysis = analyzeTransactionForensics(tx, net as NetworkRecord, {
        forceRecord: true,
      });

      let aiReports: Record<string, unknown> | null = null;
      let aiError: string | null = null;
      if (runAi) {
        if (!checkAiRateLimit(req.dbUser!.id)) {
          aiError = 'AI rate limit exceeded (max 12 queries/min).';
        } else {
          try {
            const report = await runMultiModuleAiInvestigation({
              userId: req.dbUser!.id,
              networkSlug: net.slug,
              txHash: tx.txHash,
              sourceAddress: tx.sourceAddress,
              destinationAddress: tx.destinationAddress,
              amountFormatted: tx.amountFormatted,
              tokenSymbol: tx.tokenSymbol,
              tokenContract: tx.tokenContract,
              onChainEvidence: analysis.evidence,
              language: language || 'ar',
            });
            aiReports = report as unknown as Record<string, unknown>;
          } catch (err) {
            aiError = err instanceof Error ? err.message : 'AI analysis failed';
          }
        }
      }

      const existing = await db
        .select()
        .from(recoveryCases)
        .where(
          and(
            eq(recoveryCases.networkSlug, net.slug),
            eq(recoveryCases.txHash, tx.txHash)
          )
        )
        .limit(1);

      let savedCase: typeof recoveryCases.$inferSelect;
      if (existing.length > 0) {
        const [updated] = await db
          .update(recoveryCases)
          .set({
            detectionCategories: analysis.detectionCategories,
            evidence: analysis.evidence,
            currentBalance: tx.destinationBalance ?? existing[0].currentBalance,
            isSpendable: analysis.isSpendable,
            recoveryStatus:
              existing[0].recoveryStatus === 'recovered_confirmed'
                ? 'recovered_confirmed'
                : analysis.recoveryStatus,
            technicalAnalysis: analysis.technicalAnalysis,
            recoveryMethod: analysis.recoveryMethod,
            confidenceLevel: analysis.confidenceLevel,
            stuckProbability: analysis.stuckProbability,
            recoveryProbability: analysis.recoveryProbability,
            heuristicStuckScore: analysis.heuristicStuckScore,
            recoveryAssessmentLabel: analysis.recoveryAssessmentLabel,
            assessmentReasons: analysis.assessmentReasons,
            evidenceSources: analysis.evidenceSources,
            aiModuleReports: aiReports ?? existing[0].aiModuleReports,
            updatedAt: new Date(),
          })
          .where(eq(recoveryCases.id, existing[0].id))
          .returning();
        savedCase = updated;

        await db.insert(caseAuditLogs).values({
          caseId: savedCase.id,
          previousStatus: existing[0].recoveryStatus,
          newStatus: savedCase.recoveryStatus,
          previousScore: existing[0].stuckProbability,
          newScore: savedCase.heuristicStuckScore,
          reason: 'Manual forensic re-analysis executed',
          evidenceSnapshot: analysis.evidence,
        });
      } else {
        const [created] = await db
          .insert(recoveryCases)
          .values({
            txHash: tx.txHash,
            networkSlug: net.slug,
            sourceAddress: tx.sourceAddress,
            destinationAddress: tx.destinationAddress,
            tokenContract: tx.tokenContract,
            tokenSymbol: tx.tokenSymbol,
            amountRaw: tx.amountRaw,
            amountFormatted: tx.amountFormatted,
            txDate: tx.txDate,
            lastActivity: tx.destinationLastActivity ?? tx.txDate,
            detectionCategories: analysis.detectionCategories,
            evidence: analysis.evidence,
            currentBalance: tx.destinationBalance ?? null,
            isSpendable: analysis.isSpendable,
            recoveryStatus: analysis.recoveryStatus,
            technicalAnalysis: analysis.technicalAnalysis,
            recoveryMethod: analysis.recoveryMethod,
            confidenceLevel: analysis.confidenceLevel,
            stuckProbability: analysis.stuckProbability,
            recoveryProbability: analysis.recoveryProbability,
            heuristicStuckScore: analysis.heuristicStuckScore,
            recoveryAssessmentLabel: analysis.recoveryAssessmentLabel,
            assessmentReasons: analysis.assessmentReasons,
            evidenceSources: analysis.evidenceSources,
            aiModuleReports: aiReports,
            explorerUrl: tx.explorerUrl,
            createdByUid: req.dbUser?.uid,
          })
          .returning();
        savedCase = created;
      }

      if (tx.signatures?.length) {
        for (const sig of tx.signatures) {
          await db
            .insert(ecdsaSignatures)
            .values({
              networkSlug: net.slug,
              txHash: sig.txHash,
              signerAddress: sig.signerAddress ?? tx.sourceAddress,
              rHex: sig.r,
              sHex: sig.s,
              zHex: sig.z ?? null,
              blockNumber: tx.blockNumber,
            })
            .onConflictDoNothing();
        }
      }

      await db
        .update(networks)
        .set({
          txAnalyzedCount: net.txAnalyzedCount + 1,
          addressesStudiedCount: net.addressesStudiedCount + 2,
        })
        .where(eq(networks.id, net.id));

      await intelligenceEngine.appendLog({
        networkSlug: net.slug,
        level: 'finding',
        module: 'ManualForensicAudit',
        message: `Audited real tx ${tx.txHash.slice(0, 14)}... on ${net.name}: ${savedCase.recoveryStatus} (${savedCase.recoveryAssessmentLabel})`,
        metadata: { caseId: savedCase.id },
      });

      res.status(201).json({ case: savedCase, tx, aiError });
    } catch (error: unknown) {
      console.error('Analyze tx error:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Transaction analysis failed.',
      });
    }
  });

  app.post('/api/forensics/analyze-address', requireAuth, async (req, res) => {
    try {
      const { networkSlug, address } = req.body as {
        networkSlug: string;
        address: string;
      };
      const [net] = await db
        .select()
        .from(networks)
        .where(eq(networks.slug, networkSlug))
        .limit(1);
      if (!net) return res.status(404).json({ error: 'Network not found' });

      const validation = validateChainAddress(net.family, net.slug, address);
      if (!validation.valid) {
        return res.status(400).json({
          error: `Address validation failed: ${validation.reason}`,
          validation,
        });
      }

      const state = await fetchAddressState(net as NetworkRecord, validation.normalized);
      await db
        .update(networks)
        .set({ addressesStudiedCount: net.addressesStudiedCount + 1 })
        .where(eq(networks.id, net.id));

      res.json({ validation, state });
    } catch (error: unknown) {
      console.error('Analyze address error:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Address inspection failed.',
      });
    }
  });

  // ---------------------------------------------------------------------------
  // 4. AI Multi-Engine & Cryptographic Research Lab
  // ---------------------------------------------------------------------------
  app.post('/api/ai/investigate', requireAuth, async (req: AuthRequest, res) => {
    try {
      if (!checkAiRateLimit(req.dbUser!.id)) {
        return res.status(429).json({
          error: 'AI query rate limit reached (max 12 requests per minute).',
        });
      }

      const {
        caseId,
        networkSlug,
        txHash,
        sourceAddress,
        destinationAddress,
        amountFormatted,
        tokenSymbol,
        userHypothesis,
        language,
      } = req.body as {
        caseId?: number;
        networkSlug: string;
        txHash?: string;
        sourceAddress?: string;
        destinationAddress?: string;
        amountFormatted?: string;
        tokenSymbol?: string;
        userHypothesis?: string;
        language?: 'ar' | 'en' | 'fr';
      };

      let evidence: Record<string, unknown> | undefined;
      if (caseId) {
        const [existing] = await db
          .select()
          .from(recoveryCases)
          .where(eq(recoveryCases.id, caseId))
          .limit(1);
        if (existing) {
          evidence = existing.evidence;
        }
      }

      const report = await runMultiModuleAiInvestigation({
        userId: req.dbUser!.id,
        networkSlug,
        txHash,
        sourceAddress,
        destinationAddress,
        amountFormatted,
        tokenSymbol,
        onChainEvidence: evidence,
        userHypothesis,
        language: language || 'ar',
      });

      if (caseId) {
        await db
          .update(recoveryCases)
          .set({
            aiModuleReports: report as unknown as Record<string, unknown>,
            updatedAt: new Date(),
          })
          .where(eq(recoveryCases.id, caseId));
      }

      res.json(report);
    } catch (error: unknown) {
      console.error('AI investigate error:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Gemini AI investigation failed.',
      });
    }
  });

  app.post('/api/ai/module-query', requireAuth, async (req: AuthRequest, res) => {
    try {
      if (!checkAiRateLimit(req.dbUser!.id)) {
        return res.status(429).json({
          error: 'AI query rate limit reached (max 12 requests per minute).',
        });
      }

      const { moduleName, queryText, contextData, language } = req.body as {
        moduleName: 'investigator' | 'cryptographic' | 'vulnerability' | 'probability';
        queryText: string;
        contextData?: Record<string, unknown>;
        language?: 'ar' | 'en' | 'fr';
      };

      if (!moduleName || !queryText) {
        return res.status(400).json({ error: 'moduleName and queryText are required.' });
      }

      const result = await runStandaloneModuleQuery(
        moduleName,
        queryText,
        contextData || {},
        language || 'ar',
        req.dbUser!.id
      );
      res.json(result);
    } catch (error: unknown) {
      console.error('AI module query error:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Gemini module query failed.',
      });
    }
  });

  app.post('/api/crypto-lab/nonce-reuse-audit', requireAuth, async (req, res) => {
    try {
      const { signatures } = req.body as {
        signatures: Array<{ txHash: string; r: string; s: string; z?: string }>;
      };
      if (!Array.isArray(signatures) || signatures.length === 0) {
        return res.status(400).json({ error: 'Provide an array of ECDSA signatures.' });
      }
      const result = auditEcdsaNonceReuse(signatures);
      res.json(result);
    } catch (error: unknown) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Nonce reuse audit failed.',
      });
    }
  });

  app.post('/api/crypto-lab/sandbox-test', requireAuth, async (_req, res) => {
    try {
      const result = runIsolatedNonceReuseLabTest();
      res.json(result);
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Sandbox test failed.',
      });
    }
  });

  app.post('/api/crypto-lab/address-forensics', requireAuth, async (req, res) => {
    try {
      const { address, checkLiveEvmBalances } = req.body as {
        address: string;
        checkLiveEvmBalances?: boolean;
      };
      if (!address || !address.trim()) {
        return res.status(400).json({ error: 'Address input is required.' });
      }
      const analysis = analyzeAddressTypoAndChecksum(address);

      let evmCrossChainBalances: Array<{
        networkSlug: string;
        networkName: string;
        balance: string;
        symbol: string;
        txCount: number | null;
        isContract: boolean;
      }> = [];

      if (
        checkLiveEvmBalances &&
        analysis.crossChainEquivalent.evmAddress &&
        ethers.isAddress(analysis.crossChainEquivalent.evmAddress)
      ) {
        const evmNets = await db
          .select()
          .from(networks)
          .where(eq(networks.family, 'evm'));
        const settled = await Promise.allSettled(
          evmNets.map(async (net) => {
            const st = await fetchAddressState(
              net as NetworkRecord,
              analysis.crossChainEquivalent.evmAddress!
            );
            return {
              networkSlug: net.slug,
              networkName: net.name,
              balance: st.balanceFormatted,
              symbol: net.symbol,
              txCount: st.txCount,
              isContract: st.isContract,
            };
          })
        );
        evmCrossChainBalances = settled
          .filter(
            (
              x
            ): x is PromiseFulfilledResult<{
              networkSlug: string;
              networkName: string;
              balance: string;
              symbol: string;
              txCount: number | null;
              isContract: boolean;
            }> => x.status === 'fulfilled'
          )
          .map((x) => x.value);
      }

      res.json({
        ...analysis,
        evmCrossChainBalances,
      });
    } catch (error: unknown) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Address typo forensics failed.',
      });
    }
  });

  // ---------------------------------------------------------------------------
  // 5. Independent Multi-Chain Recovery Wallet (AES-256-GCM + PIN)
  // ---------------------------------------------------------------------------
  app.get('/api/wallet', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userWallets = await db
        .select({
          id: wallets.id,
          label: wallets.label,
          hasExtraAuth: wallets.totpSecretEncrypted,
          failedPinAttempts: wallets.failedPinAttempts,
          keyVersion: wallets.keyVersion,
          lockedUntil: wallets.lockedUntil,
          createdAt: wallets.createdAt,
        })
        .from(wallets)
        .where(eq(wallets.userId, req.dbUser!.id));

      if (userWallets.length === 0) {
        return res.json({ wallet: null, accounts: [], transactions: [] });
      }

      const primary = userWallets[0];
      const [accounts, transactions] = await Promise.all([
        db
          .select()
          .from(walletAccounts)
          .where(eq(walletAccounts.walletId, primary.id))
          .orderBy(asc(walletAccounts.id)),
        db
          .select()
          .from(walletTransactions)
          .where(eq(walletTransactions.walletId, primary.id))
          .orderBy(desc(walletTransactions.timestamp))
          .limit(50),
      ]);

      res.json({
        wallet: {
          id: primary.id,
          label: primary.label,
          hasExtraAuth: Boolean(primary.hasExtraAuth),
          failedPinAttempts: primary.failedPinAttempts,
          keyVersion: primary.keyVersion,
          lockedUntil: primary.lockedUntil,
          createdAt: primary.createdAt,
        },
        accounts,
        transactions,
      });
    } catch (error) {
      console.error('Get wallet error:', error);
      res.status(500).json({ error: 'Failed to load wallet.' });
    }
  });

  app.post('/api/wallet/create', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { label, pin, mnemonic, extraPasscode, replaceExisting } = req.body as {
        label?: string;
        pin: string;
        mnemonic?: string;
        extraPasscode?: string;
        replaceExisting?: boolean;
      };

      const existing = await db
        .select({ id: wallets.id })
        .from(wallets)
        .where(eq(wallets.userId, req.dbUser!.id))
        .limit(1);

      if (existing.length > 0 && !replaceExisting) {
        return res.status(409).json({
          error:
            'An encrypted recovery wallet already exists for this workspace. Importing a second wallet without explicit replacement is blocked to prevent orphaned vaults.',
        });
      }

      const created = await createOrImportWallet({
        userId: req.dbUser!.id,
        label: label || 'Independent Recovery Vault',
        pin,
        mnemonic,
        extraPasscode,
        replaceExisting: Boolean(replaceExisting),
      });

      res.status(201).json(created);
    } catch (error: unknown) {
      console.error('Create wallet error:', error);
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Wallet initialization failed.',
      });
    }
  });

  app.post('/api/wallet/:id/sync', requireAuth, async (req: AuthRequest, res) => {
    try {
      const walletId = Number(req.params.id);
      const [owned] = await db
        .select()
        .from(wallets)
        .where(and(eq(wallets.id, walletId), eq(wallets.userId, req.dbUser!.id)))
        .limit(1);
      if (!owned) return res.status(404).json({ error: 'Wallet not found' });

      const results = await syncWalletBalances(walletId);
      const autoPrep = await autoPreparePayoutsToPersonalDestinations(req.dbUser!.id).catch(() => ({
        preparedCount: 0,
        skippedReasons: [],
        preparedTransfers: [],
      }));
      const accounts = await db
        .select()
        .from(walletAccounts)
        .where(eq(walletAccounts.walletId, walletId))
        .orderBy(asc(walletAccounts.id));

      res.json({
        synced: results,
        accounts,
        autoPreparedCount: autoPrep.preparedCount,
        autoPreparedSkipped: autoPrep.skippedReasons,
      });
    } catch (error) {
      console.error('Sync wallet error:', error);
      res.status(500).json({ error: 'Failed to sync on-chain balances.' });
    }
  });

  app.post('/api/wallet/:id/track-token', requireAuth, async (req: AuthRequest, res) => {
    try {
      const walletId = Number(req.params.id);
      const { networkSlug, tokenContract } = req.body as {
        networkSlug: string;
        tokenContract: string;
      };
      if (!networkSlug || !tokenContract) {
        return res.status(400).json({ error: 'networkSlug and tokenContract are required.' });
      }
      const tracked = await trackCustomEvmTokenInWallet({
        walletId,
        userId: req.dbUser!.id,
        networkSlug: networkSlug.trim(),
        tokenContract: tokenContract.trim(),
      });
      await autoPreparePayoutsToPersonalDestinations(req.dbUser!.id).catch(() => {});
      const accounts = await db
        .select()
        .from(walletAccounts)
        .where(eq(walletAccounts.walletId, walletId))
        .orderBy(asc(walletAccounts.id));
      res.status(201).json({ tracked, accounts });
    } catch (error: unknown) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Failed to track custom token contract.',
      });
    }
  });

  app.post('/api/wallet/:id/deep-scan', requireAuth, async (req: AuthRequest, res) => {
    try {
      const walletId = Number(req.params.id);
      const { pin, extraPasscode } = req.body as { pin: string; extraPasscode?: string };
      if (!pin) {
        return res.status(400).json({ error: 'Wallet PIN is required for derivation scan.' });
      }
      const result = await scanWalletDerivationPaths({
        walletId,
        userId: req.dbUser!.id,
        pin,
        extraPasscode,
      });
      res.json(result);
    } catch (error: unknown) {
      res.status(403).json({
        error: error instanceof Error ? error.message : 'Deep multi-path scan failed.',
      });
    }
  });

  app.post('/api/wallet/:id/export-backup', requireAuth, async (req: AuthRequest, res) => {
    try {
      const walletId = Number(req.params.id);
      const { pin, extraPasscode } = req.body as { pin: string; extraPasscode?: string };
      const mnemonic = await verifyPinAndDecryptMnemonic(
        walletId,
        req.dbUser!.id,
        pin,
        extraPasscode
      );
      const [walletRow] = await db
        .select()
        .from(wallets)
        .where(eq(wallets.id, walletId))
        .limit(1);

      res.json({
        mnemonic,
        encryptedBackup: {
          label: walletRow.label,
          cipher: 'aes-256-gcm',
          kdf: 'scrypt',
          keyVersion: walletRow.keyVersion,
          encryptedMnemonic: walletRow.encryptedMnemonic,
          iv: walletRow.encryptionIv,
          authTag: walletRow.encryptionAuthTag,
          kdfSalt: walletRow.kdfSalt,
          exportedAt: new Date().toISOString(),
        },
      });
    } catch (error: unknown) {
      res.status(403).json({
        error: error instanceof Error ? error.message : 'Backup authorization failed.',
      });
    }
  });

  app.post('/api/wallet/:id/estimate-fee', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { networkSlug, fromAddress, toAddress, amount, tokenContract, decimals } =
        req.body as {
          networkSlug: string;
          fromAddress: string;
          toAddress: string;
          amount: string;
          tokenContract?: string | null;
          decimals?: number;
        };
      const estimate = await estimateNetworkTransferFee(
        networkSlug,
        fromAddress,
        toAddress,
        amount,
        tokenContract,
        decimals
      );
      res.json(estimate);
    } catch (error: unknown) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Fee estimation failed.',
      });
    }
  });

  // ---------------------------------------------------------------------------
  // 6. Recovery Destination Manager & Personal Target Routing
  // ---------------------------------------------------------------------------
  app.get('/api/destinations', requireAuth, async (req: AuthRequest, res) => {
    try {
      await seedVerifiedPersonalDestinations(req.dbUser!.id).catch(() => {});
      const rows = await db
        .select()
        .from(recoveryDestinations)
        .where(eq(recoveryDestinations.userId, req.dbUser!.id))
        .orderBy(desc(recoveryDestinations.isDefault), asc(recoveryDestinations.id));
      res.json(rows);
    } catch (error) {
      res.status(500).json({ error: 'Failed to load recovery destinations.' });
    }
  });

  app.get('/api/destinations/routing-summary', requireAuth, async (req: AuthRequest, res) => {
    try {
      await seedVerifiedPersonalDestinations(req.dbUser!.id).catch(() => {});
      const withBalances = req.query.withBalances === '1' || req.query.withBalances === 'true';

      const [destinations, diagnostics, transfers, targetBalances, heldInAppAssets] = await Promise.all([
        db
          .select()
          .from(recoveryDestinations)
          .where(eq(recoveryDestinations.userId, req.dbUser!.id))
          .orderBy(desc(recoveryDestinations.isDefault), asc(recoveryDestinations.id)),
        getActiveAddressDiagnostics(req.dbUser!.id),
        db
          .select()
          .from(recoveryTransfers)
          .where(eq(recoveryTransfers.userId, req.dbUser!.id))
          .orderBy(desc(recoveryTransfers.createdAt)),
        withBalances ? fetchPersonalDestinationBalances(req.dbUser!.id) : Promise.resolve(null),
        getInAppCustodyInventory(req.dbUser!.id),
      ]);

      res.json({
        destinations,
        diagnostics,
        targetBalances,
        heldInAppAssets,
        transferStats: {
          awaitingApprovalCount: transfers.filter((t) => t.status === 'awaiting_approval').length,
          pendingBroadcastCount: transfers.filter((t) =>
            ['broadcast', 'broadcasted', 'pending'].includes(t.status)
          ).length,
          confirmedSentCount: transfers.filter((t) => t.status === 'confirmed').length,
          failedOrRejectedCount: transfers.filter((t) =>
            ['failed', 'reverted', 'rejected'].includes(t.status)
          ).length,
        },
        recentTransfers: transfers.slice(0, 25),
      });
    } catch (error) {
      console.error('Routing summary error:', error);
      res.status(500).json({ error: 'Failed to load personal routing summary.' });
    }
  });

  app.post('/api/destinations', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { networkSlug, assetSymbol, address, label, isDefault } = req.body as {
        networkSlug: string;
        assetSymbol: string;
        address: string;
        label: string;
        isDefault?: boolean;
      };

      const [net] = await db
        .select()
        .from(networks)
        .where(eq(networks.slug, networkSlug))
        .limit(1);
      if (!net) return res.status(404).json({ error: 'Selected network not found.' });

      const check = validateChainAddress(net.family, net.slug, address);
      if (!check.valid) {
        return res.status(400).json({
          error: `Address validation failed for ${net.name}: ${check.reason}`,
        });
      }

      const normalizedAsset = (assetSymbol || net.symbol).toUpperCase().trim();
      if (isDefault) {
        await db
          .update(recoveryDestinations)
          .set({ isDefault: false })
          .where(
            and(
              eq(recoveryDestinations.userId, req.dbUser!.id),
              eq(recoveryDestinations.networkSlug, networkSlug),
              eq(recoveryDestinations.assetSymbol, normalizedAsset)
            )
          );
      }

      const [created] = await db
        .insert(recoveryDestinations)
        .values({
          userId: req.dbUser!.id,
          networkSlug,
          assetSymbol: normalizedAsset,
          address: check.normalized,
          label: label.trim() || `${net.name} Destination`,
          isDefault: Boolean(isDefault),
          isValidated: true,
          validationDetails: check.format,
        })
        .returning();

      res.status(201).json(created);
    } catch (error: unknown) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Failed to create destination.',
      });
    }
  });

  app.patch('/api/destinations/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const { label, address, isDefault } = req.body as {
        label?: string;
        address?: string;
        isDefault?: boolean;
      };

      const [existing] = await db
        .select()
        .from(recoveryDestinations)
        .where(
          and(
            eq(recoveryDestinations.id, id),
            eq(recoveryDestinations.userId, req.dbUser!.id)
          )
        )
        .limit(1);
      if (!existing) return res.status(404).json({ error: 'Destination not found.' });

      const updates: Record<string, unknown> = { updatedAt: new Date() };
      if (label !== undefined) updates.label = label.trim();

      if (address !== undefined) {
        const [net] = await db
          .select()
          .from(networks)
          .where(eq(networks.slug, existing.networkSlug))
          .limit(1);
        if (net) {
          const check = validateChainAddress(net.family, net.slug, address);
          if (!check.valid) {
            return res.status(400).json({ error: check.reason || 'Invalid address' });
          }
          updates.address = check.normalized;
          updates.validationDetails = check.format;
        }
      }

      if (isDefault) {
        await db
          .update(recoveryDestinations)
          .set({ isDefault: false })
          .where(
            and(
              eq(recoveryDestinations.userId, req.dbUser!.id),
              eq(recoveryDestinations.networkSlug, existing.networkSlug),
              eq(recoveryDestinations.assetSymbol, existing.assetSymbol)
            )
          );
        updates.isDefault = true;
      } else if (isDefault === false) {
        updates.isDefault = false;
      }

      const [updated] = await db
        .update(recoveryDestinations)
        .set(updates)
        .where(eq(recoveryDestinations.id, id))
        .returning();

      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update destination.' });
    }
  });

  app.delete('/api/destinations/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      await db
        .delete(recoveryDestinations)
        .where(
          and(
            eq(recoveryDestinations.id, id),
            eq(recoveryDestinations.userId, req.dbUser!.id)
          )
        );
      res.json({ deleted: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete destination.' });
    }
  });

  // ---------------------------------------------------------------------------
  // 7. Recovered Assets & Explicit Transfer Approval Workflow (Strict Lifecycle)
  // ---------------------------------------------------------------------------
  app.get('/api/transfers', requireAuth, async (req: AuthRequest, res) => {
    try {
      const rows = await db
        .select()
        .from(recoveryTransfers)
        .where(eq(recoveryTransfers.userId, req.dbUser!.id))
        .orderBy(desc(recoveryTransfers.createdAt));
      res.json(rows);
    } catch (error) {
      res.status(500).json({ error: 'Failed to load recovery transfers.' });
    }
  });

  app.post('/api/transfers/auto-prepare-defaults', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userWallets = await db
        .select({ id: wallets.id })
        .from(wallets)
        .where(eq(wallets.userId, req.dbUser!.id))
        .limit(1);
      if (userWallets.length > 0) {
        await syncWalletBalances(userWallets[0].id).catch(() => {});
      }
      const result = await autoPreparePayoutsToPersonalDestinations(req.dbUser!.id);
      res.json(result);
    } catch (error) {
      console.error('Auto-prepare transfers error:', error);
      res.status(500).json({ error: 'Failed to auto-prepare payouts to personal destinations.' });
    }
  });

  app.post('/api/transfers/prepare', requireAuth, async (req: AuthRequest, res) => {
    try {
      const {
        walletAccountId,
        destinationId,
        caseId,
        amount,
        tokenContract,
        assetSymbol,
        decimals,
        idempotencyKey,
      } = req.body as {
        walletAccountId: number;
        destinationId: number;
        caseId?: number;
        amount: string;
        tokenContract?: string | null;
        assetSymbol?: string;
        decimals?: number;
        idempotencyKey?: string;
      };

      const amtNum = Number(amount);
      if (!Number.isFinite(amtNum) || amtNum <= 0) {
        return res.status(400).json({ error: 'Transfer amount must be strictly greater than 0.' });
      }

      if (idempotencyKey) {
        const existingKey = await db
          .select()
          .from(recoveryTransfers)
          .where(eq(recoveryTransfers.idempotencyKey, idempotencyKey))
          .limit(1);
        if (existingKey.length > 0) {
          return res.status(200).json(existingKey[0]);
        }
      }

      const [acc] = await db
        .select()
        .from(walletAccounts)
        .where(eq(walletAccounts.id, walletAccountId))
        .limit(1);
      if (!acc) return res.status(404).json({ error: 'Wallet account not found.' });

      const [wallet] = await db
        .select()
        .from(wallets)
        .where(and(eq(wallets.id, acc.walletId), eq(wallets.userId, req.dbUser!.id)))
        .limit(1);
      if (!wallet) return res.status(403).json({ error: 'Unauthorized wallet account.' });

      const [dest] = await db
        .select()
        .from(recoveryDestinations)
        .where(
          and(
            eq(recoveryDestinations.id, destinationId),
            eq(recoveryDestinations.userId, req.dbUser!.id)
          )
        )
        .limit(1);
      if (!dest) return res.status(404).json({ error: 'Destination address not found.' });

      if (dest.networkSlug !== acc.networkSlug) {
        return res.status(400).json({
          error: 'Network mismatch between source wallet account and destination address.',
        });
      }

      const [net] = await db
        .select()
        .from(networks)
        .where(eq(networks.slug, acc.networkSlug))
        .limit(1);
      if (!net) return res.status(404).json({ error: 'Network not found.' });

      const caps = net.capabilities as NetworkCapabilities | null;
      if (tokenContract && !caps?.canSendTokens) {
        return res.status(400).json({
          error: `Token transfer broadcast is not supported on ${net.name}.`,
        });
      }
      if (!tokenContract && !caps?.canSendNative) {
        return res.status(400).json({
          error: `Direct native transfer broadcast is not enabled on ${net.name} (${net.family}).`,
        });
      }

      // Live balance verification BEFORE preparing transfer
      const liveState = await fetchAddressState(net as NetworkRecord, acc.address);
      const fee = await estimateNetworkTransferFee(
        acc.networkSlug,
        acc.address,
        dest.address,
        amount,
        tokenContract,
        decimals ?? 18
      );

      const liveNativeBal = Number(liveState.balanceFormatted || '0');
      const estFeeNum = Number(fee.estimatedFee || '0');
      if (!tokenContract) {
        if (liveNativeBal < amtNum + estFeeNum) {
          return res.status(400).json({
            error: `Insufficient live ${net.symbol} balance (${liveNativeBal}) to cover amount (${amtNum}) + estimated fee (${estFeeNum}).`,
          });
        }
      } else {
        const tokLive = await queryEvmTokenBalance(
          net as NetworkRecord,
          acc.address,
          tokenContract
        );
        const liveTokBal = Number(tokLive.balance || '0');
        if (!Number.isFinite(liveTokBal) || liveTokBal < amtNum) {
          return res.status(400).json({
            error: `Insufficient live ${tokLive.symbol} balance (${tokLive.balance}) to send ${amtNum}.`,
          });
        }
        if (liveNativeBal < estFeeNum) {
          return res.status(400).json({
            error: `Insufficient ${net.symbol} gas balance (${liveNativeBal}) to pay estimated fee (${estFeeNum}).`,
          });
        }
      }

      const key = idempotencyKey || crypto.randomUUID();
      const [prepared] = await db
        .insert(recoveryTransfers)
        .values({
          userId: req.dbUser!.id,
          caseId: caseId ?? null,
          walletAccountId: acc.id,
          destinationId: dest.id,
          idempotencyKey: key,
          networkSlug: acc.networkSlug,
          assetSymbol: (assetSymbol || fee.symbol).toUpperCase(),
          tokenContract: tokenContract ?? null,
          decimals: decimals ?? 18,
          toAddress: dest.address,
          amount,
          estimatedFee: `${fee.estimatedFee} ${fee.symbol} (${fee.note})`,
          status: 'awaiting_approval',
        })
        .returning();

      res.status(201).json(prepared);
    } catch (error: unknown) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Failed to prepare transfer.',
      });
    }
  });

  app.post('/api/transfers/:id/approve', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const { pin, extraPasscode, explicitUserConfirm } = req.body as {
        pin: string;
        extraPasscode?: string;
        explicitUserConfirm: boolean;
      };

      if (!explicitUserConfirm) {
        return res.status(400).json({
          error: 'Explicit user confirmation is mandatory before any irreversible broadcast.',
        });
      }

      const [transfer] = await db
        .select()
        .from(recoveryTransfers)
        .where(
          and(
            eq(recoveryTransfers.id, id),
            eq(recoveryTransfers.userId, req.dbUser!.id)
          )
        )
        .limit(1);
      if (!transfer) return res.status(404).json({ error: 'Transfer not found.' });
      if (transfer.status !== 'awaiting_approval') {
        return res.status(400).json({
          error: `Transfer is already in '${transfer.status}' state and cannot be re-broadcast.`,
        });
      }

      const [acc] = await db
        .select()
        .from(walletAccounts)
        .where(eq(walletAccounts.id, transfer.walletAccountId!))
        .limit(1);
      const [dest] = await db
        .select()
        .from(recoveryDestinations)
        .where(eq(recoveryDestinations.id, transfer.destinationId))
        .limit(1);

      if (!acc || !dest) {
        return res.status(400).json({ error: 'Source or destination missing.' });
      }

      try {
        const result = await executeSignedRecoveryTransfer({
          walletId: acc.walletId,
          userId: req.dbUser!.id,
          accountIndex: acc.accountIndex ?? 0,
          pin,
          extraPasscode,
          networkSlug: transfer.networkSlug,
          toAddress: dest.address,
          amount: transfer.amount,
          tokenContract: transfer.tokenContract,
          tokenSymbol: transfer.assetSymbol,
          decimals: transfer.decimals ?? 18,
        });

        // CRITICAL: Never set 'recovered_confirmed' here. ConfirmationWatcher verifies on-chain finality!
        const [updated] = await db
          .update(recoveryTransfers)
          .set({
            status: 'broadcast',
            txHash: result.txHash,
            explorerUrl: result.explorerUrl,
            approvedAt: new Date(),
          })
          .where(eq(recoveryTransfers.id, transfer.id))
          .returning();

        intelligenceEngine.broadcast({
          type: 'transfer:updated',
          payload: updated,
          targetUserId: req.dbUser!.id,
        });

        await intelligenceEngine.appendLog({
          networkSlug: transfer.networkSlug,
          level: 'info',
          module: 'TransferExecution',
          message: `Transfer #${transfer.id} signed & broadcast (${result.txHash.slice(0, 14)}...). Awaiting on-chain confirmation.`,
        });

        res.json(updated);
      } catch (execErr: unknown) {
        const msg = execErr instanceof Error ? execErr.message : 'Broadcast failed';
        await db
          .update(recoveryTransfers)
          .set({ status: 'failed', errorMessage: msg })
          .where(eq(recoveryTransfers.id, transfer.id));
        res.status(400).json({ error: msg });
      }
    } catch (error) {
      res.status(500).json({ error: 'Transfer approval failed.' });
    }
  });

  app.post('/api/transfers/:id/reject', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const [updated] = await db
        .update(recoveryTransfers)
        .set({ status: 'rejected' })
        .where(
          and(
            eq(recoveryTransfers.id, id),
            eq(recoveryTransfers.userId, req.dbUser!.id)
          )
        )
        .returning();
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: 'Failed to reject transfer.' });
    }
  });

  // ---------------------------------------------------------------------------
  // 8. 24/7 Engine Control (Start/Stop Search State Machine), Task Queue & Live Logs
  // ---------------------------------------------------------------------------
  app.get('/api/engine/status', requireAuth, async (req, res) => {
    try {
      const limit = Math.min(120, Math.max(10, Number(req.query.limit) || 40));
      const [cfgRows, jobs, logs, cursors] = await Promise.all([
        db.select().from(engineConfig).limit(1),
        db.select().from(scanJobs).orderBy(desc(scanJobs.createdAt)).limit(limit),
        db.select().from(engineLogs).orderBy(desc(engineLogs.createdAt)).limit(limit),
        db.select().from(networkScanCursors).orderBy(desc(networkScanCursors.updatedAt)),
      ]);

      res.json({ config: cfgRows[0] ?? null, jobs, logs, cursors });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch engine status.' });
    }
  });

  app.post('/api/engine/start', requireAuth, async (req: AuthRequest, res) => {
    try {
      const updated = await intelligenceEngine.startSearch(req.dbUser?.uid);
      res.json(updated);
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to start search engine.',
      });
    }
  });

  app.post('/api/engine/stop', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { reason } = (req.body || {}) as { reason?: string };
      const updated = await intelligenceEngine.stopSearch(
        reason || 'Stopped by operator',
        req.dbUser?.uid
      );
      res.json(updated);
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to stop search engine.',
      });
    }
  });

  app.post('/api/engine/control', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { isRunning, scanIntervalSeconds, activeModules, alertsEnabled } = req.body as {
        isRunning?: boolean;
        scanIntervalSeconds?: number;
        activeModules?: {
          liveBlockMonitor: boolean;
          historicalForensics: boolean;
          cryptoNonceAudit: boolean;
          smartContractInspector: boolean;
        };
        alertsEnabled?: boolean;
      };

      const [existing] = await db.select().from(engineConfig).limit(1);
      if (!existing) {
        return res.status(404).json({ error: 'Engine config missing.' });
      }

      if (isRunning === true && !existing.isRunning) {
        await intelligenceEngine.startSearch(req.dbUser?.uid);
      } else if (isRunning === false && existing.isRunning) {
        await intelligenceEngine.stopSearch('Paused via engine control', req.dbUser?.uid);
      }

      const [updated] = await db
        .update(engineConfig)
        .set({
          scanIntervalSeconds:
            scanIntervalSeconds !== undefined
              ? Math.max(10, scanIntervalSeconds)
              : existing.scanIntervalSeconds,
          activeModules: activeModules ?? existing.activeModules,
          alertsEnabled: alertsEnabled ?? existing.alertsEnabled,
          updatedAt: new Date(),
        })
        .where(eq(engineConfig.id, existing.id))
        .returning();

      if (scanIntervalSeconds !== undefined) {
        await intelligenceEngine.rescheduleTimer();
      }

      await intelligenceEngine.appendLog({
        level: 'info',
        module: 'AdminControl',
        message: `Engine updated: ${updated.engineState.toUpperCase()} · Interval ${updated.scanIntervalSeconds}s.`,
      });

      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update engine config.' });
    }
  });

  app.post('/api/engine/trigger-scan', requireAuth, async (_req, res) => {
    try {
      await intelligenceEngine.triggerImmediateCycle();
      res.json({ ok: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to trigger scan cycle.' });
    }
  });

  app.post('/api/engine/jobs', requireAuth, async (req, res) => {
    try {
      const { networkSlug, jobType, targetRef, priority } = req.body as {
        networkSlug: string;
        jobType: string;
        targetRef?: string;
        priority?: number;
      };
      const [created] = await db
        .insert(scanJobs)
        .values({
          networkSlug,
          jobType,
          targetRef: targetRef || null,
          priority: priority ?? 5,
          status: 'queued',
        })
        .returning();
      res.status(201).json(created);
    } catch (error) {
      res.status(500).json({ error: 'Failed to queue job.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Vite Middleware (Dev) or Static Production Dist
  // ---------------------------------------------------------------------------
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  server.listen(PORT, '0.0.0.0', async () => {
    console.log(`VAULTIX Crypto & Web Security Intelligence server listening on port ${PORT}`);
    try {
      await seedInitialNetworksIfEmpty();
      await seedInitialThreatsIfEmpty();
      await seedDefaultPlansIfEmpty();

      watchlistMonitor.setBroadcaster((alert) => {
        if (!alert.userId) return;
        intelligenceEngine.broadcast({
          type: 'watchlist:alert',
          payload: alert,
          targetUserId: alert.userId,
        });
      });
      watchlistMonitor.start();

      // Probe core inspector networks on startup so status stays accurate
      const coreNets = await db
        .select()
        .from(networks)
        .where(inArray(networks.slug, [...CORE_INSPECTOR_SLUGS]));
      for (const n of coreNets) {
        probeNetwork(n as NetworkRecord)
          .then((p) =>
            db
              .update(networks)
              .set({
                status: p.status,
                lastBlockHeight: p.blockHeight ?? n.lastBlockHeight,
                lastLatencyMs: p.latencyMs,
                lastCheckedAt: new Date(),
                lastError: p.error,
              })
              .where(eq(networks.id, n.id))
          )
          .catch(() => {});
      }
    } catch (err) {
      console.error('Inspector startup error:', err);
    }
  });

  const handleShutdown = async (signal: string) => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    watchlistMonitor.stop();
    await intelligenceEngine.shutdownGracefully();
    await pool.end().catch(() => {});
    server.close(() => process.exit(0));
  };

  process.on('SIGTERM', () => void handleShutdown('SIGTERM'));
  process.on('SIGINT', () => void handleShutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
