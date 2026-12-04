import { PublicKey } from '@solana/web3.js';
import { base58check, bech32 } from '@scure/base';
import { sha256 } from '@noble/hashes/sha2.js';
import { ethers } from 'ethers';
import {
  computeEvmTransactionZ,
  EIP1967_IMPLEMENTATION_SLOT,
  extractAddressFromStorageSlot,
  inspectEvmBytecodeSelectors,
  normalizeHex32,
  parseDerEcdsaSignatureHex,
  parseTronRawSignatureHex,
  type BytecodeInspectionResult,
} from './cryptoMath.ts';
import type { NetworkCapabilities } from '../../db/schema.ts';

const b58check = base58check(sha256);

export interface NetworkRecord {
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
  isEnabled: boolean;
  capabilities?: NetworkCapabilities;
}

export interface NetworkProbeResult {
  status: 'connected' | 'degraded' | 'disconnected';
  blockHeight: string | null;
  blockHash?: string | null;
  latencyMs: number;
  usedEndpoint: string;
  error: string | null;
}

export interface FetchedTransactionData {
  txHash: string;
  networkSlug: string;
  found: boolean;
  sourceAddress: string;
  destinationAddress: string;
  tokenContract: string | null;
  tokenSymbol: string;
  amountRaw: string;
  amountFormatted: string;
  txDate: Date | null;
  blockNumber: string | null;
  blockHash?: string | null;
  confirmations?: number;
  txStatus: 'success' | 'failed' | 'pending' | 'unknown';
  calldata: string | null;
  destinationCodeInfo?: BytecodeInspectionResult;
  implementationAddress?: string | null;
  implementationCodeInfo?: BytecodeInspectionResult;
  destinationBalance?: string;
  destinationTxCount?: number | null;
  destinationLastActivity?: Date | null;
  signatures?: Array<{ r: string; s: string; z?: string; txHash: string; signerAddress?: string }>;
  rawMeta?: Record<string, unknown>;
  evidenceSources?: string[];
  explorerUrl: string;
}

export interface FetchedBlockBatch {
  blockNumber: string | null;
  blockHash: string | null;
  parentHash: string | null;
  finalizedBlock: string | null;
  blockTxTotal?: number;
  extraSignatures?: Array<{ r: string; s: string; z?: string; txHash: string; signerAddress?: string }>;
  transactions: FetchedTransactionData[];
}

export interface FetchedAddressState {
  address: string;
  networkSlug: string;
  balanceFormatted: string;
  balanceRaw: string;
  symbol: string;
  txCount: number | null;
  isContract: boolean;
  bytecodeInfo?: BytecodeInspectionResult;
  implementationAddress?: string | null;
  implementationCodeInfo?: BytecodeInspectionResult;
  lastActivity: Date | null;
  recentTxHashes: string[];
}

export interface AddressValidationResult {
  valid: boolean;
  normalized: string;
  format: string;
  reason?: string;
}

export interface TxConfirmationStatus {
  found: boolean;
  status: 'pending' | 'confirmed' | 'failed' | 'reverted';
  confirmations: number;
  blockNumber: string | null;
  receiptStatus: string | null;
  feePaid?: string | null;
}

async function fetchJsonWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 9000
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(init.headers || {}),
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${res.statusText}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchTextWithTimeout(url: string, timeoutMs = 9000): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${res.statusText}`);
    }
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

async function jsonRpcCall(
  rpcUrl: string,
  method: string,
  params: unknown[] = [],
  timeoutMs = 9000
): Promise<unknown> {
  const data = (await fetchJsonWithTimeout(
    rpcUrl,
    {
      method: 'POST',
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: Date.now(),
        method,
        params,
      }),
    },
    timeoutMs
  )) as { result?: unknown; error?: { message?: string; code?: number } };

  if (data.error) {
    throw new Error(data.error.message || `RPC error ${data.error.code}`);
  }
  return data.result;
}

function getEndpoints(network: NetworkRecord): string[] {
  const list = [network.rpcUrl, network.fallbackRpcUrl].filter(
    (u): u is string => Boolean(u && u.trim())
  );
  return Array.from(new Set(list));
}

export async function withNetworkFailover<T>(
  network: NetworkRecord,
  fn: (endpoint: string) => Promise<T>
): Promise<T> {
  const endpoints = getEndpoints(network);
  if (endpoints.length === 0) {
    throw new Error(`No RPC endpoints configured for ${network.slug}`);
  }
  let lastError: unknown;
  for (const endpoint of endpoints) {
    try {
      return await fn(endpoint);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error(`All RPC endpoints failed for ${network.slug}`);
}

const evmProviderCache = new Map<string, ethers.JsonRpcProvider>();

export function createEvmProvider(endpoint: string, chainId: number | null): ethers.JsonRpcProvider {
  const key = `${endpoint}::${chainId ?? 'auto'}`;
  const existing = evmProviderCache.get(key);
  if (existing) return existing;

  // Cap cache size to prevent unbounded growth if custom endpoints change
  if (evmProviderCache.size > 48) {
    const oldestKey = evmProviderCache.keys().next().value;
    if (oldestKey) {
      const old = evmProviderCache.get(oldestKey);
      evmProviderCache.delete(oldestKey);
      old?.destroy();
    }
  }

  const provider =
    chainId && chainId > 0
      ? new ethers.JsonRpcProvider(endpoint, ethers.Network.from(chainId), {
          staticNetwork: ethers.Network.from(chainId),
        })
      : new ethers.JsonRpcProvider(endpoint);

  evmProviderCache.set(key, provider);
  return provider;
}

function tronHexToBase58(hexAddr: string): string {
  try {
    const clean = hexAddr.startsWith('0x') ? hexAddr.slice(2) : hexAddr;
    const normalized = clean.length === 40 ? `41${clean}` : clean;
    if (normalized.length !== 42) return hexAddr;
    return b58check.encode(Buffer.from(normalized, 'hex'));
  } catch {
    return hexAddr;
  }
}

export function buildExplorerTxUrl(network: NetworkRecord, txHash: string): string {
  const base = network.explorerUrl.replace(/\/$/, '');
  return `${base}${network.explorerTxPath}${txHash}`;
}

export function buildExplorerAddressUrl(network: NetworkRecord, address: string): string {
  const base = network.explorerUrl.replace(/\/$/, '');
  return `${base}${network.explorerAddressPath}${address}`;
}

export function validateChainAddress(
  family: string,
  slug: string,
  address: string
): AddressValidationResult {
  const trimmed = address.trim();
  if (!trimmed) {
    return { valid: false, normalized: trimmed, format: 'empty', reason: 'Address is empty' };
  }

  try {
    if (family === 'evm') {
      if (!ethers.isAddress(trimmed)) {
        return { valid: false, normalized: trimmed, format: 'evm', reason: 'Invalid EVM 20-byte hex address' };
      }
      const checksummed = ethers.getAddress(trimmed);
      const hasMixedCase = /[a-f]/.test(trimmed.slice(2)) && /[A-F]/.test(trimmed.slice(2));
      if (hasMixedCase && checksummed !== trimmed) {
        return {
          valid: false,
          normalized: checksummed,
          format: 'eip55_mismatch',
          reason: `EIP-55 checksum mismatch (expected ${checksummed})`,
        };
      }
      return { valid: true, normalized: checksummed, format: 'EIP-55 EVM' };
    }

    if (family === 'utxo') {
      if (slug === 'bitcoin') {
        if (trimmed.toLowerCase().startsWith('bc1')) {
          const decoded = bech32.decode(trimmed.toLowerCase() as `${string}1${string}`);
          if (decoded.prefix === 'bc') {
            return { valid: true, normalized: trimmed.toLowerCase(), format: 'Bitcoin Bech32' };
          }
        }
        const payload = b58check.decode(trimmed);
        if (payload.length === 21 && (payload[0] === 0x00 || payload[0] === 0x05)) {
          return { valid: true, normalized: trimmed, format: payload[0] === 0x00 ? 'Bitcoin P2PKH' : 'Bitcoin P2SH' };
        }
        return { valid: false, normalized: trimmed, format: 'bitcoin', reason: 'Unrecognized Bitcoin address prefix/checksum' };
      }

      if (slug === 'litecoin') {
        if (trimmed.toLowerCase().startsWith('ltc1')) {
          const decoded = bech32.decode(trimmed.toLowerCase() as `${string}1${string}`);
          if (decoded.prefix === 'ltc') {
            return { valid: true, normalized: trimmed.toLowerCase(), format: 'Litecoin Bech32' };
          }
        }
        const payload = b58check.decode(trimmed);
        if (payload.length === 21 && (payload[0] === 0x30 || payload[0] === 0x32 || payload[0] === 0x05)) {
          return { valid: true, normalized: trimmed, format: 'Litecoin Base58Check' };
        }
        return { valid: false, normalized: trimmed, format: 'litecoin', reason: 'Invalid Litecoin address checksum or version byte' };
      }

      if (slug === 'dogecoin') {
        const payload = b58check.decode(trimmed);
        if (payload.length === 21 && (payload[0] === 0x1e || payload[0] === 0x16)) {
          return { valid: true, normalized: trimmed, format: 'Dogecoin Base58Check' };
        }
        return { valid: false, normalized: trimmed, format: 'dogecoin', reason: 'Invalid Dogecoin address version byte' };
      }
    }

    if (family === 'solana') {
      const pk = new PublicKey(trimmed);
      if (pk.toBytes().length === 32) {
        return { valid: true, normalized: pk.toBase58(), format: 'Solana Ed25519 Base58' };
      }
      return { valid: false, normalized: trimmed, format: 'solana', reason: 'Invalid Solana public key length' };
    }

    if (family === 'tron') {
      if (!trimmed.startsWith('T')) {
        return { valid: false, normalized: trimmed, format: 'tron', reason: 'Tron Base58 addresses must start with T' };
      }
      const payload = b58check.decode(trimmed);
      if (payload.length === 21 && payload[0] === 0x41) {
        return { valid: true, normalized: trimmed, format: 'Tron Base58Check (0x41)' };
      }
      return { valid: false, normalized: trimmed, format: 'tron', reason: 'Invalid Tron checksum' };
    }

    if (family === 'xrpl') {
      if (/^r[1-9A-HJ-NP-Za-km-z]{24,34}$/.test(trimmed)) {
        return { valid: true, normalized: trimmed, format: 'XRPL Classic r-Address' };
      }
      return { valid: false, normalized: trimmed, format: 'xrpl', reason: 'Invalid XRPL classic address format' };
    }

    if (family === 'cardano') {
      if (trimmed.startsWith('addr1') && trimmed.length >= 50) {
        const decoded = bech32.decode(trimmed as `${string}1${string}`, 256);
        if (decoded.prefix === 'addr') {
          return { valid: true, normalized: trimmed, format: 'Cardano Shelley Bech32' };
        }
      }
      return { valid: false, normalized: trimmed, format: 'cardano', reason: 'Invalid Cardano Shelley addr1 Bech32 address' };
    }

    return { valid: false, normalized: trimmed, format: family, reason: 'Unsupported network family' };
  } catch (err) {
    return {
      valid: false,
      normalized: trimmed,
      format: family,
      reason: err instanceof Error ? err.message : 'Checksum verification failed',
    };
  }
}

/**
 * Live network connectivity probe. Never fabricates status. Also verifies EVM chainId.
 */
export async function probeNetwork(network: NetworkRecord): Promise<NetworkProbeResult> {
  const endpoints = getEndpoints(network);
  let lastError: string | null = null;

  for (let idx = 0; idx < endpoints.length; idx++) {
    const endpoint = endpoints[idx];
    const start = Date.now();
    try {
      let blockHeight: string | null = null;
      let blockHash: string | null = null;

      if (network.family === 'evm') {
        const [hexBlock, hexChainId] = (await Promise.all([
          jsonRpcCall(endpoint, 'eth_blockNumber', [], 7000),
          network.chainId ? jsonRpcCall(endpoint, 'eth_chainId', [], 7000) : Promise.resolve(null),
        ])) as [string, string | null];
        if (network.chainId && hexChainId && Number(BigInt(hexChainId)) !== network.chainId) {
          throw new Error(
            `Chain ID mismatch: expected ${network.chainId}, got ${Number(BigInt(hexChainId))}`
          );
        }
        blockHeight = BigInt(hexBlock).toString();
      } else if (network.slug === 'bitcoin' || network.slug === 'litecoin') {
        const base = endpoint.replace(/\/$/, '');
        if (base.includes('blockcypher.com')) {
          const info = (await fetchJsonWithTimeout(base, {}, 7000)) as {
            height?: number;
            hash?: string;
          };
          if (info.height === undefined) throw new Error('Missing BlockCypher chain height');
          blockHeight = String(info.height);
          blockHash = info.hash || null;
        } else if (base.includes('bitcore.io')) {
          const tip = (await fetchJsonWithTimeout(`${base}/block/tip`, {}, 7000)) as {
            height?: number;
            hash?: string;
          };
          if (tip.height === undefined) throw new Error('Missing Bitcore tip height');
          blockHeight = String(tip.height);
          blockHash = tip.hash || null;
        } else if (base.includes('blockchair.com')) {
          const stats = (await fetchJsonWithTimeout(`${base}/stats`, {}, 7000)) as {
            data?: { best_block_height?: number; blocks?: number; best_block_hash?: string };
          };
          const h = stats.data?.best_block_height ?? stats.data?.blocks;
          if (h === undefined) throw new Error('Missing Blockchair best_block_height');
          blockHeight = String(h);
          blockHash = stats.data?.best_block_hash || null;
        } else {
          const heightText = await fetchTextWithTimeout(`${base}/blocks/tip/height`, 7000);
          if (!/^\d+$/.test(heightText.trim())) {
            throw new Error('Unexpected height response');
          }
          blockHeight = heightText.trim();
        }
      } else if (network.slug === 'dogecoin') {
        const base = endpoint.replace(/\/$/, '');
        if (base.includes('bitcore.io')) {
          const tip = (await fetchJsonWithTimeout(`${base}/block/tip`, {}, 7000)) as {
            height?: number;
            hash?: string;
          };
          if (tip.height === undefined) throw new Error('Missing Bitcore tip height');
          blockHeight = String(tip.height);
          blockHash = tip.hash || null;
        } else if (base.includes('blockchair.com')) {
          const stats = (await fetchJsonWithTimeout(`${base}/stats`, {}, 7000)) as {
            data?: { best_block_height?: number; blocks?: number; best_block_hash?: string };
          };
          const h = stats.data?.best_block_height ?? stats.data?.blocks;
          if (h === undefined) throw new Error('Missing Blockchair best_block_height');
          blockHeight = String(h);
          blockHash = stats.data?.best_block_hash || null;
        } else if (base.includes('blockcypher.com')) {
          const info = (await fetchJsonWithTimeout(endpoint, {}, 7000)) as {
            height?: number;
            hash?: string;
          };
          if (info.height === undefined) throw new Error('Missing height');
          blockHeight = String(info.height);
          blockHash = info.hash || null;
        } else if (base.includes('atomicwallet.io')) {
          const info = (await fetchJsonWithTimeout(endpoint, {}, 7000)) as {
            backend?: { blocks?: number };
          };
          if (info.backend?.blocks === undefined) throw new Error('Missing backend.blocks');
          blockHeight = String(info.backend.blocks);
        } else {
          const info = (await fetchJsonWithTimeout(`${base}/getblockcount`, {}, 7000)) as {
            block_count?: number;
          };
          if (info.block_count === undefined) throw new Error('Missing block_count');
          blockHeight = String(info.block_count);
        }
      } else if (network.family === 'solana') {
        const slot = (await jsonRpcCall(endpoint, 'getSlot', [], 7000)) as number;
        blockHeight = String(slot);
      } else if (network.family === 'tron') {
        if (endpoint.includes('publicnode.com')) {
          const hexBlock = (await jsonRpcCall(endpoint, 'eth_blockNumber', [], 7000)) as string;
          blockHeight = BigInt(hexBlock).toString();
        } else {
          const block = (await fetchJsonWithTimeout(
            `${endpoint.replace(/\/$/, '')}/wallet/getnowblock`,
            { method: 'POST', body: '{}' },
            7000
          )) as { blockID?: string; block_header?: { raw_data?: { number?: number } } };
          const num = block.block_header?.raw_data?.number;
          if (num === undefined) throw new Error('Missing Tron block number');
          blockHeight = String(num);
          blockHash = block.blockID || null;
        }
      } else if (network.family === 'xrpl') {
        const resp = (await fetchJsonWithTimeout(
          endpoint,
          {
            method: 'POST',
            body: JSON.stringify({ method: 'ledger_current', params: [{}] }),
          },
          7000
        )) as { result?: { ledger_current_index?: number } };
        const ledger = resp.result?.ledger_current_index;
        if (ledger === undefined) throw new Error('Missing XRPL ledger index');
        blockHeight = String(ledger);
      } else if (network.family === 'cardano') {
        const tip = (await fetchJsonWithTimeout(
          `${endpoint.replace(/\/$/, '')}/tip`,
          {},
          7000
        )) as Array<{ block_no?: number; hash?: string }>;
        if (!Array.isArray(tip) || tip[0]?.block_no === undefined) {
          throw new Error('Missing Cardano tip block_no');
        }
        blockHeight = String(tip[0].block_no);
        blockHash = tip[0].hash || null;
      }

      const latencyMs = Date.now() - start;
      return {
        status: idx === 0 ? (latencyMs > 3500 ? 'degraded' : 'connected') : 'degraded',
        blockHeight,
        blockHash,
        latencyMs,
        usedEndpoint: endpoint,
        error: idx > 0 ? `Primary RPC failed (${lastError}); active on fallback.` : null,
      };
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Connection failed';
    }
  }

  return {
    status: 'disconnected',
    blockHeight: null,
    blockHash: null,
    latencyMs: 0,
    usedEndpoint: endpoints[0] || '',
    error: lastError || 'All configured RPC/Indexer endpoints failed',
  };
}

/**
 * Queries real on-chain balance, nonce/txCount, bytecode & EIP-1967 proxy status with failover.
 */
export async function fetchAddressState(
  network: NetworkRecord,
  address: string
): Promise<FetchedAddressState> {
  return withNetworkFailover(network, async (endpoint) => {
    if (network.family === 'evm') {
      const provider = createEvmProvider(endpoint, network.chainId);
      const [balanceWei, txCount, code] = await Promise.all([
        provider.getBalance(address),
        provider.getTransactionCount(address),
        provider.getCode(address),
      ]);
      const bytecodeInfo = inspectEvmBytecodeSelectors(code);
      let implementationAddress: string | null = null;
      let implementationCodeInfo: BytecodeInspectionResult | undefined;

      if (bytecodeInfo.isContract) {
        const slotVal = await provider
          .getStorage(address, EIP1967_IMPLEMENTATION_SLOT)
          .catch(() => null);
        implementationAddress =
          extractAddressFromStorageSlot(slotVal) ??
          (bytecodeInfo.isMinimalProxyClone ? bytecodeInfo.minimalProxyTarget ?? null : null);
        if (implementationAddress) {
          const implCode = await provider.getCode(implementationAddress).catch(() => '0x');
          implementationCodeInfo = inspectEvmBytecodeSelectors(implCode);
        }
      }

      return {
        address,
        networkSlug: network.slug,
        balanceRaw: balanceWei.toString(),
        balanceFormatted: ethers.formatEther(balanceWei),
        symbol: network.symbol,
        txCount,
        isContract: bytecodeInfo.isContract,
        bytecodeInfo,
        implementationAddress,
        implementationCodeInfo,
        lastActivity: null,
        recentTxHashes: [],
      };
    }

    if (network.slug === 'bitcoin' || network.slug === 'litecoin') {
      const base = endpoint.replace(/\/$/, '');
      if (base.includes('bitcore.io')) {
        const bal = (await fetchJsonWithTimeout(`${base}/address/${address}/balance`, {}, 9000)) as {
          balance?: number;
          confirmed?: number;
        };
        const sats = bal.balance ?? bal.confirmed ?? 0;
        let recentTxHashes: string[] = [];
        try {
          const txs = (await fetchJsonWithTimeout(`${base}/address/${address}?limit=10`, {}, 7000)) as Array<{
            mintTxid?: string;
            spentTxid?: string;
          }>;
          if (Array.isArray(txs)) {
            recentTxHashes = Array.from(
              new Set(txs.map((x) => x.spentTxid || x.mintTxid).filter((h): h is string => Boolean(h)))
            ).slice(0, 10);
          }
        } catch {
          // Optional tx list
        }
        return {
          address,
          networkSlug: network.slug,
          balanceRaw: String(sats),
          balanceFormatted: (sats / 1e8).toFixed(8),
          symbol: network.symbol,
          txCount: recentTxHashes.length || null,
          isContract: false,
          lastActivity: null,
          recentTxHashes,
        };
      }
      if (base.includes('blockcypher.com')) {
        const data = (await fetchJsonWithTimeout(`${base}/addrs/${address}/balance`, {}, 9000)) as {
          final_balance?: number;
          n_tx?: number;
        };
        const sats = data.final_balance ?? 0;
        return {
          address,
          networkSlug: network.slug,
          balanceRaw: String(sats),
          balanceFormatted: (sats / 1e8).toFixed(8),
          symbol: network.symbol,
          txCount: data.n_tx ?? null,
          isContract: false,
          lastActivity: null,
          recentTxHashes: [],
        };
      }

      const data = (await fetchJsonWithTimeout(`${base}/address/${address}`, {}, 9000)) as {
        chain_stats?: { funded_txo_sum?: number; spent_txo_sum?: number; tx_count?: number };
        mempool_stats?: { funded_txo_sum?: number; spent_txo_sum?: number; tx_count?: number };
      };
      const funded = (data.chain_stats?.funded_txo_sum ?? 0) + (data.mempool_stats?.funded_txo_sum ?? 0);
      const spent = (data.chain_stats?.spent_txo_sum ?? 0) + (data.mempool_stats?.spent_txo_sum ?? 0);
      const sats = funded - spent;
      const txCount = (data.chain_stats?.tx_count ?? 0) + (data.mempool_stats?.tx_count ?? 0);

      let recentTxHashes: string[] = [];
      let lastActivity: Date | null = null;
      try {
        const txs = (await fetchJsonWithTimeout(`${base}/address/${address}/txs`, {}, 7000)) as Array<{
          txid: string;
          status?: { block_time?: number };
        }>;
        if (Array.isArray(txs)) {
          recentTxHashes = txs.slice(0, 10).map((t) => t.txid);
          const firstTime = txs[0]?.status?.block_time;
          if (firstTime) lastActivity = new Date(firstTime * 1000);
        }
      } catch {
        // Optional tx list
      }

      return {
        address,
        networkSlug: network.slug,
        balanceRaw: String(sats),
        balanceFormatted: (sats / 1e8).toFixed(8),
        symbol: network.symbol,
        txCount,
        isContract: false,
        lastActivity,
        recentTxHashes,
      };
    }

    if (network.slug === 'dogecoin') {
      const base = endpoint.replace(/\/$/, '');
      if (base.includes('bitcore.io')) {
        const bal = (await fetchJsonWithTimeout(
          `${base}/address/${address}/balance`,
          {},
          9000
        )) as { balance?: number; confirmed?: number };
        const sats = bal.balance ?? bal.confirmed ?? 0;
        let recentTxHashes: string[] = [];
        try {
          const txs = (await fetchJsonWithTimeout(
            `${base}/address/${address}?limit=10`,
            {},
            7000
          )) as Array<{ mintTxid?: string; spentTxid?: string }>;
          if (Array.isArray(txs)) {
            recentTxHashes = Array.from(
              new Set(txs.map((x) => x.spentTxid || x.mintTxid).filter((h): h is string => Boolean(h)))
            ).slice(0, 10);
          }
        } catch {
          // Optional tx list
        }
        return {
          address,
          networkSlug: network.slug,
          balanceRaw: String(sats),
          balanceFormatted: (sats / 1e8).toFixed(8),
          symbol: 'DOGE',
          txCount: recentTxHashes.length || null,
          isContract: false,
          lastActivity: null,
          recentTxHashes,
        };
      }
      if (base.includes('blockchair.com')) {
        const resp = (await fetchJsonWithTimeout(
          `${base}/dashboards/address/${address}`,
          {},
          9000
        )) as {
          data?: Record<
            string,
            {
              address?: { balance?: number; transaction_count?: number };
              transactions?: string[];
            }
          >;
        };
        const entry = resp.data?.[address];
        const sats = entry?.address?.balance ?? 0;
        return {
          address,
          networkSlug: network.slug,
          balanceRaw: String(sats),
          balanceFormatted: (sats / 1e8).toFixed(8),
          symbol: 'DOGE',
          txCount: entry?.address?.transaction_count ?? null,
          isContract: false,
          lastActivity: null,
          recentTxHashes: (entry?.transactions || []).slice(0, 10),
        };
      }
      if (base.includes('blockcypher.com')) {
        const data = (await fetchJsonWithTimeout(
          `${base}/addrs/${address}/balance`,
          {},
          9000
        )) as { final_balance?: number; balance?: number; n_tx?: number };
        const sats = data.final_balance ?? data.balance ?? 0;
        return {
          address,
          networkSlug: network.slug,
          balanceRaw: String(sats),
          balanceFormatted: (sats / 1e8).toFixed(8),
          symbol: 'DOGE',
          txCount: data.n_tx ?? null,
          isContract: false,
          lastActivity: null,
          recentTxHashes: [],
        };
      }
      if (base.includes('atomicwallet.io')) {
        const data = (await fetchJsonWithTimeout(`${base}/address/${address}`, {}, 9000)) as {
          balance?: string;
          txs?: number;
          txids?: string[];
        };
        const sats = Number(data.balance ?? '0');
        return {
          address,
          networkSlug: network.slug,
          balanceRaw: String(sats),
          balanceFormatted: (sats / 1e8).toFixed(8),
          symbol: 'DOGE',
          txCount: data.txs ?? null,
          isContract: false,
          lastActivity: null,
          recentTxHashes: data.txids?.slice(0, 10) ?? [],
        };
      }
      const data = (await fetchJsonWithTimeout(`${base}/address/balance/${address}`, {}, 8000)) as {
        balance?: string;
      };
      const bal = data.balance ?? '0';
      return {
        address,
        networkSlug: network.slug,
        balanceRaw: bal,
        balanceFormatted: bal,
        symbol: 'DOGE',
        txCount: null,
        isContract: false,
        lastActivity: null,
        recentTxHashes: [],
      };
    }

    if (network.family === 'solana') {
      const balRes = (await jsonRpcCall(endpoint, 'getBalance', [address])) as { value?: number };
      const lamports = balRes?.value ?? 0;
      const sigs = (await jsonRpcCall(endpoint, 'getSignaturesForAddress', [address, { limit: 10 }])) as Array<{
        signature: string;
        blockTime?: number | null;
      }>;
      return {
        address,
        networkSlug: network.slug,
        balanceRaw: String(lamports),
        balanceFormatted: (lamports / 1e9).toFixed(9),
        symbol: 'SOL',
        txCount: Array.isArray(sigs) ? sigs.length : null,
        isContract: false,
        lastActivity: sigs?.[0]?.blockTime ? new Date(sigs[0].blockTime * 1000) : null,
        recentTxHashes: Array.isArray(sigs) ? sigs.map((s) => s.signature) : [],
      };
    }

    if (network.family === 'tron') {
      if (endpoint.includes('publicnode.com')) {
        // Fallback EVM-style query not applicable to T-addresses; skip to fail or use TronGrid
        throw new Error('Tron account REST requires TronGrid HTTP API');
      }
      const base = endpoint.replace(/\/$/, '');
      const acc = (await fetchJsonWithTimeout(
        `${base}/v1/accounts/${address}`,
        {},
        8000
      )) as { data?: Array<{ balance?: number }> };
      const sun = acc.data?.[0]?.balance ?? 0;
      return {
        address,
        networkSlug: network.slug,
        balanceRaw: String(sun),
        balanceFormatted: (sun / 1e6).toFixed(6),
        symbol: 'TRX',
        txCount: null,
        isContract: false,
        lastActivity: null,
        recentTxHashes: [],
      };
    }

    if (network.family === 'xrpl') {
      const resp = (await fetchJsonWithTimeout(
        endpoint,
        {
          method: 'POST',
          body: JSON.stringify({
            method: 'account_info',
            params: [{ account: address, ledger_index: 'validated' }],
          }),
        },
        8000
      )) as { result?: { account_data?: { Balance?: string; Sequence?: number } } };
      const drops = resp.result?.account_data?.Balance ?? '0';
      return {
        address,
        networkSlug: network.slug,
        balanceRaw: drops,
        balanceFormatted: (Number(drops) / 1e6).toFixed(6),
        symbol: 'XRP',
        txCount: resp.result?.account_data?.Sequence ?? 0,
        isContract: false,
        lastActivity: null,
        recentTxHashes: [],
      };
    }

    if (network.family === 'cardano') {
      const base = endpoint.replace(/\/$/, '');
      const info = (await fetchJsonWithTimeout(
        `${base}/address_info`,
        {
          method: 'POST',
          body: JSON.stringify({ _addresses: [address] }),
        },
        9000
      )) as Array<{ balance?: string }>;
      const lovelace = Number(info?.[0]?.balance ?? '0');
      return {
        address,
        networkSlug: network.slug,
        balanceRaw: String(lovelace),
        balanceFormatted: (lovelace / 1e6).toFixed(6),
        symbol: 'ADA',
        txCount: null,
        isContract: false,
        lastActivity: null,
        recentTxHashes: [],
      };
    }

    throw new Error(`Address query not supported for family ${network.family}`);
  });
}

const ERC20_TRANSFER_TOPIC =
  '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';

async function inspectEvmTransactionObject(
  network: NetworkRecord,
  provider: ethers.JsonRpcProvider,
  tx: ethers.TransactionResponse,
  receipt: ethers.TransactionReceipt | null,
  blockTimestamp?: number | null
): Promise<FetchedTransactionData> {
  const explorerUrl = buildExplorerTxUrl(network, tx.hash);
  let txDate: Date | null = blockTimestamp ? new Date(blockTimestamp * 1000) : null;
  if (!txDate && tx.blockNumber !== null) {
    try {
      const blk = await provider.getBlock(tx.blockNumber);
      if (blk?.timestamp) txDate = new Date(blk.timestamp * 1000);
    } catch {
      // Non-fatal
    }
  }

  let sourceAddress = tx.from;
  let destinationAddress = tx.to || '0x0000000000000000000000000000000000000000';
  let tokenContract: string | null = null;
  let tokenSymbol = network.symbol;
  let amountRaw = tx.value.toString();
  let amountFormatted = ethers.formatEther(tx.value);
  const evidenceSources = ['eth_getTransactionByHash', 'eth_getTransactionReceipt'];

  // Inspect ERC-20 / BEP-20 Transfer logs
  let tokenLogsCount = 0;
  let destTokenBalFormatted: string | null = null;
  if (receipt?.logs?.length) {
    const transferLogs = receipt.logs.filter(
      (l) => l.topics[0]?.toLowerCase() === ERC20_TRANSFER_TOPIC && l.topics.length >= 3
    );
    tokenLogsCount = transferLogs.length;
    if (transferLogs.length > 0 && tx.value === 0n) {
      const transferLog = transferLogs[0];
      tokenContract = transferLog.address;
      sourceAddress = ethers.getAddress('0x' + transferLog.topics[1].slice(26));
      destinationAddress = ethers.getAddress('0x' + transferLog.topics[2].slice(26));
      const val = BigInt(transferLog.data);
      amountRaw = val.toString();

      try {
        const erc20 = new ethers.Contract(
          tokenContract,
          [
            'function symbol() view returns (string)',
            'function decimals() view returns (uint8)',
            'function balanceOf(address) view returns (uint256)',
          ],
          provider
        );
        const [sym, dec, destTokBal] = await Promise.all([
          erc20.symbol().catch(() => 'ERC20'),
          erc20.decimals().catch(() => 18),
          destinationAddress && ethers.isAddress(destinationAddress)
            ? (erc20.balanceOf(destinationAddress) as Promise<bigint>).catch(() => null)
            : Promise.resolve(null),
        ]);
        tokenSymbol = String(sym);
        const decNum = Number(dec);
        amountFormatted = ethers.formatUnits(val, decNum);
        if (destTokBal !== null) {
          destTokenBalFormatted = `${ethers.formatUnits(destTokBal, decNum)} ${tokenSymbol}`;
        }
        evidenceSources.push('erc20_transfer_log');
      } catch {
        tokenSymbol = 'ERC20';
        amountFormatted = ethers.formatUnits(val, 18);
      }
    }
  }

  let destCodeInfo: BytecodeInspectionResult | undefined;
  let implementationAddress: string | null = null;
  let implementationCodeInfo: BytecodeInspectionResult | undefined;
  let destBalStr = destTokenBalFormatted ?? '0';
  let destTxCount: number | null = null;

  if (destinationAddress && ethers.isAddress(destinationAddress)) {
    const [code, bal, nonce] = await Promise.all([
      provider.getCode(destinationAddress).catch(() => '0x'),
      provider.getBalance(destinationAddress).catch(() => 0n),
      provider.getTransactionCount(destinationAddress).catch(() => null),
    ]);
    destCodeInfo = inspectEvmBytecodeSelectors(code);
    if (!destTokenBalFormatted) {
      destBalStr = ethers.formatEther(bal);
    }
    destTxCount = nonce;
    evidenceSources.push('eth_getCode', 'eth_getBalance', 'eth_getTransactionCount');

    if (destCodeInfo.isEip7702DelegatedEoa) {
      evidenceSources.push('eip7702_delegated_eoa');
    } else if (destCodeInfo.isContract) {
      const slotVal = await provider
        .getStorage(destinationAddress, EIP1967_IMPLEMENTATION_SLOT)
        .catch(() => null);
      const eip1967Addr = extractAddressFromStorageSlot(slotVal);
      implementationAddress =
        eip1967Addr ??
        (destCodeInfo.isMinimalProxyClone ? destCodeInfo.minimalProxyTarget ?? null : null);
      if (implementationAddress) {
        const implCode = await provider.getCode(implementationAddress).catch(() => '0x');
        implementationCodeInfo = inspectEvmBytecodeSelectors(implCode);
        evidenceSources.push(
          eip1967Addr ? 'eip1967_implementation_slot' : 'eip1167_minimal_proxy_clone'
        );
      }
    }
  }

  const hasNonZeroSig = Boolean(
    tx.signature && BigInt(tx.signature.r) !== 0n && BigInt(tx.signature.s) !== 0n
  );

  let zHex: string | undefined;
  if (hasNonZeroSig) {
    zHex = computeEvmTransactionZ({
      type: tx.type,
      to: tx.to,
      nonce: tx.nonce,
      gasLimit: tx.gasLimit,
      gasPrice: tx.gasPrice,
      maxPriorityFeePerGas: tx.maxPriorityFeePerGas,
      maxFeePerGas: tx.maxFeePerGas,
      data: tx.data,
      value: tx.value,
      chainId: tx.chainId,
      accessList: tx.accessList,
    });
  }

  const sig =
    hasNonZeroSig && tx.signature
      ? [
          {
            r: normalizeHex32(tx.signature.r),
            s: normalizeHex32(tx.signature.s),
            z: zHex,
            txHash: tx.hash,
            signerAddress: tx.from,
          },
        ]
      : undefined;

  return {
    txHash: tx.hash,
    networkSlug: network.slug,
    found: true,
    sourceAddress,
    destinationAddress,
    tokenContract,
    tokenSymbol,
    amountRaw,
    amountFormatted,
    txDate,
    blockNumber: tx.blockNumber !== null ? String(tx.blockNumber) : null,
    blockHash: tx.blockHash || null,
    txStatus: receipt ? (receipt.status === 1 ? 'success' : 'failed') : 'pending',
    calldata: tx.data,
    destinationCodeInfo: destCodeInfo,
    implementationAddress,
    implementationCodeInfo,
    destinationBalance: destBalStr,
    destinationTxCount: destTxCount,
    signatures: sig,
    rawMeta: {
      receiptLogsCount: receipt?.logs?.length ?? 0,
      tokenLogsCount,
      txType: tx.type,
      gasUsed: receipt?.gasUsed?.toString() ?? null,
    },
    evidenceSources,
    explorerUrl,
  };
}

/**
 * Fetches full on-chain transaction details, receipt, destination state, and signature values.
 */
export async function fetchTransactionDetails(
  network: NetworkRecord,
  txHash: string
): Promise<FetchedTransactionData> {
  const explorerUrl = buildExplorerTxUrl(network, txHash);

  return withNetworkFailover(network, async (endpoint) => {
    if (network.family === 'evm') {
      const provider = createEvmProvider(endpoint, network.chainId);
      const [tx, receipt] = await Promise.all([
        provider.getTransaction(txHash),
        provider.getTransactionReceipt(txHash),
      ]);

      if (!tx) {
        return {
          txHash,
          networkSlug: network.slug,
          found: false,
          sourceAddress: '',
          destinationAddress: '',
          tokenContract: null,
          tokenSymbol: network.symbol,
          amountRaw: '0',
          amountFormatted: '0',
          txDate: null,
          blockNumber: null,
          txStatus: 'unknown',
          calldata: null,
          explorerUrl,
        };
      }

      return inspectEvmTransactionObject(network, provider, tx, receipt);
    }

    if (network.slug === 'bitcoin' || network.slug === 'litecoin') {
      const base = endpoint.replace(/\/$/, '');
      if (base.includes('bitcore.io')) {
        const [txMeta, coins] = await Promise.all([
          fetchJsonWithTimeout(`${base}/tx/${txHash}`, {}, 9000) as Promise<{
            txid?: string;
            blockHeight?: number;
            blockHash?: string;
            blockTime?: string;
            confirmations?: number;
          }>,
          fetchJsonWithTimeout(`${base}/tx/${txHash}/coins`, {}, 9000) as Promise<{
            inputs?: Array<{ address?: string; coinbase?: boolean; value?: number }>;
            outputs?: Array<{ address?: string; value?: number }>;
          }>,
        ]);
        if (!txMeta?.txid) {
          return {
            txHash,
            networkSlug: network.slug,
            found: false,
            sourceAddress: '',
            destinationAddress: '',
            tokenContract: null,
            tokenSymbol: network.symbol,
            amountRaw: '0',
            amountFormatted: '0',
            txDate: null,
            blockNumber: null,
            txStatus: 'unknown',
            calldata: null,
            explorerUrl,
          };
        }
        const sourceAddress = coins.inputs?.[0]?.address || 'coinbase/unknown';
        const primaryOut = coins.outputs?.[0];
        const destinationAddress = primaryOut?.address || 'script/unknown';
        const sats = primaryOut?.value ?? 0;
        return {
          txHash: txMeta.txid,
          networkSlug: network.slug,
          found: true,
          sourceAddress,
          destinationAddress,
          tokenContract: null,
          tokenSymbol: network.symbol,
          amountRaw: String(sats),
          amountFormatted: (sats / 1e8).toFixed(8),
          txDate: txMeta.blockTime ? new Date(txMeta.blockTime) : null,
          blockNumber: txMeta.blockHeight ? String(txMeta.blockHeight) : null,
          blockHash: txMeta.blockHash || null,
          confirmations: txMeta.confirmations ?? 0,
          txStatus: (txMeta.confirmations ?? 0) > 0 || Boolean(txMeta.blockHeight) ? 'success' : 'pending',
          calldata: null,
          evidenceSources: ['bitcore_utxo_tx'],
          explorerUrl,
        };
      }
      if (base.includes('blockcypher.com')) {
        const tx = (await fetchJsonWithTimeout(`${base}/txs/${txHash}`, {}, 9000)) as {
          hash: string;
          inputs?: Array<{ addresses?: string[] }>;
          outputs?: Array<{ addresses?: string[]; value?: number }>;
          confirmations?: number;
          block_height?: number;
          confirmed?: string;
        };
        const sourceAddress = tx.inputs?.[0]?.addresses?.[0] || 'coinbase/unknown';
        const out = tx.outputs?.[0];
        const destinationAddress = out?.addresses?.[0] || 'OP_RETURN/script';
        const sats = out?.value ?? 0;
        return {
          txHash: tx.hash,
          networkSlug: network.slug,
          found: true,
          sourceAddress,
          destinationAddress,
          tokenContract: null,
          tokenSymbol: network.symbol,
          amountRaw: String(sats),
          amountFormatted: (sats / 1e8).toFixed(8),
          txDate: tx.confirmed ? new Date(tx.confirmed) : null,
          blockNumber: tx.block_height ? String(tx.block_height) : null,
          txStatus: (tx.confirmations ?? 0) > 0 ? 'success' : 'pending',
          confirmations: tx.confirmations ?? 0,
          calldata: null,
          evidenceSources: ['blockcypher_tx'],
          explorerUrl,
        };
      }

      const tx = (await fetchJsonWithTimeout(`${base}/tx/${txHash}`, {}, 9000)) as {
        txid: string;
        vin?: Array<{
          scriptsig?: string;
          witness?: string[];
          prevout?: { scriptpubkey_address?: string; value?: number };
        }>;
        vout?: Array<{ scriptpubkey_address?: string; scriptpubkey_type?: string; value?: number }>;
        status?: { confirmed?: boolean; block_height?: number; block_time?: number };
      };
      const sourceAddress = tx.vin?.[0]?.prevout?.scriptpubkey_address || 'coinbase/unknown';
      const opReturnBurnOut = tx.vout?.find(
        (v) => v.scriptpubkey_type === 'nulldata' && (v.value ?? 0) > 0
      );
      const primaryOut = opReturnBurnOut || tx.vout?.[0];
      const destinationAddress =
        opReturnBurnOut
          ? '0x000000000000000000000000000000000000dead'
          : primaryOut?.scriptpubkey_address || 'OP_RETURN/script';
      const sats = primaryOut?.value ?? 0;

      // Extract real ASN.1 DER ECDSA (r, s) coordinates from P2WPKH witness or P2PKH scriptSig
      const utxoSigs: Array<{ r: string; s: string; txHash: string; signerAddress?: string }> = [];
      for (const vin of tx.vin || []) {
        const signerAddr = vin.prevout?.scriptpubkey_address;
        if (vin.witness?.[0]) {
          const parsedSig = parseDerEcdsaSignatureHex(vin.witness[0]);
          if (parsedSig) {
            utxoSigs.push({ ...parsedSig, txHash: tx.txid, signerAddress: signerAddr });
          }
        } else if (vin.scriptsig && vin.scriptsig.length > 20) {
          // Skip leading pushdata length byte for P2PKH scriptSig
          const parsedSig = parseDerEcdsaSignatureHex(vin.scriptsig.slice(2));
          if (parsedSig) {
            utxoSigs.push({ ...parsedSig, txHash: tx.txid, signerAddress: signerAddr });
          }
        }
      }

      let destState: FetchedAddressState | null = null;
      if (destinationAddress && !destinationAddress.includes('/')) {
        try {
          destState = await fetchAddressState(network, destinationAddress);
        } catch {
          // Non-fatal
        }
      }

      return {
        txHash: tx.txid,
        networkSlug: network.slug,
        found: true,
        sourceAddress,
        destinationAddress,
        tokenContract: null,
        tokenSymbol: network.symbol,
        amountRaw: String(sats),
        amountFormatted: (sats / 1e8).toFixed(8),
        txDate: tx.status?.block_time ? new Date(tx.status.block_time * 1000) : null,
        blockNumber: tx.status?.block_height ? String(tx.status.block_height) : null,
        txStatus: tx.status?.confirmed ? 'success' : 'pending',
        calldata: null,
        destinationBalance: destState?.balanceFormatted,
        destinationTxCount: destState?.txCount ?? null,
        destinationLastActivity: destState?.lastActivity ?? null,
        signatures: utxoSigs.length > 0 ? utxoSigs : undefined,
        evidenceSources: ['esplora_tx_api'],
        explorerUrl,
      };
    }

    if (network.slug === 'dogecoin') {
      const base = endpoint.replace(/\/$/, '');
      if (base.includes('bitcore.io')) {
        const [txMeta, coins] = await Promise.all([
          fetchJsonWithTimeout(`${base}/tx/${txHash}`, {}, 9000) as Promise<{
            txid?: string;
            blockHeight?: number;
            blockHash?: string;
            blockTime?: string;
            confirmations?: number;
          }>,
          fetchJsonWithTimeout(`${base}/tx/${txHash}/coins`, {}, 9000) as Promise<{
            inputs?: Array<{ address?: string; coinbase?: boolean; value?: number }>;
            outputs?: Array<{ address?: string; value?: number }>;
          }>,
        ]);
        if (!txMeta?.txid) {
          return {
            txHash,
            networkSlug: network.slug,
            found: false,
            sourceAddress: '',
            destinationAddress: '',
            tokenContract: null,
            tokenSymbol: 'DOGE',
            amountRaw: '0',
            amountFormatted: '0',
            txDate: null,
            blockNumber: null,
            txStatus: 'unknown',
            calldata: null,
            explorerUrl,
          };
        }
        const sourceAddress = coins.inputs?.[0]?.address || 'coinbase/unknown';
        const primaryOut = coins.outputs?.[0];
        const destinationAddress = primaryOut?.address || 'script/unknown';
        const sats = primaryOut?.value ?? 0;

        let destState: FetchedAddressState | null = null;
        if (destinationAddress && !destinationAddress.includes('/')) {
          try {
            destState = await fetchAddressState(network, destinationAddress);
          } catch {
            // Non-fatal
          }
        }

        return {
          txHash: txMeta.txid,
          networkSlug: network.slug,
          found: true,
          sourceAddress,
          destinationAddress,
          tokenContract: null,
          tokenSymbol: 'DOGE',
          amountRaw: String(sats),
          amountFormatted: (sats / 1e8).toFixed(8),
          txDate: txMeta.blockTime ? new Date(txMeta.blockTime) : null,
          blockNumber: txMeta.blockHeight ? String(txMeta.blockHeight) : null,
          blockHash: txMeta.blockHash || null,
          confirmations: txMeta.confirmations ?? 0,
          txStatus: (txMeta.confirmations ?? 0) > 0 || Boolean(txMeta.blockHeight) ? 'success' : 'pending',
          calldata: null,
          destinationBalance: destState?.balanceFormatted,
          destinationTxCount: destState?.txCount ?? null,
          evidenceSources: ['bitcore_doge_tx'],
          explorerUrl,
        };
      }

      if (base.includes('blockchair.com')) {
        const resp = (await fetchJsonWithTimeout(
          `${base}/dashboards/transaction/${txHash}`,
          {},
          9000
        )) as {
          data?: Record<
            string,
            {
              transaction?: { hash?: string; block_id?: number; time?: string };
              inputs?: Array<{ recipient?: string }>;
              outputs?: Array<{ recipient?: string; value?: number }>;
            }
          >;
        };
        const entry = resp.data?.[txHash];
        if (!entry?.transaction?.hash) {
          return {
            txHash,
            networkSlug: network.slug,
            found: false,
            sourceAddress: '',
            destinationAddress: '',
            tokenContract: null,
            tokenSymbol: 'DOGE',
            amountRaw: '0',
            amountFormatted: '0',
            txDate: null,
            blockNumber: null,
            txStatus: 'unknown',
            calldata: null,
            explorerUrl,
          };
        }
        const sourceAddress = entry.inputs?.[0]?.recipient || 'coinbase/unknown';
        const primaryOut = entry.outputs?.[0];
        const destinationAddress = primaryOut?.recipient || 'script/unknown';
        const sats = primaryOut?.value ?? 0;

        return {
          txHash: entry.transaction.hash,
          networkSlug: network.slug,
          found: true,
          sourceAddress,
          destinationAddress,
          tokenContract: null,
          tokenSymbol: 'DOGE',
          amountRaw: String(sats),
          amountFormatted: (sats / 1e8).toFixed(8),
          txDate: entry.transaction.time ? new Date(entry.transaction.time + 'Z') : null,
          blockNumber:
            entry.transaction.block_id && entry.transaction.block_id > 0
              ? String(entry.transaction.block_id)
              : null,
          confirmations: entry.transaction.block_id && entry.transaction.block_id > 0 ? 1 : 0,
          txStatus: entry.transaction.block_id && entry.transaction.block_id > 0 ? 'success' : 'pending',
          calldata: null,
          evidenceSources: ['blockchair_doge_tx'],
          explorerUrl,
        };
      }

      if (!base.includes('blockcypher.com')) {
        throw new Error('Dogecoin transaction lookup requires Bitcore, Blockchair, or BlockCypher endpoint');
      }
      const tx = (await fetchJsonWithTimeout(`${base}/txs/${txHash}`, {}, 9000)) as {
        hash?: string;
        inputs?: Array<{ addresses?: string[] }>;
        outputs?: Array<{ addresses?: string[]; value?: number }>;
        confirmations?: number;
        block_height?: number;
        confirmed?: string;
      };
      if (!tx.hash) {
        return {
          txHash,
          networkSlug: network.slug,
          found: false,
          sourceAddress: '',
          destinationAddress: '',
          tokenContract: null,
          tokenSymbol: 'DOGE',
          amountRaw: '0',
          amountFormatted: '0',
          txDate: null,
          blockNumber: null,
          txStatus: 'unknown',
          calldata: null,
          explorerUrl,
        };
      }
      const sourceAddress = tx.inputs?.[0]?.addresses?.[0] || 'coinbase/unknown';
      const primaryOut = tx.outputs?.[0];
      const destinationAddress = primaryOut?.addresses?.[0] || 'script/unknown';
      const sats = primaryOut?.value ?? 0;

      let destState: FetchedAddressState | null = null;
      if (destinationAddress && !destinationAddress.includes('/')) {
        try {
          destState = await fetchAddressState(network, destinationAddress);
        } catch {
          // Non-fatal
        }
      }

      return {
        txHash: tx.hash,
        networkSlug: network.slug,
        found: true,
        sourceAddress,
        destinationAddress,
        tokenContract: null,
        tokenSymbol: 'DOGE',
        amountRaw: String(sats),
        amountFormatted: (sats / 1e8).toFixed(8),
        txDate: tx.confirmed ? new Date(tx.confirmed) : null,
        blockNumber: tx.block_height ? String(tx.block_height) : null,
        confirmations: tx.confirmations ?? 0,
        txStatus: (tx.confirmations ?? 0) > 0 ? 'success' : 'pending',
        calldata: null,
        destinationBalance: destState?.balanceFormatted,
        destinationTxCount: destState?.txCount ?? null,
        evidenceSources: ['blockcypher_doge_tx'],
        explorerUrl,
      };
    }

    if (network.family === 'xrpl') {
      const resp = (await fetchJsonWithTimeout(
        endpoint,
        {
          method: 'POST',
          body: JSON.stringify({
            method: 'tx',
            params: [{ transaction: txHash, binary: false }],
          }),
        },
        9000
      )) as {
        result?: {
          Account?: string;
          Destination?: string;
          DestinationTag?: number;
          Amount?: string | { value?: string; currency?: string };
          TransactionType?: string;
          validated?: boolean;
          ledger_index?: number;
          meta?: { TransactionResult?: string };
        };
      };

      const r = resp.result;
      if (!r || !r.Account) {
        return {
          txHash,
          networkSlug: network.slug,
          found: false,
          sourceAddress: '',
          destinationAddress: '',
          tokenContract: null,
          tokenSymbol: 'XRP',
          amountRaw: '0',
          amountFormatted: '0',
          txDate: null,
          blockNumber: null,
          txStatus: 'unknown',
          calldata: null,
          explorerUrl,
        };
      }

      const isDrops = typeof r.Amount === 'string';
      const iouAmount =
        !isDrops && typeof r.Amount === 'object' && r.Amount !== null ? r.Amount : null;
      const raw = isDrops ? (r.Amount as string) : iouAmount?.value ?? '0';
      const formatted = isDrops ? (Number(raw) / 1e6).toFixed(6) : raw;
      const sym = isDrops ? 'XRP' : iouAmount?.currency ?? 'IOU';

      return {
        txHash,
        networkSlug: network.slug,
        found: true,
        sourceAddress: r.Account,
        destinationAddress: r.Destination || '',
        tokenContract: null,
        tokenSymbol: sym,
        amountRaw: raw,
        amountFormatted: formatted,
        txDate: null,
        blockNumber: r.ledger_index ? String(r.ledger_index) : null,
        txStatus: r.meta?.TransactionResult === 'tesSUCCESS' ? 'success' : 'failed',
        calldata: null,
        rawMeta: {
          transactionType: r.TransactionType,
          destinationTag: r.DestinationTag ?? null,
          transactionResult: r.meta?.TransactionResult,
        },
        evidenceSources: ['xrpl_tx_method'],
        explorerUrl,
      };
    }

    if (network.family === 'solana') {
      const tx = (await jsonRpcCall(endpoint, 'getTransaction', [
        txHash,
        { encoding: 'jsonParsed', maxSupportedTransactionVersion: 1 },
      ])) as {
        slot?: number;
        blockTime?: number | null;
        meta?: { err?: unknown; preBalances?: number[]; postBalances?: number[] };
        transaction?: { message?: { accountKeys?: Array<string | { pubkey: string }> } };
      } | null;

      if (!tx) {
        return {
          txHash,
          networkSlug: network.slug,
          found: false,
          sourceAddress: '',
          destinationAddress: '',
          tokenContract: null,
          tokenSymbol: 'SOL',
          amountRaw: '0',
          amountFormatted: '0',
          txDate: null,
          blockNumber: null,
          txStatus: 'unknown',
          calldata: null,
          explorerUrl,
        };
      }

      const keys = (tx.transaction?.message?.accountKeys || []).map((k) =>
        typeof k === 'string' ? k : k.pubkey
      );
      const sourceAddress = keys[0] || '';
      const preBals = tx.meta?.preBalances || [];
      const postBals = tx.meta?.postBalances || [];
      let bestIdx = 1;
      let bestDelta = Math.max(0, (postBals[1] ?? 0) - (preBals[1] ?? 0));
      for (let idx = 1; idx < keys.length; idx++) {
        const d = (postBals[idx] ?? 0) - (preBals[idx] ?? 0);
        if (d > bestDelta) {
          bestDelta = d;
          bestIdx = idx;
        }
      }
      const destinationAddress = keys[bestIdx] || keys[1] || '';
      const delta = bestDelta;

      return {
        txHash,
        networkSlug: network.slug,
        found: true,
        sourceAddress,
        destinationAddress,
        tokenContract: null,
        tokenSymbol: 'SOL',
        amountRaw: String(delta),
        amountFormatted: (delta / 1e9).toFixed(9),
        txDate: tx.blockTime ? new Date(tx.blockTime * 1000) : null,
        blockNumber: tx.slot ? String(tx.slot) : null,
        txStatus: tx.meta?.err ? 'failed' : 'success',
        calldata: null,
        evidenceSources: ['solana_getTransaction'],
        explorerUrl,
      };
    }

    if (network.family === 'tron') {
      if (endpoint.includes('publicnode.com')) {
        throw new Error('Tron native transaction API requires TronGrid REST');
      }
      const base = endpoint.replace(/\/$/, '');
      const [tx, info] = (await Promise.all([
        fetchJsonWithTimeout(`${base}/wallet/gettransactionbyid`, {
          method: 'POST',
          body: JSON.stringify({ value: txHash }),
        }),
        fetchJsonWithTimeout(`${base}/wallet/gettransactioninfobyid`, {
          method: 'POST',
          body: JSON.stringify({ value: txHash }),
        }).catch(() => ({})),
      ])) as [
        {
          txID?: string;
          ret?: Array<{ contractRet?: string }>;
          raw_data?: {
            timestamp?: number;
            contract?: Array<{
              type?: string;
              parameter?: {
                value?: { owner_address?: string; to_address?: string; contract_address?: string; amount?: number };
              };
            }>;
          };
        },
        { blockNumber?: number; blockTimeStamp?: number }
      ];

      if (!tx || !tx.txID) {
        return {
          txHash,
          networkSlug: network.slug,
          found: false,
          sourceAddress: '',
          destinationAddress: '',
          tokenContract: null,
          tokenSymbol: 'TRX',
          amountRaw: '0',
          amountFormatted: '0',
          txDate: null,
          blockNumber: null,
          txStatus: 'unknown',
          calldata: null,
          explorerUrl,
        };
      }

      const c = tx.raw_data?.contract?.[0];
      const val = c?.parameter?.value;
      const src = val?.owner_address ? tronHexToBase58(val.owner_address) : '';
      const dst = val?.to_address
        ? tronHexToBase58(val.to_address)
        : val?.contract_address
        ? tronHexToBase58(val.contract_address)
        : '';
      const sun = val?.amount ?? 0;
      const contractRet = tx.ret?.[0]?.contractRet;

      return {
        txHash: tx.txID,
        networkSlug: network.slug,
        found: true,
        sourceAddress: src,
        destinationAddress: dst,
        tokenContract: val?.contract_address ? tronHexToBase58(val.contract_address) : null,
        tokenSymbol: 'TRX',
        amountRaw: String(sun),
        amountFormatted: (sun / 1e6).toFixed(6),
        txDate: (info.blockTimeStamp || tx.raw_data?.timestamp)
          ? new Date(info.blockTimeStamp || tx.raw_data!.timestamp!)
          : null,
        blockNumber: info.blockNumber ? String(info.blockNumber) : null,
        txStatus: contractRet === 'SUCCESS' || !contractRet ? 'success' : 'failed',
        calldata: null,
        rawMeta: { contractType: c?.type, contractRet },
        evidenceSources: ['trongrid_gettransactionbyid'],
        explorerUrl,
      };
    }

    if (network.family === 'cardano') {
      const base = endpoint.replace(/\/$/, '');
      const list = (await fetchJsonWithTimeout(
        `${base}/tx_info`,
        {
          method: 'POST',
          body: JSON.stringify({ _tx_hashes: [txHash] }),
        },
        9000
      )) as Array<{
        tx_hash?: string;
        block_height?: number;
        block_hash?: string;
        tx_timestamp?: number;
        total_output?: string;
        inputs?: Array<{ payment_addr?: { bech32?: string } }>;
        outputs?: Array<{ payment_addr?: { bech32?: string }; value?: string }>;
      }>;

      const tx = list?.[0];
      if (!tx || !tx.tx_hash) {
        return {
          txHash,
          networkSlug: network.slug,
          found: false,
          sourceAddress: '',
          destinationAddress: '',
          tokenContract: null,
          tokenSymbol: 'ADA',
          amountRaw: '0',
          amountFormatted: '0',
          txDate: null,
          blockNumber: null,
          txStatus: 'unknown',
          calldata: null,
          explorerUrl,
        };
      }

      const sourceAddress = tx.inputs?.[0]?.payment_addr?.bech32 || '';
      const out = tx.outputs?.[0];
      const destinationAddress = out?.payment_addr?.bech32 || '';
      const lovelace = Number(out?.value ?? tx.total_output ?? '0');

      return {
        txHash: tx.tx_hash,
        networkSlug: network.slug,
        found: true,
        sourceAddress,
        destinationAddress,
        tokenContract: null,
        tokenSymbol: 'ADA',
        amountRaw: String(lovelace),
        amountFormatted: (lovelace / 1e6).toFixed(6),
        txDate: tx.tx_timestamp ? new Date(tx.tx_timestamp * 1000) : null,
        blockNumber: tx.block_height ? String(tx.block_height) : null,
        blockHash: tx.block_hash || null,
        txStatus: 'success',
        calldata: null,
        evidenceSources: ['koios_tx_info'],
        explorerUrl,
      };
    }

    throw new Error(`Transaction inspection not supported for ${network.slug}`);
  });
}

/**
 * Pulls a batch of REAL transactions from a specific block (if blockNumber is given) or latest block.
 * Fetches real receipts & token logs — never hardcodes txStatus or skips supported chains.
 */
export async function fetchRecentBlockTransactions(
  network: NetworkRecord,
  limit = 6,
  targetBlockNumber?: number
): Promise<FetchedBlockBatch> {
  return withNetworkFailover(network, async (endpoint) => {
    if (network.family === 'evm') {
      const provider = createEvmProvider(endpoint, network.chainId);
      const latestNum = await provider.getBlockNumber();
      const blockNum = targetBlockNumber !== undefined ? targetBlockNumber : latestNum;

      interface NormalizedBlockTx {
        hash: string;
        from: string;
        to: string | null;
        value: bigint;
        data: string;
        nonce: number;
        type: number | null;
        gasLimit: bigint;
        gasPrice: bigint | null;
        maxPriorityFeePerGas: bigint | null;
        maxFeePerGas: bigint | null;
        chainId: bigint;
        accessList: ethers.AccessListish | null;
        blockNumber: number | null;
        blockHash: string | null;
        signature: { r: string; s: string } | null;
      }

      let blockMeta: {
        number: number;
        hash: string | null;
        parentHash: string | null;
        timestamp: number;
      } | null = null;
      let allTxs: NormalizedBlockTx[] = [];

      try {
        const block = await provider.getBlock(blockNum, true);
        if (block) {
          blockMeta = {
            number: block.number,
            hash: block.hash || null,
            parentHash: block.parentHash || null,
            timestamp: block.timestamp,
          };
          allTxs = (block.prefetchedTransactions || []).map((t) => ({
            hash: t.hash,
            from: t.from,
            to: t.to ?? null,
            value: t.value,
            data: t.data || '0x',
            nonce: t.nonce,
            type: t.type ?? null,
            gasLimit: t.gasLimit,
            gasPrice: t.gasPrice ?? null,
            maxPriorityFeePerGas: t.maxPriorityFeePerGas ?? null,
            maxFeePerGas: t.maxFeePerGas ?? null,
            chainId: t.chainId,
            accessList: t.accessList ?? null,
            blockNumber: t.blockNumber ?? block.number,
            blockHash: t.blockHash ?? block.hash ?? null,
            signature: t.signature ? { r: t.signature.r, s: t.signature.s } : null,
          }));
        }
      } catch {
        // OP Mainnet / Arbitrum L1-deposit transactions (type 0x7e) have nonce=null which causes ethers.getBlock to throw BAD_DATA.
        // Fall back to raw JSON-RPC eth_getBlockByNumber so all user transactions in those blocks are still scanned!
        const rawBlock = (await jsonRpcCall(
          endpoint,
          'eth_getBlockByNumber',
          [ethers.toBeHex(blockNum), true],
          9000
        )) as {
          number?: string;
          hash?: string;
          parentHash?: string;
          timestamp?: string;
          transactions?: Array<{
            hash: string;
            from?: string;
            to?: string | null;
            value?: string;
            input?: string;
            nonce?: string | null;
            type?: string;
            gas?: string;
            gasPrice?: string;
            maxPriorityFeePerGas?: string;
            maxFeePerGas?: string;
            chainId?: string;
            accessList?: ethers.AccessListish;
            r?: string;
            s?: string;
          }>;
        } | null;

        if (rawBlock?.number) {
          const blkNumber = Number(BigInt(rawBlock.number));
          blockMeta = {
            number: blkNumber,
            hash: rawBlock.hash || null,
            parentHash: rawBlock.parentHash || null,
            timestamp: rawBlock.timestamp ? Number(BigInt(rawBlock.timestamp)) : Math.floor(Date.now() / 1000),
          };
          const chainIdBig = BigInt(network.chainId ?? 0);
          for (const rt of rawBlock.transactions || []) {
            if (!rt.hash || !rt.from) continue;
            const txType = rt.type ? Number(BigInt(rt.type)) : 0;
            const rVal = rt.r ? BigInt(rt.r) : 0n;
            const sVal = rt.s ? BigInt(rt.s) : 0n;
            allTxs.push({
              hash: rt.hash,
              from: ethers.getAddress(rt.from),
              to: rt.to ? ethers.getAddress(rt.to) : null,
              value: rt.value ? BigInt(rt.value) : 0n,
              data: rt.input || '0x',
              nonce: rt.nonce ? Number(BigInt(rt.nonce)) : 0,
              type: txType,
              gasLimit: rt.gas ? BigInt(rt.gas) : 21000n,
              gasPrice: rt.gasPrice ? BigInt(rt.gasPrice) : null,
              maxPriorityFeePerGas: rt.maxPriorityFeePerGas ? BigInt(rt.maxPriorityFeePerGas) : null,
              maxFeePerGas: rt.maxFeePerGas ? BigInt(rt.maxFeePerGas) : null,
              chainId: rt.chainId ? BigInt(rt.chainId) : chainIdBig,
              accessList: rt.accessList ?? null,
              blockNumber: blkNumber,
              blockHash: rawBlock.hash || null,
              signature:
                txType !== 0x7e && rVal > 0n && sVal > 0n && rt.r && rt.s
                  ? { r: rt.r, s: rt.s }
                  : null,
            });
          }
        }
      }

      if (!blockMeta) {
        return {
          blockNumber: String(blockNum),
          blockHash: null,
          parentHash: null,
          finalizedBlock: String(Math.max(0, latestNum - 12)),
          transactions: [],
        };
      }

      // 1. Extract lightweight ECDSA signatures across up to 120 signed user txs in the block (filtering out r=0 / s=0 system txs)
      const extraSignatures: Array<{
        r: string;
        s: string;
        z?: string;
        txHash: string;
        signerAddress?: string;
      }> = [];
      for (const btx of allTxs.slice(0, 120)) {
        if (!btx.signature || btx.type === 0x7e) continue;
        try {
          if (BigInt(btx.signature.r) === 0n || BigInt(btx.signature.s) === 0n) continue;
          const zHex = computeEvmTransactionZ({
            type: btx.type,
            to: btx.to,
            nonce: btx.nonce,
            gasLimit: btx.gasLimit,
            gasPrice: btx.gasPrice,
            maxPriorityFeePerGas: btx.maxPriorityFeePerGas,
            maxFeePerGas: btx.maxFeePerGas,
            data: btx.data,
            value: btx.value,
            chainId: btx.chainId,
            accessList: btx.accessList,
          });
          extraSignatures.push({
            r: normalizeHex32(btx.signature.r),
            s: normalizeHex32(btx.signature.s),
            z: zHex,
            txHash: btx.hash,
            signerAddress: btx.from,
          });
        } catch {
          // Ignore exotic tx types
        }
      }

      // 2. Full-block ERC-20 Transfer log scan (1 RPC call covers ALL token transfers in the entire block!)
      const burnSet = new Set([
        '0x0000000000000000000000000000000000000000',
        '0x000000000000000000000000000000000000dead',
        '0xdead000000000000000042069420694206942069',
        '0x0000000000000000000000000000000000000001',
      ]);
      const txByHash = new Map(allTxs.map((t) => [t.hash, t]));
      const highSignalHashes = new Set<string>();
      const directTransferCandidates: Array<{ txHash: string; toHex: string }> = [];

      try {
        const logs = await provider.getLogs({
          fromBlock: blockMeta.number,
          toBlock: blockMeta.number,
          topics: [ERC20_TRANSFER_TOPIC],
        });
        for (const l of logs) {
          if (l.topics.length < 3) continue;
          const fromHex = '0x' + l.topics[1].slice(26).toLowerCase();
          const toHex = '0x' + l.topics[2].slice(26).toLowerCase();
          const tokenAddr = l.address.toLowerCase();
          let transferredVal = 0n;
          try {
            transferredVal = BigInt(l.data || '0x0');
          } catch {
            transferredVal = 0n;
          }
          if (transferredVal === 0n) continue;

          const btx = txByHash.get(l.transactionHash);
          const isDirectTokenCall = Boolean(
            btx &&
              btx.to?.toLowerCase() === tokenAddr &&
              btx.data?.toLowerCase().startsWith('0xa9059cbb')
          );

          // Flag: direct user transfer(toSelfTokenContract) OR user transfer directly to explicit dead address
          if (
            (toHex === tokenAddr && isDirectTokenCall) ||
            (fromHex !== '0x0000000000000000000000000000000000000000' &&
              isDirectTokenCall &&
              (toHex === '0x000000000000000000000000000000000000dead' ||
                toHex === '0xdead000000000000000042069420694206942069'))
          ) {
            highSignalHashes.add(l.transactionHash);
          } else if (
            fromHex !== '0x0000000000000000000000000000000000000000' &&
            !burnSet.has(toHex) &&
            isDirectTokenCall &&
            directTransferCandidates.length < 18
          ) {
            directTransferCandidates.push({ txHash: l.transactionHash, toHex });
          }
        }

        // Verify up to 18 direct transfer recipients to see if any recipient is a smart contract
        if (directTransferCandidates.length > 0) {
          const checked = await Promise.allSettled(
            directTransferCandidates.map(async (c) => ({
              txHash: c.txHash,
              code: await provider.getCode(c.toHex),
            }))
          );
          for (const item of checked) {
            if (item.status === 'fulfilled' && item.value.code && item.value.code !== '0x') {
              const codeLower = item.value.code.toLowerCase();
              // Ignore EIP-7702 23-byte delegated EOAs (0xef0100 + 20-byte delegate)
              if (!(codeLower.length === 48 && codeLower.startsWith('0xef0100'))) {
                highSignalHashes.add(item.value.txHash);
              }
            }
          }
        }
      } catch {
        // Non-fatal if RPC rejects range log query
      }

      // 3. Prioritize high-signal hits, native burns & plain native transfers (empty calldata) across ALL block txs
      const orderedSample: NormalizedBlockTx[] = [];
      const picked = new Set<string>();
      const sampleCap = Math.min(Math.max(limit + 8, 22), 34);

      for (const h of highSignalHashes) {
        if (orderedSample.length >= sampleCap) break;
        const found = txByHash.get(h);
        if (found && !picked.has(found.hash)) {
          orderedSample.push(found);
          picked.add(found.hash);
        }
      }

      for (const t of allTxs) {
        if (orderedSample.length >= sampleCap) break;
        if (t.type === 0x7e) continue; // skip OP deposit system txs from plain value scan
        const toLower = t.to?.toLowerCase();
        const isPlainValue = t.value > 0n && (!t.data || t.data === '0x') && Boolean(toLower);
        const isNativeBurn = Boolean(toLower && burnSet.has(toLower));
        if ((isNativeBurn || isPlainValue) && !picked.has(t.hash)) {
          orderedSample.push(t);
          picked.add(t.hash);
        }
      }

      for (const t of allTxs) {
        if (orderedSample.length >= sampleCap) break;
        if (t.type === 0x7e) continue;
        if (!picked.has(t.hash)) {
          orderedSample.push(t);
          picked.add(t.hash);
        }
      }

      const receiptResults = await Promise.allSettled(
        orderedSample.map((tx) => provider.getTransactionReceipt(tx.hash))
      );

      const results: FetchedTransactionData[] = [];
      for (let i = 0; i < orderedSample.length; i++) {
        const tx = orderedSample[i];
        const settled = receiptResults[i];
        const receipt = settled.status === 'fulfilled' ? settled.value : null;
        try {
          const parsed = await inspectEvmTransactionObject(
            network,
            provider,
            tx as unknown as ethers.TransactionResponse,
            receipt,
            blockMeta.timestamp
          );
          results.push(parsed);
        } catch {
          // Skip malformed single tx
        }
      }

      return {
        blockNumber: String(blockMeta.number),
        blockHash: blockMeta.hash,
        parentHash: blockMeta.parentHash,
        finalizedBlock: String(Math.max(0, latestNum - 12)),
        blockTxTotal: allTxs.length,
        extraSignatures,
        transactions: results,
      };
    }

    if (network.slug === 'bitcoin' || network.slug === 'litecoin') {
      const base = endpoint.replace(/\/$/, '');
      const utxoCap = Math.min(Math.max(limit, 4), 7);
      if (base.includes('bitcore.io')) {
        const blkInfo = (await fetchJsonWithTimeout(
          targetBlockNumber !== undefined ? `${base}/block/${targetBlockNumber}` : `${base}/block/tip`,
          {},
          8000
        )) as { height?: number; hash?: string; previousBlockHash?: string };

        if (!blkInfo?.hash) {
          return { blockNumber: null, blockHash: null, parentHash: null, finalizedBlock: null, transactions: [] };
        }
        const txs = (await fetchJsonWithTimeout(
          `${base}/tx?blockHash=${blkInfo.hash}&limit=${utxoCap + 2}`,
          {},
          9000
        )) as Array<{ txid?: string; coinbase?: boolean }>;
        const nonCoinbaseIds = (Array.isArray(txs) ? txs : [])
          .filter((t) => t.txid && !t.coinbase)
          .slice(0, Math.min(utxoCap, 5))
          .map((t) => t.txid!);
        const settled = await Promise.allSettled(
          nonCoinbaseIds.map((id) => fetchTransactionDetails(network, id))
        );
        const results: FetchedTransactionData[] = [];
        for (const r of settled) {
          if (r.status === 'fulfilled' && r.value.found) {
            results.push(r.value);
          }
        }
        return {
          blockNumber: blkInfo.height !== undefined ? String(blkInfo.height) : null,
          blockHash: blkInfo.hash,
          parentHash: blkInfo.previousBlockHash || null,
          finalizedBlock: blkInfo.height ? String(Math.max(0, blkInfo.height - 6)) : null,
          blockTxTotal: Array.isArray(txs) ? txs.length : results.length,
          transactions: results,
        };
      }
      if (base.includes('blockcypher.com')) {
        const chainInfo = (await fetchJsonWithTimeout(base, {}, 8000)) as {
          height?: number;
          hash?: string;
        };
        if (!chainInfo.hash) {
          return { blockNumber: null, blockHash: null, parentHash: null, finalizedBlock: null, transactions: [] };
        }
        const blk = (await fetchJsonWithTimeout(
          `${base}/blocks/${chainInfo.hash}?txstart=0&limit=3`,
          {},
          8000
        )) as { txids?: string[]; prev_block?: string };
        const txs: FetchedTransactionData[] = [];
        for (const id of (blk.txids || []).slice(1, 3)) {
          try {
            await new Promise((res) => setTimeout(res, 450));
            const tx = await fetchTransactionDetails(network, id);
            if (tx.found) txs.push(tx);
          } catch {
            // ignore
          }
        }
        return {
          blockNumber: chainInfo.height ? String(chainInfo.height) : null,
          blockHash: chainInfo.hash,
          parentHash: blk.prev_block || null,
          finalizedBlock: null,
          transactions: txs,
        };
      }

      const tipHeight = Number(
        (await fetchTextWithTimeout(`${base}/blocks/tip/height`, 7000)).trim()
      );
      const blockHeightToFetch = targetBlockNumber !== undefined ? targetBlockNumber : tipHeight;
      const tipHash = (
        await fetchTextWithTimeout(`${base}/block-height/${blockHeightToFetch}`, 7000)
      ).trim();
      const txids = (await fetchJsonWithTimeout(`${base}/block/${tipHash}/txids`, {}, 8000)) as string[];
      const sampleIds = Array.isArray(txids) ? txids.slice(1, 1 + utxoCap) : [];
      const results: FetchedTransactionData[] = [];
      for (const id of sampleIds) {
        try {
          const tx = await fetchTransactionDetails(network, id);
          if (tx.found) results.push(tx);
        } catch {
          // Skip single failed fetch
        }
      }
      return {
        blockNumber: String(blockHeightToFetch),
        blockHash: tipHash,
        parentHash: null,
        finalizedBlock: String(Math.max(0, tipHeight - 6)),
        blockTxTotal: Array.isArray(txids) ? txids.length : results.length,
        transactions: results,
      };
    }

    if (network.slug === 'dogecoin') {
      const base = endpoint.replace(/\/$/, '');
      const dogeCap = Math.min(Math.max(limit, 5), 10);

      if (base.includes('bitcore.io')) {
        const blkInfo = (await fetchJsonWithTimeout(
          targetBlockNumber !== undefined ? `${base}/block/${targetBlockNumber}` : `${base}/block/tip`,
          {},
          8000
        )) as { height?: number; hash?: string; previousBlockHash?: string };

        if (!blkInfo?.hash) {
          return { blockNumber: null, blockHash: null, parentHash: null, finalizedBlock: null, transactions: [] };
        }

        const txs = (await fetchJsonWithTimeout(
          `${base}/tx?blockHash=${blkInfo.hash}&limit=${dogeCap + 2}`,
          {},
          9000
        )) as Array<{ txid?: string; coinbase?: boolean }>;

        const nonCoinbaseIds = (Array.isArray(txs) ? txs : [])
          .filter((t) => t.txid && !t.coinbase)
          .slice(0, dogeCap)
          .map((t) => t.txid!);

        const settled = await Promise.allSettled(
          nonCoinbaseIds.map((id) => fetchTransactionDetails(network, id))
        );
        const results: FetchedTransactionData[] = [];
        for (const r of settled) {
          if (r.status === 'fulfilled' && r.value.found) {
            results.push(r.value);
          }
        }

        return {
          blockNumber: blkInfo.height !== undefined ? String(blkInfo.height) : null,
          blockHash: blkInfo.hash,
          parentHash: blkInfo.previousBlockHash || null,
          finalizedBlock: blkInfo.height ? String(Math.max(0, blkInfo.height - 6)) : null,
          blockTxTotal: Array.isArray(txs) ? txs.length : results.length,
          transactions: results,
        };
      }

      if (base.includes('blockchair.com')) {
        let blkNum = targetBlockNumber;
        if (blkNum === undefined) {
          const stats = (await fetchJsonWithTimeout(`${base}/stats`, {}, 7000)) as {
            data?: { best_block_height?: number };
          };
          blkNum = stats.data?.best_block_height;
        }
        if (!blkNum) {
          return { blockNumber: null, blockHash: null, parentHash: null, finalizedBlock: null, transactions: [] };
        }
        const blk = (await fetchJsonWithTimeout(
          `${base}/dashboards/block/${blkNum}`,
          {},
          8000
        )) as {
          data?: Record<
            string,
            {
              block?: { hash?: string; transaction_count?: number };
              transactions?: string[];
            }
          >;
        };
        const entry = blk.data?.[String(blkNum)];
        const txIds = (entry?.transactions || []).slice(1, 1 + Math.min(dogeCap, 5));
        const results: FetchedTransactionData[] = [];
        for (const id of txIds) {
          try {
            const tx = await fetchTransactionDetails(network, id);
            if (tx.found) results.push(tx);
          } catch {
            // skip
          }
        }
        return {
          blockNumber: String(blkNum),
          blockHash: entry?.block?.hash || null,
          parentHash: null,
          finalizedBlock: String(Math.max(0, blkNum - 6)),
          blockTxTotal: entry?.block?.transaction_count,
          transactions: results,
        };
      }

      if (!base.includes('blockcypher.com')) {
        return { blockNumber: null, blockHash: null, parentHash: null, finalizedBlock: null, transactions: [] };
      }
      const chainInfo = (await fetchJsonWithTimeout(base, {}, 8000)) as {
        height?: number;
        hash?: string;
      };
      if (!chainInfo.hash) {
        return { blockNumber: null, blockHash: null, parentHash: null, finalizedBlock: null, transactions: [] };
      }
      const blk = (await fetchJsonWithTimeout(
        `${base}/blocks/${chainInfo.hash}?txstart=0&limit=${dogeCap}`,
        {},
        8000
      )) as { txids?: string[]; prev_block?: string };
      const results: FetchedTransactionData[] = [];
      for (const id of (blk.txids || []).slice(1, 1 + dogeCap)) {
        try {
          const tx = await fetchTransactionDetails(network, id);
          if (tx.found) results.push(tx);
        } catch {
          // skip
        }
      }
      return {
        blockNumber: chainInfo.height ? String(chainInfo.height) : null,
        blockHash: chainInfo.hash,
        parentHash: blk.prev_block || null,
        finalizedBlock: null,
        transactions: results,
      };
    }

    if (network.family === 'solana') {
      let slot =
        targetBlockNumber !== undefined
          ? targetBlockNumber
          : ((await jsonRpcCall(endpoint, 'getSlot', [{ commitment: 'finalized' }])) as number);

      type SolanaBlockResponse = {
        blockhash?: string;
        previousBlockhash?: string;
        blockTime?: number | null;
        transactions?: Array<{
          meta?: {
            err?: unknown;
            preBalances?: number[];
            postBalances?: number[];
            postTokenBalances?: Array<{ owner?: string; mint?: string; uiTokenAmount?: { uiAmountString?: string; amount?: string } }>;
          };
          transaction?: {
            signatures?: string[];
            message?: { accountKeys?: Array<string | { pubkey: string }> };
          };
        }>;
      };

      let blk: SolanaBlockResponse | null = null;

      try {
        blk = (await jsonRpcCall(endpoint, 'getBlock', [
          slot,
          { encoding: 'jsonParsed', maxSupportedTransactionVersion: 1, rewards: false },
        ])) as SolanaBlockResponse | null;
      } catch {
        // Slot might have been skipped; resolve most recent confirmed non-skipped block
        const blocks = (await jsonRpcCall(endpoint, 'getBlocks', [
          Math.max(0, slot - 12),
          slot,
          { commitment: 'finalized' },
        ])) as number[];
        if (Array.isArray(blocks) && blocks.length > 0) {
          slot = blocks[blocks.length - 1];
          blk = (await jsonRpcCall(endpoint, 'getBlock', [
            slot,
            { encoding: 'jsonParsed', maxSupportedTransactionVersion: 1, rewards: false },
          ])) as SolanaBlockResponse | null;
        }
      }

      if (!blk?.transactions?.length) {
        return {
          blockNumber: String(slot),
          blockHash: blk?.blockhash || null,
          parentHash: blk?.previousBlockhash || null,
          finalizedBlock: String(slot),
          transactions: [],
        };
      }

      const cap = Math.max(limit, 24);
      const priorityAnomalies: FetchedTransactionData[] = [];
      const normalResults: FetchedTransactionData[] = [];
      for (const entry of blk.transactions) {
        const sig = entry.transaction?.signatures?.[0];
        const rawKeys = entry.transaction?.message?.accountKeys || [];
        const keys = rawKeys.map((k) => (typeof k === 'string' ? k : k.pubkey)).filter(Boolean);
        if (!sig || keys.length < 2) continue;

        // Ignore pure consensus validator vote transactions to focus on real value/token txs
        if (keys.includes('Vote111111111111111111111111111111111111111') && !entry.meta?.err) {
          continue;
        }

        const preBals = entry.meta?.preBalances || [];
        const postBals = entry.meta?.postBalances || [];
        let bestIdx = 1;
        let bestDelta = 0;
        for (let idx = 1; idx < keys.length; idx++) {
          const d = (postBals[idx] ?? 0) - (preBals[idx] ?? 0);
          if (d > bestDelta) {
            bestDelta = d;
            bestIdx = idx;
          }
        }

        const splBurn = entry.meta?.postTokenBalances?.find(
          (tb) =>
            (tb.owner === '11111111111111111111111111111111' ||
              tb.owner === '1111111111111111111114oLvT2') &&
            Number(tb.uiTokenAmount?.amount || '0') > 0
        );

        if (bestDelta === 0 && !splBurn) continue;

        const isPriority = Boolean(splBurn || (entry.meta?.err && bestDelta > 0));
        if (!isPriority && normalResults.length >= cap) continue;
        if (priorityAnomalies.length >= cap) continue;

        const item: FetchedTransactionData = {
          txHash: sig,
          networkSlug: network.slug,
          found: true,
          sourceAddress: keys[0],
          destinationAddress: splBurn?.owner || keys[bestIdx] || keys[1],
          tokenContract: splBurn?.mint ?? null,
          tokenSymbol: splBurn ? 'SPL' : 'SOL',
          amountRaw: splBurn?.uiTokenAmount?.amount ?? String(bestDelta),
          amountFormatted: splBurn?.uiTokenAmount?.uiAmountString ?? (bestDelta / 1e9).toFixed(9),
          txDate: blk.blockTime ? new Date(blk.blockTime * 1000) : new Date(),
          blockNumber: String(slot),
          blockHash: blk.blockhash || null,
          txStatus: entry.meta?.err ? 'failed' : 'success',
          calldata: null,
          evidenceSources: ['solana_getBlock'],
          explorerUrl: buildExplorerTxUrl(network, sig),
        };
        if (isPriority) priorityAnomalies.push(item);
        else normalResults.push(item);
      }

      const results = [...priorityAnomalies, ...normalResults].slice(0, cap);

      return {
        blockNumber: String(slot),
        blockHash: blk.blockhash || null,
        parentHash: blk.previousBlockhash || null,
        finalizedBlock: String(slot),
        blockTxTotal: blk.transactions.length,
        transactions: results,
      };
    }

    if (network.family === 'tron') {
      if (endpoint.includes('publicnode.com')) {
        throw new Error('Tron live block scanner requires TronGrid HTTP API');
      }
      const base = endpoint.replace(/\/$/, '');
      const blk = (await fetchJsonWithTimeout(
        targetBlockNumber !== undefined
          ? `${base}/wallet/getblockbynum`
          : `${base}/wallet/getnowblock`,
        {
          method: 'POST',
          body: targetBlockNumber !== undefined ? JSON.stringify({ num: targetBlockNumber }) : '{}',
        },
        9000
      )) as {
        blockID?: string;
        block_header?: { raw_data?: { number?: number; parentHash?: string; timestamp?: number } };
        transactions?: Array<{
          txID?: string;
          signature?: string[];
          ret?: Array<{ contractRet?: string }>;
          raw_data?: {
            contract?: Array<{
              type?: string;
              parameter?: {
                value?: {
                  owner_address?: string;
                  to_address?: string;
                  contract_address?: string;
                  amount?: number;
                  data?: string;
                };
              };
            }>;
          };
        }>;
      };

      const num = blk.block_header?.raw_data?.number;
      const ts = blk.block_header?.raw_data?.timestamp;
      const allBlkTxs = blk.transactions || [];
      const tronCap = Math.max(limit, 32);
      const tronPriority: FetchedTransactionData[] = [];
      const tronNormal: FetchedTransactionData[] = [];
      const tronExtraSignatures: Array<{
        r: string;
        s: string;
        txHash: string;
        signerAddress?: string;
      }> = [];
      const TRON_BURN = 'T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb';

      for (const tx of allBlkTxs) {
        if (!tx.txID) continue;
        const c = tx.raw_data?.contract?.[0];
        const val = c?.parameter?.value;
        const src = val?.owner_address ? tronHexToBase58(val.owner_address) : '';

        // Index Tron block ECDSA signatures directly (zero extra RPC calls)
        if (tx.signature?.[0] && tronExtraSignatures.length < 100) {
          const parsedTronSig = parseTronRawSignatureHex(tx.signature[0]);
          if (parsedTronSig) {
            tronExtraSignatures.push({
              ...parsedTronSig,
              txHash: tx.txID,
              signerAddress: src || undefined,
            });
          }
        }

        const calldataHex = val?.data?.replace(/^0x/, '') || '';
        let dst = val?.to_address ? tronHexToBase58(val.to_address) : '';
        let sun = val?.amount ?? 0;
        let tokSym = c?.type === 'TransferAssetContract' ? 'TRC10' : 'TRX';
        let tokContract: string | null = null;
        let decodedRaw = BigInt(Math.max(0, sun));
        let formattedAmt = tokSym === 'TRX' ? (sun / 1e6).toFixed(6) : String(sun);

        // Decode TRC-20 transfer(address,uint256) calldata when TriggerSmartContract
        if (c?.type === 'TriggerSmartContract') {
          const contractBase58 = val?.contract_address ? tronHexToBase58(val.contract_address) : '';
          if (calldataHex.startsWith('a9059cbb') && calldataHex.length >= 136) {
            const to41Hex = '41' + calldataHex.slice(32, 72);
            dst = tronHexToBase58(to41Hex);
            tokSym = 'TRC20';
            tokContract = contractBase58 || null;
            try {
              decodedRaw = BigInt('0x' + calldataHex.slice(72, 136));
              // Default 6 decimals for USDT/USDC/common TRC20 tokens; keep non-zero numeric accuracy
              formattedAmt = ethers.formatUnits(decodedRaw, 6);
            } catch {
              decodedRaw = 0n;
              formattedAmt = '0';
            }
          } else {
            // Normal contract invocation (approve/swap/stake): record contract target ONLY as normal contract call, NOT tokenContract === dst
            dst = contractBase58;
            tokContract = null;
          }
        }

        if (!dst) continue;

        const contractRet = tx.ret?.[0]?.contractRet;
        const isPriority =
          (decodedRaw > 0n && dst === TRON_BURN) ||
          (decodedRaw > 0n && Boolean(tokContract) && dst === tokContract) ||
          (decodedRaw > 0n && Boolean(contractRet) && contractRet !== 'SUCCESS');

        if (!isPriority && tronNormal.length >= tronCap) continue;
        if (tronPriority.length >= tronCap) continue;

        const item: FetchedTransactionData = {
          txHash: tx.txID,
          networkSlug: network.slug,
          found: true,
          sourceAddress: src,
          destinationAddress: dst,
          tokenContract: tokContract,
          tokenSymbol: tokSym,
          amountRaw: decodedRaw.toString(),
          amountFormatted: formattedAmt,
          txDate: ts ? new Date(ts) : new Date(),
          blockNumber: num !== undefined ? String(num) : null,
          blockHash: blk.blockID || null,
          txStatus: contractRet === 'SUCCESS' || !contractRet ? 'success' : 'failed',
          calldata: calldataHex ? `0x${calldataHex}` : null,
          rawMeta: { contractType: c?.type, contractRet },
          evidenceSources: ['trongrid_getnowblock'],
          explorerUrl: buildExplorerTxUrl(network, tx.txID),
        };
        if (isPriority) tronPriority.push(item);
        else tronNormal.push(item);
      }

      const results = [...tronPriority, ...tronNormal].slice(0, tronCap);

      return {
        blockNumber: num !== undefined ? String(num) : null,
        blockHash: blk.blockID || null,
        parentHash: blk.block_header?.raw_data?.parentHash || null,
        finalizedBlock: null,
        blockTxTotal: allBlkTxs.length,
        extraSignatures: tronExtraSignatures,
        transactions: results,
      };
    }

    if (network.family === 'xrpl') {
      const resp = (await fetchJsonWithTimeout(
        endpoint,
        {
          method: 'POST',
          body: JSON.stringify({
            method: 'ledger',
            params: [
              {
                ledger_index: targetBlockNumber !== undefined ? targetBlockNumber : 'validated',
                transactions: true,
                expand: true,
              },
            ],
          }),
        },
        9000
      )) as {
        result?: {
          ledger?: {
            ledger_index?: string;
            ledger_hash?: string;
            parent_hash?: string;
            transactions?: Array<{
              hash: string;
              Account?: string;
              Destination?: string;
              DestinationTag?: number;
              TransactionType?: string;
              Amount?: string;
              metaData?: { TransactionResult?: string };
            }>;
          };
        };
      };

      const ledger = resp.result?.ledger;
      const txs = ledger?.transactions || [];
      const xrplCap = Math.max(limit, 40);
      const payments = txs.filter(
        (t) => t.TransactionType === 'Payment' && t.Account && t.Destination
      );
      // Prioritize missing DestinationTag & non-success transactions across the ENTIRE ledger first
      const prioritizedPayments = [
        ...payments.filter(
          (t) =>
            t.DestinationTag === undefined ||
            t.DestinationTag === null ||
            (t.metaData?.TransactionResult && t.metaData.TransactionResult !== 'tesSUCCESS')
        ),
        ...payments.filter(
          (t) =>
            t.DestinationTag !== undefined &&
            t.DestinationTag !== null &&
            (!t.metaData?.TransactionResult || t.metaData.TransactionResult === 'tesSUCCESS')
        ),
      ];
      const uniquePayments = Array.from(new Map(prioritizedPayments.map((p) => [p.hash, p])).values()).slice(
        0,
        xrplCap
      );
      const parsed = uniquePayments.map((t) => {
        const isDrops = typeof t.Amount === 'string';
        const raw = isDrops ? (t.Amount as string) : '0';
        const resCode = t.metaData?.TransactionResult;
        return {
          txHash: t.hash,
          networkSlug: network.slug,
          found: true,
          sourceAddress: t.Account || '',
          destinationAddress: t.Destination || '',
          tokenContract: null,
          tokenSymbol: 'XRP',
          amountRaw: raw,
          amountFormatted: isDrops ? (Number(raw) / 1e6).toFixed(6) : '0',
          txDate: new Date(),
          blockNumber: ledger?.ledger_index || null,
          blockHash: ledger?.ledger_hash || null,
          txStatus: resCode && resCode !== 'tesSUCCESS' ? ('failed' as const) : ('success' as const),
          calldata: null,
          rawMeta: {
            transactionType: t.TransactionType,
            destinationTag: t.DestinationTag ?? null,
            transactionResult: resCode ?? null,
          },
          evidenceSources: ['xrpl_validated_ledger'],
          explorerUrl: buildExplorerTxUrl(network, t.hash),
        };
      });

      return {
        blockNumber: ledger?.ledger_index || null,
        blockHash: ledger?.ledger_hash || null,
        parentHash: ledger?.parent_hash || null,
        finalizedBlock: ledger?.ledger_index || null,
        blockTxTotal: txs.length,
        transactions: parsed,
      };
    }

    if (network.family === 'cardano') {
      const base = endpoint.replace(/\/$/, '');
      const tip = (await fetchJsonWithTimeout(`${base}/tip`, {}, 8000)) as Array<{
        block_no?: number;
        hash?: string;
      }>;
      const latestHash = tip?.[0]?.hash;
      const latestNum = tip?.[0]?.block_no;
      if (!latestHash) {
        return { blockNumber: null, blockHash: null, parentHash: null, finalizedBlock: null, transactions: [] };
      }

      const blockTxs = (await fetchJsonWithTimeout(
        `${base}/block_txs`,
        {
          method: 'POST',
          body: JSON.stringify({ _block_hashes: [latestHash] }),
        },
        8000
      )) as Array<{ tx_hash?: string }>;

      const hashes = (blockTxs || [])
        .map((x) => x.tx_hash)
        .filter((h): h is string => Boolean(h))
        .slice(0, Math.min(limit, 4));

      const results: FetchedTransactionData[] = [];
      for (const h of hashes) {
        try {
          const tx = await fetchTransactionDetails(network, h);
          if (tx.found) results.push(tx);
        } catch {
          // ignore
        }
      }

      return {
        blockNumber: latestNum !== undefined ? String(latestNum) : null,
        blockHash: latestHash,
        parentHash: null,
        finalizedBlock: null,
        transactions: results,
      };
    }

    return { blockNumber: null, blockHash: null, parentHash: null, finalizedBlock: null, transactions: [] };
  });
}

/**
 * Checks real on-chain transaction receipt and block confirmations for ConfirmationWatcher.
 */
export async function checkTransactionConfirmation(
  network: NetworkRecord,
  txHash: string
): Promise<TxConfirmationStatus> {
  return withNetworkFailover(network, async (endpoint) => {
    if (network.family === 'evm') {
      const provider = createEvmProvider(endpoint, network.chainId);
      const [receipt, latest] = await Promise.all([
        provider.getTransactionReceipt(txHash),
        provider.getBlockNumber(),
      ]);
      if (!receipt) {
        return {
          found: false,
          status: 'pending',
          confirmations: 0,
          blockNumber: null,
          receiptStatus: null,
        };
      }
      const confs = Math.max(1, latest - receipt.blockNumber + 1);
      const feeWei =
        receipt.gasUsed && receipt.gasPrice ? receipt.gasUsed * receipt.gasPrice : null;
      return {
        found: true,
        status: receipt.status === 1 ? 'confirmed' : 'reverted',
        confirmations: confs,
        blockNumber: String(receipt.blockNumber),
        receiptStatus: receipt.status === 1 ? '0x1' : '0x0',
        feePaid: feeWei ? ethers.formatEther(feeWei) : null,
      };
    }

    const details = await fetchTransactionDetails(network, txHash);
    if (!details.found) {
      return {
        found: false,
        status: 'pending',
        confirmations: 0,
        blockNumber: null,
        receiptStatus: null,
      };
    }
    if (details.txStatus === 'failed') {
      return {
        found: true,
        status: 'failed',
        confirmations: details.confirmations ?? 1,
        blockNumber: details.blockNumber,
        receiptStatus: 'failed',
      };
    }
    if (details.txStatus === 'success') {
      return {
        found: true,
        status: 'confirmed',
        confirmations: details.confirmations ?? 1,
        blockNumber: details.blockNumber,
        receiptStatus: 'confirmed',
      };
    }
    return {
      found: true,
      status: 'pending',
      confirmations: 0,
      blockNumber: details.blockNumber,
      receiptStatus: 'pending',
    };
  });
}
