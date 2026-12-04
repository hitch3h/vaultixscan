import crypto from 'node:crypto';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { ethers } from 'ethers';
import { db } from '../../db/index.ts';
import {
  addressAlerts,
  flaggedThreats,
  networks,
  watchedAddresses,
  type WatchedChainSnapshot,
} from '../../db/schema.ts';
import {
  createEvmProvider,
  fetchAddressState,
  withNetworkFailover,
  type NetworkRecord,
} from '../blockchain/adapters.ts';
import {
  getProMonitorIntervalSeconds,
  isUserProMonitoringAllowed,
} from '../billing/subscriptionService.ts';
import { CORE_INSPECTOR_SLUGS, detectAddressFamily } from './addressInspector.ts';

async function captureLiveSnapshots(
  address: string,
  chainFamily: string,
  networkSlugs: string[]
): Promise<{
  snapshots: Record<string, WatchedChainSnapshot>;
  sources: Record<string, string>;
}> {
  const netRows = await db
    .select()
    .from(networks)
    .where(inArray(networks.slug, networkSlugs));

  const snapshots: Record<string, WatchedChainSnapshot> = {};
  const sources: Record<string, string> = {};

  await Promise.all(
    netRows.map(async (net) => {
      try {
        if (net.family === 'evm' && chainFamily === 'evm') {
          const augNet: NetworkRecord = {
            ...(net as NetworkRecord),
            fallbackRpcUrl:
              net.slug === 'bsc' ? 'https://bsc-dataseed.binance.org' : net.fallbackRpcUrl,
          };
          const live = await withNetworkFailover(augNet, async (endpoint) => {
            const p = createEvmProvider(endpoint, net.chainId);
            const [bal, nonce, code] = await Promise.all([
              p.getBalance(address),
              p.getTransactionCount(address),
              p.getCode(address),
            ]);
            return { bal, nonce, code };
          });

          const codeLower = (live.code || '0x').toLowerCase();
          const isEip7702 = codeLower.length === 48 && codeLower.startsWith('0xef0100');
          const delegateAddress = isEip7702 ? ethers.getAddress('0x' + codeLower.slice(8, 48)) : null;
          const codeHash = crypto.createHash('sha256').update(codeLower).digest('hex').slice(0, 16);

          snapshots[net.slug] = {
            balance: ethers.formatEther(live.bal),
            nonce: live.nonce,
            codeHash,
            isContract: codeLower !== '0x' && !isEip7702,
            isEip7702,
            delegateAddress,
            checkedAt: new Date().toISOString(),
          };
          sources[net.slug] = `${net.name} JSON-RPC (eth_getBalance · getTransactionCount · getCode)`;
        } else {
          const state = await fetchAddressState(net as NetworkRecord, address);
          snapshots[net.slug] = {
            balance: state.balanceFormatted,
            nonce: state.txCount,
            codeHash: state.isContract ? 'contract' : 'eoa',
            isContract: state.isContract,
            isEip7702: false,
            delegateAddress: null,
            checkedAt: new Date().toISOString(),
          };
          sources[net.slug] = `${net.name} Live Node / Explorer RPC`;
        }
      } catch {
        // preserve missing chain snapshot without throwing
      }
    })
  );

  return { snapshots, sources };
}

class WatchlistMonitorService {
  private timer: NodeJS.Timeout | null = null;
  private isRunning = false;
  private onAlertBroadcast: ((alert: typeof addressAlerts.$inferSelect) => void) | null = null;

  setBroadcaster(fn: (alert: typeof addressAlerts.$inferSelect) => void) {
    this.onAlertBroadcast = fn;
  }

  start() {
    if (this.timer) return;
    const scheduleNext = async () => {
      const intervalSec = await getProMonitorIntervalSeconds();
      this.timer = setTimeout(async () => {
        await this.checkAllWatchedAddresses();
        this.timer = null;
        void scheduleNext();
      }, intervalSec * 1000);
    };
    setTimeout(() => {
      void this.checkAllWatchedAddresses();
      void scheduleNext();
    }, 6000);
  }

  stop() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  async addWatchedAddress(params: {
    userId: number;
    sessionKey?: string;
    address: string;
    label: string;
    networkSlugs?: string[];
  }) {
    const detected = detectAddressFamily(params.address);
    if (!detected.valid || !detected.family || !detected.normalized) {
      throw new Error(detected.reason || 'Invalid blockchain address.');
    }

    const defaultSlugs =
      detected.family === 'evm'
        ? ['ethereum', 'bsc', 'polygon', 'arbitrum', 'optimism', 'avalanche']
        : [detected.family];

    const targetSlugs =
      params.networkSlugs && params.networkSlugs.length > 0
        ? params.networkSlugs.filter((s) => (CORE_INSPECTOR_SLUGS as readonly string[]).includes(s))
        : defaultSlugs;

    const existing = await db
      .select()
      .from(watchedAddresses)
      .where(eq(watchedAddresses.userId, params.userId));

    const match = existing.find(
      (r) => r.address.toLowerCase() === detected.normalized!.toLowerCase()
    );

    const { snapshots: initialSnapshot } = await captureLiveSnapshots(
      detected.normalized,
      detected.family,
      targetSlugs
    );

    const [threatMatch] = await db
      .select()
      .from(flaggedThreats)
      .where(eq(flaggedThreats.identifier, detected.normalized.toLowerCase()))
      .limit(1);

    const hasEip7702 = Object.values(initialSnapshot).some((s) => s.isEip7702);
    const initialRisk =
      threatMatch || hasEip7702 ? 'high_risk' : match?.riskStatus || 'clean';

    if (match) {
      const [updated] = await db
        .update(watchedAddresses)
        .set({
          label: (params.label || match.label).trim(),
          networkSlugs: targetSlugs,
          lastSnapshot: initialSnapshot,
          riskStatus: initialRisk,
          isActive: true,
          pausedAt: null,
          lastCheckedAt: new Date(),
        })
        .where(eq(watchedAddresses.id, match.id))
        .returning();
      return updated;
    }

    const [created] = await db
      .insert(watchedAddresses)
      .values({
        userId: params.userId,
        sessionKey: params.sessionKey || `user_${params.userId}`,
        address: detected.normalized,
        chainFamily: detected.family,
        networkSlugs: targetSlugs,
        label: (params.label || detected.normalized.slice(0, 10)).trim(),
        lastSnapshot: initialSnapshot,
        riskStatus: initialRisk,
        isActive: true,
        pausedAt: null,
        lastCheckedAt: new Date(),
      })
      .returning();

    return created;
  }

  async toggleWatchedAddressActive(userId: number, id: number, isActive: boolean) {
    const [updated] = await db
      .update(watchedAddresses)
      .set({
        isActive,
        pausedAt: isActive ? null : new Date(),
      })
      .where(and(eq(watchedAddresses.id, id), eq(watchedAddresses.userId, userId)))
      .returning();
    if (!updated) throw new Error('Watched address not found.');
    return updated;
  }

  async checkWatchedAddressById(id: number, ownerUserId: number) {
    const [row] = await db
      .select()
      .from(watchedAddresses)
      .where(and(eq(watchedAddresses.id, id), eq(watchedAddresses.userId, ownerUserId)))
      .limit(1);

    if (!row) throw new Error('Watched address not found.');
    return this.evaluateWatchedRow(row);
  }

  private async evaluateWatchedRow(row: typeof watchedAddresses.$inferSelect) {
    const prev = row.lastSnapshot || {};
    const { snapshots: fresh, sources } = await captureLiveSnapshots(
      row.address,
      row.chainFamily,
      row.networkSlugs
    );
    const createdAlerts: Array<typeof addressAlerts.$inferSelect> = [];

    let nextRiskStatus = row.riskStatus;

    // Check if address newly matches threat intelligence registry
    const [threatMatch] = await db
      .select()
      .from(flaggedThreats)
      .where(eq(flaggedThreats.identifier, row.address.toLowerCase()))
      .limit(1);

    if (threatMatch && row.riskStatus !== 'high_risk') {
      nextRiskStatus = 'high_risk';
      const [alert] = await db
        .insert(addressAlerts)
        .values({
          watchedAddressId: row.id,
          userId: row.userId,
          sessionKey: row.sessionKey,
          address: row.address,
          networkSlug: row.networkSlugs[0] || row.chainFamily,
          alertType: 'risk_status_changed',
          severity: 'high',
          titleKey: 'ALERT_NEW_RISK_INDICATOR',
          details: {
            previousRisk: row.riskStatus,
            newRisk: 'high_risk',
            threatLabel: threatMatch.label,
            threatType: threatMatch.threatType,
          },
          dataSource: 'VAULTIX Threat Intelligence Registry',
          status: 'new',
          isRead: false,
        })
        .returning();
      createdAlerts.push(alert);
    }

    for (const [slug, snap] of Object.entries(fresh)) {
      const old = prev[slug];
      if (!old) continue;

      const dataSource = sources[slug] || `${slug.toUpperCase()} RPC Poller`;
      const oldBal = Number(old.balance || '0');
      const newBal = Number(snap.balance || '0');

      // 1. EIP-7702 delegation attached or changed (CRITICAL alert)
      if (snap.isEip7702 && (!old.isEip7702 || old.delegateAddress !== snap.delegateAddress)) {
        nextRiskStatus = 'high_risk';
        const [alert] = await db
          .insert(addressAlerts)
          .values({
            watchedAddressId: row.id,
            userId: row.userId,
            sessionKey: row.sessionKey,
            address: row.address,
            networkSlug: slug,
            alertType: 'eip7702_delegation_changed',
            severity: 'high',
            titleKey: 'ALERT_EIP7702_CHANGED',
            details: {
              oldDelegate: old.delegateAddress,
              newDelegate: snap.delegateAddress,
            },
            dataSource,
            status: 'new',
            isRead: false,
          })
          .returning();
        createdAlerts.push(alert);
      } else if (!snap.isEip7702 && old.codeHash !== snap.codeHash) {
        nextRiskStatus = 'caution';
        const [alert] = await db
          .insert(addressAlerts)
          .values({
            watchedAddressId: row.id,
            userId: row.userId,
            sessionKey: row.sessionKey,
            address: row.address,
            networkSlug: slug,
            alertType: 'contract_code_changed',
            severity: 'high',
            titleKey: 'ALERT_CODE_CHANGED',
            details: { oldCodeHash: old.codeHash, newCodeHash: snap.codeHash },
            dataSource,
            status: 'new',
            isRead: false,
          })
          .returning();
        createdAlerts.push(alert);
      }

      // 2. Outgoing transaction nonce increased
      if (snap.nonce !== null && old.nonce !== null && snap.nonce > old.nonce) {
        const droppedSignificantly =
          Number.isFinite(oldBal) && Number.isFinite(newBal) && newBal < oldBal * 0.5 && oldBal > 0;
        if (droppedSignificantly && nextRiskStatus === 'clean') nextRiskStatus = 'caution';
        const [alert] = await db
          .insert(addressAlerts)
          .values({
            watchedAddressId: row.id,
            userId: row.userId,
            sessionKey: row.sessionKey,
            address: row.address,
            networkSlug: slug,
            alertType: droppedSignificantly ? 'balance_drop' : 'nonce_increment',
            severity: droppedSignificantly ? 'high' : 'medium',
            titleKey: droppedSignificantly ? 'ALERT_BALANCE_DROP_TX' : 'ALERT_NONCE_INCREMENT',
            details: {
              oldNonce: old.nonce,
              newNonce: snap.nonce,
              oldBalance: old.balance,
              newBalance: snap.balance,
            },
            dataSource,
            status: 'new',
            isRead: false,
          })
          .returning();
        createdAlerts.push(alert);
      } else if (Number.isFinite(oldBal) && Number.isFinite(newBal) && Math.abs(newBal - oldBal) > 1e-8) {
        const isDrop = newBal < oldBal;
        const [alert] = await db
          .insert(addressAlerts)
          .values({
            watchedAddressId: row.id,
            userId: row.userId,
            sessionKey: row.sessionKey,
            address: row.address,
            networkSlug: slug,
            alertType: isDrop ? 'balance_drop' : 'balance_increase',
            severity: isDrop ? 'medium' : 'info',
            titleKey: isDrop ? 'ALERT_BALANCE_DROP' : 'ALERT_BALANCE_INCREASE',
            details: {
              oldBalance: old.balance,
              newBalance: snap.balance,
            },
            dataSource,
            status: 'new',
            isRead: false,
          })
          .returning();
        createdAlerts.push(alert);
      }
    }

    const mergedSnapshot = { ...prev, ...fresh };
    const [updated] = await db
      .update(watchedAddresses)
      .set({
        lastSnapshot: mergedSnapshot,
        riskStatus: nextRiskStatus,
        lastCheckedAt: new Date(),
      })
      .where(eq(watchedAddresses.id, row.id))
      .returning();

    for (const a of createdAlerts) {
      this.onAlertBroadcast?.(a);
    }

    return { watched: updated, newAlerts: createdAlerts };
  }

  async checkAllWatchedAddresses() {
    if (this.isRunning) return;
    this.isRunning = true;
    try {
      const activeRows = await db
        .select()
        .from(watchedAddresses)
        .where(eq(watchedAddresses.isActive, true))
        .orderBy(desc(watchedAddresses.id))
        .limit(100);

      // Verify PRO entitlement per user once per cycle before running live RPC checks
      const entitlementCache = new Map<number, boolean>();

      for (const row of activeRows) {
        if (!row.userId) continue;
        let allowed = entitlementCache.get(row.userId);
        if (allowed === undefined) {
          allowed = await isUserProMonitoringAllowed(row.userId).catch(() => false);
          entitlementCache.set(row.userId, allowed);
        }
        if (!allowed) continue;

        await this.evaluateWatchedRow(row).catch(() => {});
      }
    } catch (err) {
      console.error('WatchlistMonitor cycle error:', err);
    } finally {
      this.isRunning = false;
    }
  }
}

export const watchlistMonitor = new WatchlistMonitorService();

