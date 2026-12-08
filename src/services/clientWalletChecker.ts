import {
  OFFICIAL_EXCHANGE_WALLETS,
  SCAM_WALLETS,
  type ScamWalletEntry,
} from '../data/scamWallets';
import {
  checkEvmWalletViaPublicRpc,
  type EvmLastOutgoingTx,
  type TokenApprovalFinding,
} from '../utils/walletHackCheck';

export type WalletNetwork =
  | 'ETH'
  | 'BSC'
  | 'POLYGON'
  | 'BTC'
  | 'TRX'
  | 'LTC'
  | 'DOGE'
  | 'SOL'
  | 'UNKNOWN';

export type WalletRiskLevel = 'safe' | 'low' | 'medium' | 'high' | 'critical' | 'unknown';
export type LikelyHackedStatus = 'YES' | 'NO' | 'UNKNOWN';
export type CheckBadgeStatus = 'pass' | 'warn' | 'fail';

export type { EvmLastOutgoingTx, TokenApprovalFinding };

export interface WalletCheckItem {
  id:
    | 'format'
    | 'checksum'
    | 'blocklist'
    | 'phishing_pattern'
    | 'blockchain_sync'
    | 'drain_check'
    | 'token_approvals'
    | 'scam_transfer'
    | 'dusting_check';
  status: CheckBadgeStatus;
  detailKey: string;
  detailParams?: Record<string, string | number>;
}

export interface BlockchainSummary {
  available: boolean;
  explorerName: string;
  rpcUsed?: string;
  rpcPrimaryError?: string;
  unit: string;
  firstTxDate: string | null;
  lastTxDate: string | null;
  txCount: number;
  totalTxs: number;
  latestBlockNumber?: number | null;
  currentBalance: number | null;
  maxBalance: number | null;
  isNewUnused: boolean;
  possibleDrain: boolean;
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
  unavailableReason?: string;
}

export interface WalletCheckReport {
  rawInput: string;
  normalizedAddress: string;
  maskedAddress: string;
  detectedNetwork: WalletNetwork;
  activeExplorerNetwork: WalletNetwork;
  supportsEvmNetworkSwitch: boolean;
  formatValid: boolean;
  checksumStatus: 'valid' | 'unchecksummed' | 'invalid' | 'not_applicable';
  blocklistMatch: ScamWalletEntry | null;
  phishingMatch: {
    type: 'one_char_diff' | 'poisoning_prefix_suffix';
    officialEntity: string;
    officialAddress: string;
  } | null;
  blockchain: BlockchainSummary;
  checks: WalletCheckItem[];
  riskLevel: WalletRiskLevel;
  likelyHacked: LikelyHackedStatus;
  hackedReasonKeys: string[];
  checkedAt: string;
}

// ---------------------------------------------------------------------------
// Pure TypeScript Keccak-256 (Ethereum / EIP-55) — Zero External Dependencies
// ---------------------------------------------------------------------------
const KECCAK_RC: bigint[] = [
  0x0000000000000001n, 0x0000000000008082n, 0x800000000000808an, 0x8000000080008000n,
  0x000000000000808bn, 0x0000000080000001n, 0x8000000080008081n, 0x8000000000008009n,
  0x000000000000008an, 0x0000000000000088n, 0x0000000080008009n, 0x000000008000000an,
  0x000000008000808bn, 0x800000000000008bn, 0x8000000000008089n, 0x8000000000008003n,
  0x8000000000008002n, 0x8000000000000080n, 0x000000000000800an, 0x800000008000000an,
  0x8000000080008081n, 0x8000000000008080n, 0x0000000080000001n, 0x8000000080008008n,
];

const KECCAK_ROTC = [
  1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 2, 14,
  27, 41, 56, 8, 25, 43, 62, 18, 39, 61, 20, 44,
];

const KECCAK_PILN = [
  10, 7, 11, 17, 18, 3, 5, 16, 8, 21, 24, 4,
  15, 23, 19, 13, 12, 2, 20, 14, 22, 9, 6, 1,
];

const MASK_64 = 0xffffffffffffffffn;

function rotl64(x: bigint, n: number): bigint {
  if (n === 0) return x;
  return ((x << BigInt(n)) | (x >> BigInt(64 - n))) & MASK_64;
}

function keccakF1600(st: bigint[]): void {
  const bc = new Array<bigint>(5).fill(0n);
  for (let round = 0; round < 24; round++) {
    for (let i = 0; i < 5; i++) {
      bc[i] = st[i] ^ st[i + 5] ^ st[i + 10] ^ st[i + 15] ^ st[i + 20];
    }
    for (let i = 0; i < 5; i++) {
      const t = bc[(i + 4) % 5] ^ rotl64(bc[(i + 1) % 5], 1);
      for (let j = 0; j < 25; j += 5) {
        st[j + i] = (st[j + i] ^ t) & MASK_64;
      }
    }
    let t = st[1];
    for (let i = 0; i < 24; i++) {
      const j = KECCAK_PILN[i];
      bc[0] = st[j];
      st[j] = rotl64(t, KECCAK_ROTC[i]);
      t = bc[0];
    }
    for (let j = 0; j < 25; j += 5) {
      for (let i = 0; i < 5; i++) bc[i] = st[j + i];
      for (let i = 0; i < 5; i++) {
        st[j + i] = (bc[i] ^ (~bc[(i + 1) % 5] & bc[(i + 2) % 5])) & MASK_64;
      }
    }
    st[0] = (st[0] ^ KECCAK_RC[round]) & MASK_64;
  }
}

export function keccak256Hex(asciiInput: string): string {
  const bytes = new TextEncoder().encode(asciiInput);
  const rate = 136; // (1600 - 512) / 8
  const paddedLen = Math.ceil((bytes.length + 1) / rate) * rate;
  const buf = new Uint8Array(Math.max(paddedLen, rate));
  buf.set(bytes);
  buf[bytes.length] = 0x01; // Keccak domain separator (Ethereum)
  buf[buf.length - 1] |= 0x80;

  const state = new Array<bigint>(25).fill(0n);
  for (let offset = 0; offset < buf.length; offset += rate) {
    for (let i = 0; i < rate / 8; i++) {
      let lane = 0n;
      for (let b = 0; b < 8; b++) {
        lane |= BigInt(buf[offset + i * 8 + b]) << BigInt(8 * b);
      }
      state[i] ^= lane;
    }
    keccakF1600(state);
  }

  let hex = '';
  for (let i = 0; i < 4; i++) {
    const lane = state[i];
    for (let b = 0; b < 8; b++) {
      const byteVal = Number((lane >> BigInt(8 * b)) & 0xffn);
      hex += byteVal.toString(16).padStart(2, '0');
    }
  }
  return hex;
}

export function toEip55Checksum(address: string): string {
  const lower = address.toLowerCase().replace(/^0x/, '');
  const hash = keccak256Hex(lower);
  let out = '0x';
  for (let i = 0; i < 40; i++) {
    const ch = lower[i];
    const nibble = parseInt(hash[i], 16);
    out += nibble >= 8 ? ch.toUpperCase() : ch;
  }
  return out;
}

export function verifyEip55Checksum(address: string): 'valid' | 'unchecksummed' | 'invalid' {
  const body = address.slice(2);
  if (body === body.toLowerCase() || body === body.toUpperCase()) {
    return 'unchecksummed';
  }
  return address === toEip55Checksum(address) ? 'valid' : 'invalid';
}

// ---------------------------------------------------------------------------
// Bech32 / Bech32m Checksum Verification for BTC (bc1...) and LTC (ltc1...)
// ---------------------------------------------------------------------------
const BECH32_CHARSET = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
const BECH32_GEN = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];

function bech32Polymod(values: number[]): number {
  let chk = 1;
  for (const v of values) {
    const top = chk >> 25;
    chk = ((chk & 0x1ffffff) << 5) ^ v;
    for (let i = 0; i < 5; i++) {
      if ((top >> i) & 1) chk ^= BECH32_GEN[i];
    }
  }
  return chk;
}

function verifyBech32Address(addr: string): boolean {
  if (addr !== addr.toLowerCase() && addr !== addr.toUpperCase()) return false;
  const lower = addr.toLowerCase();
  const pos = lower.lastIndexOf('1');
  if (pos < 1 || pos + 7 > lower.length || lower.length > 90) return false;
  const hrp = lower.slice(0, pos);
  const dataStr = lower.slice(pos + 1);
  const data: number[] = [];
  for (const ch of dataStr) {
    const idx = BECH32_CHARSET.indexOf(ch);
    if (idx === -1) return false;
    data.push(idx);
  }
  const hrpExpanded: number[] = [];
  for (let i = 0; i < hrp.length; i++) hrpExpanded.push(hrp.charCodeAt(i) >> 5);
  hrpExpanded.push(0);
  for (let i = 0; i < hrp.length; i++) hrpExpanded.push(hrp.charCodeAt(i) & 31);
  const mod = bech32Polymod([...hrpExpanded, ...data]);
  // Bech32 (witness v0) = 1, Bech32m (witness v1+ / taproot) = 0x2bc830a3
  return mod === 1 || mod === 0x2bc830a3;
}

// ---------------------------------------------------------------------------
// Network Detection & Address Validation
// ---------------------------------------------------------------------------
export function maskWalletAddress(addr: string): string {
  const clean = (addr || '').trim();
  if (clean.length <= 12) return clean;
  return `${clean.slice(0, 6)}...${clean.slice(-4)}`;
}

export function detectWalletAddress(
  rawInput: string,
  preferredEvmNetwork: 'ETH' | 'BSC' | 'POLYGON' = 'ETH'
): {
  normalizedAddress: string;
  detectedNetwork: WalletNetwork;
  supportsEvmNetworkSwitch: boolean;
  formatValid: boolean;
  checksumStatus: 'valid' | 'unchecksummed' | 'invalid' | 'not_applicable';
} {
  const clean = (rawInput || '').trim();
  if (!clean) {
    return {
      normalizedAddress: '',
      detectedNetwork: 'UNKNOWN',
      supportsEvmNetworkSwitch: false,
      formatValid: false,
      checksumStatus: 'not_applicable',
    };
  }

  // 1. EVM (ETH / BSC / Polygon)
  if (/^0x/i.test(clean)) {
    const valid = /^0x[a-fA-F0-9]{40}$/.test(clean);
    return {
      normalizedAddress: clean,
      detectedNetwork: preferredEvmNetwork,
      supportsEvmNetworkSwitch: true,
      formatValid: valid,
      checksumStatus: valid ? verifyEip55Checksum(clean) : 'not_applicable',
    };
  }

  // 2. Bitcoin Bech32 (bc1...)
  if (/^bc1/i.test(clean)) {
    const valid = /^bc1[qpzry9x8gf2tvdw0s3jn54khce6mua7l]{38,59}$/i.test(clean);
    const checksumOk = valid && verifyBech32Address(clean);
    return {
      normalizedAddress: clean,
      detectedNetwork: 'BTC',
      supportsEvmNetworkSwitch: false,
      formatValid: valid,
      checksumStatus: valid ? (checksumOk ? 'valid' : 'invalid') : 'not_applicable',
    };
  }

  // 3. Litecoin Bech32 (ltc1...)
  if (/^ltc1/i.test(clean)) {
    const valid = /^ltc1[qpzry9x8gf2tvdw0s3jn54khce6mua7l]{38,59}$/i.test(clean);
    const checksumOk = valid && verifyBech32Address(clean);
    return {
      normalizedAddress: clean,
      detectedNetwork: 'LTC',
      supportsEvmNetworkSwitch: false,
      formatValid: valid,
      checksumStatus: valid ? (checksumOk ? 'valid' : 'invalid') : 'not_applicable',
    };
  }

  // 4. TRON (T... 34 chars Base58)
  if (clean.startsWith('T')) {
    const valid = /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(clean);
    return {
      normalizedAddress: clean,
      detectedNetwork: 'TRX',
      supportsEvmNetworkSwitch: false,
      formatValid: valid,
      checksumStatus: valid ? 'valid' : 'not_applicable',
    };
  }

  // 5. Bitcoin Base58 (1... or 3..., length 26-35)
  if (/^[13][1-9A-HJ-NP-Za-km-z]{25,34}$/.test(clean)) {
    return {
      normalizedAddress: clean,
      detectedNetwork: 'BTC',
      supportsEvmNetworkSwitch: false,
      formatValid: true,
      checksumStatus: 'valid',
    };
  }

  // 6. Litecoin Base58 (L... or M..., length 27-35)
  if (/^[LM][1-9A-HJ-NP-Za-km-z]{26,34}$/.test(clean)) {
    return {
      normalizedAddress: clean,
      detectedNetwork: 'LTC',
      supportsEvmNetworkSwitch: false,
      formatValid: true,
      checksumStatus: 'valid',
    };
  }

  // 7. Dogecoin Base58 (D..., A..., 9..., length 34)
  if (/^[DA9][1-9A-HJ-NP-Za-km-z]{33}$/.test(clean)) {
    return {
      normalizedAddress: clean,
      detectedNetwork: 'DOGE',
      supportsEvmNetworkSwitch: false,
      formatValid: true,
      checksumStatus: 'valid',
    };
  }

  // 8. Solana (Base58 32-44 chars)
  if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(clean)) {
    return {
      normalizedAddress: clean,
      detectedNetwork: 'SOL',
      supportsEvmNetworkSwitch: false,
      formatValid: true,
      checksumStatus: 'valid',
    };
  }

  // Unrecognized / invalid format
  return {
    normalizedAddress: clean,
    detectedNetwork: 'UNKNOWN',
    supportsEvmNetworkSwitch: false,
    formatValid: false,
    checksumStatus: 'not_applicable',
  };
}

// ---------------------------------------------------------------------------
// Local Blocklist & Phishing Pattern Matching
// ---------------------------------------------------------------------------
const SCAM_LOOKUP_MAP = new Map<string, ScamWalletEntry>();
for (const entry of SCAM_WALLETS) {
  const key = entry.address.startsWith('0x') ? entry.address.toLowerCase() : entry.address;
  SCAM_LOOKUP_MAP.set(key, entry);
}

export function findInLocalBlocklist(address: string): ScamWalletEntry | null {
  const clean = (address || '').trim();
  if (!clean) return null;
  const key = clean.startsWith('0x') ? clean.toLowerCase() : clean;
  return SCAM_LOOKUP_MAP.get(key) || null;
}

function charDiffCount(a: string, b: string): number {
  if (a.length !== b.length) return 999;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      diff++;
      if (diff > 2) return diff;
    }
  }
  return diff;
}

export function detectPhishingSimilarity(address: string): {
  type: 'one_char_diff' | 'poisoning_prefix_suffix';
  officialEntity: string;
  officialAddress: string;
} | null {
  const clean = (address || '').trim();
  if (!clean) return null;
  const isHex = clean.startsWith('0x');
  const norm = isHex ? clean.toLowerCase() : clean;

  for (const official of OFFICIAL_EXCHANGE_WALLETS) {
    const offNorm = official.address.startsWith('0x')
      ? official.address.toLowerCase()
      : official.address;

    if (norm === offNorm) {
      return null; // Exact match to official wallet — safe!
    }

    // 1-char typosquat difference
    if (charDiffCount(norm, offNorm) === 1) {
      return {
        type: 'one_char_diff',
        officialEntity: official.entity,
        officialAddress: official.address,
      };
    }

    // Address poisoning pattern: same first 6 chars (or 4 hex after 0x) AND same last 4 chars
    if (norm.length >= 20 && offNorm.length >= 20) {
      const prefixLen = isHex ? 6 : 5;
      if (
        norm.slice(0, prefixLen) === offNorm.slice(0, prefixLen) &&
        norm.slice(-4) === offNorm.slice(-4)
      ) {
        return {
          type: 'poisoning_prefix_suffix',
          officialEntity: official.entity,
          officialAddress: official.address,
        };
      }
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Direct Browser Blockchain Fetch (Zero Backend, Public Free APIs, Graceful Fallback)
// ---------------------------------------------------------------------------
interface NormalizedTx {
  hash: string;
  timeMs: number | null;
  from: string;
  to: string;
  valueNative: number;
  isIncoming: boolean;
  isOutgoing: boolean;
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 4000): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP_${res.status}`);
    }
    const text = await res.text();
    return JSON.parse(text) as unknown;
  } finally {
    clearTimeout(timer);
  }
}

function analyzeTransactions(
  address: string,
  network: WalletNetwork,
  explorerName: string,
  unit: string,
  currentBalance: number | null,
  totalTxCount: number,
  txs: NormalizedTx[]
): BlockchainSummary {
  const safeTxs = Array.isArray(txs) ? txs : [];
  const timed = safeTxs
    .filter((t) => typeof t.timeMs === 'number' && Number.isFinite(t.timeMs) && t.timeMs > 0)
    .sort((a, b) => (a.timeMs ?? 0) - (b.timeMs ?? 0));

  const firstTimeMs = timed.length > 0 ? timed[0].timeMs : null;
  const lastTimeMs = timed.length > 0 ? timed[timed.length - 1].timeMs : null;
  const firstTxDate = firstTimeMs !== null ? new Date(firstTimeMs).toISOString() : null;
  const lastTxDate = lastTimeMs !== null ? new Date(lastTimeMs).toISOString() : null;

  const isNewUnused = totalTxCount === 0 && safeTxs.length === 0;

  // Estimate max balance by walking backward from currentBalance across recent txs
  let maxBalance: number | null = currentBalance !== null ? Math.max(0, currentBalance) : null;
  if (currentBalance !== null && timed.length > 0) {
    let running = currentBalance;
    let peak = running;
    for (let i = timed.length - 1; i >= 0; i--) {
      const tx = timed[i];
      if (tx.isOutgoing && !tx.isIncoming) {
        running += tx.valueNative;
      } else if (tx.isIncoming && !tx.isOutgoing) {
        running = Math.max(0, running - tx.valueNative);
      }
      if (running > peak) peak = running;
    }
    maxBalance = peak;
  }

  // Drain checks:
  // 1) Sudden drain >90% in last outgoing tx -> near zero
  // 2) Active history (txCount > 10) with near-zero balance
  const significantFloor = network === 'TRX' ? 10 : network === 'BTC' ? 0.001 : 0.01;
  const nearZeroCeiling = network === 'TRX' ? 2 : network === 'BTC' ? 0.0002 : 0.003;
  const effectiveTxCount = Math.max(totalTxCount, safeTxs.length);
  const outgoingTxs = timed.filter((t) => t.isOutgoing && t.valueNative > 0);
  const lastOut = outgoingTxs.length > 0 ? outgoingTxs[outgoingTxs.length - 1] : null;

  let suddenSingleTxDrain = false;
  let suddenDrainPercent: number | null = null;
  let lastOutgoingTx: EvmLastOutgoingTx | null = null;

  if (lastOut && currentBalance !== null) {
    const preBal = Math.max(maxBalance ?? 0, currentBalance + lastOut.valueNative);
    if (preBal > significantFloor) {
      const pct = Math.min(100, Number(((lastOut.valueNative / preBal) * 100).toFixed(1)));
      suddenDrainPercent = pct;
      if (pct > 90 && currentBalance <= nearZeroCeiling) {
        suddenSingleTxDrain = true;
      }
    }
    lastOutgoingTx = {
      hash: lastOut.hash,
      to: lastOut.to,
      valueNative: lastOut.valueNative,
      percentOfPreBalance: suddenDrainPercent,
      timestamp: lastOut.timeMs ? new Date(lastOut.timeMs).toISOString() : null,
    };
  }

  const possibleEmptyActiveDrain =
    currentBalance !== null && currentBalance <= nearZeroCeiling && effectiveTxCount > 10;
  const possibleDrain = suddenSingleTxDrain || possibleEmptyActiveDrain;

  // Check if outgoing txs (prioritizing latest outgoing tx) went to any blocklisted scam address
  let sentToKnownScam: BlockchainSummary['sentToKnownScam'] = null;
  const normAddr = address.startsWith('0x') ? address.toLowerCase() : address;
  const outgoingLatestFirst = [...timed].reverse().filter((t) => t.isOutgoing && t.to);
  for (const tx of outgoingLatestFirst) {
    const targetNorm = tx.to.startsWith('0x') ? tx.to.toLowerCase() : tx.to;
    if (targetNorm === normAddr) continue;
    const match = findInLocalBlocklist(tx.to);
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

  // Dusting / phishing check: >= 4 tiny incoming txs within 72 hours
  const dustCeiling = network === 'TRX' ? 1 : network === 'BTC' ? 0.0001 : 0.001;
  const smallIncoming = timed.filter(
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
  const possibleDusting = maxCluster >= 4;

  return {
    available: true,
    explorerName,
    rpcUsed: explorerName,
    unit,
    firstTxDate,
    lastTxDate,
    txCount: effectiveTxCount,
    totalTxs: effectiveTxCount,
    currentBalance,
    maxBalance,
    isNewUnused,
    possibleDrain,
    possibleEmptyActiveDrain,
    suddenSingleTxDrain,
    suddenDrainPercent,
    lastOutgoingTx,
    approvals: [],
    hasUnlimitedUnknownApproval: false,
    sentToKnownScam,
    possibleDusting,
    dustingCount: maxCluster,
  };
}

async function queryEvmViaRpc(
  address: string,
  network: 'ETH' | 'BSC' | 'POLYGON'
): Promise<BlockchainSummary> {
  const res = await checkEvmWalletViaPublicRpc(address, network);
  if (!res.available) {
    return {
      available: false,
      explorerName: `Public RPC (${network})`,
      rpcUsed: res.rpcUsed,
      rpcPrimaryError: res.rpcPrimaryError,
      unit: res.unit,
      firstTxDate: null,
      lastTxDate: null,
      txCount: 0,
      totalTxs: 0,
      latestBlockNumber: null,
      currentBalance: null,
      maxBalance: null,
      isNewUnused: false,
      possibleDrain: false,
      possibleEmptyActiveDrain: false,
      suddenSingleTxDrain: false,
      suddenDrainPercent: null,
      lastOutgoingTx: null,
      approvals: [],
      hasUnlimitedUnknownApproval: false,
      sentToKnownScam: null,
      possibleDusting: false,
      dustingCount: 0,
      unavailableReason: res.rpcError || 'Public RPC unreachable',
    };
  }

  return {
    available: true,
    explorerName: `Public RPC (${res.rpcUsed.replace(/^https?:\/\//, '')})`,
    rpcUsed: res.rpcUsed,
    rpcPrimaryError: res.rpcPrimaryError,
    unit: res.unit,
    firstTxDate: res.firstTxDate,
    lastTxDate: res.lastTxDate || res.latestBlockTimestamp,
    txCount: res.txCount,
    totalTxs: res.totalTxs,
    latestBlockNumber: res.latestBlockNumber,
    currentBalance: res.currentBalance,
    maxBalance: res.maxBalance,
    isNewUnused: res.isNewUnused,
    possibleDrain: res.possibleEmptyActiveDrain || res.suddenSingleTxDrain,
    possibleEmptyActiveDrain: res.possibleEmptyActiveDrain,
    suddenSingleTxDrain: res.suddenSingleTxDrain,
    suddenDrainPercent: res.suddenDrainPercent,
    lastOutgoingTx: res.lastOutgoingTx,
    approvals: res.approvals,
    hasUnlimitedUnknownApproval: res.hasUnlimitedUnknownApproval,
    sentToKnownScam: res.sentToKnownScam,
    possibleDusting: res.possibleDusting,
    dustingCount: res.dustingCount,
  };
}

async function queryBtcBlockstream(address: string): Promise<BlockchainSummary> {
  let explorerName = 'Mempool.space / Blockstream';
  const unit = 'BTC';
  try {
    const fetchEsplora = async (base: string, label: string) => {
      const [infoJson, txsJson] = await Promise.all([
        fetchJsonWithTimeout(`${base}/address/${encodeURIComponent(address)}`, 4000),
        fetchJsonWithTimeout(`${base}/address/${encodeURIComponent(address)}/txs`, 4000),
      ]);
      return { infoJson, txsJson, label };
    };

    const { infoJson, txsJson, label } = await Promise.any([
      fetchEsplora('https://mempool.space/api', 'Mempool.space'),
      fetchEsplora('https://blockstream.info/api', 'Blockstream.info'),
    ]);
    explorerName = label;

    const info = (infoJson && typeof infoJson === 'object' ? infoJson : {}) as {
      chain_stats?: { funded_txo_sum?: number; spent_txo_sum?: number; tx_count?: number };
      mempool_stats?: { funded_txo_sum?: number; spent_txo_sum?: number; tx_count?: number };
    };

    const funded =
      Number(info?.chain_stats?.funded_txo_sum ?? 0) +
      Number(info?.mempool_stats?.funded_txo_sum ?? 0);
    const spent =
      Number(info?.chain_stats?.spent_txo_sum ?? 0) +
      Number(info?.mempool_stats?.spent_txo_sum ?? 0);
    const txCount =
      Number(info?.chain_stats?.tx_count ?? 0) + Number(info?.mempool_stats?.tx_count ?? 0);

    const currentBalance = Number.isFinite(funded - spent) ? (funded - spent) / 1e8 : null;
    const rawTxs = Array.isArray(txsJson) ? (txsJson as Array<Record<string, unknown>>) : [];

    const normalized: NormalizedTx[] = rawTxs.map((tx) => {
      const vin = Array.isArray(tx?.vin) ? (tx.vin as Array<Record<string, unknown>>) : [];
      const vout = Array.isArray(tx?.vout) ? (tx.vout as Array<Record<string, unknown>>) : [];
      const statusObj = (tx?.status && typeof tx.status === 'object'
        ? tx.status
        : {}) as Record<string, unknown>;
      const blockTime = Number(statusObj?.block_time ?? 0);

      let inputFromSelf = 0;
      for (const inp of vin) {
        const prevout = (inp?.prevout && typeof inp.prevout === 'object'
          ? inp.prevout
          : {}) as Record<string, unknown>;
        if (String(prevout?.scriptpubkey_address ?? '') === address) {
          inputFromSelf += Number(prevout?.value ?? 0);
        }
      }

      let outputToSelf = 0;
      let firstExternalTo = '';
      let outputExternal = 0;
      for (const out of vout) {
        const outAddr = String(out?.scriptpubkey_address ?? '');
        const outVal = Number(out?.value ?? 0);
        if (outAddr === address) {
          outputToSelf += outVal;
        } else {
          if (!firstExternalTo && outAddr) firstExternalTo = outAddr;
          outputExternal += outVal;
        }
      }

      const isOutgoing = inputFromSelf > 0;
      const isIncoming = !isOutgoing && outputToSelf > 0;
      const netValSats = isOutgoing ? outputExternal : outputToSelf;

      return {
        hash: String(tx?.txid ?? ''),
        timeMs: Number.isFinite(blockTime) && blockTime > 0 ? blockTime * 1000 : null,
        from: isOutgoing ? address : '',
        to: isOutgoing ? firstExternalTo : address,
        valueNative: Number.isFinite(netValSats) ? netValSats / 1e8 : 0,
        isIncoming,
        isOutgoing,
      };
    });

    return analyzeTransactions(
      address,
      'BTC',
      explorerName,
      unit,
      currentBalance,
      txCount,
      normalized
    );
  } catch (err) {
    return {
      available: false,
      explorerName,
      rpcUsed: explorerName,
      unit,
      firstTxDate: null,
      lastTxDate: null,
      txCount: 0,
      totalTxs: 0,
      currentBalance: null,
      maxBalance: null,
      isNewUnused: false,
      possibleDrain: false,
      possibleEmptyActiveDrain: false,
      suddenSingleTxDrain: false,
      suddenDrainPercent: null,
      lastOutgoingTx: null,
      approvals: [],
      hasUnlimitedUnknownApproval: false,
      sentToKnownScam: null,
      possibleDusting: false,
      dustingCount: 0,
      unavailableReason: err instanceof Error ? err.message : 'Network error',
    };
  }
}

async function queryTronscan(address: string): Promise<BlockchainSummary> {
  let explorerName = 'TronScan';
  const unit = 'TRX';
  try {
    const [accJson, txJson] = await Promise.all([
      fetchJsonWithTimeout(
        `https://apilist.tronscanapi.com/api/account?address=${encodeURIComponent(address)}`,
        3500
      ),
      fetchJsonWithTimeout(
        `https://apilist.tronscanapi.com/api/transaction?address=${encodeURIComponent(
          address
        )}&limit=50&sort=-timestamp`,
        3500
      ).catch(() => null),
    ]);

    const acc = (accJson && typeof accJson === 'object' ? accJson : {}) as Record<string, unknown>;
    const rawBal = Number(acc?.balance ?? 0);
    const currentBalance = Number.isFinite(rawBal) ? rawBal / 1e6 : null;
    const totalTxCount = Number(acc?.totalTransactionCount ?? 0);

    const txObj = (txJson && typeof txJson === 'object' ? txJson : {}) as {
      data?: unknown;
      total?: number;
    };
    const rawTxs = Array.isArray(txObj?.data)
      ? (txObj.data as Array<Record<string, unknown>>)
      : [];

    const normalized: NormalizedTx[] = rawTxs.map((tx) => {
      const from = String(tx?.ownerAddress ?? '');
      const to = String(tx?.toAddress ?? '');
      const amountSun = Number(tx?.amount ?? 0);
      const ts = Number(tx?.timestamp ?? 0);
      return {
        hash: String(tx?.hash ?? ''),
        timeMs: Number.isFinite(ts) && ts > 0 ? ts : null,
        from,
        to,
        valueNative: Number.isFinite(amountSun) ? amountSun / 1e6 : 0,
        isIncoming: to === address,
        isOutgoing: from === address,
      };
    });

    return analyzeTransactions(
      address,
      'TRX',
      explorerName,
      unit,
      currentBalance,
      Number.isFinite(totalTxCount) && totalTxCount > 0 ? totalTxCount : normalized.length,
      normalized
    );
  } catch (err) {
    // Fallback to TronGrid v1 account endpoint if TronScan rate-limits (HTTP 429) or fails
    try {
      const tgJson = (await fetchJsonWithTimeout(
        `https://api.trongrid.io/v1/accounts/${encodeURIComponent(address)}`,
        3500
      )) as { data?: Array<{ balance?: number; create_time?: number; latest_opration_time?: number }> };
      if (tgJson && Array.isArray(tgJson.data)) {
        explorerName = 'TronGrid';
        const acc = tgJson.data[0];
        const currentBalance = acc && typeof acc.balance === 'number' ? acc.balance / 1e6 : 0;
        const hasActivity = Boolean(acc && (acc.create_time || acc.latest_opration_time));
        return analyzeTransactions(
          address,
          'TRX',
          explorerName,
          unit,
          currentBalance,
          hasActivity ? 1 : 0,
          []
        );
      }
    } catch {
      // ignore fallback error and surface primary error cleanly
    }

    return {
      available: false,
      explorerName,
      rpcUsed: explorerName,
      unit,
      firstTxDate: null,
      lastTxDate: null,
      txCount: 0,
      totalTxs: 0,
      currentBalance: null,
      maxBalance: null,
      isNewUnused: false,
      possibleDrain: false,
      possibleEmptyActiveDrain: false,
      suddenSingleTxDrain: false,
      suddenDrainPercent: null,
      lastOutgoingTx: null,
      approvals: [],
      hasUnlimitedUnknownApproval: false,
      sentToKnownScam: null,
      possibleDusting: false,
      dustingCount: 0,
      unavailableReason: err instanceof Error ? err.message : 'Network error',
    };
  }
}

function unavailableSummary(network: WalletNetwork): BlockchainSummary {
  const unitMap: Record<WalletNetwork, string> = {
    ETH: 'ETH',
    BSC: 'BNB',
    POLYGON: 'POL',
    BTC: 'BTC',
    TRX: 'TRX',
    LTC: 'LTC',
    DOGE: 'DOGE',
    SOL: 'SOL',
    UNKNOWN: '',
  };
  return {
    available: false,
    explorerName: 'Public RPC / Explorer',
    rpcUsed: 'None',
    unit: unitMap[network] || '',
    firstTxDate: null,
    lastTxDate: null,
    txCount: 0,
    totalTxs: 0,
    currentBalance: null,
    maxBalance: null,
    isNewUnused: false,
    possibleDrain: false,
    possibleEmptyActiveDrain: false,
    suddenSingleTxDrain: false,
    suddenDrainPercent: null,
    lastOutgoingTx: null,
    approvals: [],
    hasUnlimitedUnknownApproval: false,
    sentToKnownScam: null,
    possibleDusting: false,
    dustingCount: 0,
    unavailableReason: `No browser public RPC/explorer adapter configured for ${network}`,
  };
}

// ---------------------------------------------------------------------------
// Full Frontend-Only Wallet Security Evaluation
// ---------------------------------------------------------------------------
export async function runClientWalletCheck(
  rawInput: string,
  evmNetworkChoice: 'ETH' | 'BSC' | 'POLYGON' = 'ETH'
): Promise<WalletCheckReport> {
  const detection = detectWalletAddress(rawInput, evmNetworkChoice);
  const address = detection.normalizedAddress;
  const maskedAddress = maskWalletAddress(address);

  const blocklistMatch = detection.formatValid ? findInLocalBlocklist(address) : null;
  const phishingMatch = detection.formatValid ? detectPhishingSimilarity(address) : null;

  let blockchain: BlockchainSummary;
  if (!detection.formatValid) {
    blockchain = unavailableSummary(detection.detectedNetwork);
  } else if (
    detection.detectedNetwork === 'ETH' ||
    detection.detectedNetwork === 'BSC' ||
    detection.detectedNetwork === 'POLYGON'
  ) {
    blockchain = await queryEvmViaRpc(address, detection.detectedNetwork);
  } else if (detection.detectedNetwork === 'BTC') {
    blockchain = await queryBtcBlockstream(address);
  } else if (detection.detectedNetwork === 'TRX') {
    blockchain = await queryTronscan(address);
  } else {
    blockchain = unavailableSummary(detection.detectedNetwork);
  }

  // Build transparent check items
  const checks: WalletCheckItem[] = [];

  // 1. Format
  checks.push({
    id: 'format',
    status: detection.formatValid ? 'pass' : 'fail',
    detailKey: detection.formatValid ? 'formatValid' : 'formatInvalid',
    detailParams: { network: detection.detectedNetwork },
  });

  // 2. Checksum
  checks.push({
    id: 'checksum',
    status:
      detection.checksumStatus === 'valid'
        ? 'pass'
        : detection.checksumStatus === 'invalid'
        ? 'fail'
        : 'warn',
    detailKey:
      detection.checksumStatus === 'valid'
        ? 'checksumValid'
        : detection.checksumStatus === 'invalid'
        ? 'checksumInvalid'
        : detection.checksumStatus === 'unchecksummed'
        ? 'checksumUnchecked'
        : 'checksumNotApplicable',
  });

  // 3. Blocklist
  checks.push({
    id: 'blocklist',
    status: blocklistMatch ? 'fail' : 'pass',
    detailKey: blocklistMatch ? 'blocklistHit' : 'blocklistClean',
    detailParams: blocklistMatch ? { label: blocklistMatch.label } : undefined,
  });

  // 4. Phishing Similarity
  checks.push({
    id: 'phishing_pattern',
    status: phishingMatch ? 'warn' : 'pass',
    detailKey: phishingMatch
      ? phishingMatch.type === 'one_char_diff'
        ? 'phishingOneChar'
        : 'phishingPoisoning'
      : 'phishingClean',
    detailParams: phishingMatch ? { entity: phishingMatch.officialEntity } : undefined,
  });

  // 5. Public RPC / Blockchain Sync
  checks.push({
    id: 'blockchain_sync',
    status: blockchain.available ? 'pass' : 'warn',
    detailKey: blockchain.available ? 'blockchainOkRpc' : 'blockchainUnavailableWithReason',
    detailParams: blockchain.available
      ? {
          rpc: blockchain.rpcUsed || blockchain.explorerName,
          txCount: blockchain.txCount,
        }
      : {
          reason: blockchain.unavailableReason || 'RPC error',
        },
  });

  // 6-9. On-chain behavior & approval checks if available
  if (blockchain.available) {
    const balFormatted =
      blockchain.currentBalance !== null ? blockchain.currentBalance.toFixed(6) : '0';

    if (blockchain.suddenSingleTxDrain) {
      checks.push({
        id: 'drain_check',
        status: 'fail',
        detailKey: 'drainSuddenSingleTx',
        detailParams: {
          pct: blockchain.suddenDrainPercent ?? 95,
          bal: balFormatted,
          unit: blockchain.unit,
          txCount: blockchain.txCount,
        },
      });
    } else if (blockchain.possibleEmptyActiveDrain) {
      checks.push({
        id: 'drain_check',
        status: 'fail',
        detailKey: 'drainEmptyActive',
        detailParams: {
          bal: balFormatted,
          unit: blockchain.unit,
          txCount: blockchain.txCount,
        },
      });
    } else {
      checks.push({
        id: 'drain_check',
        status: 'pass',
        detailKey: 'drainClean',
      });
    }

    if (detection.supportsEvmNetworkSwitch) {
      const critApproval = blockchain.approvals.find((a) => a.isUnlimited && !a.isKnownDex);
      if (critApproval) {
        checks.push({
          id: 'token_approvals',
          status: 'fail',
          detailKey: 'approvalsUnlimitedUnknown',
          detailParams: {
            token: critApproval.tokenSymbol,
            spender: critApproval.spender,
          },
        });
      } else if (blockchain.approvals.length > 0) {
        checks.push({
          id: 'token_approvals',
          status: 'pass',
          detailKey: 'approvalsDexOnly',
          detailParams: { count: blockchain.approvals.length },
        });
      } else {
        checks.push({
          id: 'token_approvals',
          status: 'pass',
          detailKey: 'approvalsNone',
        });
      }
    }

    checks.push({
      id: 'scam_transfer',
      status: blockchain.sentToKnownScam ? 'fail' : 'pass',
      detailKey: blockchain.sentToKnownScam ? 'scamTransferDetected' : 'scamTransferClean',
      detailParams: blockchain.sentToKnownScam
        ? { label: blockchain.sentToKnownScam.label }
        : undefined,
    });

    checks.push({
      id: 'dusting_check',
      status: blockchain.possibleDusting ? 'warn' : 'pass',
      detailKey: blockchain.possibleDusting ? 'dustingDetected' : 'dustingClean',
      detailParams: { count: blockchain.dustingCount },
    });
  }

  // Risk Level & Likely Hacked Determination
  // CRITICAL RULE: NEVER return 'safe' or 'low' if blockchain check failed!
  let riskLevel: WalletRiskLevel = 'safe';
  let likelyHacked: LikelyHackedStatus = 'NO';
  const hackedReasonKeys: string[] = [];

  if (!detection.formatValid) {
    riskLevel = 'medium';
    likelyHacked = 'UNKNOWN';
    hackedReasonKeys.push('reasonInvalidFormat');
  } else if (blocklistMatch) {
    riskLevel = 'critical';
    likelyHacked = 'YES';
    hackedReasonKeys.push('reasonInBlocklist');
    if (blockchain.hasUnlimitedUnknownApproval) {
      hackedReasonKeys.push('reasonUnlimitedUnknownApproval');
    }
    if (blockchain.possibleEmptyActiveDrain) {
      hackedReasonKeys.push('reasonEmptyActiveDrain');
    }
  } else if (blockchain.sentToKnownScam || blockchain.hasUnlimitedUnknownApproval) {
    riskLevel = 'critical';
    likelyHacked = 'YES';
    if (blockchain.sentToKnownScam) hackedReasonKeys.push('reasonSentToScam');
    if (blockchain.hasUnlimitedUnknownApproval) hackedReasonKeys.push('reasonUnlimitedUnknownApproval');
    if (blockchain.suddenSingleTxDrain) hackedReasonKeys.push('reasonSuddenSingleTxDrain');
    if (blockchain.possibleEmptyActiveDrain) hackedReasonKeys.push('reasonEmptyActiveDrain');
  } else if (blockchain.suddenSingleTxDrain || blockchain.possibleEmptyActiveDrain) {
    riskLevel = 'high';
    likelyHacked = 'YES';
    if (blockchain.suddenSingleTxDrain) hackedReasonKeys.push('reasonSuddenSingleTxDrain');
    if (blockchain.possibleEmptyActiveDrain) hackedReasonKeys.push('reasonEmptyActiveDrain');
  } else if (!blockchain.available) {
    riskLevel =
      phishingMatch || detection.checksumStatus === 'invalid' ? 'medium' : 'unknown';
    likelyHacked = 'UNKNOWN';
    if (phishingMatch) hackedReasonKeys.push('reasonPhishingSimilar');
    if (detection.checksumStatus === 'invalid') hackedReasonKeys.push('reasonInvalidChecksum');
    hackedReasonKeys.push('reasonBlockchainUnavailable');
  } else if (phishingMatch || blockchain.possibleDusting || detection.checksumStatus === 'invalid') {
    riskLevel = 'medium';
    likelyHacked = 'NO';
    if (phishingMatch) hackedReasonKeys.push('reasonPhishingSimilar');
    if (blockchain.possibleDusting) hackedReasonKeys.push('reasonDusting');
    if (detection.checksumStatus === 'invalid') hackedReasonKeys.push('reasonInvalidChecksum');
  } else if (blockchain.isNewUnused) {
    riskLevel = 'low';
    likelyHacked = 'NO';
    hackedReasonKeys.push('reasonNewUnused');
  } else {
    riskLevel = 'safe';
    likelyHacked = 'NO';
    hackedReasonKeys.push('reasonCleanHistory');
  }

  return {
    rawInput,
    normalizedAddress: address,
    maskedAddress,
    detectedNetwork: detection.detectedNetwork,
    activeExplorerNetwork: detection.detectedNetwork,
    supportsEvmNetworkSwitch: detection.supportsEvmNetworkSwitch,
    formatValid: detection.formatValid,
    checksumStatus: detection.checksumStatus,
    blocklistMatch,
    phishingMatch,
    blockchain,
    checks,
    riskLevel,
    likelyHacked,
    hackedReasonKeys,
    checkedAt: new Date().toISOString(),
  };
}
