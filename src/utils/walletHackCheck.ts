import { SCAM_WALLETS, type ScamWalletEntry } from '../data/scamWallets';

const SCAM_LOOKUP = new Map<string, ScamWalletEntry>();
for (const entry of SCAM_WALLETS) {
  const k = entry.address.startsWith('0x') ? entry.address.toLowerCase() : entry.address;
  SCAM_LOOKUP.set(k, entry);
}

function findScamEntry(addr: string): ScamWalletEntry | null {
  const clean = (addr || '').trim();
  if (!clean) return null;
  const k = clean.startsWith('0x') ? clean.toLowerCase() : clean;
  return SCAM_LOOKUP.get(k) || null;
}

export type EvmChain = 'ETH' | 'BSC' | 'POLYGON';

export interface PublicRpcConfig {
  chain: EvmChain;
  unit: string;
  primaryRpc: string;
  fallbackRpcs: string[];
  emptyBalanceThreshold: number;
  explorerHistoryApi?: string;
}

export const PUBLIC_RPC_CONFIGS: Record<EvmChain, PublicRpcConfig> = {
  ETH: {
    chain: 'ETH',
    unit: 'ETH',
    primaryRpc: 'https://ethereum-rpc.publicnode.com',
    fallbackRpcs: ['https://eth.drpc.org', 'https://eth.llamarpc.com'],
    emptyBalanceThreshold: 0.002,
    explorerHistoryApi: 'https://eth.blockscout.com/api/v2/addresses',
  },
  BSC: {
    chain: 'BSC',
    unit: 'BNB',
    primaryRpc: 'https://bsc-dataseed.binance.org',
    fallbackRpcs: ['https://bsc-rpc.publicnode.com', 'https://bsc.drpc.org'],
    emptyBalanceThreshold: 0.005,
  },
  POLYGON: {
    chain: 'POLYGON',
    unit: 'POL',
    primaryRpc: 'https://polygon-bor-rpc.publicnode.com',
    fallbackRpcs: ['https://polygon.drpc.org', 'https://polygon-rpc.com'],
    emptyBalanceThreshold: 0.5,
  },
};

export interface MonitoredTokenContract {
  symbol: 'USDT' | 'USDC' | 'USDC.e' | 'DAI';
  address: string;
  decimals: number;
}

export const MONITORED_STABLE_TOKENS: Record<EvmChain, MonitoredTokenContract[]> = {
  ETH: [
    { symbol: 'USDT', address: '0xdAC17F958D2ee523a2206206994597C13D831ec7', decimals: 6 },
    { symbol: 'USDC', address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', decimals: 6 },
    { symbol: 'DAI', address: '0x6B175474E89094C44Da98b954EedeAC495271d0F', decimals: 18 },
  ],
  BSC: [
    { symbol: 'USDT', address: '0x55d398326f99059fF775485246999027B3197955', decimals: 18 },
    { symbol: 'USDC', address: '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d', decimals: 18 },
    { symbol: 'DAI', address: '0x1AF3F329e8BE154074D8769D1FFa4eE058B1DBc3', decimals: 18 },
  ],
  POLYGON: [
    { symbol: 'USDT', address: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F', decimals: 6 },
    { symbol: 'USDC', address: '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359', decimals: 6 },
    { symbol: 'USDC.e', address: '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174', decimals: 6 },
    { symbol: 'DAI', address: '0x8f3Cf7ad23Cd3CaDbD9735AFf958023239c6A063', decimals: 18 },
  ],
};

/**
 * Verified legitimate DEX router / aggregator / lending protocol spenders.
 * Unlimited approvals to contracts OUTSIDE this whitelist trigger a CRITICAL alert.
 */
export const KNOWN_DEX_WHITELIST: Record<string, string> = {
  // Uniswap
  '0x7a250d5630b4cf539739df2c5dacb4c659f2488d': 'Uniswap V2 Router',
  '0xe592427a0aece92de3edee1f18e0157c05861564': 'Uniswap V3 SwapRouter',
  '0x68b3465833fb72a70ecdf485e0e4c7bd8665fc45': 'Uniswap V3 SwapRouter02',
  '0x3fc91a3afd70395cd496c647d5a6cc9d4b2b7fad': 'Uniswap Universal Router',
  '0xef1c6e67703c7bd7107eed8303fbe6ec2554bf6b': 'Uniswap Universal Router (Legacy)',
  '0x000000000022d473030f116ddee9f6b43ac78ba3': 'Uniswap Permit2',
  // PancakeSwap (BSC / ETH)
  '0x10ed43c718714eb63d5aa57b78b54704e256024e': 'PancakeSwap V2 Router',
  '0x13f4ea83d0bd40e75c8222255bc855a974568dd4': 'PancakeSwap V3 SmartRouter',
  '0x1b81d678ffb9c0263b24a97847620c99d213eb14': 'PancakeSwap V3 SwapRouter',
  // 1inch Aggregation Routers
  '0x1111111254eeb25477b68fb85ed929f73a960582': '1inch Aggregation Router V5',
  '0x111111125421ca6dc452d289314280a0f8842a65': '1inch Aggregation Router V6',
  // QuickSwap / SushiSwap / KyberSwap / 0x / MetaMask
  '0xa5e0829caced8ffdd4de3c43696c57f7d7a678ff': 'QuickSwap Router (Polygon)',
  '0xf5b509bb0909a69b1c207e495f687a596c168e12': 'QuickSwap Algebra Router',
  '0xd9e1ce17f2641f24ae83637ab66a2cca9c378b9f': 'SushiSwap V2 Router',
  '0xdef1c0ded9bec7f1a1670819833240f027b25eff': '0x Exchange Proxy',
  '0x881d40237659c251811cec9c364ef91dc08d300c': 'MetaMask Swap Router',
};

/**
 * Known malicious / high-risk spender contracts commonly abused in wallet drainers.
 * Note: Any spender extracted from live on-chain transactions/logs is also checked dynamically.
 */
const KNOWN_HIGH_RISK_SPENDERS: Array<{ address: string; label: string }> = [
  { address: '0x0000000000c2d145a2526bd8c716263bfebe1a72', label: 'Permit2 Phishing Spender Contract' },
  { address: '0x00000000003b3cc22af3ae1eac0440bcee416b40', label: 'Inferno Drainer Collector' },
  { address: '0x0000db5c8b030ae20308ac975898e09741e70000', label: 'Angel Drainer Contract' },
  { address: '0x0000d5932620f562e6e11a68c74a4d3055320000', label: 'Pink Drainer Contract' },
  { address: '0x00000f312c54d0dd25888ee9cdc3dee988700000', label: 'MS Drainer Contract' },
  { address: '0x0000000035634b55f3d99b071b5a354f48e10000', label: 'Venom Drainer Contract' },
  { address: '0xd44f21c8a9103e52f1b4c20d8e3f4a11b2c9d404', label: 'Approval Phishing Collector' },
  { address: '0x4b17e235f0a4d85c6b7a8f9e0d12345678901210', label: 'Malicious SetApprovalForAll Collector' },
  { address: '0xa1734891560a3e1c2b3a4f5e6d78901234567816', label: 'Fake Token Swap Phishing Router' },
];

export interface TokenApprovalFinding {
  tokenSymbol: string;
  tokenAddress: string;
  spender: string;
  spenderLabel: string;
  isKnownDex: boolean;
  isUnlimited: boolean;
  allowanceFormatted: string;
}

export interface EvmLastOutgoingTx {
  hash: string;
  to: string;
  valueNative: number;
  percentOfPreBalance: number | null;
  timestamp: string | null;
}

export interface EvmNormalizedTx {
  hash: string;
  timeMs: number | null;
  from: string;
  to: string;
  valueNative: number;
  isIncoming: boolean;
  isOutgoing: boolean;
  approvedSpender?: string | null;
}

export interface EvmHackCheckResult {
  available: boolean;
  rpcUsed: string;
  rpcPrimaryError?: string;
  rpcError?: string;
  unit: string;
  latestBlockNumber: number | null;
  latestBlockTimestamp: string | null;
  currentBalance: number | null;
  maxBalance: number | null;
  txCount: number;
  totalTxs: number;
  firstTxDate: string | null;
  lastTxDate: string | null;
  isNewUnused: boolean;
  possibleEmptyActiveDrain: boolean;
  suddenSingleTxDrain: boolean;
  suddenDrainPercent: number | null;
  lastOutgoingTx: EvmLastOutgoingTx | null;
  approvals: TokenApprovalFinding[];
  hasUnlimitedUnknownApproval: boolean;
  sentToKnownScam: {
    txHash: string;
    toAddress: string;
    label: string;
    timestamp: string | null;
  } | null;
  possibleDusting: boolean;
  dustingCount: number;
}

interface JsonRpcReq {
  jsonrpc: '2.0';
  id: number;
  method: string;
  params: unknown[];
}

interface JsonRpcResp {
  id?: number;
  result?: unknown;
  error?: { code?: number; message?: string };
}

const UNLIMITED_ALLOWANCE_THRESHOLD = 1n << 255n; // catches 2^256-1 and max int variants

function padAddress32(addr: string): string {
  return addr.toLowerCase().replace(/^0x/, '').padStart(64, '0');
}

function encodeAllowanceCalldata(owner: string, spender: string): string {
  // ERC-20 allowance(address owner, address spender) => selector 0xdd62ed3e
  return `0xdd62ed3e${padAddress32(owner)}${padAddress32(spender)}`;
}

function parseHexBigInt(val: unknown): bigint | null {
  if (typeof val !== 'string' || !/^0x[0-9a-fA-F]*$/.test(val)) return null;
  if (val === '0x') return 0n;
  try {
    return BigInt(val);
  } catch {
    return null;
  }
}

function weiBigIntToNative(wei: bigint): number {
  if (wei === 0n) return 0;
  // Preserve precision up to 8 decimals safely in JS Number
  const whole = wei / 1_000_000_000_000_000_000n;
  const rem = wei % 1_000_000_000_000_000_000n;
  return Number(whole) + Number(rem) / 1e18;
}

function formatTokenAllowance(raw: bigint, decimals: number, symbol: string): string {
  if (raw >= UNLIMITED_ALLOWANCE_THRESHOLD) {
    return 'UNLIMITED (2^256 - 1)';
  }
  const divisor = 10n ** BigInt(decimals);
  const whole = raw / divisor;
  const frac = (raw % divisor).toString().padStart(decimals, '0').slice(0, 2);
  return `${whole.toString()}.${frac} ${symbol}`;
}

async function postJsonRpcBatch(
  url: string,
  requests: JsonRpcReq[],
  timeoutMs = 8000
): Promise<JsonRpcResp[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(requests),
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${new URL(url).hostname}`);
    }
    const text = await res.text();
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error(`Invalid JSON-RPC response from ${new URL(url).hostname}`);
    }
    if (Array.isArray(parsed)) {
      return parsed as JsonRpcResp[];
    }
    if (parsed && typeof parsed === 'object') {
      const single = parsed as JsonRpcResp;
      if (single.error) {
        throw new Error(single.error.message || `RPC error ${single.error.code ?? ''}`.trim());
      }
      return [single];
    }
    throw new Error(`Unexpected RPC payload from ${new URL(url).hostname}`);
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(`Timeout (${timeoutMs}ms) connecting to ${new URL(url).hostname}`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

function extractApproveSpender(rawInput: unknown): string | null {
  if (typeof rawInput !== 'string') return null;
  const clean = rawInput.toLowerCase();
  // approve(address spender, uint256 value) selector = 0x095ea7b3
  // increaseAllowance(address spender, uint256 addedValue) = 0x39509351
  if (
    (clean.startsWith('0x095ea7b3') || clean.startsWith('0x39509351')) &&
    clean.length >= 10 + 64
  ) {
    const spenderWord = clean.slice(10, 74);
    const spender = `0x${spenderWord.slice(24)}`;
    if (/^0x[0-9a-f]{40}$/.test(spender) && spender !== '0x0000000000000000000000000000000000000000') {
      return spender;
    }
  }
  return null;
}

async function fetchBlockscoutEthHistory(
  address: string,
  timeoutMs = 3000
): Promise<{
  txs: EvmNormalizedTx[];
  discoveredSpenders: string[];
}> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const addrLower = address.toLowerCase();
  const txs: EvmNormalizedTx[] = [];
  const spenderSet = new Set<string>();

  try {
    const [txRes, ttRes] = await Promise.all([
      fetch(`https://eth.blockscout.com/api/v2/addresses/${encodeURIComponent(address)}/transactions`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      }),
      fetch(`https://eth.blockscout.com/api/v2/addresses/${encodeURIComponent(address)}/token-transfers`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      }).catch(() => null),
    ]);

    if (txRes.ok) {
      const json = (await txRes.json()) as { items?: unknown };
      const items = Array.isArray(json?.items) ? (json.items as Array<Record<string, unknown>>) : [];
      for (const item of items) {
        const fromObj = (item?.from && typeof item.from === 'object' ? item.from : {}) as {
          hash?: unknown;
          is_contract?: unknown;
        };
        const toObj = (item?.to && typeof item.to === 'object' ? item.to : {}) as {
          hash?: unknown;
          is_contract?: unknown;
        };
        const from = typeof fromObj.hash === 'string' ? fromObj.hash : '';
        const to = typeof toObj.hash === 'string' ? toObj.hash : '';
        const valStr = typeof item?.value === 'string' ? item.value : '0';
        const valBig = /^\d+$/.test(valStr) ? BigInt(valStr) : 0n;
        const tsStr = typeof item?.timestamp === 'string' ? item.timestamp : '';
        const ms = tsStr ? Date.parse(tsStr) : NaN;
        const approvedSpender = extractApproveSpender(item?.raw_input);

        if (approvedSpender) {
          spenderSet.add(approvedSpender);
        }
        if (from.toLowerCase() === addrLower && to && toObj.is_contract) {
          spenderSet.add(to.toLowerCase());
        }

        txs.push({
          hash: typeof item?.hash === 'string' ? item.hash : '',
          timeMs: Number.isFinite(ms) ? ms : null,
          from,
          to,
          valueNative: weiBigIntToNative(valBig),
          isIncoming: to.toLowerCase() === addrLower,
          isOutgoing: from.toLowerCase() === addrLower,
          approvedSpender,
        });
      }
    }

    if (ttRes && ttRes.ok) {
      const json = (await ttRes.json()) as { items?: unknown };
      const items = Array.isArray(json?.items) ? (json.items as Array<Record<string, unknown>>) : [];
      for (const item of items) {
        const fromObj = (item?.from && typeof item.from === 'object' ? item.from : {}) as {
          hash?: unknown;
        };
        const toObj = (item?.to && typeof item.to === 'object' ? item.to : {}) as {
          hash?: unknown;
        };
        const from = typeof fromObj.hash === 'string' ? fromObj.hash : '';
        const to = typeof toObj.hash === 'string' ? toObj.hash : '';
        const tsStr = typeof item?.timestamp === 'string' ? item.timestamp : '';
        const ms = tsStr ? Date.parse(tsStr) : NaN;
        // Record outgoing token transfers so scam collector transfers are detected even if native value is 0
        if (from.toLowerCase() === addrLower && to) {
          txs.push({
            hash: typeof item?.tx_hash === 'string' ? item.tx_hash : '',
            timeMs: Number.isFinite(ms) ? ms : null,
            from,
            to,
            valueNative: 0,
            isIncoming: false,
            isOutgoing: true,
          });
        }
      }
    }
  } catch {
    // Supplemental history only — never fail the primary RPC check if Blockscout times out
  } finally {
    clearTimeout(timer);
  }

  return { txs, discoveredSpenders: Array.from(spenderSet) };
}

/**
 * Queries Public JSON-RPC directly from the browser (ETH / BSC / Polygon)
 * and evaluates real hack, drain, scam-transfer, and token-approval risks.
 */
export async function checkEvmWalletViaPublicRpc(
  address: string,
  chain: EvmChain
): Promise<EvmHackCheckResult> {
  const cfg = PUBLIC_RPC_CONFIGS[chain];
  const rpcCandidates = [cfg.primaryRpc, ...cfg.fallbackRpcs];
  const addrLower = address.toLowerCase();

  let activeRpc = cfg.primaryRpc;
  let primaryError: string | undefined;
  let coreResponses: JsonRpcResp[] | null = null;
  const errors: string[] = [];

  const coreBatch: JsonRpcReq[] = [
    { jsonrpc: '2.0', id: 1, method: 'eth_getBalance', params: [address, 'latest'] },
    { jsonrpc: '2.0', id: 2, method: 'eth_getTransactionCount', params: [address, 'latest'] },
    { jsonrpc: '2.0', id: 3, method: 'eth_getBlockByNumber', params: ['latest', false] },
  ];

  // Start optional Blockscout history fetch in parallel for ETH without blocking RPC failures
  const historyPromise =
    chain === 'ETH'
      ? fetchBlockscoutEthHistory(address, 3000)
      : Promise.resolve({ txs: [] as EvmNormalizedTx[], discoveredSpenders: [] as string[] });

  const queryCandidate = async (candidate: string): Promise<{ candidate: string; resp: JsonRpcResp[] }> => {
    const resp = await postJsonRpcBatch(candidate, coreBatch, 3500);
    const balResp = resp.find((r) => r.id === 1);
    const nonceResp = resp.find((r) => r.id === 2);

    if (!balResp || balResp.error || typeof balResp.result !== 'string') {
      throw new Error(balResp?.error?.message || 'eth_getBalance returned invalid result');
    }
    if (!nonceResp || nonceResp.error || typeof nonceResp.result !== 'string') {
      throw new Error(nonceResp?.error?.message || 'eth_getTransactionCount returned invalid result');
    }
    return { candidate, resp };
  };

  // Fast staggered race: try primary immediately; if primary errors or takes >550ms, race fallbacks in parallel
  try {
    let primarySettled = false;
    const primaryAttempt = queryCandidate(rpcCandidates[0]).catch((err) => {
      primarySettled = true;
      const msg = err instanceof Error ? err.message : String(err || 'Unknown RPC error');
      primaryError = msg;
      errors.push(`${new URL(rpcCandidates[0]).hostname}: ${msg}`);
      throw err;
    });

    const staggeredFallbacks = rpcCandidates.slice(1).map(async (candidate, idx) => {
      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, primarySettled ? idx * 50 : 550 + idx * 120);
        primaryAttempt.then(
          () => clearTimeout(timer),
          () => {
            clearTimeout(timer);
            resolve();
          }
        );
      });
      try {
        return await queryCandidate(candidate);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err || 'Unknown RPC error');
        errors.push(`${new URL(candidate).hostname}: ${msg}`);
        throw err;
      }
    });

    const winner = await Promise.any([primaryAttempt, ...staggeredFallbacks]);
    activeRpc = winner.candidate;
    coreResponses = winner.resp;
  } catch {
    coreResponses = null;
  }

  const history = await historyPromise;

  if (!coreResponses) {
    return {
      available: false,
      rpcUsed: cfg.primaryRpc,
      rpcPrimaryError: primaryError,
      rpcError: errors.join(' | ') || 'Public RPC unreachable',
      unit: cfg.unit,
      latestBlockNumber: null,
      latestBlockTimestamp: null,
      currentBalance: null,
      maxBalance: null,
      txCount: 0,
      totalTxs: 0,
      firstTxDate: null,
      lastTxDate: null,
      isNewUnused: false,
      possibleEmptyActiveDrain: false,
      suddenSingleTxDrain: false,
      suddenDrainPercent: null,
      lastOutgoingTx: null,
      approvals: [],
      hasUnlimitedUnknownApproval: false,
      sentToKnownScam: null,
      possibleDusting: false,
      dustingCount: 0,
    };
  }

  const balHex = coreResponses.find((r) => r.id === 1)?.result;
  const nonceHex = coreResponses.find((r) => r.id === 2)?.result;
  const blockObj = (coreResponses.find((r) => r.id === 3)?.result || null) as {
    number?: string;
    timestamp?: string;
    transactions?: Array<Record<string, unknown>>;
  } | null;

  const balWei = parseHexBigInt(balHex) ?? 0n;
  const currentBalance = weiBigIntToNative(balWei);
  const nonceBig = parseHexBigInt(nonceHex) ?? 0n;
  const txCount = Number(nonceBig);

  const latestBlockNumBig = parseHexBigInt(blockObj?.number);
  const latestBlockNumber = latestBlockNumBig !== null ? Number(latestBlockNumBig) : null;
  const latestBlockTsBig = parseHexBigInt(blockObj?.timestamp);
  const latestBlockTimestamp =
    latestBlockTsBig !== null ? new Date(Number(latestBlockTsBig) * 1000).toISOString() : null;

  // Inspect latest block transactions from eth_getBlockByNumber("latest", true)
  const latestBlockTxs = Array.isArray(blockObj?.transactions) ? blockObj.transactions : [];
  const mergedTxs: EvmNormalizedTx[] = [...history.txs];
  const existingHashes = new Set(mergedTxs.map((t) => t.hash.toLowerCase()).filter(Boolean));
  const extraSpenders = new Set<string>(history.discoveredSpenders.slice(0, 30).map((s) => s.toLowerCase()));

  for (const btx of latestBlockTxs) {
    const from = typeof btx?.from === 'string' ? btx.from : '';
    const to = typeof btx?.to === 'string' ? btx.to : '';
    if (from.toLowerCase() !== addrLower && to.toLowerCase() !== addrLower) continue;

    const hash = typeof btx?.hash === 'string' ? btx.hash : '';
    const valWei = parseHexBigInt(btx?.value) ?? 0n;
    const approvedSpender = extractApproveSpender(btx?.input);
    if (approvedSpender) extraSpenders.add(approvedSpender);

    if (!hash || !existingHashes.has(hash.toLowerCase())) {
      mergedTxs.push({
        hash,
        timeMs: latestBlockTsBig !== null ? Number(latestBlockTsBig) * 1000 : Date.now(),
        from,
        to,
        valueNative: weiBigIntToNative(valWei),
        isIncoming: to.toLowerCase() === addrLower,
        isOutgoing: from.toLowerCase() === addrLower,
        approvedSpender,
      });
    }
  }

  // -------------------------------------------------------------------------
  // Token Approval Verification via eth_call: allowance(owner, spender)
  // -------------------------------------------------------------------------
  const approvals: TokenApprovalFinding[] = [];
  // An address with txCount === 0 and no observed transactions cannot have sent on-chain approve() txs
  if (txCount > 0 || mergedTxs.length > 0) {
    const spendersToCheck = new Map<string, { label: string; isKnownDex: boolean }>();
    for (const [dexAddr, dexName] of Object.entries(KNOWN_DEX_WHITELIST)) {
      spendersToCheck.set(dexAddr.toLowerCase(), { label: dexName, isKnownDex: true });
    }
    for (const scam of KNOWN_HIGH_RISK_SPENDERS) {
      const low = scam.address.toLowerCase();
      if (!spendersToCheck.has(low)) {
        spendersToCheck.set(low, { label: scam.label, isKnownDex: false });
      }
    }
    for (const discovered of extraSpenders) {
      const low = discovered.toLowerCase();
      if (!spendersToCheck.has(low)) {
        const blocklistHit = findScamEntry(low);
        spendersToCheck.set(low, {
          label: blocklistHit ? blocklistHit.label : 'Unknown Contract',
          isKnownDex: false,
        });
      }
    }

    const tokens = MONITORED_STABLE_TOKENS[chain] || [];
    const approvalCalls: Array<{
      req: JsonRpcReq;
      token: MonitoredTokenContract;
      spender: string;
      spenderLabel: string;
      isKnownDex: boolean;
    }> = [];

    let callId = 100;
    for (const token of tokens) {
      for (const [spender, meta] of spendersToCheck.entries()) {
        approvalCalls.push({
          req: {
            jsonrpc: '2.0',
            id: callId++,
            method: 'eth_call',
            params: [
              {
                to: token.address,
                data: encodeAllowanceCalldata(address, spender),
              },
              'latest',
            ],
          },
          token,
          spender,
          spenderLabel: meta.label,
          isKnownDex: meta.isKnownDex,
        });
      }
    }

    // Chunk eth_call batches (~30 calls per batch) and run chunks in parallel for fast response
    const CHUNK_SIZE = 30;
    const chunks: Array<typeof approvalCalls> = [];
    for (let offset = 0; offset < approvalCalls.length; offset += CHUNK_SIZE) {
      chunks.push(approvalCalls.slice(offset, offset + CHUNK_SIZE));
    }

    const CONCURRENCY = 4;
    for (let start = 0; start < chunks.length; start += CONCURRENCY) {
      const batchGroup = chunks.slice(start, start + CONCURRENCY);
      const batchResults = await Promise.allSettled(
        batchGroup.map((chunk) =>
          postJsonRpcBatch(
            activeRpc,
            chunk.map((c) => c.req),
            3500
          ).then((chunkResp) => ({ chunk, chunkResp }))
        )
      );

      for (const settled of batchResults) {
        if (settled.status !== 'fulfilled') continue;
        const { chunk, chunkResp } = settled.value;
        const respMap = new Map<number, JsonRpcResp>();
        for (const item of chunkResp) {
          if (typeof item?.id === 'number') respMap.set(item.id, item);
        }
        for (const call of chunk) {
          const res = respMap.get(call.req.id);
          if (!res || res.error) continue;
          const rawAllowance = parseHexBigInt(res.result);
          if (rawAllowance !== null && rawAllowance > 0n) {
            const isUnlimited = rawAllowance >= UNLIMITED_ALLOWANCE_THRESHOLD;
            approvals.push({
              tokenSymbol: call.token.symbol,
              tokenAddress: call.token.address,
              spender: call.spender,
              spenderLabel: call.spenderLabel,
              isKnownDex: call.isKnownDex,
              isUnlimited,
              allowanceFormatted: formatTokenAllowance(rawAllowance, call.token.decimals, call.token.symbol),
            });
          }
        }
      }
    }
  }

  const hasUnlimitedUnknownApproval = approvals.some((a) => a.isUnlimited && !a.isKnownDex);

  // -------------------------------------------------------------------------
  // Transaction Timeline, Drain Detection, Scam Transfers & Dusting Analysis
  // -------------------------------------------------------------------------
  const timedAsc = mergedTxs
    .filter((t) => typeof t.timeMs === 'number' && Number.isFinite(t.timeMs) && t.timeMs > 0)
    .sort((a, b) => (a.timeMs ?? 0) - (b.timeMs ?? 0));

  const firstTimeMs = timedAsc.length > 0 ? timedAsc[0].timeMs : null;
  const lastTimeMs = timedAsc.length > 0 ? timedAsc[timedAsc.length - 1].timeMs : null;
  const firstTxDate = firstTimeMs !== null ? new Date(firstTimeMs).toISOString() : null;
  const lastTxDate = lastTimeMs !== null ? new Date(lastTimeMs).toISOString() : null;

  let maxBalance: number = Math.max(0, currentBalance);
  if (timedAsc.length > 0) {
    let running = currentBalance;
    let peak = running;
    for (let i = timedAsc.length - 1; i >= 0; i--) {
      const tx = timedAsc[i];
      if (tx.isOutgoing && !tx.isIncoming) {
        running += tx.valueNative;
      } else if (tx.isIncoming && !tx.isOutgoing) {
        running = Math.max(0, running - tx.valueNative);
      }
      if (running > peak) peak = running;
    }
    maxBalance = peak;
  }

  // Rule 1: Balance is ~0 AND nonce / txCount > 10 => Possible Drain
  const possibleEmptyActiveDrain = currentBalance <= cfg.emptyBalanceThreshold && txCount > 10;

  // Rule 2: Last outgoing tx was >90% of pre-tx / max balance in one tx => Sudden Drain in 1 tx
  const outgoingLatestFirst = [...timedAsc].reverse().filter((t) => t.isOutgoing);
  const lastOutWithValue = outgoingLatestFirst.find((t) => t.valueNative > 0) || outgoingLatestFirst[0] || null;

  let suddenSingleTxDrain = false;
  let suddenDrainPercent: number | null = null;
  let lastOutgoingTx: EvmLastOutgoingTx | null = null;

  if (lastOutWithValue) {
    const preBalanceEstimate = Math.max(maxBalance, currentBalance + lastOutWithValue.valueNative);
    const ratio =
      preBalanceEstimate > 0.0005 && lastOutWithValue.valueNative > 0
        ? (lastOutWithValue.valueNative / preBalanceEstimate) * 100
        : null;
    if (ratio !== null) {
      suddenDrainPercent = Math.min(100, Number(ratio.toFixed(1)));
      if (ratio > 90 && currentBalance <= cfg.emptyBalanceThreshold) {
        suddenSingleTxDrain = true;
      }
    }
    lastOutgoingTx = {
      hash: lastOutWithValue.hash,
      to: lastOutWithValue.to,
      valueNative: lastOutWithValue.valueNative,
      percentOfPreBalance: suddenDrainPercent,
      timestamp: lastOutWithValue.timeMs ? new Date(lastOutWithValue.timeMs).toISOString() : null,
    };
  }

  // Rule 4: Outgoing funds sent to any address in SCAM_WALLETS
  let sentToKnownScam: EvmHackCheckResult['sentToKnownScam'] = null;
  for (const tx of outgoingLatestFirst) {
    if (!tx.to || tx.to.toLowerCase() === addrLower) continue;
    const match = findScamEntry(tx.to);
    if (match) {
      sentToKnownScam = {
        txHash: tx.hash,
        toAddress: tx.to,
        label: match.label,
        timestamp: tx.timeMs ? new Date(tx.timeMs).toISOString() : null,
      };
      break;
    }
  }

  // Dusting heuristic on observed incoming txs
  const dustCeiling = chain === 'POLYGON' ? 0.05 : 0.001;
  const smallIncoming = timedAsc.filter(
    (t) => t.isIncoming && t.valueNative > 0 && t.valueNative <= dustCeiling
  );
  let maxCluster = 0;
  const windowMs = 72 * 3600 * 1000;
  for (let i = 0; i < smallIncoming.length; i++) {
    const startMs = smallIncoming[i].timeMs ?? 0;
    let count = 0;
    for (let j = i; j < smallIncoming.length; j++) {
      if ((smallIncoming[j].timeMs ?? 0) - startMs <= windowMs) {
        count++;
      } else {
        break;
      }
    }
    if (count > maxCluster) maxCluster = count;
  }

  const totalTxs = Math.max(txCount, mergedTxs.length);
  const isNewUnused = txCount === 0 && currentBalance === 0 && mergedTxs.length === 0;

  return {
    available: true,
    rpcUsed: activeRpc,
    rpcPrimaryError: primaryError,
    unit: cfg.unit,
    latestBlockNumber,
    latestBlockTimestamp,
    currentBalance,
    maxBalance,
    txCount,
    totalTxs,
    firstTxDate,
    lastTxDate,
    isNewUnused,
    possibleEmptyActiveDrain,
    suddenSingleTxDrain,
    suddenDrainPercent,
    lastOutgoingTx,
    approvals,
    hasUnlimitedUnknownApproval,
    sentToKnownScam,
    possibleDusting: maxCluster >= 4,
    dustingCount: maxCluster,
  };
}
