import crypto from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { WebSocket, WebSocketServer } from 'ws';
import { db, pool } from '../../db/index.ts';
import {
  caseAuditLogs,
  ecdsaSignatures,
  engineConfig,
  engineLogs,
  networks,
  networkScanCursors,
  recoveryCases,
  recoveryTransfers,
  scanJobs,
  wallets,
  walletAccounts,
  walletTransactions,
} from '../../db/schema.ts';
import { getOrCreateUser } from '../../db/users.ts';
import { adminAuth } from '../../lib/firebase-admin.ts';
import {
  checkTransactionConfirmation,
  fetchRecentBlockTransactions,
  fetchTransactionDetails,
  probeNetwork,
  type NetworkRecord,
} from '../blockchain/adapters.ts';
import { analyzeTransactionForensics } from '../blockchain/analyzer.ts';
import { auditEcdsaNonceReuse } from '../blockchain/cryptoMath.ts';
import { syncWalletBalances } from '../wallet/cryptoWallet.ts';
import {
  autoPreparePayoutsToPersonalDestinations,
  seedVerifiedPersonalDestinations,
} from '../wallet/personalRouting.ts';

interface AuthenticatedWsClient {
  ws: WebSocket;
  userId?: number;
  uid?: string;
  sessionKey: string;
}

const ADVISORY_LOCK_KEY = 84729104;

class IntelligenceEngineWorker {
  private wss: WebSocketServer | null = null;
  private authedClients = new Map<WebSocket, AuthenticatedWsClient>();
  private timer: NodeJS.Timeout | null = null;
  private watcherTimer: NodeJS.Timeout | null = null;
  private isTickRunning = false;
  private isWatcherRunning = false;
  private stopRequested = false;
  private shuttingDown = false;
  private roundRobinIndex = 0;
  private watcherTickCount = 0;
  private workerId = `worker-${crypto.randomBytes(4).toString('hex')}`;
  private hasAdvisoryLock = false;

  attachWebSocketServer(wss: WebSocketServer) {
    this.wss = wss;
    this.wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
      // Origin validation to mitigate Cross-Site WebSocket Hijacking
      const origin = req.headers.origin;
      const host = req.headers.host;
      if (origin && host) {
        try {
          const originHost = new URL(origin).host;
          const appUrlHost = process.env.APP_URL ? new URL(process.env.APP_URL).host : null;
          if (originHost !== host && originHost !== appUrlHost) {
            ws.close(4003, 'Origin mismatch');
            return;
          }
        } catch {
          ws.close(4003, 'Invalid origin');
          return;
        }
      }

      // Register immediate public listener by default; client may narrow sessionKey via subscribe
      this.authedClients.set(ws, { ws, sessionKey: 'public' });

      ws.on('message', async (raw) => {
        try {
          const parsed = JSON.parse(raw.toString()) as {
            type?: string;
            token?: string;
            sessionKey?: string;
          };
          if (parsed.type === 'subscribe') {
            const sessionKey =
              typeof parsed.sessionKey === 'string' && parsed.sessionKey.trim().length > 0
                ? parsed.sessionKey.trim().slice(0, 80)
                : 'public';
            this.authedClients.set(ws, { ws, sessionKey });
            ws.send(
              JSON.stringify({
                type: 'inspector:connected',
                sessionKey,
                timestamp: new Date().toISOString(),
              })
            );
          } else if (
            parsed.type === 'auth' &&
            typeof parsed.token === 'string' &&
            parsed.token.length > 20
          ) {
            const decoded = await adminAuth.verifyIdToken(parsed.token);
            const dbUser = await getOrCreateUser(
              decoded.uid,
              decoded.email || `${decoded.uid}@verified.user`
            );
            this.authedClients.set(ws, {
              ws,
              userId: dbUser.id,
              uid: dbUser.uid,
              sessionKey: 'public',
            });
            ws.send(
              JSON.stringify({
                type: 'engine:connected',
                uid: dbUser.uid,
                timestamp: new Date().toISOString(),
              })
            );
          }
        } catch {
          // ignore malformed ws message
        }
      });

      ws.on('close', () => {
        this.authedClients.delete(ws);
      });
    });
  }

  broadcast(event: { type: string; payload: unknown; targetUserId?: number; targetSessionKey?: string }) {
    if (!this.wss) return;
    const raw = JSON.stringify({
      type: event.type,
      payload: event.payload,
      timestamp: new Date().toISOString(),
    });
    for (const [ws, client] of this.authedClients.entries()) {
      if (ws.readyState !== WebSocket.OPEN) continue;
      if (event.targetUserId !== undefined && client.userId !== event.targetUserId) {
        continue;
      }
      if (
        event.targetSessionKey !== undefined &&
        event.targetSessionKey !== 'public' &&
        client.sessionKey !== event.targetSessionKey
      ) {
        continue;
      }
      ws.send(raw);
    }
  }

  async appendLog(entry: {
    networkSlug?: string | null;
    level: 'info' | 'warn' | 'error' | 'finding';
    module: string;
    message: string;
    metadata?: Record<string, unknown>;
  }) {
    try {
      const [inserted] = await db
        .insert(engineLogs)
        .values({
          networkSlug: entry.networkSlug ?? null,
          level: entry.level,
          module: entry.module,
          message: entry.message,
          metadata: entry.metadata ?? null,
        })
        .returning();

      this.broadcast({ type: 'log:entry', payload: inserted });
      return inserted;
    } catch (err) {
      console.error('Failed to persist engine log:', err);
      return null;
    }
  }

  private async tryAcquireEngineLock(): Promise<boolean> {
    try {
      const res = await pool.query<{ acquired: boolean }>(
        'SELECT pg_try_advisory_lock($1) AS acquired',
        [ADVISORY_LOCK_KEY]
      );
      this.hasAdvisoryLock = Boolean(res.rows[0]?.acquired);
      return this.hasAdvisoryLock;
    } catch {
      return false;
    }
  }

  private async releaseEngineLock() {
    if (!this.hasAdvisoryLock) return;
    try {
      await pool.query('SELECT pg_advisory_unlock($1)', [ADVISORY_LOCK_KEY]);
      this.hasAdvisoryLock = false;
    } catch {
      // ignore
    }
  }

  async start() {
    // Prevent duplicate background workers across hot-reloads or secondary instances
    const acquired = await this.tryAcquireEngineLock();
    if (!acquired) {
      console.warn('Another IntelligenceEngineWorker instance holds PostgreSQL advisory lock; standing by.');
      return;
    }

    try {
      // Crash recovery: restore interrupted running jobs back to queued
      await db
        .update(scanJobs)
        .set({ status: 'queued' })
        .where(eq(scanJobs.status, 'running'));

      const [cfg] = await db.select().from(engineConfig).limit(1);
      if (cfg) {
        await db
          .update(engineConfig)
          .set({
            engineState: cfg.isRunning ? 'running' : 'stopped',
            activeWorkerId: this.workerId,
            lastHeartbeatAt: new Date(),
            lastStartedAt: cfg.isRunning ? cfg.lastStartedAt || new Date() : cfg.lastStartedAt,
            updatedAt: new Date(),
          })
          .where(eq(engineConfig.id, cfg.id));
      }

      // Ensure primary owner's verified personal receiving addresses are seeded idempotently
      await seedVerifiedPersonalDestinations().catch((err) => {
        console.warn('Personal destination seed check skipped:', err);
      });

      await this.appendLog({
        level: 'info',
        module: 'EngineSupervisor',
        message: `24/7 Blockchain Intelligence Engine (${this.workerId}) initialized; interrupted jobs restored.`,
      });
    } catch (err) {
      console.error('Engine boot recovery failed:', err);
    }

    // Independent confirmation watcher runs continuously every 25s
    this.scheduleWatcherTick();

    // Schedule initial cycle + main periodic cycle
    setTimeout(() => void this.runCycle(), 2500);
    this.scheduleNextTick();
  }

  async startSearch(startedByUid?: string) {
    this.stopRequested = false;
    const [cfg] = await db.select().from(engineConfig).limit(1);
    if (!cfg) throw new Error('Engine config missing');

    const [updated] = await db
      .update(engineConfig)
      .set({
        isRunning: true,
        engineState: 'running',
        lastStartedAt: new Date(),
        lastError: null,
        stopReason: null,
        activeWorkerId: this.workerId,
        startedByUid: startedByUid ?? cfg.startedByUid,
        lastHeartbeatAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(engineConfig.id, cfg.id))
      .returning();

    this.broadcast({ type: 'engine:state', payload: updated });
    await this.appendLog({
      level: 'info',
      module: 'SearchControl',
      message: 'Blockchain search engine STARTED / RESUMED from saved checkpoints.',
      metadata: { startedByUid },
    });

    this.scheduleNextTick();
    // Kick off immediate scan asynchronously
    void this.runCycle();
    return updated;
  }

  async stopSearch(reason = 'Stopped by operator', stoppedByUid?: string) {
    this.stopRequested = true;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }

    const [cfg] = await db.select().from(engineConfig).limit(1);
    if (!cfg) throw new Error('Engine config missing');

    const nextState = this.isTickRunning ? 'stopping' : 'stopped';
    const [updated] = await db
      .update(engineConfig)
      .set({
        isRunning: false,
        engineState: nextState,
        lastStoppedAt: new Date(),
        stopReason: reason,
        updatedAt: new Date(),
      })
      .where(eq(engineConfig.id, cfg.id))
      .returning();

    this.broadcast({ type: 'engine:state', payload: updated });
    await this.appendLog({
      level: 'warn',
      module: 'SearchControl',
      message: `Blockchain search engine ${nextState.toUpperCase()} (${reason}). Checkpoints & discovered data preserved.`,
      metadata: { stoppedByUid },
    });

    return updated;
  }

  async rescheduleTimer() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    await this.scheduleNextTick();
  }

  async shutdownGracefully() {
    this.shuttingDown = true;
    this.stopRequested = true;
    if (this.timer) clearTimeout(this.timer);
    if (this.watcherTimer) clearTimeout(this.watcherTimer);
    await this.releaseEngineLock();
  }

  private async scheduleNextTick() {
    if (this.shuttingDown) return;
    if (this.timer) clearTimeout(this.timer);
    let intervalMs = 20000;
    try {
      const cfg = await db.select().from(engineConfig).limit(1);
      if (cfg[0]?.scanIntervalSeconds) {
        intervalMs = Math.max(10, cfg[0].scanIntervalSeconds) * 1000;
      }
      if (cfg[0] && !cfg[0].isRunning) {
        return; // Do not arm scan timer while stopped
      }
    } catch {
      // Fallback 20s
    }
    this.timer = setTimeout(async () => {
      await this.runCycle();
      await this.scheduleNextTick();
    }, intervalMs);
  }

  private scheduleWatcherTick() {
    if (this.shuttingDown) return;
    if (this.watcherTimer) clearTimeout(this.watcherTimer);
    this.watcherTimer = setTimeout(async () => {
      await this.runConfirmationWatcher();
      this.scheduleWatcherTick();
    }, 25000);
  }

  async triggerImmediateCycle() {
    return this.runCycle({ forceOnce: true });
  }

  /**
   * Independent ConfirmationWatcher: runs even when search scanning is paused/stopped.
   * Tracks broadcasted/pending recovery transfers and wallet transactions until on-chain finality.
   */
  async runConfirmationWatcher() {
    if (this.isWatcherRunning || this.shuttingDown) return;
    this.isWatcherRunning = true;
    this.watcherTickCount++;
    try {
      // Every 6 watcher ticks (~150s), sync vault balances & auto-prepare personal destination payouts
      if (this.watcherTickCount % 6 === 1) {
        try {
          const allWallets = await db.select({ id: wallets.id, userId: wallets.userId }).from(wallets);
          for (const w of allWallets) {
            await syncWalletBalances(w.id).catch(() => {});
            const prep = await autoPreparePayoutsToPersonalDestinations(w.userId).catch(() => null);
            if (prep && prep.preparedCount > 0) {
              for (const tr of prep.preparedTransfers) {
                this.broadcast({
                  type: 'transfer:updated',
                  payload: tr,
                  targetUserId: w.userId,
                });
              }
              await this.appendLog({
                level: 'finding',
                module: 'AutoRouteQueue',
                message: `Auto-prepared ${prep.preparedCount} transfer draft(s) from Recovery Vault to validated personal destination(s) (awaiting PIN approval).`,
              });
            }
          }
        } catch {
          // Non-fatal periodic sync
        }
      }

      const pendingTransfers = await db
        .select()
        .from(recoveryTransfers)
        .where(inArray(recoveryTransfers.status, ['broadcast', 'broadcasted', 'pending']));

      if (pendingTransfers.length === 0) return;

      const netRows = await db.select().from(networks);
      const netMap = new Map(netRows.map((n) => [n.slug, n]));

      for (const tr of pendingTransfers) {
        if (!tr.txHash) continue;
        const net = netMap.get(tr.networkSlug);
        if (!net) continue;

        try {
          const check = await checkTransactionConfirmation(net as NetworkRecord, tr.txHash);
          if (!check.found || check.status === 'pending') {
            if (tr.status === 'broadcast' || tr.status === 'broadcasted') {
              await db
                .update(recoveryTransfers)
                .set({ status: 'pending', blockConfirmations: check.confirmations })
                .where(eq(recoveryTransfers.id, tr.id));
            }
            continue;
          }

          if (check.status === 'confirmed') {
            const [updatedTr] = await db
              .update(recoveryTransfers)
              .set({
                status: 'confirmed',
                blockConfirmations: check.confirmations,
                receiptStatus: check.receiptStatus,
                confirmedAt: new Date(),
              })
              .where(eq(recoveryTransfers.id, tr.id))
              .returning();

            await db
              .update(walletTransactions)
              .set({ status: 'confirmed', feePaid: check.feePaid ?? undefined })
              .where(
                and(
                  eq(walletTransactions.networkSlug, tr.networkSlug),
                  eq(walletTransactions.txHash, tr.txHash)
                )
              );

            if (tr.caseId) {
              const [cRow] = await db
                .select()
                .from(recoveryCases)
                .where(eq(recoveryCases.id, tr.caseId))
                .limit(1);
              if (cRow) {
                await db
                  .update(recoveryCases)
                  .set({
                    recoveryStatus: 'recovered_confirmed',
                    recoveryTxHash: tr.txHash,
                    recoveredAt: new Date(),
                    updatedAt: new Date(),
                  })
                  .where(eq(recoveryCases.id, tr.caseId));

                await db.insert(caseAuditLogs).values({
                  caseId: tr.caseId,
                  previousStatus: cRow.recoveryStatus,
                  newStatus: 'recovered_confirmed',
                  reason: `On-chain receipt confirmed (${check.confirmations} confirmations) for tx ${tr.txHash}`,
                  evidenceSnapshot: { txHash: tr.txHash, receiptStatus: check.receiptStatus },
                });
              }
            }

            // Sync wallet account balance cleanly after confirmed transfer
            if (tr.walletAccountId) {
              const [acc] = await db
                .select()
                .from(walletAccounts)
                .where(eq(walletAccounts.id, tr.walletAccountId))
                .limit(1);
              if (acc) {
                await syncWalletBalances(acc.walletId).catch(() => {});
              }
            }

            this.broadcast({
              type: 'transfer:updated',
              payload: updatedTr,
              targetUserId: tr.userId,
            });
            await this.appendLog({
              networkSlug: tr.networkSlug,
              level: 'finding',
              module: 'ConfirmationWatcher',
              message: `Transfer #${tr.id} confirmed on-chain (${check.confirmations} confs): ${tr.txHash.slice(0, 14)}...`,
            });
          } else {
            // Reverted or failed on-chain
            const [updatedTr] = await db
              .update(recoveryTransfers)
              .set({
                status: check.status,
                blockConfirmations: check.confirmations,
                receiptStatus: check.receiptStatus,
                errorMessage: `On-chain transaction ${check.status} (receipt=${check.receiptStatus})`,
              })
              .where(eq(recoveryTransfers.id, tr.id))
              .returning();

            await db
              .update(walletTransactions)
              .set({ status: check.status })
              .where(
                and(
                  eq(walletTransactions.networkSlug, tr.networkSlug),
                  eq(walletTransactions.txHash, tr.txHash)
                )
              );

            if (tr.caseId) {
              await db
                .update(recoveryCases)
                .set({ recoveryStatus: 'recovery_failed', updatedAt: new Date() })
                .where(eq(recoveryCases.id, tr.caseId));
            }

            this.broadcast({
              type: 'transfer:updated',
              payload: updatedTr,
              targetUserId: tr.userId,
            });
          }
        } catch {
          // Will retry on next watcher tick
        }
      }
    } finally {
      this.isWatcherRunning = false;
    }
  }

  private async indexAndAuditSignatures(
    networkSlug: string,
    networkName: string,
    blockNumber: string | null,
    sigs: Array<{ r: string; s: string; z?: string; txHash: string; signerAddress?: string }>
  ) {
    const ZERO_HEX32 = '0x0000000000000000000000000000000000000000000000000000000000000000';
    const valid = sigs.filter((s) => {
      if (!s.r || !s.s || !s.txHash) return false;
      try {
        return BigInt(s.r) > 0n && BigInt(s.s) > 0n;
      } catch {
        return false;
      }
    });
    if (valid.length === 0) return;

    // Deduplicate in memory by txHash to guarantee minimal DB payload
    const seen = new Set<string>();
    const rows: Array<{
      networkSlug: string;
      txHash: string;
      signerAddress: string | null;
      rHex: string;
      sHex: string;
      zHex: string | null;
      blockNumber: string | null;
    }> = [];
    for (const sig of valid) {
      const k = `${sig.txHash}:${sig.r}`;
      if (seen.has(k)) continue;
      seen.add(k);
      rows.push({
        networkSlug,
        txHash: sig.txHash,
        signerAddress: sig.signerAddress ?? null,
        rHex: sig.r,
        sHex: sig.s,
        zHex: sig.z ?? null,
        blockNumber,
      });
    }

    try {
      await db.insert(ecdsaSignatures).values(rows).onConflictDoNothing();

      const uniqueRs = Array.from(new Set(rows.map((r) => r.rHex))).filter((r) => r !== ZERO_HEX32);
      if (uniqueRs.length === 0) return;

      const EVM_SLUGS = ['ethereum', 'bsc', 'polygon', 'arbitrum', 'optimism', 'avalanche'];
      const isEvm = EVM_SLUGS.includes(networkSlug);

      // Single aggregate check across all indexed r-coordinates (cross-chain across all EVM chains or per-network otherwise)
      const dupRes = isEvm
        ? await pool.query<{ r_hex: string }>(
            `SELECT r_hex FROM ecdsa_signatures
             WHERE network_slug = ANY($1::text[]) AND r_hex = ANY($2::text[]) AND r_hex != $3
             GROUP BY r_hex
             HAVING COUNT(DISTINCT tx_hash) > 1
             LIMIT 5`,
            [EVM_SLUGS, uniqueRs, ZERO_HEX32]
          )
        : await pool.query<{ r_hex: string }>(
            `SELECT r_hex FROM ecdsa_signatures
             WHERE network_slug = $1 AND r_hex = ANY($2::text[]) AND r_hex != $3
             GROUP BY r_hex
             HAVING COUNT(DISTINCT tx_hash) > 1
             LIMIT 5`,
            [networkSlug, uniqueRs, ZERO_HEX32]
          );

      if (dupRes.rows.length > 0) {
        const collidingRs = dupRes.rows.map((r) => r.r_hex);
        const matchingRows = await db
          .select()
          .from(ecdsaSignatures)
          .where(
            and(
              isEvm ? inArray(ecdsaSignatures.networkSlug, EVM_SLUGS) : eq(ecdsaSignatures.networkSlug, networkSlug),
              inArray(ecdsaSignatures.rHex, collidingRs)
            )
          )
          .limit(20);

        const audit = auditEcdsaNonceReuse(
          matchingRows.map((m) => ({
            txHash: m.txHash,
            r: m.rHex,
            s: m.sHex,
            z: m.zHex ?? undefined,
          }))
        );
        for (const col of audit.collisions.filter((c) => c.verified)) {
          await this.appendLog({
            networkSlug,
            level: 'finding',
            module: 'EcdsaIndexAudit',
            message: `Cross-transaction ECDSA r-reuse verified on ${networkName} for r=${col.rHex.slice(0, 14)}...!`,
            metadata: { rHex: col.rHex, txHash1: col.txHash1, txHash2: col.txHash2 },
          });
        }
      }

      // Also scan current batch directly for biased-RNG small-r ECDSA signatures (>=16 leading zero bits)
      const batchAudit = auditEcdsaNonceReuse(
        valid.map((v) => ({
          txHash: v.txHash,
          r: v.r,
          s: v.s,
          z: v.z,
        }))
      );
      if (batchAudit.smallRAnomalies.length > 0) {
        const first = batchAudit.smallRAnomalies[0];
        await this.appendLog({
          networkSlug,
          level: 'finding',
          module: 'EcdsaEntropyAudit',
          message: `Low-entropy small-r ECDSA signature (${first.leadingZeroBits} leading 0-bits) spotted on ${networkName} tx ${first.txHash.slice(0, 14)}...`,
          metadata: {
            txHash: first.txHash,
            rHex: first.rHex,
            leadingZeroBits: first.leadingZeroBits,
            highSMalleableCount: batchAudit.highSMalleableCount,
          },
        });
      }
    } catch {
      // Non-fatal batched indexing error
    }
  }

  private async scanNetworkBlock(
    targetNet: typeof networks.$inferSelect,
    cfg: typeof engineConfig.$inferSelect | undefined,
    mode: 'live' | 'historical'
  ) {
    try {
      const [cursor] = await db
        .select()
        .from(networkScanCursors)
        .where(eq(networkScanCursors.networkSlug, targetNet.slug))
        .limit(1);

      let targetBlockNum: number | undefined;
      if (mode === 'live') {
        if (
          cursor?.latestScannedBlock &&
          targetNet.lastBlockHeight &&
          /^\d+$/.test(targetNet.lastBlockHeight)
        ) {
          const lastScanned = Number(cursor.latestScannedBlock);
          const tip = Number(targetNet.lastBlockHeight);
          if (tip > lastScanned) {
            targetBlockNum = tip - lastScanned <= 5 ? lastScanned + 1 : tip;
          }
        }
      } else {
        const baseCursor = cursor?.historicalCursorBlock || cursor?.latestScannedBlock || targetNet.lastBlockHeight;
        if (!baseCursor || !/^\d+$/.test(baseCursor)) return;
        const parsed = Number(baseCursor);
        if (parsed <= 1) return;
        targetBlockNum = parsed - 1;
      }

      const txLimit = mode === 'live' ? 30 : 18;
      const batch = await fetchRecentBlockTransactions(
        targetNet as NetworkRecord,
        txLimit,
        targetBlockNum
      );

      // Reorg detection for live sequential advancement
      let reorgDelta = 0;
      if (
        mode === 'live' &&
        cursor?.latestBlockHash &&
        cursor.latestScannedBlock &&
        batch.blockNumber &&
        batch.parentHash &&
        Number(batch.blockNumber) === Number(cursor.latestScannedBlock) + 1 &&
        batch.parentHash.toLowerCase() !== cursor.latestBlockHash.toLowerCase()
      ) {
        reorgDelta = 1;
        await this.appendLog({
          networkSlug: targetNet.slug,
          level: 'warn',
          module: 'ReorgDetector',
          message: `Chain reorganization detected on ${targetNet.name} at block ${batch.blockNumber}; adjusting checkpoint.`,
        });
      }

      if (batch.blockNumber) {
        if (mode === 'live') {
          await db
            .insert(networkScanCursors)
            .values({
              networkSlug: targetNet.slug,
              latestScannedBlock: batch.blockNumber,
              latestBlockHash: batch.blockHash,
              finalizedBlock: batch.finalizedBlock,
              historicalCursorBlock: cursor?.historicalCursorBlock ?? batch.blockNumber,
              reorgCount: reorgDelta,
              lastCheckpointAt: new Date(),
              updatedAt: new Date(),
            })
            .onConflictDoUpdate({
              target: networkScanCursors.networkSlug,
              set: {
                latestScannedBlock: batch.blockNumber,
                latestBlockHash: batch.blockHash,
                finalizedBlock: batch.finalizedBlock,
                reorgCount: sql`${networkScanCursors.reorgCount} + ${reorgDelta}`,
                lastCheckpointAt: new Date(),
                updatedAt: new Date(),
              },
            });
        } else {
          await db
            .insert(networkScanCursors)
            .values({
              networkSlug: targetNet.slug,
              historicalCursorBlock: batch.blockNumber,
              lastCheckpointAt: new Date(),
              updatedAt: new Date(),
            })
            .onConflictDoUpdate({
              target: networkScanCursors.networkSlug,
              set: {
                historicalCursorBlock: batch.blockNumber,
                lastCheckpointAt: new Date(),
                updatedAt: new Date(),
              },
            });
        }
      }

      // Persist extra block-level ECDSA signatures (up to 50/block) when audit module is active
      if (batch.extraSignatures?.length && cfg?.activeModules?.cryptoNonceAudit !== false) {
        await this.indexAndAuditSignatures(
          targetNet.slug,
          targetNet.name,
          batch.blockNumber,
          batch.extraSignatures
        );
      }

      let analyzedNow = 0;
      const uniqueAddresses = new Set<string>();

      for (const tx of batch.transactions) {
        analyzedNow++;
        if (tx.sourceAddress) uniqueAddresses.add(tx.sourceAddress);
        if (tx.destinationAddress) uniqueAddresses.add(tx.destinationAddress);

        if (tx.signatures?.length && cfg?.activeModules?.cryptoNonceAudit !== false) {
          await this.indexAndAuditSignatures(
            targetNet.slug,
            targetNet.name,
            tx.blockNumber,
            tx.signatures
          );
        }

        const analysis = analyzeTransactionForensics(
          tx,
          targetNet as NetworkRecord,
          { forceRecord: false }
        );

        if (analysis.shouldRecordCase) {
          const inserted = await db
            .insert(recoveryCases)
            .values({
              txHash: tx.txHash,
              networkSlug: targetNet.slug,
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
              explorerUrl: tx.explorerUrl,
            })
            .onConflictDoNothing({
              target: [recoveryCases.networkSlug, recoveryCases.txHash],
            })
            .returning();

          const createdCase = inserted[0];
          if (createdCase) {
            this.broadcast({ type: 'case:discovered', payload: createdCase });
            await this.appendLog({
              networkSlug: targetNet.slug,
              level: 'finding',
              module: mode === 'live' ? 'ForensicDetector' : 'HistoricalBackfill',
              message: `Multi-indicator anomaly detected on ${targetNet.name}: ${tx.txHash.slice(0, 14)}... (${analysis.recoveryStatus})`,
              metadata: {
                caseId: createdCase.id,
                txHash: tx.txHash,
                heuristicStuckScore: analysis.heuristicStuckScore,
                assessmentLabel: analysis.recoveryAssessmentLabel,
              },
            });
          }
        }
      }

      if (analyzedNow > 0) {
        await db
          .update(networks)
          .set({
            txAnalyzedCount: sql`${networks.txAnalyzedCount} + ${analyzedNow}`,
            addressesStudiedCount: sql`${networks.addressesStudiedCount} + ${uniqueAddresses.size}`,
          })
          .where(eq(networks.id, targetNet.id));

        await this.appendLog({
          networkSlug: targetNet.slug,
          level: 'info',
          module: mode === 'live' ? 'LiveBlockScanner' : 'HistoricalBackfill',
          message: `Focused scan (${mode}): audited ${analyzedNow}${batch.blockTxTotal ? ` / ${batch.blockTxTotal}` : ''} txs (${uniqueAddresses.size} addresses) at ${targetNet.name} #${batch.blockNumber || targetNet.lastBlockHeight || 'latest'}.`,
        });
      }
    } catch (scanErr) {
      await this.appendLog({
        networkSlug: targetNet.slug,
        level: 'warn',
        module: mode === 'live' ? 'LiveBlockScanner' : 'HistoricalBackfill',
        message: `Isolated scan error on ${targetNet.name}: ${scanErr instanceof Error ? scanErr.message : 'Unknown error'}`,
      });
    }
  }

  private async runCycle(options: { forceOnce?: boolean } = {}) {
    if (this.isTickRunning || this.shuttingDown) return;
    this.isTickRunning = true;

    try {
      const [cfg] = await db.select().from(engineConfig).limit(1);
      if (cfg && !cfg.isRunning && !options.forceOnce) {
        if (cfg.engineState !== 'stopped') {
          const [stoppedCfg] = await db
            .update(engineConfig)
            .set({ engineState: 'stopped', updatedAt: new Date() })
            .where(eq(engineConfig.id, cfg.id))
            .returning();
          this.broadcast({ type: 'engine:state', payload: stoppedCfg });
        }
        return;
      }

      if (cfg && cfg.isRunning) {
        const [heartbeatUpdated] = await db
          .update(engineConfig)
          .set({
            engineState: 'running',
            lastHeartbeatAt: new Date(),
            activeWorkerId: this.workerId,
          })
          .where(eq(engineConfig.id, cfg.id))
          .returning();
        if (heartbeatUpdated) {
          this.broadcast({ type: 'engine:state', payload: heartbeatUpdated });
        }
      }

      // 1. Process highest-priority queued job atomically (SKIP LOCKED)
      await this.processNextQueuedJob();
      if (this.stopRequested && !options.forceOnce) return;

      // 2. Independently probe enabled networks
      const allNets = await db
        .select()
        .from(networks)
        .where(eq(networks.isEnabled, true))
        .orderBy(asc(networks.id));

      if (allNets.length === 0) return;

      await Promise.allSettled(
        allNets.map(async (net) => {
          const probe = await probeNetwork(net as NetworkRecord);
          await db
            .update(networks)
            .set({
              status: probe.status,
              lastBlockHeight: probe.blockHeight ?? net.lastBlockHeight,
              lastLatencyMs: probe.latencyMs,
              lastCheckedAt: new Date(),
              lastError: probe.error,
            })
            .where(eq(networks.id, net.id));
        })
      );

      const refreshedNets = await db.select().from(networks).orderBy(asc(networks.id));
      this.broadcast({ type: 'networks:updated', payload: refreshedNets });

      if (this.stopRequested && !options.forceOnce) return;

      // 3. Focused Multi-Chain Scanning: Scan up to 5 connected networks in parallel per cycle!
      const connectedNets = refreshedNets.filter(
        (n) => n.isEnabled && (n.status === 'connected' || n.status === 'degraded')
      );

      if (connectedNets.length > 0 && cfg?.activeModules?.liveBlockMonitor !== false) {
        const batchCount = Math.min(5, connectedNets.length);
        const batchTargets: Array<typeof networks.$inferSelect> = [];
        for (let i = 0; i < batchCount; i++) {
          batchTargets.push(connectedNets[(this.roundRobinIndex + i) % connectedNets.length]);
        }
        this.roundRobinIndex = (this.roundRobinIndex + batchCount) % connectedNets.length;

        await Promise.allSettled(
          batchTargets.map((targetNet) => this.scanNetworkBlock(targetNet, cfg, 'live'))
        );
      }

      // 4. Automatic Historical Block Forensics Backfill (steps backward 1 block per cycle)
      if (
        !this.stopRequested &&
        connectedNets.length > 0 &&
        cfg?.activeModules?.historicalForensics !== false
      ) {
        const histNet = connectedNets[this.roundRobinIndex % connectedNets.length];
        await this.scanNetworkBlock(histNet, cfg, 'historical');
      }
    } catch (err) {
      console.error('IntelligenceEngineWorker cycle error:', err);
      const [cfg] = await db.select().from(engineConfig).limit(1);
      if (cfg) {
        await db
          .update(engineConfig)
          .set({
            engineState: 'error',
            lastError: err instanceof Error ? err.message : 'Cycle error',
            updatedAt: new Date(),
          })
          .where(eq(engineConfig.id, cfg.id));
      }
    } finally {
      this.isTickRunning = false;
      if (this.stopRequested) {
        const [cfg] = await db.select().from(engineConfig).limit(1);
        if (cfg && !cfg.isRunning && cfg.engineState === 'stopping') {
          const [stopped] = await db
            .update(engineConfig)
            .set({ engineState: 'stopped', updatedAt: new Date() })
            .where(eq(engineConfig.id, cfg.id))
            .returning();
          this.broadcast({ type: 'engine:state', payload: stopped });
        }
      }
    }
  }

  /**
   * Atomic job claiming using PostgreSQL SELECT ... FOR UPDATE SKIP LOCKED + dead-letter queue handling.
   */
  private async processNextQueuedJob() {
    const claimedRes = await pool.query<{
      id: number;
      network_slug: string;
      job_type: string;
      target_ref: string | null;
      attempts: number;
      max_attempts: number;
    }>(
      `UPDATE scan_jobs
       SET status = 'running', started_at = NOW(), attempts = attempts + 1
       WHERE id = (
         SELECT id FROM scan_jobs
         WHERE status = 'queued'
           AND (next_retry_at IS NULL OR next_retry_at <= NOW())
         ORDER BY priority DESC, id ASC
         FOR UPDATE SKIP LOCKED
         LIMIT 1
       )
       RETURNING id, network_slug, job_type, target_ref, attempts, max_attempts`
    );

    const job = claimedRes.rows[0];
    if (!job) return;

    this.broadcast({ type: 'job:updated', payload: { id: job.id, status: 'running' } });

    try {
      const [net] = await db
        .select()
        .from(networks)
        .where(eq(networks.slug, job.network_slug))
        .limit(1);

      if (!net) throw new Error(`Network ${job.network_slug} not registered`);

      if (job.job_type === 'tx_forensic_audit' && job.target_ref) {
        const tx = await fetchTransactionDetails(net as NetworkRecord, job.target_ref);
        if (!tx.found) {
          throw new Error(`Transaction ${job.target_ref} not found on ${net.name}`);
        }
        const analysis = analyzeTransactionForensics(tx, net as NetworkRecord, {
          forceRecord: true,
        });

        await db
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
            explorerUrl: tx.explorerUrl,
          })
          .onConflictDoNothing({
            target: [recoveryCases.networkSlug, recoveryCases.txHash],
          });

        await db
          .update(scanJobs)
          .set({
            status: 'completed',
            completedAt: new Date(),
            resultSummary: {
              txHash: tx.txHash,
              recoveryStatus: analysis.recoveryStatus,
              heuristicStuckScore: analysis.heuristicStuckScore,
            },
          })
          .where(eq(scanJobs.id, job.id));
      } else if (job.job_type === 'historical_backfill') {
        const targetBlk = job.target_ref && /^\d+$/.test(job.target_ref)
          ? Number(job.target_ref)
          : net.lastBlockHeight && /^\d+$/.test(net.lastBlockHeight)
          ? Math.max(1, Number(net.lastBlockHeight) - 25)
          : undefined;

        const batch = await fetchRecentBlockTransactions(net as NetworkRecord, 6, targetBlk);
        for (const tx of batch.transactions) {
          const analysis = analyzeTransactionForensics(tx, net as NetworkRecord, {
            forceRecord: false,
          });
          if (analysis.shouldRecordCase) {
            await db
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
                explorerUrl: tx.explorerUrl,
              })
              .onConflictDoNothing({
                target: [recoveryCases.networkSlug, recoveryCases.txHash],
              });
          }
        }

        if (batch.blockNumber) {
          await db
            .insert(networkScanCursors)
            .values({
              networkSlug: net.slug,
              historicalCursorBlock: batch.blockNumber,
              lastCheckpointAt: new Date(),
              updatedAt: new Date(),
            })
            .onConflictDoUpdate({
              target: networkScanCursors.networkSlug,
              set: {
                historicalCursorBlock: batch.blockNumber,
                lastCheckpointAt: new Date(),
                updatedAt: new Date(),
              },
            });
        }

        await db
          .update(scanJobs)
          .set({
            status: 'completed',
            completedAt: new Date(),
            resultSummary: {
              blockNumber: batch.blockNumber,
              txCount: batch.transactions.length,
            },
          })
          .where(eq(scanJobs.id, job.id));
      } else {
        const probe = await probeNetwork(net as NetworkRecord);
        await db
          .update(scanJobs)
          .set({
            status: 'completed',
            completedAt: new Date(),
            resultSummary: {
              status: probe.status,
              blockHeight: probe.blockHeight,
              latencyMs: probe.latencyMs,
            },
          })
          .where(eq(scanJobs.id, job.id));
      }

      this.broadcast({ type: 'job:updated', payload: { id: job.id, status: 'completed' } });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Job execution failed';
      const exhausted = job.attempts >= (job.max_attempts || 3);
      await db
        .update(scanJobs)
        .set({
          status: exhausted ? 'dead_letter' : 'queued',
          nextRetryAt: exhausted ? null : new Date(Date.now() + 30_000 * job.attempts),
          deadLetterReason: exhausted ? msg : null,
          completedAt: exhausted ? new Date() : null,
          errorMessage: msg,
        })
        .where(eq(scanJobs.id, job.id));

      this.broadcast({
        type: 'job:updated',
        payload: { id: job.id, status: exhausted ? 'dead_letter' : 'queued', errorMessage: msg },
      });
    }
  }
}

export const intelligenceEngine = new IntelligenceEngineWorker();
