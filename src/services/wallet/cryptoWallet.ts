import crypto from 'node:crypto';
import { blake2b } from '@noble/hashes/blake2.js';
import { hmac } from '@noble/hashes/hmac.js';
import { ripemd160 } from '@noble/hashes/legacy.js';
import { pbkdf2 } from '@noble/hashes/pbkdf2.js';
import { sha256, sha512 } from '@noble/hashes/sha2.js';
import { base58xrp, bech32, createBase58check } from '@scure/base';
import { HDKey } from '@scure/bip32';
import * as btc from '@scure/btc-signer';
import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
} from '@solana/web3.js';
import * as bip39 from 'bip39';
import bs58 from 'bs58';
import { and, eq } from 'drizzle-orm';
import { ethers } from 'ethers';
import { db } from '../../db/index.ts';
import {
  networks,
  walletAccounts,
  wallets,
  walletTransactions,
  type NetworkCapabilities,
  type WalletTokenBalance,
} from '../../db/schema.ts';
import {
  buildExplorerTxUrl,
  createEvmProvider,
  fetchAddressState,
  withNetworkFailover,
  type NetworkRecord,
} from '../blockchain/adapters.ts';

const b58check = createBase58check(sha256);

// Common verified ERC-20 / BEP-20 tokens for real wallet balance tracking
const TRACKED_EVM_TOKENS: Record<
  string,
  Array<{ symbol: string; address: string; decimals: number }>
> = {
  ethereum: [
    { symbol: 'USDT', address: '0xdAC17F958D2ee523a2206206994597C13D831ec7', decimals: 6 },
    { symbol: 'USDC', address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', decimals: 6 },
  ],
  bsc: [
    { symbol: 'USDT', address: '0x55d398326f99059fF775485246999027B3197955', decimals: 18 },
    { symbol: 'USDC', address: '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d', decimals: 18 },
  ],
  polygon: [
    { symbol: 'USDT', address: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F', decimals: 6 },
    { symbol: 'USDC', address: '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359', decimals: 6 },
  ],
  arbitrum: [
    { symbol: 'USDT', address: '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9', decimals: 6 },
    { symbol: 'USDC', address: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831', decimals: 6 },
  ],
  optimism: [
    { symbol: 'USDT', address: '0x94b008aA00579c1307B0EF2c499aD98a8ce58e58', decimals: 6 },
    { symbol: 'USDC', address: '0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85', decimals: 6 },
  ],
  avalanche: [
    { symbol: 'USDT', address: '0x9702230A8Ea53601f5cD2dc00fDBc13d4dF4A8c7', decimals: 6 },
    { symbol: 'USDC', address: '0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E', decimals: 6 },
  ],
};

// ---------------------------------------------------------------------------
// Strict Secret Pepper & Envelope Key Versioning (no SQL_PASSWORD / static fallback)
// ---------------------------------------------------------------------------
const CURRENT_KEY_VERSION = 2;
const SCRYPT_N_V2 = 65536;
const SCRYPT_N_V1 = 16384;
const SCRYPT_MAXMEM = 128 * 1024 * 1024; // 128 MiB for N=65536

function getRequiredVaultSecret(): string {
  const secret = process.env.WALLET_VAULT_SECRET?.trim();
  if (!secret || secret === 'CHANGE_TO_HIGH_ENTROPY_SECRET' || secret.length < 32) {
    throw new Error(
      'WALLET_VAULT_SECRET must be configured in server secrets with at least 32 characters (256-bit high entropy).'
    );
  }
  return secret;
}

function getPreviousVaultSecret(): string | null {
  const prev = process.env.WALLET_VAULT_SECRET_PREVIOUS?.trim();
  return prev && prev.length >= 16 ? prev : null;
}

function hashPin(pin: string, saltHex: string, N = SCRYPT_N_V2): string {
  const derived = crypto.scryptSync(pin, Buffer.from(saltHex, 'hex'), 32, {
    N,
    r: 8,
    p: 1,
    maxmem: SCRYPT_MAXMEM,
  });
  return derived.toString('hex');
}

function deriveEncryptionKey(
  pin: string,
  kdfSaltHex: string,
  pepper: string,
  N = SCRYPT_N_V2
): Buffer {
  const secretMaterial = `${pin}:${pepper}`;
  return crypto.scryptSync(secretMaterial, Buffer.from(kdfSaltHex, 'hex'), 32, {
    N,
    r: 8,
    p: 1,
    maxmem: SCRYPT_MAXMEM,
  });
}

function encryptMnemonic(mnemonic: string, pin: string) {
  const pepper = getRequiredVaultSecret();
  const kdfSalt = crypto.randomBytes(16).toString('hex');
  const iv = crypto.randomBytes(12);
  const key = deriveEncryptionKey(pin, kdfSalt, pepper, SCRYPT_N_V2);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(mnemonic, 'utf8'),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return {
    encryptedMnemonic: ciphertext.toString('hex'),
    encryptionIv: iv.toString('hex'),
    encryptionAuthTag: authTag.toString('hex'),
    kdfSalt,
    keyVersion: CURRENT_KEY_VERSION,
  };
}

function decryptWithPepper(
  encryptedMnemonic: string,
  encryptionIv: string,
  encryptionAuthTag: string,
  kdfSalt: string,
  pin: string,
  pepper: string,
  N: number
): string {
  const key = deriveEncryptionKey(pin, kdfSalt, pepper, N);
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    key,
    Buffer.from(encryptionIv, 'hex')
  );
  decipher.setAuthTag(Buffer.from(encryptionAuthTag, 'hex'));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(encryptedMnemonic, 'hex')),
    decipher.final(),
  ]);
  return plaintext.toString('utf8');
}

function decryptMnemonicWithRotation(
  encryptedMnemonic: string,
  encryptionIv: string,
  encryptionAuthTag: string,
  kdfSalt: string,
  pin: string,
  keyVersion: number
): { mnemonic: string; needsReencrypt: boolean } {
  const primary = getRequiredVaultSecret();
  const nVal = keyVersion >= 2 ? SCRYPT_N_V2 : SCRYPT_N_V1;
  try {
    const mnemonic = decryptWithPepper(
      encryptedMnemonic,
      encryptionIv,
      encryptionAuthTag,
      kdfSalt,
      pin,
      primary,
      nVal
    );
    return { mnemonic, needsReencrypt: keyVersion < CURRENT_KEY_VERSION };
  } catch (primaryErr) {
    const prev = getPreviousVaultSecret();
    if (prev) {
      try {
        const mnemonic = decryptWithPepper(
          encryptedMnemonic,
          encryptionIv,
          encryptionAuthTag,
          kdfSalt,
          pin,
          prev,
          nVal
        );
        return { mnemonic, needsReencrypt: true };
      } catch {
        // Fall through
      }
    }
    throw primaryErr;
  }
}

// ---------------------------------------------------------------------------
// SLIP-0010 Ed25519 Derivation (Solana)
// ---------------------------------------------------------------------------
function deriveSlip10Ed25519(seed: Buffer, path: string): { key: Uint8Array; chainCode: Uint8Array } {
  let I = hmac(sha512, new TextEncoder().encode('ed25519 seed'), seed);
  let key = I.slice(0, 32);
  let chainCode = I.slice(32, 64);

  const segments = path
    .replace(/^m\//, '')
    .split('/')
    .map((s) => {
      const idx = parseInt(s.replace("'", ''), 10);
      return idx + 0x80000000;
    });

  for (const index of segments) {
    const data = new Uint8Array(1 + 32 + 4);
    data[0] = 0;
    data.set(key, 1);
    const dv = new DataView(data.buffer);
    dv.setUint32(33, index, false);
    I = hmac(sha512, chainCode, data);
    key = I.slice(0, 32);
    chainCode = I.slice(32, 64);
  }
  return { key, chainCode };
}

function ed25519PublicKeyFromSeed32(seed32: Uint8Array): Uint8Array {
  const pkcs8Header = Buffer.from('302e020100300506032b657004220420', 'hex');
  const privKeyObj = crypto.createPrivateKey({
    key: Buffer.concat([pkcs8Header, Buffer.from(seed32)]),
    format: 'der',
    type: 'pkcs8',
  });
  const pubKeyObj = crypto.createPublicKey(privKeyObj);
  const spki = pubKeyObj.export({ format: 'der', type: 'spki' });
  return new Uint8Array(spki.subarray(spki.length - 32));
}

// ---------------------------------------------------------------------------
// Cardano CIP-0003 / Icarus V2 & CIP-1852 BIP32-Ed25519 Implementation
// ---------------------------------------------------------------------------
const ED_P = (1n << 255n) - 19n;
const ED_D =
  37095705934669439343138083508754565189542113879843219016388785533085940283555n;
const ED_BX =
  15112221349535400772501151409588531511454012693041857206046113283949847762202n;
const ED_BY =
  46316835694926478169428394003475163141307993866256225615783033603165251855960n;

function modP(a: bigint): bigint {
  const r = a % ED_P;
  return r >= 0n ? r : r + ED_P;
}

function invModP(a: bigint): bigint {
  // Fermat's little theorem a^(p-2) mod p
  let res = 1n;
  let base = modP(a);
  let exp = ED_P - 2n;
  while (exp > 0n) {
    if (exp & 1n) res = (res * base) % ED_P;
    base = (base * base) % ED_P;
    exp >>= 1n;
  }
  return res;
}

interface EdExtPoint {
  X: bigint;
  Y: bigint;
  Z: bigint;
  T: bigint;
}

const ED_IDENTITY: EdExtPoint = { X: 0n, Y: 1n, Z: 1n, T: 0n };
const ED_BASE: EdExtPoint = {
  X: ED_BX,
  Y: ED_BY,
  Z: 1n,
  T: (ED_BX * ED_BY) % ED_P,
};

function edAdd(p: EdExtPoint, q: EdExtPoint): EdExtPoint {
  const A = modP((p.Y - p.X) * (q.Y - q.X));
  const B = modP((p.Y + p.X) * (q.Y + q.X));
  const C = modP(2n * p.T * q.T * ED_D);
  const D = modP(2n * p.Z * q.Z);
  const E = modP(B - A);
  const F = modP(D - C);
  const G = modP(D + C);
  const H = modP(B + A);
  return {
    X: modP(E * F),
    Y: modP(G * H),
    Z: modP(F * G),
    T: modP(E * H),
  };
}

function edScalarMultBase(k: bigint): Uint8Array {
  let acc = ED_IDENTITY;
  let addend = ED_BASE;
  let s = k;
  while (s > 0n) {
    if (s & 1n) acc = edAdd(acc, addend);
    addend = edAdd(addend, addend);
    s >>= 1n;
  }
  const zInv = invModP(acc.Z);
  const x = modP(acc.X * zInv);
  const y = modP(acc.Y * zInv);
  const out = new Uint8Array(32);
  let tmp = y;
  for (let i = 0; i < 32; i++) {
    out[i] = Number(tmp & 0xffn);
    tmp >>= 8n;
  }
  if (x & 1n) {
    out[31] |= 0x80;
  }
  return out;
}

function bytesToBigIntLE(bytes: Uint8Array): bigint {
  let res = 0n;
  for (let i = bytes.length - 1; i >= 0; i--) {
    res = (res << 8n) | BigInt(bytes[i]);
  }
  return res;
}

function bigIntToBytes32LE(val: bigint): Uint8Array {
  const out = new Uint8Array(32);
  let v = val;
  for (let i = 0; i < 32; i++) {
    out[i] = Number(v & 0xffn);
    v >>= 8n;
  }
  return out;
}

function clampIcarusScalar(k64: Uint8Array): Uint8Array {
  const out = new Uint8Array(k64);
  out[0] &= 0b11111000;
  out[31] &= 0b00011111;
  out[31] |= 0b01000000;
  return out;
}

function deriveIcarusMaster(mnemonic: string, passphrase = ''): {
  kL: Uint8Array;
  kR: Uint8Array;
  chainCode: Uint8Array;
} {
  const entropyHex = bip39.mnemonicToEntropy(mnemonic);
  const entropy = Buffer.from(entropyHex, 'hex');
  const raw = pbkdf2(sha512, new TextEncoder().encode(passphrase), entropy, {
    c: 4096,
    dkLen: 96,
  });
  const clamped = clampIcarusScalar(raw.slice(0, 64));
  return {
    kL: clamped.slice(0, 32),
    kR: clamped.slice(32, 64),
    chainCode: raw.slice(64, 96),
  };
}

function deriveBip32Ed25519Child(
  parent: { kL: Uint8Array; kR: Uint8Array; chainCode: Uint8Array },
  index: number,
  hardened: boolean
): { kL: Uint8Array; kR: Uint8Array; chainCode: Uint8Array; pubKey: Uint8Array } {
  const idx = hardened ? index + 0x80000000 : index;
  const idxBuf = new Uint8Array(4);
  new DataView(idxBuf.buffer).setUint32(0, idx, true); // Little-endian per BIP32-Ed25519

  let zInput: Uint8Array;
  let cInput: Uint8Array;

  if (hardened) {
    zInput = new Uint8Array(1 + 32 + 32 + 4);
    zInput[0] = 0x00;
    zInput.set(parent.kL, 1);
    zInput.set(parent.kR, 33);
    zInput.set(idxBuf, 65);

    cInput = new Uint8Array(1 + 32 + 32 + 4);
    cInput[0] = 0x01;
    cInput.set(parent.kL, 1);
    cInput.set(parent.kR, 33);
    cInput.set(idxBuf, 65);
  } else {
    const parentPub = edScalarMultBase(bytesToBigIntLE(parent.kL));
    zInput = new Uint8Array(1 + 32 + 4);
    zInput[0] = 0x02;
    zInput.set(parentPub, 1);
    zInput.set(idxBuf, 33);

    cInput = new Uint8Array(1 + 32 + 4);
    cInput[0] = 0x03;
    cInput.set(parentPub, 1);
    cInput.set(idxBuf, 33);
  }

  const Z = hmac(sha512, parent.chainCode, zInput);
  const cFull = hmac(sha512, parent.chainCode, cInput);
  const chainCode = cFull.slice(32, 64);

  const zL = bytesToBigIntLE(Z.slice(0, 28));
  const zR = bytesToBigIntLE(Z.slice(32, 64));
  const kLNum = bytesToBigIntLE(parent.kL) + 8n * zL;
  const kRNum = (bytesToBigIntLE(parent.kR) + zR) & ((1n << 256n) - 1n);

  const kL = bigIntToBytes32LE(kLNum);
  const kR = bigIntToBytes32LE(kRNum);
  const pubKey = edScalarMultBase(kLNum);

  return { kL, kR, chainCode, pubKey };
}

export function deriveCardanoCip1852Address(
  mnemonic: string,
  accountIndex = 0,
  addressIndex = 0
): { address: string; derivationPath: string; publicKeyHex: string } {
  const master = deriveIcarusMaster(mnemonic);
  const purpose = deriveBip32Ed25519Child(master, 1852, true);
  const coinType = deriveBip32Ed25519Child(purpose, 1815, true);
  const account = deriveBip32Ed25519Child(coinType, accountIndex, true);

  // External spending key: m/1852'/1815'/account'/0/addressIndex
  const extRole = deriveBip32Ed25519Child(account, 0, false);
  const spendKey = deriveBip32Ed25519Child(extRole, addressIndex, false);

  // Staking key: m/1852'/1815'/account'/2/0
  const stakeRole = deriveBip32Ed25519Child(account, 2, false);
  const stakeKey = deriveBip32Ed25519Child(stakeRole, 0, false);

  const spendHash = blake2b(spendKey.pubKey, { dkLen: 28 });
  const stakeHash = blake2b(stakeKey.pubKey, { dkLen: 28 });

  // Shelley Base Address (mainnet network tag 0x01) = 1 + 28 + 28 = 57 bytes
  const addrBytes = new Uint8Array(57);
  addrBytes[0] = 0x01;
  addrBytes.set(spendHash, 1);
  addrBytes.set(stakeHash, 29);

  const address = bech32.encode('addr', bech32.toWords(addrBytes), 256);
  return {
    address,
    derivationPath: `m/1852'/1815'/${accountIndex}'/0/${addressIndex}`,
    publicKeyHex: Buffer.from(spendKey.pubKey).toString('hex'),
  };
}

function hash160(bytes: Uint8Array): Uint8Array {
  return ripemd160(sha256(bytes));
}

export interface DerivedChainAccount {
  networkSlug: string;
  accountIndex: number;
  address: string;
  derivationPath: string;
  publicKeyHex: string;
}

export function deriveAllChainAccountsFromMnemonic(
  mnemonic: string,
  networkSlugs: string[],
  accountIndex = 0
): DerivedChainAccount[] {
  const seed = bip39.mnemonicToSeedSync(mnemonic);
  const root = HDKey.fromMasterSeed(seed);
  const evmRoot = ethers.HDNodeWallet.fromSeed(seed);

  const derived: DerivedChainAccount[] = [];

  for (const slug of networkSlugs) {
    if (
      ['ethereum', 'bsc', 'polygon', 'avalanche', 'arbitrum', 'optimism'].includes(slug)
    ) {
      const path = `m/44'/60'/0'/0/${accountIndex}`;
      const child = evmRoot.derivePath(path);
      derived.push({
        networkSlug: slug,
        accountIndex,
        address: child.address,
        derivationPath: path,
        publicKeyHex: child.publicKey,
      });
    } else if (slug === 'bitcoin') {
      const path = `m/84'/0'/0'/0/${accountIndex}`;
      const child = root.derive(path);
      if (!child.publicKey) continue;
      const p2wpkh = btc.p2wpkh(child.publicKey, btc.NETWORK);
      if (!p2wpkh.address) continue;
      derived.push({
        networkSlug: 'bitcoin',
        accountIndex,
        address: p2wpkh.address,
        derivationPath: path,
        publicKeyHex: Buffer.from(child.publicKey).toString('hex'),
      });
    } else if (slug === 'litecoin') {
      const path = `m/84'/2'/0'/0/${accountIndex}`;
      const child = root.derive(path);
      if (!child.publicKey) continue;
      const prog = hash160(child.publicKey);
      const words = [0, ...bech32.toWords(prog)];
      const addr = bech32.encode('ltc', words);
      derived.push({
        networkSlug: 'litecoin',
        accountIndex,
        address: addr,
        derivationPath: path,
        publicKeyHex: Buffer.from(child.publicKey).toString('hex'),
      });
    } else if (slug === 'dogecoin') {
      const path = `m/44'/3'/0'/0/${accountIndex}`;
      const child = root.derive(path);
      if (!child.publicKey) continue;
      const h160 = hash160(child.publicKey);
      const payload = new Uint8Array(21);
      payload[0] = 0x1e;
      payload.set(h160, 1);
      derived.push({
        networkSlug: 'dogecoin',
        accountIndex,
        address: b58check.encode(payload),
        derivationPath: path,
        publicKeyHex: Buffer.from(child.publicKey).toString('hex'),
      });
    } else if (slug === 'tron') {
      const path = `m/44'/195'/0'/0/${accountIndex}`;
      const child = evmRoot.derivePath(path);
      const evmHex = child.address.slice(2);
      const payload = Buffer.concat([Buffer.from([0x41]), Buffer.from(evmHex, 'hex')]);
      derived.push({
        networkSlug: 'tron',
        accountIndex,
        address: b58check.encode(payload),
        derivationPath: path,
        publicKeyHex: child.publicKey,
      });
    } else if (slug === 'solana') {
      const path = `m/44'/501'/${accountIndex}'/0'`;
      const { key } = deriveSlip10Ed25519(seed, path);
      const pub = ed25519PublicKeyFromSeed32(key);
      derived.push({
        networkSlug: 'solana',
        accountIndex,
        address: bs58.encode(pub),
        derivationPath: path,
        publicKeyHex: Buffer.from(pub).toString('hex'),
      });
    } else if (slug === 'xrpl') {
      const path = `m/44'/144'/0'/0/${accountIndex}`;
      const child = root.derive(path);
      if (!child.publicKey) continue;
      const accountId = hash160(child.publicKey);
      const payload = new Uint8Array(21);
      payload[0] = 0x00;
      payload.set(accountId, 1);
      const firstSha = sha256(payload);
      const secondSha = sha256(firstSha);
      const full = new Uint8Array(25);
      full.set(payload, 0);
      full.set(secondSha.slice(0, 4), 21);
      derived.push({
        networkSlug: 'xrpl',
        accountIndex,
        address: base58xrp.encode(full),
        derivationPath: path,
        publicKeyHex: Buffer.from(child.publicKey).toString('hex'),
      });
    } else if (slug === 'cardano') {
      const ada = deriveCardanoCip1852Address(mnemonic, accountIndex, 0);
      derived.push({
        networkSlug: 'cardano',
        accountIndex,
        address: ada.address,
        derivationPath: ada.derivationPath,
        publicKeyHex: ada.publicKeyHex,
      });
    } else {
      const path = `m/44'/60'/0'/0/${accountIndex}`;
      const child = evmRoot.derivePath(path);
      derived.push({
        networkSlug: slug,
        accountIndex,
        address: child.address,
        derivationPath: path,
        publicKeyHex: child.publicKey,
      });
    }
  }

  return derived;
}

export async function createOrImportWallet(params: {
  userId: number;
  label: string;
  pin: string;
  mnemonic?: string;
  extraPasscode?: string;
  replaceExisting?: boolean;
}) {
  if (!/^\d{6,12}$/.test(params.pin)) {
    throw new Error('PIN must be 6 to 12 numeric digits.');
  }

  // Enforce strict WALLET_VAULT_SECRET before creating/importing
  getRequiredVaultSecret();

  const existingWallets = await db
    .select({ id: wallets.id })
    .from(wallets)
    .where(eq(wallets.userId, params.userId));

  if (existingWallets.length > 0 && !params.replaceExisting) {
    throw new Error(
      'An encrypted recovery wallet already exists for this workspace. Explicitly choose replaceExisting or manage accounts inside the existing vault.'
    );
  }

  const mnemonic = params.mnemonic
    ? params.mnemonic.trim().toLowerCase().replace(/\s+/g, ' ')
    : bip39.generateMnemonic(128);

  if (!bip39.validateMnemonic(mnemonic)) {
    throw new Error('Invalid BIP-39 mnemonic recovery phrase.');
  }

  const pinSalt = crypto.randomBytes(16).toString('hex');
  const pinHash = hashPin(params.pin, pinSalt, SCRYPT_N_V2);
  const enc = encryptMnemonic(mnemonic, params.pin);

  let totpEncrypted: string | null = null;
  if (params.extraPasscode && params.extraPasscode.trim().length > 0) {
    const extraEnc = encryptMnemonic(params.extraPasscode.trim(), params.pin);
    totpEncrypted = JSON.stringify(extraEnc);
  }

  const allNetworks = await db.select().from(networks);
  const slugs = allNetworks.map((n) => n.slug);
  const derived = deriveAllChainAccountsFromMnemonic(mnemonic, slugs, 0);

  const createdWallet = await db.transaction(async (tx) => {
    // If explicitly replacing an existing wallet, remove orphan accounts & txs cleanly or block if txs exist
    if (existingWallets.length > 0 && params.replaceExisting) {
      for (const old of existingWallets) {
        await tx.delete(walletTransactions).where(eq(walletTransactions.walletId, old.id));
        await tx.delete(walletAccounts).where(eq(walletAccounts.walletId, old.id));
        await tx.delete(wallets).where(eq(wallets.id, old.id));
      }
    }

    const [inserted] = await tx
      .insert(wallets)
      .values({
        userId: params.userId,
        label: params.label.trim() || 'Independent Recovery Vault',
        encryptedMnemonic: enc.encryptedMnemonic,
        encryptionIv: enc.encryptionIv,
        encryptionAuthTag: enc.encryptionAuthTag,
        kdfSalt: enc.kdfSalt,
        pinHash,
        pinSalt,
        keyVersion: CURRENT_KEY_VERSION,
        totpSecretEncrypted: totpEncrypted,
      })
      .returning();

    if (derived.length > 0) {
      await tx.insert(walletAccounts).values(
        derived.map((d) => ({
          walletId: inserted.id,
          networkSlug: d.networkSlug,
          accountIndex: d.accountIndex,
          address: d.address,
          derivationPath: d.derivationPath,
          publicKeyHex: d.publicKeyHex,
          cachedBalance: '0',
          tokenBalances: [],
        }))
      );
    }

    return inserted;
  });

  const accounts = await db
    .select()
    .from(walletAccounts)
    .where(eq(walletAccounts.walletId, createdWallet.id));

  return {
    wallet: {
      id: createdWallet.id,
      label: createdWallet.label,
      hasExtraAuth: Boolean(createdWallet.totpSecretEncrypted),
      keyVersion: createdWallet.keyVersion,
      createdAt: createdWallet.createdAt,
    },
    accounts,
    mnemonicOnce: params.mnemonic ? undefined : mnemonic,
  };
}

export async function verifyPinAndDecryptMnemonic(
  walletId: number,
  userId: number,
  pin: string,
  extraPasscode?: string
): Promise<string> {
  const rows = await db
    .select()
    .from(wallets)
    .where(and(eq(wallets.id, walletId), eq(wallets.userId, userId)))
    .limit(1);

  const wallet = rows[0];
  if (!wallet) {
    throw new Error('Wallet vault not found.');
  }

  if (wallet.failedPinAttempts >= 10) {
    throw new Error(
      'Wallet permanently locked due to excessive failed PIN attempts. Restore via BIP-39 backup.'
    );
  }

  if (wallet.lockedUntil && new Date(wallet.lockedUntil).getTime() > Date.now()) {
    const secs = Math.ceil((new Date(wallet.lockedUntil).getTime() - Date.now()) / 1000);
    throw new Error(`Wallet temporarily locked after failed attempts. Retry in ${secs}s.`);
  }

  const nForPin = (wallet.keyVersion ?? 1) >= 2 ? SCRYPT_N_V2 : SCRYPT_N_V1;
  const computedHash = hashPin(pin, wallet.pinSalt, nForPin);
  const match = crypto.timingSafeEqual(
    Buffer.from(computedHash, 'hex'),
    Buffer.from(wallet.pinHash, 'hex')
  );

  if (!match) {
    const nextAttempts = wallet.failedPinAttempts + 1;
    let nextLock: Date | null = null;
    if (nextAttempts >= 5) {
      const backoffSeconds = Math.min(3600, 30 * 2 ** (nextAttempts - 5));
      nextLock = new Date(Date.now() + backoffSeconds * 1000);
    }
    await db
      .update(wallets)
      .set({
        failedPinAttempts: nextAttempts,
        lockedUntil: nextLock,
        updatedAt: new Date(),
      })
      .where(eq(wallets.id, wallet.id));
    throw new Error('Incorrect PIN.');
  }

  if (wallet.totpSecretEncrypted) {
    if (!extraPasscode) {
      throw new Error('Secondary vault passphrase required.');
    }
    const extraObj = JSON.parse(wallet.totpSecretEncrypted) as {
      encryptedMnemonic: string;
      encryptionIv: string;
      encryptionAuthTag: string;
      kdfSalt: string;
      keyVersion?: number;
    };
    const { mnemonic: expectedExtra } = decryptMnemonicWithRotation(
      extraObj.encryptedMnemonic,
      extraObj.encryptionIv,
      extraObj.encryptionAuthTag,
      extraObj.kdfSalt,
      pin,
      extraObj.keyVersion ?? wallet.keyVersion ?? 1
    );
    if (expectedExtra !== extraPasscode.trim()) {
      throw new Error('Secondary vault passphrase mismatch.');
    }
  }

  const { mnemonic, needsReencrypt } = decryptMnemonicWithRotation(
    wallet.encryptedMnemonic,
    wallet.encryptionIv,
    wallet.encryptionAuthTag,
    wallet.kdfSalt,
    pin,
    wallet.keyVersion ?? 1
  );

  // Upgrade keyVersion or reset lockout cleanly
  if (needsReencrypt || wallet.failedPinAttempts > 0 || wallet.lockedUntil) {
    const updates: Record<string, unknown> = {
      failedPinAttempts: 0,
      lockedUntil: null,
      updatedAt: new Date(),
    };
    if (needsReencrypt) {
      const upgradedEnc = encryptMnemonic(mnemonic, pin);
      const newPinSalt = crypto.randomBytes(16).toString('hex');
      updates.encryptedMnemonic = upgradedEnc.encryptedMnemonic;
      updates.encryptionIv = upgradedEnc.encryptionIv;
      updates.encryptionAuthTag = upgradedEnc.encryptionAuthTag;
      updates.kdfSalt = upgradedEnc.kdfSalt;
      updates.pinSalt = newPinSalt;
      updates.pinHash = hashPin(pin, newPinSalt, SCRYPT_N_V2);
      updates.keyVersion = CURRENT_KEY_VERSION;
    }
    await db.update(wallets).set(updates).where(eq(wallets.id, wallet.id));
  }

  return mnemonic;
}

export async function queryEvmTokenBalance(
  net: NetworkRecord,
  ownerAddress: string,
  tokenContract: string
): Promise<{
  contractAddress: string;
  symbol: string;
  decimals: number;
  balance: string;
  rawBalance: bigint;
}> {
  if (net.family !== 'evm') {
    throw new Error(`${net.name} is not an EVM network.`);
  }
  if (!ethers.isAddress(tokenContract)) {
    throw new Error('Invalid ERC-20 / BEP-20 token contract address.');
  }
  const normalizedContract = ethers.getAddress(tokenContract);

  return withNetworkFailover(net, async (endpoint) => {
    const provider = createEvmProvider(endpoint, net.chainId);
    const code = await provider.getCode(normalizedContract);
    if (!code || code === '0x') {
      throw new Error(`No smart contract code deployed at ${normalizedContract} on ${net.name}.`);
    }
    const contract = new ethers.Contract(
      normalizedContract,
      [
        'function balanceOf(address) view returns (uint256)',
        'function decimals() view returns (uint8)',
        'function symbol() view returns (string)',
      ],
      provider
    );
    const rawBalance = (await contract.balanceOf(ownerAddress)) as bigint;
    let decimals = 18;
    try {
      const d = await contract.decimals();
      decimals = Number(d);
      if (!Number.isFinite(decimals) || decimals < 0 || decimals > 36) decimals = 18;
    } catch {
      decimals = 18;
    }
    let symbol = 'TOKEN';
    try {
      const s = (await contract.symbol()) as string;
      if (typeof s === 'string' && s.trim().length > 0) {
        symbol = s.trim().slice(0, 16).toUpperCase();
      }
    } catch {
      symbol = 'TOKEN';
    }
    return {
      contractAddress: normalizedContract,
      symbol,
      decimals,
      balance: ethers.formatUnits(rawBalance, decimals),
      rawBalance,
    };
  });
}

export async function trackCustomEvmTokenInWallet(params: {
  walletId: number;
  userId: number;
  networkSlug: string;
  tokenContract: string;
}) {
  const [wallet] = await db
    .select()
    .from(wallets)
    .where(and(eq(wallets.id, params.walletId), eq(wallets.userId, params.userId)))
    .limit(1);
  if (!wallet) throw new Error('Recovery wallet not found.');

  const [net] = await db
    .select()
    .from(networks)
    .where(eq(networks.slug, params.networkSlug))
    .limit(1);
  if (!net) throw new Error(`Network ${params.networkSlug} not found.`);
  if (net.family !== 'evm') {
    throw new Error(`Custom ERC-20/BEP-20 contract tracking applies to EVM chains only.`);
  }

  const [acc] = await db
    .select()
    .from(walletAccounts)
    .where(
      and(
        eq(walletAccounts.walletId, params.walletId),
        eq(walletAccounts.networkSlug, params.networkSlug)
      )
    )
    .limit(1);
  if (!acc) {
    throw new Error(`No derived wallet account found for ${net.name}.`);
  }

  const queried = await queryEvmTokenBalance(net as NetworkRecord, acc.address, params.tokenContract);
  const existing = (acc.tokenBalances as WalletTokenBalance[]) || [];
  const filtered = existing.filter(
    (t) => t.contractAddress.toLowerCase() !== queried.contractAddress.toLowerCase()
  );

  const nextEntry: WalletTokenBalance = {
    symbol: queried.symbol,
    contractAddress: queried.contractAddress,
    balance: queried.balance,
    decimals: queried.decimals,
    isCustom: true,
  };
  const merged = [...filtered, nextEntry];

  await db
    .update(walletAccounts)
    .set({
      tokenBalances: merged,
      lastSyncedAt: new Date(),
    })
    .where(eq(walletAccounts.id, acc.id));

  return {
    accountId: acc.id,
    networkSlug: acc.networkSlug,
    address: acc.address,
    token: nextEntry,
  };
}

export async function syncWalletBalances(walletId: number) {
  const accounts = await db
    .select()
    .from(walletAccounts)
    .where(eq(walletAccounts.walletId, walletId));
  const netRows = await db.select().from(networks);
  const netMap = new Map(netRows.map((n) => [n.slug, n]));

  const updated: Array<{
    networkSlug: string;
    address: string;
    balance: string;
    tokenBalances: WalletTokenBalance[];
    error?: string;
  }> = [];

  await Promise.allSettled(
    accounts.map(async (acc) => {
      const net = netMap.get(acc.networkSlug);
      if (!net) return;
      try {
        const state = await fetchAddressState(net as NetworkRecord, acc.address);
        const existingCustom = ((acc.tokenBalances as WalletTokenBalance[]) || []).filter(
          (t) => t.isCustom
        );
        const tokenBalances: WalletTokenBalance[] = [];

        // Merge default verified tokens + user-tracked custom tokens for EVM chains
        const combinedMap = new Map<
          string,
          { symbol: string; address: string; decimals: number; isCustom?: boolean; prevBal?: string }
        >();
        for (const tok of TRACKED_EVM_TOKENS[net.slug] || []) {
          combinedMap.set(tok.address.toLowerCase(), {
            symbol: tok.symbol,
            address: tok.address,
            decimals: tok.decimals,
            isCustom: false,
          });
        }
        for (const custom of existingCustom) {
          combinedMap.set(custom.contractAddress.toLowerCase(), {
            symbol: custom.symbol,
            address: custom.contractAddress,
            decimals: custom.decimals,
            isCustom: true,
            prevBal: custom.balance,
          });
        }

        const trackedTokens = Array.from(combinedMap.values());
        if (net.family === 'evm' && trackedTokens.length > 0) {
          await withNetworkFailover(net as NetworkRecord, async (endpoint) => {
            const provider = createEvmProvider(endpoint, net.chainId);
            await Promise.allSettled(
              trackedTokens.map(async (tok) => {
                try {
                  const contract = new ethers.Contract(
                    tok.address,
                    ['function balanceOf(address) view returns (uint256)'],
                    provider
                  );
                  const rawBal = (await contract.balanceOf(acc.address)) as bigint;
                  if (rawBal > 0n || tok.isCustom) {
                    tokenBalances.push({
                      symbol: tok.symbol,
                      contractAddress: tok.address,
                      balance: ethers.formatUnits(rawBal, tok.decimals),
                      decimals: tok.decimals,
                      isCustom: Boolean(tok.isCustom),
                    });
                  }
                } catch {
                  if (tok.isCustom) {
                    tokenBalances.push({
                      symbol: tok.symbol,
                      contractAddress: tok.address,
                      balance: tok.prevBal || '0',
                      decimals: tok.decimals,
                      isCustom: true,
                    });
                  }
                }
              })
            );
          }).catch(() => {
            // Preserve custom entries if RPC endpoint temporarily unreachable
            for (const custom of existingCustom) {
              tokenBalances.push(custom);
            }
          });
        }

        await db
          .update(walletAccounts)
          .set({
            cachedBalance: state.balanceFormatted,
            tokenBalances,
            lastSyncedAt: new Date(),
          })
          .where(eq(walletAccounts.id, acc.id));

        updated.push({
          networkSlug: acc.networkSlug,
          address: acc.address,
          balance: state.balanceFormatted,
          tokenBalances,
        });
      } catch (err) {
        updated.push({
          networkSlug: acc.networkSlug,
          address: acc.address,
          balance: acc.cachedBalance,
          tokenBalances: (acc.tokenBalances as WalletTokenBalance[]) || [],
          error: err instanceof Error ? err.message : 'Sync failed',
        });
      }
    })
  );

  return updated;
}

export async function estimateNetworkTransferFee(
  networkSlug: string,
  fromAddress: string,
  toAddress: string,
  amountStr: string,
  tokenContract?: string | null,
  decimals = 18
): Promise<{ estimatedFee: string; symbol: string; note: string }> {
  const netRows = await db
    .select()
    .from(networks)
    .where(eq(networks.slug, networkSlug))
    .limit(1);
  const net = netRows[0];
  if (!net) throw new Error(`Network ${networkSlug} not found`);

  const amtNum = Number(amountStr);
  if (!Number.isFinite(amtNum) || amtNum <= 0) {
    throw new Error('Transfer amount must be greater than zero.');
  }

  if (net.family === 'evm') {
    return withNetworkFailover(net as NetworkRecord, async (endpoint) => {
      const provider = createEvmProvider(endpoint, net.chainId);
      const feeData = await provider.getFeeData();
      const gasPrice = feeData.maxFeePerGas || feeData.gasPrice || 20_000_000_000n;
      let gasLimit = 21000n;
      if (tokenContract) {
        const iface = new ethers.Interface(['function transfer(address to, uint256 value)']);
        const data = iface.encodeFunctionData('transfer', [
          toAddress,
          ethers.parseUnits(amountStr, decimals),
        ]);
        gasLimit = await provider
          .estimateGas({ from: fromAddress, to: tokenContract, data })
          .catch(() => 65000n);
      } else {
        gasLimit = await provider
          .estimateGas({
            from: fromAddress,
            to: toAddress,
            value: ethers.parseEther(amountStr),
          })
          .catch(() => 21000n);
      }
      const feeWei = gasPrice * gasLimit;
      return {
        estimatedFee: ethers.formatEther(feeWei),
        symbol: net.symbol,
        note: `Live RPC gas estimate (${gasLimit.toString()} gas)`,
      };
    });
  }

  if (net.slug === 'bitcoin' || net.slug === 'litecoin') {
    return withNetworkFailover(net as NetworkRecord, async (endpoint) => {
      const base = endpoint.replace(/\/$/, '');
      if (base.includes('blockcypher.com')) {
        const info = (await (await fetch(base)).json()) as { medium_fee_per_kb?: number };
        const satPerVb = Math.max(2, Math.ceil((info.medium_fee_per_kb || 5000) / 1000));
        const estSats = satPerVb * 141;
        return {
          estimatedFee: (estSats / 1e8).toFixed(8),
          symbol: net.symbol,
          note: `BlockCypher live rate (${satPerVb} sat/vB)`,
        };
      }
      const res = await fetch(`${base}/fee-estimates`);
      const rates = (await res.json()) as Record<string, number>;
      const satPerVb = rates['3'] || rates['6'] || 5;
      const estSats = Math.ceil(satPerVb * 141);
      return {
        estimatedFee: (estSats / 1e8).toFixed(8),
        symbol: net.symbol,
        note: `Live mempool fee rate (${satPerVb.toFixed(1)} sat/vB)`,
      };
    });
  }

  if (net.family === 'xrpl') {
    return {
      estimatedFee: '0.000012',
      symbol: 'XRP',
      note: 'Standard XRPL base transaction fee (12 drops)',
    };
  }

  if (net.family === 'solana') {
    return {
      estimatedFee: '0.000005',
      symbol: 'SOL',
      note: 'Standard Solana base signature fee (5000 lamports)',
    };
  }

  return {
    estimatedFee: '0.001',
    symbol: net.symbol,
    note: 'Network minimum fee floor',
  };
}

/**
 * Signs and broadcasts a real on-chain transfer from the user's independent recovery wallet
 * ONLY after explicit PIN verification, live balance check, capability check, & user approval.
 * Always leaves status as 'pending' until ConfirmationWatcher confirms on-chain receipt.
 */
export async function executeSignedRecoveryTransfer(params: {
  walletId: number;
  userId: number;
  accountIndex?: number;
  pin: string;
  extraPasscode?: string;
  networkSlug: string;
  toAddress: string;
  amount: string;
  tokenContract?: string | null;
  tokenSymbol?: string;
  decimals?: number;
}): Promise<{ txHash: string; explorerUrl: string; feePaid: string; fromAddress: string }> {
  const amtNum = Number(params.amount);
  if (!Number.isFinite(amtNum) || amtNum <= 0) {
    throw new Error('Transfer amount must be strictly positive.');
  }

  const netRows = await db
    .select()
    .from(networks)
    .where(eq(networks.slug, params.networkSlug))
    .limit(1);
  const net = netRows[0];
  if (!net) throw new Error(`Unknown network ${params.networkSlug}`);

  const caps = net.capabilities as NetworkCapabilities | null;
  if (params.tokenContract && !caps?.canSendTokens) {
    throw new Error(`Token transfers are not supported or enabled for ${net.name}.`);
  }
  if (!params.tokenContract && !caps?.canSendNative) {
    throw new Error(
      `Direct transfer broadcasting is currently disabled/unsupported for ${net.name} (${net.family}).`
    );
  }

  const mnemonic = await verifyPinAndDecryptMnemonic(
    params.walletId,
    params.userId,
    params.pin,
    params.extraPasscode
  );
  const accIdx = params.accountIndex ?? 0;

  if (net.family === 'evm') {
    const seed = bip39.mnemonicToSeedSync(mnemonic);
    const evmWallet = ethers.HDNodeWallet.fromSeed(seed).derivePath(
      `m/44'/60'/0'/0/${accIdx}`
    );

    return withNetworkFailover(net as NetworkRecord, async (endpoint) => {
      const provider = createEvmProvider(endpoint, net.chainId);
      const connected = evmWallet.connect(provider);

      const feeData = await provider.getFeeData();
      const gasPrice = feeData.maxFeePerGas || feeData.gasPrice || 20_000_000_000n;
      const nativeBalWei = await provider.getBalance(evmWallet.address);

      let txResp: ethers.TransactionResponse;
      if (params.tokenContract) {
        const dec = params.decimals ?? 18;
        const tokenContract = new ethers.Contract(
          params.tokenContract,
          [
            'function balanceOf(address) view returns (uint256)',
            'function transfer(address to, uint256 value) returns (bool)',
          ],
          connected
        );
        const tokenUnits = ethers.parseUnits(params.amount, dec);
        const tokenBal = (await tokenContract.balanceOf(evmWallet.address)) as bigint;
        if (tokenBal < tokenUnits) {
          throw new Error(
            `Insufficient ${params.tokenSymbol || 'token'} balance: have ${ethers.formatUnits(tokenBal, dec)}, need ${params.amount}`
          );
        }
        const estGas = await tokenContract.transfer
          .estimateGas(params.toAddress, tokenUnits)
          .catch(() => 65000n);
        const neededGasWei = estGas * gasPrice;
        if (nativeBalWei < neededGasWei) {
          throw new Error(
            `Insufficient ${net.symbol} for gas fee: have ${ethers.formatEther(nativeBalWei)}, need ~${ethers.formatEther(neededGasWei)}`
          );
        }
        txResp = (await tokenContract.transfer(
          params.toAddress,
          tokenUnits
        )) as ethers.TransactionResponse;
      } else {
        const valueWei = ethers.parseEther(params.amount);
        const estGas = await provider
          .estimateGas({ from: evmWallet.address, to: params.toAddress, value: valueWei })
          .catch(() => 21000n);
        const totalNeededWei = valueWei + estGas * gasPrice;
        if (nativeBalWei < totalNeededWei) {
          throw new Error(
            `Insufficient ${net.symbol} balance for amount + gas: have ${ethers.formatEther(nativeBalWei)}, need ${ethers.formatEther(totalNeededWei)}`
          );
        }
        txResp = await connected.sendTransaction({
          to: params.toAddress,
          value: valueWei,
        });
      }

      const explorerUrl = buildExplorerTxUrl(net as NetworkRecord, txResp.hash);
      const feePaid = txResp.gasPrice
        ? ethers.formatEther(txResp.gasPrice * txResp.gasLimit)
        : '0';

      await db.insert(walletTransactions).values({
        walletId: params.walletId,
        networkSlug: net.slug,
        txHash: txResp.hash,
        direction: 'out',
        fromAddress: evmWallet.address,
        toAddress: params.toAddress,
        amount: params.amount,
        tokenSymbol: params.tokenSymbol || net.symbol,
        feePaid,
        status: 'pending',
        explorerUrl,
      });

      return {
        txHash: txResp.hash,
        explorerUrl,
        feePaid,
        fromAddress: evmWallet.address,
      };
    });
  }

  if (net.family === 'solana') {
    const seed = bip39.mnemonicToSeedSync(mnemonic);
    const { key } = deriveSlip10Ed25519(seed, `m/44'/501'/${accIdx}'/0'`);
    const keypair = await Keypair.fromSeed(key);

    return withNetworkFailover(net as NetworkRecord, async (endpoint) => {
      const connection = new Connection(endpoint, 'confirmed');
      const lamportsToSend = BigInt(Math.round(amtNum * LAMPORTS_PER_SOL));
      const balance = BigInt(await connection.getBalance(keypair.publicKey));
      const feeLamports = 5000n;
      if (balance < lamportsToSend + feeLamports) {
        throw new Error(
          `Insufficient SOL balance: have ${(Number(balance) / LAMPORTS_PER_SOL).toFixed(6)}, need ${params.amount} + fee`
        );
      }

      const tx = new Transaction().add(
        SystemProgram.transfer({
          fromPubkey: keypair.publicKey,
          toPubkey: new PublicKey(params.toAddress),
          lamports: Number(lamportsToSend),
        })
      );
      const { blockhash } = await connection.getLatestBlockhash('confirmed');
      tx.recentBlockhash = blockhash;
      tx.feePayer = keypair.publicKey;
      await tx.sign(keypair);

      const rawTx = await tx.serialize();
      const sig = await connection.sendRawTransaction(rawTx);
      const explorerUrl = buildExplorerTxUrl(net as NetworkRecord, sig);
      const fromAddr = keypair.publicKey.toBase58();

      await db.insert(walletTransactions).values({
        walletId: params.walletId,
        networkSlug: net.slug,
        txHash: sig,
        direction: 'out',
        fromAddress: fromAddr,
        toAddress: params.toAddress,
        amount: params.amount,
        tokenSymbol: 'SOL',
        feePaid: '0.000005',
        status: 'pending',
        explorerUrl,
      });

      return { txHash: sig, explorerUrl, feePaid: '0.000005', fromAddress: fromAddr };
    });
  }

  if (net.slug === 'bitcoin' || net.slug === 'litecoin') {
    const seed = bip39.mnemonicToSeedSync(mnemonic);
    const root = HDKey.fromMasterSeed(seed);
    const coinType = net.slug === 'bitcoin' ? 0 : 2;
    const child = root.derive(`m/84'/${coinType}'/0'/0/${accIdx}`);
    if (!child.privateKey || !child.publicKey) {
      throw new Error(`Unable to derive ${net.name} UTXO key.`);
    }

    const networkCfg =
      net.slug === 'bitcoin'
        ? btc.NETWORK
        : { bech32: 'ltc', pubKeyHash: 0x30, scriptHash: 0x32, wif: 0xb0 };
    const p2wpkh = btc.p2wpkh(child.publicKey, networkCfg);
    const fromAddr = p2wpkh.address!;

    return withNetworkFailover(net as NetworkRecord, async (endpoint) => {
      const base = endpoint.replace(/\/$/, '');
      if (base.includes('blockcypher.com')) {
        throw new Error('UTXO broadcast requires Esplora REST endpoint');
      }
      const utxos = (await (await fetch(`${base}/address/${fromAddr}/utxo`)).json()) as Array<{
        txid: string;
        vout: number;
        value: number;
        status?: { confirmed?: boolean };
      }>;
      if (!Array.isArray(utxos) || utxos.length === 0) {
        throw new Error(`No spendable UTXOs available on ${fromAddr}`);
      }

      const sendSats = BigInt(Math.round(amtNum * 1e8));
      const feeRes = await fetch(`${base}/fee-estimates`);
      const rates = (await feeRes.json()) as Record<string, number>;
      const satPerVb = Math.ceil(rates['3'] || rates['6'] || 5);

      const tx = new btc.Transaction();
      let totalIn = 0n;
      const selected: typeof utxos = [];
      for (const u of utxos) {
        selected.push(u);
        totalIn += BigInt(u.value);
        const estFee = BigInt((selected.length * 68 + 2 * 31 + 11) * satPerVb);
        if (totalIn >= sendSats + estFee) break;
      }

      const feeSats = BigInt((selected.length * 68 + 2 * 31 + 11) * satPerVb);
      if (totalIn < sendSats + feeSats) {
        throw new Error(
          `Insufficient ${net.symbol} UTXO balance: have ${(Number(totalIn) / 1e8).toFixed(8)}, need ${((Number(sendSats + feeSats)) / 1e8).toFixed(8)}`
        );
      }

      for (const u of selected) {
        tx.addInput({
          txid: u.txid,
          index: u.vout,
          witnessUtxo: {
            script: p2wpkh.script,
            amount: BigInt(u.value),
          },
        });
      }

      tx.addOutputAddress(params.toAddress, sendSats, networkCfg);
      const change = totalIn - sendSats - feeSats;
      if (change > 546n) {
        tx.addOutputAddress(fromAddr, change, networkCfg);
      }

      tx.sign(child.privateKey!);
      tx.finalize();
      const rawHex = Buffer.from(tx.extract()).toString('hex');

      const postRes = await fetch(`${base}/tx`, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: rawHex,
      });
      if (!postRes.ok) {
        const errBody = await postRes.text();
        throw new Error(`UTXO broadcast rejected: ${errBody}`);
      }
      const txHash = (await postRes.text()).trim();
      const explorerUrl = buildExplorerTxUrl(net as NetworkRecord, txHash);
      const feePaid = (Number(feeSats) / 1e8).toFixed(8);

      await db.insert(walletTransactions).values({
        walletId: params.walletId,
        networkSlug: net.slug,
        txHash,
        direction: 'out',
        fromAddress: fromAddr,
        toAddress: params.toAddress,
        amount: params.amount,
        tokenSymbol: net.symbol,
        feePaid,
        status: 'pending',
        explorerUrl,
      });

      return { txHash, explorerUrl, feePaid, fromAddress: fromAddr };
    });
  }

  throw new Error(`Broadcast not supported for ${net.name}`);
}

export interface DerivationScanHit {
  networkSlug: string;
  networkName: string;
  symbol: string;
  derivationPath: string;
  pathLabel: string;
  address: string;
  balanceFormatted: string;
  txCount: number | null;
  hasPositiveBalance: boolean;
  error?: string;
}

/**
 * Deep Multi-Path & Cross-Chain Derivation Balance Scanner:
 * Authenticates PIN, derives common forgotten/mismatched BIP-44/49/84 & Ledger Live paths
 * from the user's OWN vault seed (never exposing private keys), and queries live balances
 * across EVM & UTXO networks to uncover coins sent to a wrong chain or derivation index.
 */
export async function scanWalletDerivationPaths(params: {
  walletId: number;
  userId: number;
  pin: string;
  extraPasscode?: string;
}): Promise<{
  scannedCount: number;
  positiveHits: DerivationScanHit[];
  results: DerivationScanHit[];
}> {
  const mnemonic = await verifyPinAndDecryptMnemonic(
    params.walletId,
    params.userId,
    params.pin,
    params.extraPasscode
  );

  const seed = bip39.mnemonicToSeedSync(mnemonic);
  const root = HDKey.fromMasterSeed(seed);
  const evmRoot = ethers.HDNodeWallet.fromSeed(seed);

  const allNets = await db.select().from(networks);
  const netMap = new Map(allNets.map((n) => [n.slug, n]));

  const targets: Array<{
    networkSlug: string;
    derivationPath: string;
    pathLabel: string;
    address: string;
  }> = [];

  // 1. EVM extended indices (BIP-44 indices 0..3 + Ledger Live 1'/0/0, 2'/0/0) across EVM chains
  const evmPaths = [
    { path: "m/44'/60'/0'/0/0", label: 'EVM Primary (#0)' },
    { path: "m/44'/60'/0'/0/1", label: 'EVM Secondary (#1)' },
    { path: "m/44'/60'/0'/0/2", label: 'EVM Index (#2)' },
    { path: "m/44'/60'/0'/0/3", label: 'EVM Index (#3)' },
    { path: "m/44'/60'/1'/0/0", label: 'Ledger Live (#1)' },
    { path: "m/44'/60'/2'/0/0", label: 'Ledger Live (#2)' },
  ];
  const evmAddresses = evmPaths.map((p) => ({
    ...p,
    address: evmRoot.derivePath(p.path).address,
  }));

  for (const slug of ['ethereum', 'bsc', 'polygon', 'arbitrum', 'optimism', 'avalanche']) {
    if (!netMap.has(slug)) continue;
    for (const item of evmAddresses) {
      targets.push({
        networkSlug: slug,
        derivationPath: item.path,
        pathLabel: item.label,
        address: item.address,
      });
    }
  }

  // 2. Bitcoin Legacy (P2PKH m/44'), Nested SegWit (P2SH-P2WPKH m/49'), Native SegWit (m/84' #1..#2)
  if (netMap.has('bitcoin')) {
    for (const idx of [0, 1]) {
      const p44 = `m/44'/0'/0'/0/${idx}`;
      const c44 = root.derive(p44);
      if (c44.publicKey) {
        const h = hash160(c44.publicKey);
        const payload = new Uint8Array(21);
        payload[0] = 0x00;
        payload.set(h, 1);
        targets.push({
          networkSlug: 'bitcoin',
          derivationPath: p44,
          pathLabel: `BTC Legacy P2PKH (#${idx})`,
          address: b58check.encode(payload),
        });
      }

      const p49 = `m/49'/0'/0'/0/${idx}`;
      const c49 = root.derive(p49);
      if (c49.publicKey) {
        const keyHash = hash160(c49.publicKey);
        const redeemScript = new Uint8Array(22);
        redeemScript[0] = 0x00;
        redeemScript[1] = 0x14;
        redeemScript.set(keyHash, 2);
        const scriptHash = hash160(redeemScript);
        const payload = new Uint8Array(21);
        payload[0] = 0x05;
        payload.set(scriptHash, 1);
        targets.push({
          networkSlug: 'bitcoin',
          derivationPath: p49,
          pathLabel: `BTC Nested SegWit (#${idx})`,
          address: b58check.encode(payload),
        });
      }
    }

    for (const idx of [1, 2]) {
      const p84 = `m/84'/0'/0'/0/${idx}`;
      const c84 = root.derive(p84);
      if (c84.publicKey) {
        const p2wpkh = btc.p2wpkh(c84.publicKey, btc.NETWORK);
        if (p2wpkh.address) {
          targets.push({
            networkSlug: 'bitcoin',
            derivationPath: p84,
            pathLabel: `BTC Native SegWit (#${idx})`,
            address: p2wpkh.address,
          });
        }
      }
    }
  }

  // 3. Litecoin Legacy (L...) & Native SegWit (#1)
  if (netMap.has('litecoin')) {
    const ltc44 = `m/44'/2'/0'/0/0`;
    const cL44 = root.derive(ltc44);
    if (cL44.publicKey) {
      const h = hash160(cL44.publicKey);
      const payload = new Uint8Array(21);
      payload[0] = 0x30;
      payload.set(h, 1);
      targets.push({
        networkSlug: 'litecoin',
        derivationPath: ltc44,
        pathLabel: 'LTC Legacy P2PKH (#0)',
        address: b58check.encode(payload),
      });
    }
    const ltc84 = `m/84'/2'/0'/0/1`;
    const cL84 = root.derive(ltc84);
    if (cL84.publicKey) {
      const words = [0, ...bech32.toWords(hash160(cL84.publicKey))];
      targets.push({
        networkSlug: 'litecoin',
        derivationPath: ltc84,
        pathLabel: 'LTC Native SegWit (#1)',
        address: bech32.encode('ltc', words),
      });
    }
  }

  // 4. Dogecoin secondary index (#1)
  if (netMap.has('dogecoin')) {
    const dogePath = `m/44'/3'/0'/0/1`;
    const cD = root.derive(dogePath);
    if (cD.publicKey) {
      const payload = new Uint8Array(21);
      payload[0] = 0x1e;
      payload.set(hash160(cD.publicKey), 1);
      targets.push({
        networkSlug: 'dogecoin',
        derivationPath: dogePath,
        pathLabel: 'DOGE Secondary (#1)',
        address: b58check.encode(payload),
      });
    }
  }

  // Query balances in controlled batches of 8 to avoid overwhelming public RPCs
  const results: DerivationScanHit[] = [];
  for (let i = 0; i < targets.length; i += 8) {
    const chunk = targets.slice(i, i + 8);
    const settled = await Promise.allSettled(
      chunk.map(async (t) => {
        const net = netMap.get(t.networkSlug)!;
        const st = await fetchAddressState(net as NetworkRecord, t.address);
        const balNum = Number(st.balanceFormatted || '0');
        return {
          networkSlug: net.slug,
          networkName: net.name,
          symbol: net.symbol,
          derivationPath: t.derivationPath,
          pathLabel: t.pathLabel,
          address: t.address,
          balanceFormatted: st.balanceFormatted,
          txCount: st.txCount,
          hasPositiveBalance: Number.isFinite(balNum) && balNum > 0,
        } satisfies DerivationScanHit;
      })
    );
    for (let j = 0; j < settled.length; j++) {
      const item = settled[j];
      const t = chunk[j];
      const net = netMap.get(t.networkSlug)!;
      if (item.status === 'fulfilled') {
        results.push(item.value);
      } else {
        results.push({
          networkSlug: net.slug,
          networkName: net.name,
          symbol: net.symbol,
          derivationPath: t.derivationPath,
          pathLabel: t.pathLabel,
          address: t.address,
          balanceFormatted: '0',
          txCount: null,
          hasPositiveBalance: false,
          error: item.reason instanceof Error ? item.reason.message : 'RPC error',
        });
      }
    }
  }

  const positiveHits = results.filter((r) => r.hasPositiveBalance);
  return {
    scannedCount: results.length,
    positiveHits,
    results,
  };
}

