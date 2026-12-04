import crypto from 'node:crypto';
import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import {
  networks,
  recoveryDestinations,
  recoveryTransfers,
  users,
  walletAccounts,
  wallets,
  type NetworkCapabilities,
  type WalletTokenBalance,
} from '../../db/schema.ts';
import {
  fetchAddressState,
  validateChainAddress,
  type NetworkRecord,
} from '../blockchain/adapters.ts';
import { estimateNetworkTransferFee } from './cryptoWallet.ts';

export interface ValidPersonalDestinationSeed {
  networkSlug: string;
  assetSymbol: string;
  rawAddress: string;
  label: string;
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

// 8 cryptographically valid personal destination addresses supplied by the owner
export const VERIFIED_PERSONAL_DESTINATIONS: ValidPersonalDestinationSeed[] = [
  {
    networkSlug: 'bitcoin',
    assetSymbol: 'BTC',
    rawAddress: '17Xb4ezcrHtLXhgCovKYdsrBqm76NeDgq',
    label: 'Personal Target · BTC',
  },
  {
    networkSlug: 'ethereum',
    assetSymbol: 'ETH',
    rawAddress: '0xf2e13364818c8989d4ed086eee788048eac2f793',
    label: 'Personal Target · ETH',
  },
  {
    networkSlug: 'bsc',
    assetSymbol: 'USDT',
    rawAddress: '0xf2e13364818c8989d4ed086eee788048eac2f793',
    label: 'Personal Target · USDT BEP-20',
  },
  {
    networkSlug: 'bsc',
    assetSymbol: 'USDC',
    rawAddress: '0xf2e13364818c8989d4ed086eee788048eac2f793',
    label: 'Personal Target · USDC BEP-20',
  },
  {
    networkSlug: 'solana',
    assetSymbol: 'SOL',
    rawAddress: 'HihJDxzTdoyw9XRixLSJ3vdkkHdYZAqXPPWtWK7RTh3j',
    label: 'Personal Target · SOL',
  },
  {
    networkSlug: 'tron',
    assetSymbol: 'TRX',
    rawAddress: 'TVV8vKaxyzLWin6ZN6yzFUugAUQn4g2bhA',
    label: 'Personal Target · TRON',
  },
  {
    networkSlug: 'polygon',
    assetSymbol: 'POL',
    rawAddress: '0xAF95bdCDC156280CA0B45c4b0AB86C723AcAF04b',
    label: 'Personal Target · Polygon',
  },
  {
    networkSlug: 'arbitrum',
    assetSymbol: 'ETH',
    rawAddress: '0xf2e13364818c8989d4ed086eee788048eac2f793',
    label: 'Personal Target · Arbitrum One',
  },
];

// Addresses flagged by cryptographic checksum / chain-type validator and NEVER saved into DB
export const REJECTED_PERSONAL_ADDRESS_DIAGNOSTICS: InvalidPersonalAddressDiagnostic[] = [
  {
    id: 'invalid-bsc-bnb',
    networkSlug: 'bsc',
    networkName: 'BNB Smart Chain',
    assetSymbol: 'BNB',
    submittedAddress: '0xf2e13364818c8989d4ed086eee788048eac2f79',
    issueCode: 'truncated_hex',
    reasonAr:
      'عنوان BNB المدخل ناقص حرف واحد (39 خانة ست عشرية بعد 0x بدلاً من 40 خانة — يبدو أن آخر حرف «3» سقط مقارنةً بعنوان BEP-20 الخاص بك). تم رفض حفظه لحماية أموالك.',
    reasonEn:
      'Submitted BNB address is truncated (39 hex chars after 0x instead of 40 — missing final hex character). Rejected for safety.',
    expectedFormat: '0x + 40 hex chars (42 chars total)',
  },
  {
    id: 'invalid-avax-xchain',
    networkSlug: 'avalanche',
    networkName: 'Avalanche C-Chain',
    assetSymbol: 'AVAX',
    submittedAddress: 'X-avax18yg3cd5z9p9h466s06qlew4mg4k4x6jqppvtx9',
    issueCode: 'wrong_chain_format',
    reasonAr:
      'عنوان AVAX المدخل بصيغة X-Chain (X-avax1...) بينما الشبكة في المحفظة والتحويلات هي Avalanche C-Chain (يبدأ بـ 0x...). يرجى تزويدنا بعنوان C-Chain لتفعيله.',
    reasonEn:
      'Submitted AVAX address uses X-Chain Bech32 format (X-avax1...) which cannot receive EVM Avalanche C-Chain (0x...) transactions.',
    expectedFormat: '0x + 40 hex chars (Avalanche C-Chain EVM)',
  },
];

/**
 * Idempotently seeds the verified personal receiving addresses for the primary workspace owner
 * without ever saving invalid/truncated addresses or overwriting user-edited targets.
 */
export async function seedVerifiedPersonalDestinations(targetUserId?: number) {
  let uid = targetUserId;
  if (!uid) {
    const primaryRows = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, 'hitch3h@gmail.com'))
      .limit(1);
    if (primaryRows.length > 0) {
      uid = primaryRows[0].id;
    } else {
      const firstUser = await db.select({ id: users.id }).from(users).orderBy(asc(users.id)).limit(1);
      uid = firstUser[0]?.id;
    }
  }
  if (!uid) return { seeded: 0, skipped: 0 };

  const allNets = await db.select().from(networks);
  const netMap = new Map(allNets.map((n) => [n.slug, n]));
  const existing = await db
    .select()
    .from(recoveryDestinations)
    .where(eq(recoveryDestinations.userId, uid));

  let seeded = 0;
  let skipped = 0;

  for (const item of VERIFIED_PERSONAL_DESTINATIONS) {
    const net = netMap.get(item.networkSlug);
    if (!net) {
      skipped++;
      continue;
    }
    const check = validateChainAddress(net.family, net.slug, item.rawAddress);
    if (!check.valid) {
      skipped++;
      continue;
    }

    const alreadyForAsset = existing.find(
      (d) =>
        d.networkSlug === item.networkSlug &&
        d.assetSymbol.toUpperCase() === item.assetSymbol.toUpperCase()
    );
    if (alreadyForAsset) {
      skipped++;
      continue;
    }

    await db.insert(recoveryDestinations).values({
      userId: uid,
      networkSlug: item.networkSlug,
      assetSymbol: item.assetSymbol.toUpperCase(),
      address: check.normalized,
      label: item.label,
      isDefault: true,
      isValidated: true,
      validationDetails: check.format,
    });
    seeded++;
  }

  return { seeded, skipped };
}

/**
 * Checks whether the user still lacks valid destinations for any of the flagged chains.
 */
export async function getActiveAddressDiagnostics(userId: number) {
  const dests = await db
    .select()
    .from(recoveryDestinations)
    .where(eq(recoveryDestinations.userId, userId));

  return REJECTED_PERSONAL_ADDRESS_DIAGNOSTICS.filter((diag) => {
    const hasValidReplacement = dests.some(
      (d) =>
        d.networkSlug === diag.networkSlug &&
        d.assetSymbol.toUpperCase() === diag.assetSymbol.toUpperCase() &&
        d.isValidated
    );
    return !hasValidReplacement;
  });
}

/**
 * Automatically prepares transfer approval drafts ('awaiting_approval') from the user's
 * Recovery Vault accounts to their verified default personal destinations whenever a real
 * spendable balance exceeds estimated fees. Never auto-broadcasts without PIN + explicit confirmation.
 */
export async function autoPreparePayoutsToPersonalDestinations(userId: number): Promise<{
  preparedCount: number;
  skippedReasons: string[];
  preparedTransfers: Array<typeof recoveryTransfers.$inferSelect>;
}> {
  const [userWallets, dests, allNets, existingActive] = await Promise.all([
    db.select().from(wallets).where(eq(wallets.userId, userId)).limit(1),
    db
      .select()
      .from(recoveryDestinations)
      .where(and(eq(recoveryDestinations.userId, userId), eq(recoveryDestinations.isValidated, true)))
      .orderBy(desc(recoveryDestinations.isDefault), asc(recoveryDestinations.id)),
    db.select().from(networks),
    db
      .select()
      .from(recoveryTransfers)
      .where(
        and(
          eq(recoveryTransfers.userId, userId),
          inArray(recoveryTransfers.status, [
            'prepared',
            'awaiting_approval',
            'broadcast',
            'broadcasted',
            'pending',
          ])
        )
      ),
  ]);

  if (userWallets.length === 0) {
    return { preparedCount: 0, skippedReasons: ['No recovery vault created'], preparedTransfers: [] };
  }

  const accounts = await db
    .select()
    .from(walletAccounts)
    .where(eq(walletAccounts.walletId, userWallets[0].id));

  const netMap = new Map(allNets.map((n) => [n.slug, n]));
  const activeKeySet = new Set(
    existingActive.map((t) => `${t.networkSlug}:${t.assetSymbol.toUpperCase()}`)
  );

  const preparedTransfers: Array<typeof recoveryTransfers.$inferSelect> = [];
  const skippedReasons: string[] = [];

  for (const acc of accounts) {
    const net = netMap.get(acc.networkSlug);
    if (!net) continue;
    const caps = net.capabilities as NetworkCapabilities | null;

    // 1. Native balance check
    const nativeBal = Number(acc.cachedBalance || '0');
    if (Number.isFinite(nativeBal) && nativeBal > 0 && caps?.canSendNative) {
      const nativeDest =
        dests.find(
          (d) =>
            d.networkSlug === acc.networkSlug &&
            d.assetSymbol.toUpperCase() === net.symbol.toUpperCase() &&
            d.isDefault
        ) ||
        dests.find(
          (d) =>
            d.networkSlug === acc.networkSlug &&
            d.assetSymbol.toUpperCase() === net.symbol.toUpperCase()
        );

      const activeKey = `${acc.networkSlug}:${net.symbol.toUpperCase()}`;
      if (!nativeDest) {
        skippedReasons.push(`${net.symbol} on ${net.name}: no validated personal destination configured`);
      } else if (!activeKeySet.has(activeKey)) {
        try {
          const fee = await estimateNetworkTransferFee(
            acc.networkSlug,
            acc.address,
            nativeDest.address,
            String(nativeBal),
            null,
            18
          );
          const estFeeNum = Number(fee.estimatedFee || '0');
          // Keep tiny safety margin for gas fluctuation
          const sendable = Number((nativeBal - estFeeNum * 1.15).toFixed(8));
          if (sendable > 0) {
            const [created] = await db
              .insert(recoveryTransfers)
              .values({
                userId,
                walletAccountId: acc.id,
                destinationId: nativeDest.id,
                idempotencyKey: `auto-${acc.id}-${net.symbol}-${crypto.randomUUID()}`,
                networkSlug: acc.networkSlug,
                assetSymbol: net.symbol.toUpperCase(),
                tokenContract: null,
                decimals: 18,
                toAddress: nativeDest.address,
                amount: String(sendable),
                estimatedFee: `${fee.estimatedFee} ${fee.symbol} (${fee.note})`,
                status: 'awaiting_approval',
              })
              .returning();
            if (created) {
              preparedTransfers.push(created);
              activeKeySet.add(activeKey);
            }
          } else {
            skippedReasons.push(`${net.symbol}: balance ${nativeBal} below estimated fee ${estFeeNum}`);
          }
        } catch (err) {
          skippedReasons.push(
            `${net.symbol}: fee check error (${err instanceof Error ? err.message : 'RPC error'})`
          );
        }
      }
    }

    // 2. Tracked ERC-20 / BEP-20 token balances check
    const tokens = (acc.tokenBalances as WalletTokenBalance[]) || [];
    for (const tb of tokens) {
      const tokBal = Number(tb.balance || '0');
      if (!Number.isFinite(tokBal) || tokBal <= 0 || !caps?.canSendTokens) continue;
      const tokDest =
        dests.find(
          (d) =>
            d.networkSlug === acc.networkSlug &&
            d.assetSymbol.toUpperCase() === tb.symbol.toUpperCase() &&
            d.isDefault
        ) ||
        dests.find(
          (d) =>
            d.networkSlug === acc.networkSlug &&
            d.assetSymbol.toUpperCase() === tb.symbol.toUpperCase()
        );
      const activeKey = `${acc.networkSlug}:${tb.symbol.toUpperCase()}`;
      if (!tokDest) {
        skippedReasons.push(`${tb.symbol} on ${net.name}: no validated personal destination configured`);
        continue;
      }
      if (activeKeySet.has(activeKey)) continue;

      try {
        const fee = await estimateNetworkTransferFee(
          acc.networkSlug,
          acc.address,
          tokDest.address,
          tb.balance,
          tb.contractAddress,
          tb.decimals
        );
        const estFeeNum = Number(fee.estimatedFee || '0');
        if (nativeBal >= estFeeNum) {
          const [created] = await db
            .insert(recoveryTransfers)
            .values({
              userId,
              walletAccountId: acc.id,
              destinationId: tokDest.id,
              idempotencyKey: `auto-${acc.id}-${tb.symbol}-${crypto.randomUUID()}`,
              networkSlug: acc.networkSlug,
              assetSymbol: tb.symbol.toUpperCase(),
              tokenContract: tb.contractAddress,
              decimals: tb.decimals,
              toAddress: tokDest.address,
              amount: tb.balance,
              estimatedFee: `${fee.estimatedFee} ${fee.symbol} (${fee.note})`,
              status: 'awaiting_approval',
            })
            .returning();
          if (created) {
            preparedTransfers.push(created);
            activeKeySet.add(activeKey);
          }
        } else {
          skippedReasons.push(
            `${tb.symbol} on ${net.name}: need ${estFeeNum} ${net.symbol} for gas fee (have ${nativeBal})`
          );
        }
      } catch (err) {
        skippedReasons.push(
          `${tb.symbol}: fee check error (${err instanceof Error ? err.message : 'RPC error'})`
        );
      }
    }
  }

  return {
    preparedCount: preparedTransfers.length,
    skippedReasons,
    preparedTransfers,
  };
}

/**
 * Returns every spendable or custom-tracked asset currently held inside the app's Recovery Vault,
 * showing whether it can be auto-routed or is held safely in-app awaiting user manual send selection.
 */
export async function getInAppCustodyInventory(userId: number) {
  const [userWallets, dests, allNets] = await Promise.all([
    db.select().from(wallets).where(eq(wallets.userId, userId)).limit(1),
    db
      .select()
      .from(recoveryDestinations)
      .where(and(eq(recoveryDestinations.userId, userId), eq(recoveryDestinations.isValidated, true))),
    db.select().from(networks),
  ]);

  if (userWallets.length === 0) return [];

  const accounts = await db
    .select()
    .from(walletAccounts)
    .where(eq(walletAccounts.walletId, userWallets[0].id))
    .orderBy(asc(walletAccounts.id));

  const netMap = new Map(allNets.map((n) => [n.slug, n]));
  const items: Array<{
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
  }> = [];

  for (const acc of accounts) {
    const net = netMap.get(acc.networkSlug);
    if (!net) continue;
    const caps = net.capabilities as NetworkCapabilities | null;
    const nativeBal = Number(acc.cachedBalance || '0');
    const chainDests = dests.filter((d) => d.networkSlug === acc.networkSlug);

    if (Number.isFinite(nativeBal) && nativeBal > 0) {
      const canSendNative = Boolean(caps?.canSendNative);
      const hasNativeDest = chainDests.some(
        (d) => d.assetSymbol.toUpperCase() === net.symbol.toUpperCase()
      );
      let autoRoutingStatus: 'ready_draft' | 'needs_destination' | 'needs_gas' | 'manual_only' = 'ready_draft';
      let autoRoutingNote = 'جاهز للتوجيه التلقائي أو الإرسال اليدوي لأي عنوان تختاره';

      if (!canSendNative) {
        autoRoutingStatus = 'manual_only';
        autoRoutingNote = `محتفظ به في المحفظة؛ الإرسال المباشر على ${net.name} غير مفعل حالياً — يمكنك تصدير العبارة عند الحاجة`;
      } else if (!hasNativeDest) {
        autoRoutingStatus = 'needs_destination';
        autoRoutingNote = `محتفظ به في التطبيق لعدم وجود عنوان شخصي مفعّل لـ ${net.symbol}؛ يمكنك اختيار أي عنوان على ${net.name} وإرساله يدوياً`;
      }

      items.push({
        id: `native-${acc.id}`,
        walletAccountId: acc.id,
        networkSlug: acc.networkSlug,
        networkName: net.name,
        fromAddress: acc.address,
        assetSymbol: net.symbol,
        tokenContract: null,
        decimals: 18,
        balance: acc.cachedBalance,
        nativeGasBalance: acc.cachedBalance,
        nativeSymbol: net.symbol,
        isCustom: false,
        canSendChain: canSendNative,
        autoRoutingStatus,
        autoRoutingNote,
        matchingDestinationsCount: chainDests.length,
      });
    }

    const tokens = (acc.tokenBalances as WalletTokenBalance[]) || [];
    for (const tb of tokens) {
      const tokBal = Number(tb.balance || '0');
      if ((!Number.isFinite(tokBal) || tokBal <= 0) && !tb.isCustom) continue;

      const canSendTokens = Boolean(caps?.canSendTokens);
      let autoRoutingStatus: 'ready_draft' | 'needs_destination' | 'needs_gas' | 'manual_only' = 'ready_draft';
      let autoRoutingNote = 'توكن محفوظ في المحفظة وجاهز للإرسال اليدوي لأي عنوان تختاره';

      if (!canSendTokens) {
        autoRoutingStatus = 'manual_only';
        autoRoutingNote = `إرسال التوكن غير مفعل على ${net.name}؛ محفوظ في المحفظة`;
      } else if (tokBal > 0 && nativeBal <= 0) {
        autoRoutingStatus = 'needs_gas';
        autoRoutingNote = `الرصيد محفوظ في التطبيق (${tb.balance} ${tb.symbol}) ويحتاج القليل من ${net.symbol} كرسوم غاز عند الإرسال`;
      } else if (chainDests.length === 0) {
        autoRoutingStatus = 'needs_destination';
        autoRoutingNote = `أضف عنوانك الشخصي على ${net.name} لإرساله يدوياً أو تلقائياً`;
      }

      items.push({
        id: `token-${acc.id}-${tb.contractAddress}`,
        walletAccountId: acc.id,
        networkSlug: acc.networkSlug,
        networkName: net.name,
        fromAddress: acc.address,
        assetSymbol: tb.symbol,
        tokenContract: tb.contractAddress,
        decimals: tb.decimals,
        balance: tb.balance,
        nativeGasBalance: acc.cachedBalance,
        nativeSymbol: net.symbol,
        isCustom: Boolean(tb.isCustom),
        canSendChain: canSendTokens,
        autoRoutingStatus,
        autoRoutingNote,
        matchingDestinationsCount: chainDests.length,
      });
    }
  }

  return items;
}

/**
 * Queries live on-chain balances of the user's configured personal destination addresses
 * so the Wallet tab clearly displays what is held on their personal addresses alongside sent transfers.
 */
export async function fetchPersonalDestinationBalances(userId: number) {
  const [dests, allNets] = await Promise.all([
    db
      .select()
      .from(recoveryDestinations)
      .where(and(eq(recoveryDestinations.userId, userId), eq(recoveryDestinations.isValidated, true)))
      .orderBy(desc(recoveryDestinations.isDefault), asc(recoveryDestinations.id)),
    db.select().from(networks),
  ]);

  const netMap = new Map(allNets.map((n) => [n.slug, n]));
  const results: Array<{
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
  }> = [];

  // Deduplicate live RPC queries for identical (networkSlug, address) pairs
  const balanceCache = new Map<string, { bal: string; txCount: number | null; err?: string }>();

  await Promise.allSettled(
    dests.map(async (d) => {
      const net = netMap.get(d.networkSlug);
      if (!net) return;
      const cacheKey = `${d.networkSlug}:${d.address}`;
      let entry = balanceCache.get(cacheKey);
      if (!entry) {
        try {
          const state = await fetchAddressState(net as NetworkRecord, d.address);
          entry = { bal: state.balanceFormatted, txCount: state.txCount };
        } catch (err) {
          entry = {
            bal: '0',
            txCount: null,
            err: err instanceof Error ? err.message : 'RPC unavailable',
          };
        }
        balanceCache.set(cacheKey, entry);
      }
      results.push({
        destinationId: d.id,
        networkSlug: d.networkSlug,
        networkName: net.name,
        assetSymbol: d.assetSymbol,
        address: d.address,
        label: d.label,
        nativeBalance: entry.bal,
        nativeSymbol: net.symbol,
        txCount: entry.txCount,
        error: entry.err,
      });
    })
  );

  return results.sort((a, b) => a.destinationId - b.destinationId);
}
