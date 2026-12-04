import crypto from 'node:crypto';
import { ilike, inArray } from 'drizzle-orm';
import { ethers } from 'ethers';
import { db } from '../../db/index.ts';
import { ecdsaSignatures, flaggedThreats, networks } from '../../db/schema.ts';
import {
  buildExplorerAddressUrl,
  buildExplorerTxUrl,
  createEvmProvider,
  fetchAddressState,
  validateChainAddress,
  withNetworkFailover,
  type NetworkRecord,
} from '../blockchain/adapters.ts';
import {
  auditEcdsaNonceReuse,
  extractEip1167CloneTarget,
  inspectEvmBytecodeSelectors,
} from '../blockchain/cryptoMath.ts';

export type SupportedFamily = 'evm' | 'tron' | 'bitcoin' | 'solana';
export type RiskVerdict = 'clean' | 'caution' | 'high_risk';

export interface SecurityFinding {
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
  accountType: 'eoa' | 'eip7702_delegated' | 'smart_contract' | 'utxo' | 'tron_account' | 'solana_account';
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
  chainFamily: SupportedFamily;
  verdict: RiskVerdict;
  findings: SecurityFinding[];
  chains: ChainInspectionResult[];
  totalSpamTokens: number;
  eip7702Detected: boolean;
  sweeperRiskDetected: boolean;
  ecdsaWeaknessDetected: boolean;
  scannedAt: string;
}

export const CORE_INSPECTOR_SLUGS = [
  'ethereum',
  'bsc',
  'polygon',
  'arbitrum',
  'optimism',
  'avalanche',
  'tron',
  'bitcoin',
  'solana',
] as const;

export const CANONICAL_EVM_TOKENS: Record<
  string,
  Array<{ symbol: string; name: string; address: string; decimals: number }>
> = {
  ethereum: [
    { symbol: 'USDT', name: 'Tether USD', address: '0xdAC17F958D2ee523a2206206994597C13D831ec7', decimals: 6 },
    { symbol: 'USDC', name: 'USD Coin', address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', decimals: 6 },
    { symbol: 'DAI', name: 'Dai Stablecoin', address: '0x6B175474E89094C44Da98b954EedeAC495271d0F', decimals: 18 },
    { symbol: 'WETH', name: 'Wrapped Ether', address: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2', decimals: 18 },
  ],
  bsc: [
    { symbol: 'USDT', name: 'Tether USD', address: '0x55d398326f99059fF775485246999027B3197955', decimals: 18 },
    { symbol: 'USDC', name: 'USD Coin', address: '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d', decimals: 18 },
    { symbol: 'WBNB', name: 'Wrapped BNB', address: '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c', decimals: 18 },
  ],
  polygon: [
    { symbol: 'USDT', name: 'Tether USD', address: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F', decimals: 6 },
    { symbol: 'USDC', name: 'USD Coin (Native)', address: '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359', decimals: 6 },
    { symbol: 'USDC.e', name: 'Bridged USDC', address: '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174', decimals: 6 },
  ],
  arbitrum: [
    { symbol: 'USDT', name: 'Tether USD', address: '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9', decimals: 6 },
    { symbol: 'USDC', name: 'USD Coin', address: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831', decimals: 6 },
  ],
  optimism: [
    { symbol: 'USDT', name: 'Tether USD', address: '0x94b008aA00579c1307B0EF2c499aD98a8ce58e58', decimals: 6 },
    { symbol: 'USDC', name: 'USD Coin', address: '0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85', decimals: 6 },
  ],
  avalanche: [
    { symbol: 'USDT', name: 'TetherToken', address: '0x9702230A8Ea53601f5cD2dc00fDBc13d4dF4A8c7', decimals: 6 },
    { symbol: 'USDC', name: 'USD Coin', address: '0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E', decimals: 6 },
  ],
};

const BLOCKSCOUT_BASES: Record<string, string> = {
  ethereum: 'https://eth.blockscout.com',
  arbitrum: 'https://arbitrum.blockscout.com',
  optimism: 'https://optimism.blockscout.com',
};

const EXTRA_PUBLIC_FALLBACKS: Record<string, string[]> = {
  bsc: ['https://bsc-dataseed.binance.org', 'https://bsc-dataseed1.defibit.io'],
  polygon: ['https://polygon-rpc.com'],
  ethereum: ['https://rpc.ankr.com/eth'],
  arbitrum: ['https://arb1.arbitrum.io/rpc'],
  optimism: ['https://mainnet.optimism.io'],
  avalanche: ['https://api.avax.network/ext/bc/C/rpc'],
};

const ERC20_ABI = [
  'function balanceOf(address owner) view returns (uint256)',
  'function decimals() view returns (uint8)',
  'function symbol() view returns (string)',
];

const SPAM_URL_REGEX =
  /(https?:\/\/|www\.|\.(top|xyz|cfd|tk|click|claims|club|vip|site|online|live|gift)\b|t\.me\/)/i;
const SPAM_LURE_REGEX =
  /\b(claim|airdrop|voucher|reward|redeem|bonus|free|visit|swap\s*now|verify)\b/i;

export function detectSpamToken(name: string, symbol: string): { isSpam: boolean; reason?: string } {
  const combined = `${name || ''} ${symbol || ''}`.trim();
  if (!combined) return { isSpam: false };

  if (SPAM_URL_REGEX.test(combined)) {
    return { isSpam: true, reason: 'URL / domain lure embedded in token metadata' };
  }
  if (SPAM_LURE_REGEX.test(combined) && (combined.length > 14 || /[\u2600-\u27BF\u{1F300}-\u{1FAFF}]/u.test(combined))) {
    return { isSpam: true, reason: 'Phishing claim/airdrop lure pattern' };
  }
  if (/[\u0400-\u04FF]/.test(combined) && /[A-Za-z]/.test(combined)) {
    return { isSpam: true, reason: 'Mixed Cyrillic/Latin homoglyph spoofing' };
  }
  return { isSpam: false };
}

export async function seedInitialThreatsIfEmpty() {
  const seeds = [
    {
      threatType: 'sweeper_eoa',
      identifier: '0x426a79889ec65c8f717a22d8c3926ab8806d5f92',
      networkScope: 'evm',
      severity: 'high',
      label: 'Multi-Chain Automated Sweeper Bot',
      evidenceSummary:
        'Observed sweeping BNB/ETH/POL/ARB/OP/AVAX immediately from compromised seed phrases (high outgoing nonces across 6 EVM chains).',
      source: 'verified_forensic',
    },
    {
      threatType: 'phishing_domain',
      identifier: 'lamperio.top',
      networkScope: 'optimism',
      severity: 'high',
      label: 'Airdrop Spam Token Phishing Lure',
      evidenceSummary:
        'Distributed unsolicited spam ERC-20 tokens ("www.lamperio.top ✅ claim") designed to trick victims into signing approval drain transactions.',
      source: 'verified_forensic',
    },
    {
      threatType: 'phishing_domain',
      identifier: 'www.lamperio.top',
      networkScope: 'optimism',
      severity: 'high',
      label: 'Airdrop Spam Token Phishing Lure',
      evidenceSummary:
        'Phishing claim domain embedded directly inside malicious ERC-20 token symbols.',
      source: 'verified_forensic',
    },
  ];

  for (const s of seeds) {
    await db.insert(flaggedThreats).values(s).onConflictDoNothing();
  }
}

export function detectAddressFamily(rawAddress: string): {
  valid: boolean;
  family?: SupportedFamily;
  normalized?: string;
  reason?: string;
} {
  const clean = (rawAddress || '').trim();
  if (!clean) return { valid: false, reason: 'Empty address' };

  if (clean.startsWith('0x') || clean.startsWith('0X')) {
    const check = validateChainAddress('evm', 'ethereum', clean);
    if (check.valid) return { valid: true, family: 'evm', normalized: check.normalized };
    return { valid: false, reason: check.reason || 'Invalid EVM 0x address' };
  }

  if (clean.startsWith('T') && clean.length === 34) {
    const check = validateChainAddress('tron', 'tron', clean);
    if (check.valid) return { valid: true, family: 'tron', normalized: check.normalized };
    return { valid: false, reason: check.reason || 'Invalid TRON address' };
  }

  if (/^(bc1|1|3)[a-zA-HJ-NP-Z0-9]{24,62}$/.test(clean)) {
    const check = validateChainAddress('utxo', 'bitcoin', clean);
    if (check.valid) return { valid: true, family: 'bitcoin', normalized: check.normalized };
    return { valid: false, reason: check.reason || 'Invalid Bitcoin address' };
  }

  const solCheck = validateChainAddress('solana', 'solana', clean);
  if (solCheck.valid) {
    return { valid: true, family: 'solana', normalized: solCheck.normalized };
  }

  return {
    valid: false,
    reason: 'Unrecognized address format. Supported: EVM (0x...), TRON (T...), Bitcoin (bc1/1/3...), Solana.',
  };
}

async function fetchJsonSafe(url: string, timeoutMs = 6500): Promise<unknown | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function formatUnitsSafe(raw: bigint, decimals: number): string {
  try {
    const num = Number(ethers.formatUnits(raw, decimals));
    if (!Number.isFinite(num)) return ethers.formatUnits(raw, decimals);
    if (num === 0) return '0';
    if (num < 0.000001) return num.toExponential(2);
    return num.toLocaleString('en-US', { maximumFractionDigits: 6, useGrouping: false });
  } catch {
    return '0';
  }
}

async function inspectSingleEvmChain(
  net: NetworkRecord,
  address: string,
  threatMap: Map<string, { label: string; threatType: string; severity: string }>
): Promise<ChainInspectionResult> {
  const baseResult: ChainInspectionResult = {
    networkSlug: net.slug,
    networkName: net.name,
    symbol: net.symbol,
    family: net.family,
    explorerAddressUrl: buildExplorerAddressUrl(net, address),
    ok: false,
    accountType: 'eoa',
    delegateAddress: null,
    implementationAddress: null,
    dangerousSelectors: [],
    nativeBalance: '0',
    nativeBalanceRaw: '0',
    txCount: null,
    tokens: [],
    spamTokensCount: 0,
    recentTxs: [],
    sweeperPatternDetected: false,
    tronOwnerThresholdRisk: false,
    tronOwnerAddresses: [],
    flaggedCounterparties: [],
  };

  const augmentedNet: NetworkRecord = {
    ...net,
    fallbackRpcUrl:
      net.fallbackRpcUrl && !net.fallbackRpcUrl.includes('1rpc.io/bnb')
        ? net.fallbackRpcUrl
        : EXTRA_PUBLIC_FALLBACKS[net.slug]?.[0] || net.fallbackRpcUrl,
  };

  try {
    const rpcState = await withNetworkFailover(augmentedNet, async (endpoint) => {
      const provider = createEvmProvider(endpoint, net.chainId);
      const [balWei, nonce, code] = await Promise.all([
        provider.getBalance(address),
        provider.getTransactionCount(address),
        provider.getCode(address),
      ]);

      const canonicalList = CANONICAL_EVM_TOKENS[net.slug] || [];
      const tokenResults: DiscoveredTokenBalance[] = [];
      await Promise.all(
        canonicalList.map(async (tok) => {
          try {
            const c = new ethers.Contract(tok.address, ERC20_ABI, provider);
            const rawBal = (await c.balanceOf(address)) as bigint;
            if (rawBal > 0n) {
              tokenResults.push({
                symbol: tok.symbol,
                name: tok.name,
                contractAddress: tok.address,
                balance: formatUnitsSafe(rawBal, tok.decimals),
                decimals: tok.decimals,
                isSpam: false,
              });
            }
          } catch {
            // ignore individual token read error
          }
        })
      );

      let implAddr: string | null = null;
      if (code && code !== '0x' && !code.toLowerCase().startsWith('0xef0100')) {
        implAddr = extractEip1167CloneTarget(code);
      }

      return { balWei, nonce, code, tokenResults, implAddr };
    });

    baseResult.ok = true;
    baseResult.nativeBalanceRaw = rpcState.balWei.toString();
    baseResult.nativeBalance = formatUnitsSafe(rpcState.balWei, 18);
    baseResult.txCount = rpcState.nonce;
    baseResult.tokens = rpcState.tokenResults;
    baseResult.implementationAddress = rpcState.implAddr;

    const codeLower = (rpcState.code || '0x').toLowerCase();
    if (codeLower.length === 48 && codeLower.startsWith('0xef0100')) {
      baseResult.accountType = 'eip7702_delegated';
      baseResult.delegateAddress = ethers.getAddress('0x' + codeLower.slice(8, 48));
    } else if (codeLower !== '0x' && codeLower.length > 2) {
      baseResult.accountType = 'smart_contract';
      const codeInfo = inspectEvmBytecodeSelectors(rpcState.code);
      baseResult.dangerousSelectors = [
        ...(codeInfo.detectedRescueFunctions || []),
        ...(codeInfo.detectedAdminFunctions || []),
      ];
    }

    // Check Blockscout v2 where available (ETH, ARB, OP) for full ERC-20 inventory & recent tx forensics
    const bsBase = BLOCKSCOUT_BASES[net.slug];
    if (bsBase) {
      const [bsTokens, bsTxs] = await Promise.all([
        fetchJsonSafe(`${bsBase}/api/v2/addresses/${address}/tokens?type=ERC-20`),
        fetchJsonSafe(`${bsBase}/api/v2/addresses/${address}/transactions`),
      ]);

      const seenContracts = new Set(
        baseResult.tokens.map((t) => t.contractAddress.toLowerCase())
      );

      if (bsTokens && typeof bsTokens === 'object' && Array.isArray((bsTokens as { items?: unknown[] }).items)) {
        for (const item of (bsTokens as { items: Array<{ token?: Record<string, unknown>; value?: string }> }).items.slice(0, 40)) {
          const tok = item.token || {};
          const cAddr = String(tok.address_hash || tok.address || '');
          const name = String(tok.name || '');
          const sym = String(tok.symbol || 'TOKEN');
          const dec = Number(tok.decimals ?? 18);
          const rawVal = BigInt(item.value || '0');
          const spamCheck = detectSpamToken(name, sym);

          if (cAddr && !seenContracts.has(cAddr.toLowerCase())) {
            seenContracts.add(cAddr.toLowerCase());
            baseResult.tokens.push({
              symbol: sym,
              name,
              contractAddress: cAddr,
              balance: formatUnitsSafe(rawVal, Number.isFinite(dec) ? dec : 18),
              decimals: Number.isFinite(dec) ? dec : 18,
              isSpam: spamCheck.isSpam,
              spamReason: spamCheck.reason,
            });
          } else if (spamCheck.isSpam) {
            const existingTok = baseResult.tokens.find(
              (t) => t.contractAddress.toLowerCase() === cAddr.toLowerCase()
            );
            if (existingTok) {
              existingTok.isSpam = true;
              existingTok.spamReason = spamCheck.reason;
            }
          }
        }
      }

      if (bsTxs && typeof bsTxs === 'object' && Array.isArray((bsTxs as { items?: unknown[] }).items)) {
        const items = (bsTxs as { items: Array<Record<string, unknown>> }).items.slice(0, 15);
        let tinyInFollowedByFullOut = 0;

        for (let i = 0; i < items.length; i++) {
          const tx = items[i];
          const fromObj = (tx.from as { hash?: string }) || {};
          const toObj = (tx.to as { hash?: string }) || {};
          const from = String(fromObj.hash || '');
          const to = String(toObj.hash || '');
          const hash = String(tx.hash || '');
          const valWei = BigInt(String(tx.value || '0'));
          const valFmt = formatUnitsSafe(valWei, 18);

          const isOutgoing = from.toLowerCase() === address.toLowerCase();
          const counterparty = isOutgoing ? to : from;
          const threat = counterparty ? threatMap.get(counterparty.toLowerCase()) : undefined;

          if (threat && counterparty) {
            baseResult.flaggedCounterparties.push({
              address: counterparty,
              label: threat.label,
              txHash: hash,
            });
          }

          // Heuristic: outgoing native transfer leaving address near zero after incoming small gas funding
          if (isOutgoing && valWei > 0n && rpcState.balWei < ethers.parseEther('0.0005') && rpcState.nonce >= 1) {
            const valEth = Number(ethers.formatEther(valWei));
            const nextTx = items[i + 1];
            if (nextTx) {
              const nextTo = String(((nextTx.to as { hash?: string }) || {}).hash || '');
              const nextVal = Number(ethers.formatEther(BigInt(String(nextTx.value || '0'))));
              if (
                nextTo.toLowerCase() === address.toLowerCase() &&
                nextVal > 0 &&
                nextVal < 0.01 &&
                valEth > 0
              ) {
                tinyInFollowedByFullOut++;
              }
            }
          }

          baseResult.recentTxs.push({
            txHash: hash,
            direction:
              from.toLowerCase() === address.toLowerCase() && to.toLowerCase() === address.toLowerCase()
                ? 'self'
                : isOutgoing
                ? 'out'
                : 'in',
            from,
            to,
            valueFormatted: valFmt,
            symbol: net.symbol,
            timestamp: tx.timestamp ? String(tx.timestamp) : null,
            isFlaggedCounterparty: Boolean(threat),
            explorerUrl: buildExplorerTxUrl(net, hash),
          });
        }

        if (tinyInFollowedByFullOut > 0) {
          baseResult.sweeperPatternDetected = true;
        }
      }
    }

    baseResult.spamTokensCount = baseResult.tokens.filter((t) => t.isSpam).length;
    return baseResult;
  } catch (err) {
    baseResult.error = err instanceof Error ? err.message : 'RPC inspection timeout';
    return baseResult;
  }
}

async function inspectTronChain(
  net: NetworkRecord,
  address: string,
  threatMap: Map<string, { label: string; threatType: string; severity: string }>
): Promise<ChainInspectionResult> {
  const result: ChainInspectionResult = {
    networkSlug: net.slug,
    networkName: net.name,
    symbol: net.symbol,
    family: net.family,
    explorerAddressUrl: buildExplorerAddressUrl(net, address),
    ok: false,
    accountType: 'tron_account',
    delegateAddress: null,
    implementationAddress: null,
    dangerousSelectors: [],
    nativeBalance: '0',
    nativeBalanceRaw: '0',
    txCount: null,
    tokens: [],
    spamTokensCount: 0,
    recentTxs: [],
    sweeperPatternDetected: false,
    tronOwnerThresholdRisk: false,
    tronOwnerAddresses: [],
    flaggedCounterparties: [],
  };

  try {
    const [accResp, trc20Resp, txResp] = await Promise.all([
      fetchJsonSafe(`https://api.trongrid.io/v1/accounts/${address}`),
      fetchJsonSafe(`https://api.trongrid.io/v1/accounts/${address}/transactions/trc20?limit=20`),
      fetchJsonSafe(`https://api.trongrid.io/v1/accounts/${address}/transactions?limit=15`),
    ]);

    const accData = (accResp as { data?: Array<Record<string, unknown>> } | null)?.data?.[0];
    result.ok = true;

    if (accData) {
      const sunBal = BigInt(String(accData.balance ?? '0'));
      result.nativeBalanceRaw = sunBal.toString();
      result.nativeBalance = formatUnitsSafe(sunBal, 6);

      // Check TRON multi-sig owner_permission hijack risk
      const ownerPerm = accData.owner_permission as
        | { threshold?: number; keys?: Array<{ address?: string; weight?: number }> }
        | undefined;
      if (ownerPerm && Array.isArray(ownerPerm.keys)) {
        const ownerKeys = ownerPerm.keys.map((k) => String(k.address || '')).filter(Boolean);
        result.tronOwnerAddresses = ownerKeys;
        const selfMatch = ownerKeys.some((k) => k.toLowerCase() === address.toLowerCase());
        if (ownerKeys.length > 1 || (ownerKeys.length === 1 && !selfMatch) || (ownerPerm.threshold ?? 1) > 1) {
          result.tronOwnerThresholdRisk = true;
        }
      }
    }

    // Parse TRC20 recent interactions & detect spam
    const trc20List = (trc20Resp as { data?: Array<Record<string, unknown>> } | null)?.data || [];
    const seenTok = new Set<string>();
    for (const item of trc20List) {
      const tokInfo = (item.token_info as Record<string, unknown>) || {};
      const cAddr = String(tokInfo.address || '');
      const sym = String(tokInfo.symbol || 'TRC20');
      const name = String(tokInfo.name || '');
      const dec = Number(tokInfo.decimals ?? 6);
      const spamCheck = detectSpamToken(name, sym);

      if (cAddr && !seenTok.has(cAddr)) {
        seenTok.add(cAddr);
        result.tokens.push({
          symbol: sym,
          name,
          contractAddress: cAddr,
          balance: formatUnitsSafe(BigInt(String(item.value || '0')), Number.isFinite(dec) ? dec : 6),
          decimals: Number.isFinite(dec) ? dec : 6,
          isSpam: spamCheck.isSpam,
          spamReason: spamCheck.reason,
        });
      }
    }

    const txList = (txResp as { data?: Array<Record<string, unknown>> } | null)?.data || [];
    result.txCount = txList.length;
    for (const tx of txList.slice(0, 10)) {
      const txId = String(tx.txID || '');
      const rawData = (tx.raw_data as { contract?: Array<{ parameter?: { value?: Record<string, unknown> } }> }) || {};
      const valObj = rawData.contract?.[0]?.parameter?.value || {};
      const amtSun = BigInt(String(valObj.amount || '0'));
      const ownerHex = String(valObj.owner_address || '');
      const toHex = String(valObj.to_address || '');
      const threat =
        threatMap.get(ownerHex.toLowerCase()) || threatMap.get(toHex.toLowerCase());

      if (threat) {
        result.flaggedCounterparties.push({
          address: toHex || ownerHex,
          label: threat.label,
          txHash: txId,
        });
      }

      result.recentTxs.push({
        txHash: txId,
        direction: 'contract',
        from: ownerHex || address,
        to: toHex || 'TRON Contract',
        valueFormatted: formatUnitsSafe(amtSun, 6),
        symbol: 'TRX',
        timestamp: tx.block_timestamp ? new Date(Number(tx.block_timestamp)).toISOString() : null,
        isFlaggedCounterparty: Boolean(threat),
        explorerUrl: buildExplorerTxUrl(net, txId),
      });
    }

    result.spamTokensCount = result.tokens.filter((t) => t.isSpam).length;
    return result;
  } catch (err) {
    result.error = err instanceof Error ? err.message : 'TRON inspection failed';
    return result;
  }
}

async function inspectBitcoinChain(
  net: NetworkRecord,
  address: string
): Promise<ChainInspectionResult> {
  const result: ChainInspectionResult = {
    networkSlug: net.slug,
    networkName: net.name,
    symbol: net.symbol,
    family: net.family,
    explorerAddressUrl: buildExplorerAddressUrl(net, address),
    ok: false,
    accountType: 'utxo',
    delegateAddress: null,
    implementationAddress: null,
    dangerousSelectors: [],
    nativeBalance: '0',
    nativeBalanceRaw: '0',
    txCount: null,
    tokens: [],
    spamTokensCount: 0,
    recentTxs: [],
    sweeperPatternDetected: false,
    tronOwnerThresholdRisk: false,
    tronOwnerAddresses: [],
    flaggedCounterparties: [],
  };

  try {
    const state = await fetchAddressState(net, address);
    result.ok = true;
    result.nativeBalance = state.balanceFormatted;
    result.nativeBalanceRaw = state.balanceRaw;
    result.txCount = state.txCount;

    for (const h of state.recentTxHashes.slice(0, 10)) {
      result.recentTxs.push({
        txHash: h,
        direction: 'contract',
        from: address,
        to: 'UTXO Ledger',
        valueFormatted: '—',
        symbol: 'BTC',
        timestamp: state.lastActivity ? state.lastActivity.toISOString() : null,
        isFlaggedCounterparty: false,
        explorerUrl: buildExplorerTxUrl(net, h),
      });
    }
    return result;
  } catch (err) {
    result.error = err instanceof Error ? err.message : 'Bitcoin inspection failed';
    return result;
  }
}

async function inspectSolanaChain(
  net: NetworkRecord,
  address: string
): Promise<ChainInspectionResult> {
  const result: ChainInspectionResult = {
    networkSlug: net.slug,
    networkName: net.name,
    symbol: net.symbol,
    family: net.family,
    explorerAddressUrl: buildExplorerAddressUrl(net, address),
    ok: false,
    accountType: 'solana_account',
    delegateAddress: null,
    implementationAddress: null,
    dangerousSelectors: [],
    nativeBalance: '0',
    nativeBalanceRaw: '0',
    txCount: null,
    tokens: [],
    spamTokensCount: 0,
    recentTxs: [],
    sweeperPatternDetected: false,
    tronOwnerThresholdRisk: false,
    tronOwnerAddresses: [],
    flaggedCounterparties: [],
  };

  try {
    const state = await fetchAddressState(net, address);
    result.ok = true;
    result.nativeBalance = state.balanceFormatted;
    result.nativeBalanceRaw = state.balanceRaw;
    result.txCount = state.txCount;

    // Fetch SPL tokens via Solana RPC getTokenAccountsByOwner
    const splResp = await withNetworkFailover(net, async (endpoint) => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 7000);
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          signal: ctrl.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method: 'getTokenAccountsByOwner',
            params: [
              address,
              { programId: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA' },
              { encoding: 'jsonParsed' },
            ],
          }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as { result?: { value?: Array<Record<string, unknown>> } };
      } finally {
        clearTimeout(timer);
      }
    }).catch(() => null);

    const splItems = splResp?.result?.value || [];
    for (const item of splItems.slice(0, 25)) {
      const parsed = (
        (item.account as { data?: { parsed?: { info?: Record<string, unknown> } } })?.data?.parsed
          ?.info || {}
      );
      const mint = String(parsed.mint || '');
      const tokAmt = (parsed.tokenAmount as { uiAmountString?: string; decimals?: number }) || {};
      const balStr = String(tokAmt.uiAmountString || '0');
      if (Number(balStr) > 0) {
        result.tokens.push({
          symbol: mint.slice(0, 6) + '...',
          name: `SPL Token (${mint.slice(0, 8)})`,
          contractAddress: mint,
          balance: balStr,
          decimals: Number(tokAmt.decimals ?? 6),
          isSpam: false,
        });
      }
    }

    for (const h of state.recentTxHashes.slice(0, 10)) {
      result.recentTxs.push({
        txHash: h,
        direction: 'contract',
        from: address,
        to: 'Solana Program',
        valueFormatted: '—',
        symbol: 'SOL',
        timestamp: state.lastActivity ? state.lastActivity.toISOString() : null,
        isFlaggedCounterparty: false,
        explorerUrl: buildExplorerTxUrl(net, h),
      });
    }

    return result;
  } catch (err) {
    result.error = err instanceof Error ? err.message : 'Solana inspection failed';
    return result;
  }
}

export async function inspectAddressMultiChain(
  rawAddress: string,
  requestedSlugs?: string[]
): Promise<AddressInspectionReport> {
  const detected = detectAddressFamily(rawAddress);
  if (!detected.valid || !detected.family || !detected.normalized) {
    throw new Error(detected.reason || 'Invalid address');
  }

  const family = detected.family;
  const normalizedAddress = detected.normalized;

  const [allCoreNets, threatsRows] = await Promise.all([
    db
      .select()
      .from(networks)
      .where(inArray(networks.slug, [...CORE_INSPECTOR_SLUGS])),
    db.select().from(flaggedThreats),
  ]);

  const threatMap = new Map(
    threatsRows.map((t) => [
      t.identifier.toLowerCase(),
      { label: t.label, threatType: t.threatType, severity: t.severity },
    ])
  );

  const targetNets = allCoreNets.filter((n) => {
    if (requestedSlugs && requestedSlugs.length > 0 && !requestedSlugs.includes(n.slug)) {
      return false;
    }
    if (family === 'evm') return n.family === 'evm';
    if (family === 'tron') return n.slug === 'tron';
    if (family === 'bitcoin') return n.slug === 'bitcoin';
    if (family === 'solana') return n.slug === 'solana';
    return false;
  });

  const chainResults = await Promise.all(
    targetNets.map(async (net) => {
      const rec = net as NetworkRecord;
      if (net.family === 'evm') return inspectSingleEvmChain(rec, normalizedAddress, threatMap);
      if (net.slug === 'tron') return inspectTronChain(rec, normalizedAddress, threatMap);
      if (net.slug === 'bitcoin') return inspectBitcoinChain(rec, normalizedAddress);
      return inspectSolanaChain(rec, normalizedAddress);
    })
  );

  const findings: SecurityFinding[] = [];
  const selfThreat = threatMap.get(normalizedAddress.toLowerCase());
  if (selfThreat) {
    findings.push({
      id: `self-threat-${crypto.randomBytes(3).toString('hex')}`,
      severity: 'high',
      code: 'KNOWN_SWEEPER_ADDRESS',
      networkSlug: 'all',
      data: { label: selfThreat.label, threatType: selfThreat.threatType },
    });
  }

  let eip7702Detected = false;
  let sweeperRiskDetected = Boolean(selfThreat);
  let totalSpamTokens = 0;
  let totalTxAcrossChains = 0;

  for (const ch of chainResults) {
    if (ch.txCount !== null) totalTxAcrossChains += ch.txCount;
    totalSpamTokens += ch.spamTokensCount;

    if (ch.accountType === 'eip7702_delegated') {
      eip7702Detected = true;
      findings.push({
        id: `eip7702-${ch.networkSlug}`,
        severity: 'high',
        code: 'EIP7702_DELEGATION_ACTIVE',
        networkSlug: ch.networkSlug,
        data: { delegateAddress: ch.delegateAddress },
      });
    } else if (ch.accountType === 'smart_contract') {
      if (ch.dangerousSelectors.length > 0) {
        findings.push({
          id: `sel-${ch.networkSlug}`,
          severity: 'medium',
          code: 'CONTRACT_DANGEROUS_SELECTORS',
          networkSlug: ch.networkSlug,
          data: { selectors: ch.dangerousSelectors.join(', ') },
        });
      } else {
        findings.push({
          id: `contract-${ch.networkSlug}`,
          severity: 'info',
          code: 'SMART_CONTRACT_ACCOUNT',
          networkSlug: ch.networkSlug,
          data: { implementationAddress: ch.implementationAddress },
        });
      }
    }

    if (ch.flaggedCounterparties.length > 0) {
      sweeperRiskDetected = true;
      findings.push({
        id: `flagged-cp-${ch.networkSlug}`,
        severity: 'high',
        code: 'INTERACTED_WITH_SWEEPER',
        networkSlug: ch.networkSlug,
        data: {
          counterparty: ch.flaggedCounterparties[0].address,
          label: ch.flaggedCounterparties[0].label,
          txHash: ch.flaggedCounterparties[0].txHash,
        },
      });
    }

    if (ch.sweeperPatternDetected) {
      sweeperRiskDetected = true;
      findings.push({
        id: `sweep-pat-${ch.networkSlug}`,
        severity: 'high',
        code: 'POSSIBLE_SWEEPER_DRAIN_PATTERN',
        networkSlug: ch.networkSlug,
        data: { networkName: ch.networkName },
      });
    }

    if (ch.tronOwnerThresholdRisk) {
      sweeperRiskDetected = true;
      findings.push({
        id: `tron-perm-${ch.networkSlug}`,
        severity: 'high',
        code: 'TRON_MULTISIG_PERMISSION_RISK',
        networkSlug: ch.networkSlug,
        data: { owners: ch.tronOwnerAddresses.join(', ') },
      });
    }

    if (ch.spamTokensCount > 0) {
      findings.push({
        id: `spam-${ch.networkSlug}`,
        severity: 'medium',
        code: 'SPAM_PHISHING_TOKENS_DETECTED',
        networkSlug: ch.networkSlug,
        data: { count: ch.spamTokensCount },
      });
    }
  }

  // Run ECDSA duplicate-r audit against indexed signatures for this signer
  let ecdsaWeaknessDetected = false;
  const sigRows = await db
    .select()
    .from(ecdsaSignatures)
    .where(ilike(ecdsaSignatures.signerAddress, normalizedAddress))
    .limit(200);

  if (sigRows.length >= 2) {
    const ecdsaAudit = auditEcdsaNonceReuse(
      sigRows.map((s) => ({
        txHash: s.txHash,
        r: s.rHex,
        s: s.sHex,
        z: s.zHex ?? undefined,
      }))
    );
    if (ecdsaAudit.duplicateRDetected) {
      ecdsaWeaknessDetected = true;
      findings.push({
        id: 'ecdsa-nonce-reuse',
        severity: 'high',
        code: 'ECDSA_NONCE_REUSE_DETECTED',
        networkSlug: 'all',
        data: {
          collisions: ecdsaAudit.collisions.length,
          signaturesChecked: ecdsaAudit.totalSignaturesInspected,
        },
      });
    }
  }

  if (findings.length === 0) {
    if (totalTxAcrossChains === 0) {
      findings.push({
        id: 'unused-clean',
        severity: 'info',
        code: 'UNUSED_ZERO_HISTORY',
        networkSlug: 'all',
        data: {},
      });
    } else {
      findings.push({
        id: 'active-clean',
        severity: 'info',
        code: 'ACTIVE_CLEAN_EOA',
        networkSlug: 'all',
        data: { totalTxCount: totalTxAcrossChains },
      });
    }
  }

  const hasHigh = findings.some((f) => f.severity === 'high');
  const hasMedium = findings.some((f) => f.severity === 'medium');
  const verdict: RiskVerdict = hasHigh ? 'high_risk' : hasMedium ? 'caution' : 'clean';

  return {
    address: rawAddress.trim(),
    normalizedAddress,
    chainFamily: family,
    verdict,
    findings,
    chains: chainResults,
    totalSpamTokens,
    eip7702Detected,
    sweeperRiskDetected,
    ecdsaWeaknessDetected,
    scannedAt: new Date().toISOString(),
  };
}
