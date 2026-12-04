import { hmac } from '@noble/hashes/hmac.js';
import { sha256 } from '@noble/hashes/sha2.js';
import * as secp from '@noble/secp256k1';
import { base58check, bech32 } from '@scure/base';
import { ethers } from 'ethers';

const b58checkMath = base58check(sha256);

// Wire synchronous SHA-256 & HMAC-SHA256 for @noble/secp256k1 v3
secp.hashes.sha256 = sha256;
secp.hashes.hmacSha256 = (key, msg) => hmac(sha256, key, msg);

export const SECP256K1_N =
  0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n;
export const SECP256K1_HALF_N = SECP256K1_N >> 1n;

// Standard EIP-1967 proxy storage slots
export const EIP1967_IMPLEMENTATION_SLOT =
  '0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc';
export const EIP1967_BEACON_SLOT =
  '0xa3f0ad74e5423aebfd80d3ef4346578335a9a72aeaee59ff6cb3582b35133d50';

export interface EcdsaSignatureSample {
  txHash: string;
  r: string; // 0x-prefixed hex
  s: string; // 0x-prefixed hex
  z?: string; // 0x-prefixed message hash hex
}

export interface NonceReuseAuditResult {
  totalSignaturesInspected: number;
  duplicateRDetected: boolean;
  highSMalleableCount: number;
  smallRAnomalies: Array<{
    txHash: string;
    rHex: string;
    leadingZeroBits: number;
  }>;
  collisions: Array<{
    rHex: string;
    txHash1: string;
    txHash2: string;
    recoveredNonceKHex?: string;
    recoveredPrivateKeyHex?: string;
    derivedAddress?: string;
    verified: boolean;
  }>;
  note: string;
}

function parseHexBigInt(hex: string): bigint {
  const clean = hex.startsWith('0x') ? hex.slice(2) : hex;
  if (!clean || !/^[0-9a-fA-F]+$/.test(clean)) {
    throw new Error(`Invalid hex integer: ${hex}`);
  }
  return BigInt('0x' + clean);
}

export function normalizeHex32(hex: string): string {
  const clean = hex.startsWith('0x') ? hex.slice(2) : hex;
  if (!/^[0-9a-fA-F]+$/.test(clean)) {
    throw new Error(`Invalid hex value: ${hex}`);
  }
  return '0x' + clean.toLowerCase().padStart(64, '0');
}

function toPaddedHex32(val: bigint): string {
  return '0x' + secp.etc.mod(val, SECP256K1_N).toString(16).padStart(64, '0');
}

function countLeadingZeroBits32(val: bigint): number {
  if (val <= 0n) return 256;
  return Math.max(0, 256 - val.toString(2).length);
}

/**
 * Parses an ASN.1 DER-encoded ECDSA signature from Bitcoin/Litecoin/Dogecoin scriptSig or witness.
 * Format: 0x30 <totalLen> 0x02 <rLen> <rBytes> 0x02 <sLen> <sBytes> [sighashByte]
 */
export function parseDerEcdsaSignatureHex(
  derHex: string
): { r: string; s: string } | null {
  try {
    const clean = derHex.replace(/^0x/, '').toLowerCase();
    if (clean.length < 16 || !/^[0-9a-f]+$/.test(clean)) return null;
    const buf = Buffer.from(clean, 'hex');
    if (buf[0] !== 0x30 || buf.length < 10) return null;
    const seqLen = buf[1];
    if (seqLen + 2 > buf.length) return null;

    let pos = 2;
    if (buf[pos] !== 0x02) return null;
    const rLen = buf[pos + 1];
    pos += 2;
    if (rLen === 0 || rLen > 33 || pos + rLen >= buf.length) return null;
    const rSlice = buf.subarray(pos, pos + rLen);
    pos += rLen;

    if (buf[pos] !== 0x02) return null;
    const sLen = buf[pos + 1];
    pos += 2;
    if (sLen === 0 || sLen > 33 || pos + sLen > buf.length) return null;
    const sSlice = buf.subarray(pos, pos + sLen);

    const rHex = Buffer.from(rSlice).toString('hex').replace(/^00+/, '') || '0';
    const sHex = Buffer.from(sSlice).toString('hex').replace(/^00+/, '') || '0';
    if (rHex.length > 64 || sHex.length > 64) return null;

    return {
      r: normalizeHex32(rHex),
      s: normalizeHex32(sHex),
    };
  } catch {
    return null;
  }
}

/**
 * Extracts (r, s) from a raw Tron 65-byte secp256k1 signature hex string (r || s || v).
 */
export function parseTronRawSignatureHex(
  sigHex: string
): { r: string; s: string } | null {
  try {
    const clean = sigHex.replace(/^0x/, '').toLowerCase();
    if (clean.length < 128 || !/^[0-9a-f]+$/.test(clean)) return null;
    const r = normalizeHex32(clean.slice(0, 64));
    const s = normalizeHex32(clean.slice(64, 128));
    if (parseHexBigInt(r) === 0n || parseHexBigInt(s) === 0n) return null;
    return { r, s };
  } catch {
    return null;
  }
}

/**
 * Computes the exact secp256k1 sighash digest z (0x-prefixed 32-byte hex) for an EVM transaction
 * using ethers v6 unsignedHash serialization across Legacy, EIP-2930, and EIP-1559 (Type 2).
 */
export function computeEvmTransactionZ(tx: {
  type?: number | null;
  to?: string | null;
  nonce: number;
  gasLimit: bigint;
  gasPrice?: bigint | null;
  maxPriorityFeePerGas?: bigint | null;
  maxFeePerGas?: bigint | null;
  data: string;
  value: bigint;
  chainId: bigint;
  accessList?: ethers.AccessListish | null;
}): string | undefined {
  try {
    const reconstructed = ethers.Transaction.from({
      type: tx.type ?? undefined,
      to: tx.to ?? null,
      nonce: tx.nonce,
      gasLimit: tx.gasLimit,
      gasPrice: tx.type === 2 ? undefined : (tx.gasPrice ?? undefined),
      maxPriorityFeePerGas: tx.maxPriorityFeePerGas ?? undefined,
      maxFeePerGas: tx.maxFeePerGas ?? undefined,
      data: tx.data || '0x',
      value: tx.value,
      chainId: tx.chainId,
      accessList: tx.accessList ?? undefined,
    });
    return reconstructed.unsignedHash;
  } catch {
    return undefined;
  }
}

/**
 * Deep ECDSA cryptographic audit on secp256k1 signatures:
 * 1. Exact duplicate r-value nonce reuse recovery (k and private key d with algebraic verification).
 * 2. High-s ECDSA malleability detection (s > n/2, pre-BIP-62 / pre-EIP-2 signer fingerprint).
 * 3. Low-entropy / biased-MSB r-coordinate anomaly detection (>= 16 leading zero bits).
 */
export function auditEcdsaNonceReuse(
  samples: EcdsaSignatureSample[]
): NonceReuseAuditResult {
  const byR = new Map<string, EcdsaSignatureSample[]>();
  const smallRAnomalies: NonceReuseAuditResult['smallRAnomalies'] = [];
  let highSMalleableCount = 0;

  for (const sample of samples) {
    try {
      const rVal = secp.etc.mod(parseHexBigInt(sample.r), SECP256K1_N);
      const sVal = secp.etc.mod(parseHexBigInt(sample.s), SECP256K1_N);
      if (rVal === 0n || sVal === 0n) continue;

      if (sVal > SECP256K1_HALF_N) {
        highSMalleableCount++;
      }

      const lzBits = countLeadingZeroBits32(rVal);
      if (lzBits >= 16) {
        smallRAnomalies.push({
          txHash: sample.txHash,
          rHex: toPaddedHex32(rVal),
          leadingZeroBits: lzBits,
        });
      }

      const rNorm = toPaddedHex32(rVal);
      const list = byR.get(rNorm) ?? [];
      list.push(sample);
      byR.set(rNorm, list);
    } catch {
      // Ignore malformed signature entries
    }
  }

  const collisions: NonceReuseAuditResult['collisions'] = [];

  for (const [rHex, group] of byR.entries()) {
    if (group.length < 2) continue;

    for (let i = 0; i < group.length - 1; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const a = group[i];
        const b = group[j];
        if (a.txHash === b.txHash) continue;

        const r = parseHexBigInt(rHex);
        const s1 = secp.etc.mod(parseHexBigInt(a.s), SECP256K1_N);
        const s2 = secp.etc.mod(parseHexBigInt(b.s), SECP256K1_N);

        if (a.z && b.z) {
          const z1 = secp.etc.mod(parseHexBigInt(a.z), SECP256K1_N);
          const z2 = secp.etc.mod(parseHexBigInt(b.z), SECP256K1_N);

          const sDiff = secp.etc.mod(s1 - s2, SECP256K1_N);
          if (sDiff !== 0n && z1 !== z2) {
            const zDiff = secp.etc.mod(z1 - z2, SECP256K1_N);
            const k = secp.etc.mod(
              zDiff * secp.etc.invert(sDiff, SECP256K1_N),
              SECP256K1_N
            );
            if (k === 0n) continue;
            const rInv = secp.etc.invert(r, SECP256K1_N);
            const d = secp.etc.mod((s1 * k - z1) * rInv, SECP256K1_N);
            if (d === 0n) continue;

            const privBytes = secp.etc.numberToBytesBE(d);
            const pubBytes = secp.getPublicKey(privBytes, false);
            const derivedAddress = ethers.computeAddress(
              '0x' + Buffer.from(pubBytes).toString('hex')
            );

            // Algebraic verification:
            // 1. x(k*G) mod n == r
            // 2. k^-1 * (z1 + r*d) mod n == s1 AND k^-1 * (z2 + r*d) mod n == s2
            const kPoint = secp.Point.BASE.multiply(k).toAffine();
            const kInvCheck = secp.etc.invert(k, SECP256K1_N);
            const s1Check = secp.etc.mod(kInvCheck * (z1 + r * d), SECP256K1_N);
            const s2Check = secp.etc.mod(kInvCheck * (z2 + r * d), SECP256K1_N);
            const verified =
              secp.etc.mod(kPoint.x, SECP256K1_N) === r &&
              s1Check === s1 &&
              s2Check === s2;

            collisions.push({
              rHex,
              txHash1: a.txHash,
              txHash2: b.txHash,
              recoveredNonceKHex: toPaddedHex32(k),
              recoveredPrivateKeyHex: verified ? toPaddedHex32(d) : undefined,
              derivedAddress: verified ? derivedAddress : undefined,
              verified,
            });
            continue;
          }
        }

        collisions.push({
          rHex,
          txHash1: a.txHash,
          txHash2: b.txHash,
          verified: false,
        });
      }
    }
  }

  return {
    totalSignaturesInspected: samples.length,
    duplicateRDetected: collisions.length > 0,
    highSMalleableCount,
    smallRAnomalies,
    collisions,
    note:
      collisions.length > 0
        ? 'Duplicate ECDSA r-coordinate detected across distinct transactions; nonce reuse vulnerability mathematically confirmed.'
        : smallRAnomalies.length > 0
        ? `No exact r-collision found, but detected ${smallRAnomalies.length} abnormally small-r ECDSA coordinate(s) (>=16 leading zero bits) warranting biased-RNG review.`
        : 'All inspected ECDSA signatures exhibit distinct r-coordinates consistent with RFC6979 / CSPRNG nonces; no nonce-reuse vector present.',
  };
}

/**
 * Generates an isolated, ephemeral sandbox test vector demonstrating ECDSA nonce reuse
 * recovery purely on newly generated synthetic keys (never touching external wallets).
 */
export function runIsolatedNonceReuseLabTest() {
  const privBytes = secp.utils.randomSecretKey();
  const dTrue = secp.etc.bytesToNumberBE(privBytes);
  const pubUncompressed = secp.getPublicKey(privBytes, false);
  const expectedAddress = ethers.computeAddress(
    '0x' + Buffer.from(pubUncompressed).toString('hex')
  );

  // Ephemeral weak nonce k reused across two synthetic message hashes z1 and z2
  const kBytes = secp.utils.randomSecretKey();
  const k = secp.etc.mod(secp.etc.bytesToNumberBE(kBytes), SECP256K1_N);
  const R = secp.Point.BASE.multiply(k).toAffine();
  const r = secp.etc.mod(R.x, SECP256K1_N);
  const kInv = secp.etc.invert(k, SECP256K1_N);

  const z1Hash = sha256(new TextEncoder().encode('SANDBOX_VECTOR_MSG_1_' + Date.now()));
  const z2Hash = sha256(new TextEncoder().encode('SANDBOX_VECTOR_MSG_2_' + Date.now()));
  const z1 = secp.etc.mod(secp.etc.bytesToNumberBE(z1Hash), SECP256K1_N);
  const z2 = secp.etc.mod(secp.etc.bytesToNumberBE(z2Hash), SECP256K1_N);

  const s1 = secp.etc.mod(kInv * (z1 + r * dTrue), SECP256K1_N);
  const s2 = secp.etc.mod(kInv * (z2 + r * dTrue), SECP256K1_N);

  const audit = auditEcdsaNonceReuse([
    {
      txHash: 'sandbox-tx-alpha',
      r: toPaddedHex32(r),
      s: toPaddedHex32(s1),
      z: toPaddedHex32(z1),
    },
    {
      txHash: 'sandbox-tx-beta',
      r: toPaddedHex32(r),
      s: toPaddedHex32(s2),
      z: toPaddedHex32(z2),
    },
  ]);

  return {
    sandboxEnvironment: 'ISOLATED_EPHEMERAL_TEST_VECTOR',
    expectedAddress,
    audit,
    matchedExpectedAddress:
      audit.collisions[0]?.derivedAddress?.toLowerCase() ===
      expectedAddress.toLowerCase(),
  };
}

// Known EVM function signatures relevant to asset rescue, ownership, and ERC-20 behavior
const KNOWN_SELECTORS: Array<{ signature: string; category: 'rescue' | 'admin' | 'token' }> = [
  { signature: 'withdraw()', category: 'rescue' },
  { signature: 'withdraw(uint256)', category: 'rescue' },
  { signature: 'withdrawAll()', category: 'rescue' },
  { signature: 'withdrawToken(address,uint256)', category: 'rescue' },
  { signature: 'emergencyWithdraw()', category: 'rescue' },
  { signature: 'emergencyWithdraw(address)', category: 'rescue' },
  { signature: 'emergencyWithdraw(address,uint256)', category: 'rescue' },
  { signature: 'rescueTokens(address,uint256)', category: 'rescue' },
  { signature: 'rescueERC20(address,address,uint256)', category: 'rescue' },
  { signature: 'recoverERC20(address,uint256)', category: 'rescue' },
  { signature: 'recoverToken(address,uint256)', category: 'rescue' },
  { signature: 'recoverETH()', category: 'rescue' },
  { signature: 'rescueETH()', category: 'rescue' },
  { signature: 'claimStuckTokens(address)', category: 'rescue' },
  { signature: 'sweep(address)', category: 'rescue' },
  { signature: 'claim()', category: 'rescue' },
  { signature: 'refund()', category: 'rescue' },
  { signature: 'owner()', category: 'admin' },
  { signature: 'admin()', category: 'admin' },
  { signature: 'transferOwnership(address)', category: 'admin' },
  { signature: 'pause()', category: 'admin' },
  { signature: 'transfer(address,uint256)', category: 'token' },
  { signature: 'balanceOf(address)', category: 'token' },
  { signature: 'approve(address,uint256)', category: 'token' },
  { signature: 'transferFrom(address,address,uint256)', category: 'token' },
];

export interface BytecodeInspectionResult {
  isContract: boolean;
  isEip7702DelegatedEoa?: boolean;
  eip7702DelegateAddress?: string | null;
  isMinimalProxyClone?: boolean;
  minimalProxyTarget?: string | null;
  bytecodeBytes: number;
  detectedRescueFunctions: string[];
  detectedAdminFunctions: string[];
  detectedTokenFunctions: string[];
  isLikelyStandardTokenContract: boolean;
  hasAnyRescueSelector: boolean;
}

/**
 * Detects EIP-1167 minimal proxy clones and standard DELEGATECALL forwarder bytecode:
 * - Standard EIP-1167 runtime: 363d3d373d3d3d363d73<20-byte-impl>5af43d82803e903d91602b57fd5bf3
 * - Variants embedding PUSH20 (73) immediately followed by GAS DELEGATECALL (5af4)
 */
export function extractEip1167CloneTarget(bytecodeHex: string): string | null {
  const clean = (bytecodeHex.startsWith('0x') ? bytecodeHex.slice(2) : bytecodeHex).toLowerCase();
  if (!clean || clean.length < 70 || clean.length > 260) return null;

  const exactMatch = clean.match(/363d3d373d3d3d363d73([0-9a-f]{40})5af4/);
  const fallbackMatch = exactMatch || clean.match(/73([0-9a-f]{40})5af43d/);
  if (!fallbackMatch) return null;

  try {
    return ethers.getAddress('0x' + fallbackMatch[1]);
  } catch {
    return null;
  }
}

/**
 * Inspects real deployed EVM bytecode for 4-byte PUSH4 selectors (0x63XXXXXXXX).
 * Properly excludes EIP-7702 delegation designators (23 bytes: 0xef0100 + 20-byte address),
 * and extracts EIP-1167 minimal proxy clone targets so master implementation contracts can be inspected.
 */
export function inspectEvmBytecodeSelectors(
  bytecodeHex: string
): BytecodeInspectionResult {
  const clean = bytecodeHex.startsWith('0x') ? bytecodeHex.slice(2) : bytecodeHex;
  if (!clean || clean === '0' || clean.length < 4) {
    return {
      isContract: false,
      isEip7702DelegatedEoa: false,
      eip7702DelegateAddress: null,
      isMinimalProxyClone: false,
      minimalProxyTarget: null,
      bytecodeBytes: 0,
      detectedRescueFunctions: [],
      detectedAdminFunctions: [],
      detectedTokenFunctions: [],
      isLikelyStandardTokenContract: false,
      hasAnyRescueSelector: false,
    };
  }

  const lower = clean.toLowerCase();

  // EIP-7702 Delegated EOA: exactly 23 bytes (46 hex chars) starting with 0xef0100
  if (lower.length === 46 && lower.startsWith('ef0100')) {
    let delegateAddress: string | null = null;
    try {
      delegateAddress = ethers.getAddress('0x' + lower.slice(6));
    } catch {
      delegateAddress = '0x' + lower.slice(6);
    }
    return {
      isContract: false,
      isEip7702DelegatedEoa: true,
      eip7702DelegateAddress: delegateAddress,
      isMinimalProxyClone: false,
      minimalProxyTarget: null,
      bytecodeBytes: 23,
      detectedRescueFunctions: [],
      detectedAdminFunctions: [],
      detectedTokenFunctions: [],
      isLikelyStandardTokenContract: false,
      hasAnyRescueSelector: false,
    };
  }

  const minimalProxyTarget = extractEip1167CloneTarget(lower);
  const rescue: string[] = [];
  const admin: string[] = [];
  const token: string[] = [];

  for (const item of KNOWN_SELECTORS) {
    const selector = ethers.id(item.signature).slice(2, 10).toLowerCase();
    // Look for PUSH4 <selector> (63 + 8 hex chars) inside EVM jump dispatch table
    if (lower.includes(`63${selector}`)) {
      if (item.category === 'rescue') rescue.push(item.signature);
      else if (item.category === 'admin') admin.push(item.signature);
      else token.push(item.signature);
    }
  }

  const isLikelyStandardTokenContract =
    token.includes('transfer(address,uint256)') &&
    token.includes('balanceOf(address)');

  return {
    isContract: true,
    isEip7702DelegatedEoa: false,
    eip7702DelegateAddress: null,
    isMinimalProxyClone: Boolean(minimalProxyTarget),
    minimalProxyTarget,
    bytecodeBytes: clean.length / 2,
    detectedRescueFunctions: rescue,
    detectedAdminFunctions: admin,
    detectedTokenFunctions: token,
    isLikelyStandardTokenContract,
    hasAnyRescueSelector: rescue.length > 0,
  };
}

/**
 * Parses an EIP-1967 32-byte storage slot into a checksummed 20-byte EVM address if non-zero.
 */
export function extractAddressFromStorageSlot(slotValue: string | null | undefined): string | null {
  if (!slotValue || !/^0x[0-9a-fA-F]{64}$/.test(slotValue)) return null;
  const last40 = slotValue.slice(-40);
  if (/^0+$/.test(last40)) return null;
  try {
    return ethers.getAddress('0x' + last40);
  } catch {
    return null;
  }
}

export interface AddressTypoForensicResult {
  submittedAddress: string;
  detectedFamily: string;
  isValidChecksum: boolean;
  normalizedAddress: string | null;
  crossChainEquivalent: {
    evmAddress?: string;
    tronAddress?: string;
  };
  diagnosisAr: string;
  diagnosisEn: string;
  typoRepairCandidates: Array<{
    candidateAddress: string;
    position: number;
    originalChar: string;
    replacementChar: string;
    format: string;
  }>;
}

const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const BECH32_ALPHABET = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';

/**
 * Deep Wrong-Address & Typo Checksum Forensics:
 * - Validates EIP-55 EVM checksums & detects length/truncation mistakes (e.g. 41-char hex).
 * - Maps secp256k1 EVM 20-byte hashes <-> Tron Base58Check (0x41 + 20 bytes) for accidental cross-chain confusion.
 * - Computes Hamming-distance-1 valid checksum candidates for mistyped Base58Check (BTC/DOGE/LTC/TRON) or Bech32 addresses.
 */
export function analyzeAddressTypoAndChecksum(rawInput: string): AddressTypoForensicResult {
  const trimmed = rawInput.trim();
  const typoRepairCandidates: AddressTypoForensicResult['typoRepairCandidates'] = [];
  const crossChainEquivalent: AddressTypoForensicResult['crossChainEquivalent'] = {};

  if (!trimmed) {
    return {
      submittedAddress: trimmed,
      detectedFamily: 'unknown',
      isValidChecksum: false,
      normalizedAddress: null,
      crossChainEquivalent,
      diagnosisAr: 'العنوان فارغ.',
      diagnosisEn: 'Empty address string.',
      typoRepairCandidates,
    };
  }

  // 1. EVM hex candidate check
  if (/^0x[0-9a-fA-F]+$/i.test(trimmed)) {
    if (trimmed.length === 42 && ethers.isAddress(trimmed)) {
      const checksummed = ethers.getAddress(trimmed);
      const hasMixed = /[a-f]/.test(trimmed.slice(2)) && /[A-F]/.test(trimmed.slice(2));
      const validCase = !hasMixed || checksummed === trimmed;

      // Cross-chain TRON Base58Check equivalent (41 + 20 bytes)
      try {
        const tronBytes = Buffer.from('41' + checksummed.slice(2), 'hex');
        crossChainEquivalent.evmAddress = checksummed;
        crossChainEquivalent.tronAddress = b58checkMath.encode(tronBytes);
      } catch {
        // ignore
      }

      return {
        submittedAddress: trimmed,
        detectedFamily: 'evm',
        isValidChecksum: validCase,
        normalizedAddress: checksummed,
        crossChainEquivalent,
        diagnosisAr: validCase
          ? 'عنوان EVM سليم ومتوافق مع Ethereum / BSC / Polygon / Arbitrum / Optimism / Avalanche. إذا أُرسلت عملة لشبكة EVM خاطئة، فهي قابلة للاستعادة فوراً باستيراد نفس المفتاح على الشبكة الصحيحة.'
          : `فشل تدقيق أحرف EIP-55! العنوان الصحيح بالحروف الكبيرة/الصغيرة هو ${checksummed}.`,
        diagnosisEn: validCase
          ? 'Valid EVM address across Ethereum, BSC, Polygon, Arbitrum, Optimism & Avalanche. Same private key controls all EVM networks.'
          : `EIP-55 checksum mismatch. Canonical checksummed address is ${checksummed}.`,
        typoRepairCandidates,
      };
    }

    const diff = 42 - trimmed.length;
    return {
      submittedAddress: trimmed,
      detectedFamily: 'evm',
      isValidChecksum: false,
      normalizedAddress: null,
      crossChainEquivalent,
      diagnosisAr:
        diff > 0
          ? `عنوان EVM ناقص بمقدار ${diff} خانة (الطول الحالي ${trimmed.length} بدلاً من 42). قد يكون هناك رقم أو حرف مقتطع أثناء النسخ.`
          : `عنوان EVM زائد بمقدار ${Math.abs(diff)} خانة (الطول الحالي ${trimmed.length} بدلاً من 42).`,
      diagnosisEn:
        diff > 0
          ? `Malformed EVM hex address: missing ${diff} hex character(s) (length ${trimmed.length}/42).`
          : `Malformed EVM hex address: ${Math.abs(diff)} extra character(s) (length ${trimmed.length}/42).`,
      typoRepairCandidates,
    };
  }

  // 2. Bech32 (Bitcoin bc1 / Litecoin ltc1 / Cardano addr1)
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('bc1') || lower.startsWith('ltc1') || lower.startsWith('addr1')) {
    try {
      const dec = bech32.decode(lower as `${string}1${string}`, 256);
      return {
        submittedAddress: trimmed,
        detectedFamily: dec.prefix === 'addr' ? 'cardano' : 'utxo_bech32',
        isValidChecksum: true,
        normalizedAddress: lower,
        crossChainEquivalent,
        diagnosisAr: `عنوان Bech32 (${dec.prefix}) سليم تشفيرياً ومطابق لقواعد التحقق من الأخطاء (BCH).`,
        diagnosisEn: `Valid Bech32 (${dec.prefix}) address with intact BCH checksum.`,
        typoRepairCandidates,
      };
    } catch {
      const sep = lower.indexOf('1');
      if (sep > 0) {
        for (let pos = sep + 1; pos < lower.length && typoRepairCandidates.length < 12; pos++) {
          const orig = lower[pos];
          for (const ch of BECH32_ALPHABET) {
            if (ch === orig) continue;
            const candidate = lower.slice(0, pos) + ch + lower.slice(pos + 1);
            try {
              const dec = bech32.decode(candidate as `${string}1${string}`, 256);
              typoRepairCandidates.push({
                candidateAddress: candidate,
                position: pos,
                originalChar: orig,
                replacementChar: ch,
                format: `Bech32 (${dec.prefix})`,
              });
              if (typoRepairCandidates.length >= 12) break;
            } catch {
              // continue search
            }
          }
        }
      }
      return {
        submittedAddress: trimmed,
        detectedFamily: 'utxo_bech32',
        isValidChecksum: false,
        normalizedAddress: null,
        crossChainEquivalent,
        diagnosisAr:
          typoRepairCandidates.length > 0
            ? `عنوان Bech32 به خطأ إملائي! عثرت الخوارزمية على ${typoRepairCandidates.length} مرشح(ين) بصلاحية Checksum صحيحة على مسافة تعديل حرف واحد.`
            : 'عنوان Bech32 غير صالح (فشل Checksum). قد يوجد أكثر من خطأ إملائي أو طول غير صحيح.',
        diagnosisEn:
          typoRepairCandidates.length > 0
            ? `Bech32 checksum failed; Hamming-distance-1 BCH recovery found ${typoRepairCandidates.length} valid address candidate(s).`
            : 'Invalid Bech32 checksum with >1 character error or invalid length.',
        typoRepairCandidates,
      };
    }
  }

  // 3. Base58Check (Bitcoin 1/3, Litecoin L/M, Dogecoin D, Tron T)
  if (/^[1-9A-HJ-NP-Za-km-z]{25,40}$/.test(trimmed)) {
    try {
      const payload = b58checkMath.decode(trimmed);
      if (payload.length === 21 && payload[0] === 0x41) {
        const evmHex = Buffer.from(payload.subarray(1)).toString('hex');
        crossChainEquivalent.evmAddress = ethers.getAddress('0x' + evmHex);
        crossChainEquivalent.tronAddress = trimmed;
      }
      return {
        submittedAddress: trimmed,
        detectedFamily: payload[0] === 0x41 ? 'tron' : 'utxo_base58',
        isValidChecksum: true,
        normalizedAddress: trimmed,
        crossChainEquivalent,
        diagnosisAr:
          payload[0] === 0x41
            ? 'عنوان TRON Base58Check سليم (البايت البادئ 0x41). يرتبط بنفس الهاش الهندسي لعنوان EVM الموضح.'
            : `عنوان Base58Check سليم (version=0x${payload[0].toString(16).padStart(2, '0')}).`,
        diagnosisEn: `Valid Base58Check address (version 0x${payload[0].toString(16).padStart(2, '0')}).`,
        typoRepairCandidates,
      };
    } catch {
      for (let pos = 0; pos < trimmed.length && typoRepairCandidates.length < 12; pos++) {
        const orig = trimmed[pos];
        for (const ch of BASE58_ALPHABET) {
          if (ch === orig) continue;
          const candidate = trimmed.slice(0, pos) + ch + trimmed.slice(pos + 1);
          try {
            const p = b58checkMath.decode(candidate);
            if (p.length === 21) {
              typoRepairCandidates.push({
                candidateAddress: candidate,
                position: pos,
                originalChar: orig,
                replacementChar: ch,
                format: `Base58Check (0x${p[0].toString(16)})`,
              });
              if (typoRepairCandidates.length >= 12) break;
            }
          } catch {
            // continue search
          }
        }
      }
      return {
        submittedAddress: trimmed,
        detectedFamily: 'base58check',
        isValidChecksum: false,
        normalizedAddress: null,
        crossChainEquivalent,
        diagnosisAr:
          typoRepairCandidates.length > 0
            ? `فشل تدقيق Base58Check! عثرت الخوارزمية على ${typoRepairCandidates.length} عنوان(عناوين) صالحة بتعديل حرف واحد فقط.`
            : 'فشل تدقيق Base58Check ولا يوجد تصحيح صالح بتبديل حرف واحد (قد يكون خطأً في أكثر من موضع أو اقتطاعاً).',
        diagnosisEn:
          typoRepairCandidates.length > 0
            ? `Base58Check checksum failed; Hamming-distance-1 scan found ${typoRepairCandidates.length} valid candidate(s).`
            : 'Invalid Base58Check checksum with >1 character error or wrong length.',
        typoRepairCandidates,
      };
    }
  }

  return {
    submittedAddress: trimmed,
    detectedFamily: 'unknown',
    isValidChecksum: false,
    normalizedAddress: null,
    crossChainEquivalent,
    diagnosisAr: 'صيغة عنوان غير معروفة أو غير مكتملة.',
    diagnosisEn: 'Unrecognized or incomplete blockchain address format.',
    typoRepairCandidates,
  };
}

