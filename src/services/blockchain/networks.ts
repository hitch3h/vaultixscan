import { count, eq } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import { engineConfig, networks, type NetworkCapabilities } from '../../db/schema.ts';

export interface DefaultNetworkSeed {
  slug: string;
  name: string;
  symbol: string;
  family: 'evm' | 'utxo' | 'solana' | 'tron' | 'xrpl' | 'cardano';
  chainId: number | null;
  rpcUrl: string;
  fallbackRpcUrl: string | null;
  explorerUrl: string;
  explorerTxPath: string;
  explorerAddressPath: string;
  capabilities: NetworkCapabilities;
}

export const INITIAL_NETWORKS: DefaultNetworkSeed[] = [
  {
    slug: 'bitcoin',
    name: 'Bitcoin',
    symbol: 'BTC',
    family: 'utxo',
    chainId: null,
    rpcUrl: 'https://blockstream.info/api',
    fallbackRpcUrl: 'https://mempool.space/api',
    explorerUrl: 'https://blockstream.info',
    explorerTxPath: '/tx/',
    explorerAddressPath: '/address/',
    capabilities: {
      canMonitor: true,
      canInspectTx: true,
      canLiveScan: true,
      canSendNative: true,
      canSendTokens: false,
    },
  },
  {
    slug: 'ethereum',
    name: 'Ethereum',
    symbol: 'ETH',
    family: 'evm',
    chainId: 1,
    rpcUrl: 'https://ethereum-rpc.publicnode.com',
    fallbackRpcUrl: 'https://1rpc.io/eth',
    explorerUrl: 'https://etherscan.io',
    explorerTxPath: '/tx/',
    explorerAddressPath: '/address/',
    capabilities: {
      canMonitor: true,
      canInspectTx: true,
      canLiveScan: true,
      canSendNative: true,
      canSendTokens: true,
    },
  },
  {
    slug: 'bsc',
    name: 'BNB Smart Chain',
    symbol: 'BNB',
    family: 'evm',
    chainId: 56,
    rpcUrl: 'https://bsc-rpc.publicnode.com',
    fallbackRpcUrl: 'https://1rpc.io/bnb',
    explorerUrl: 'https://bscscan.com',
    explorerTxPath: '/tx/',
    explorerAddressPath: '/address/',
    capabilities: {
      canMonitor: true,
      canInspectTx: true,
      canLiveScan: true,
      canSendNative: true,
      canSendTokens: true,
    },
  },
  {
    slug: 'tron',
    name: 'Tron',
    symbol: 'TRX',
    family: 'tron',
    chainId: null,
    rpcUrl: 'https://api.trongrid.io',
    fallbackRpcUrl: 'https://tron-rpc.publicnode.com',
    explorerUrl: 'https://tronscan.org',
    explorerTxPath: '/#/transaction/',
    explorerAddressPath: '/#/address/',
    capabilities: {
      canMonitor: true,
      canInspectTx: true,
      canLiveScan: true,
      canSendNative: false,
      canSendTokens: false,
    },
  },
  {
    slug: 'polygon',
    name: 'Polygon PoS',
    symbol: 'POL',
    family: 'evm',
    chainId: 137,
    rpcUrl: 'https://polygon-bor-rpc.publicnode.com',
    fallbackRpcUrl: 'https://1rpc.io/matic',
    explorerUrl: 'https://polygonscan.com',
    explorerTxPath: '/tx/',
    explorerAddressPath: '/address/',
    capabilities: {
      canMonitor: true,
      canInspectTx: true,
      canLiveScan: true,
      canSendNative: true,
      canSendTokens: true,
    },
  },
  {
    slug: 'solana',
    name: 'Solana',
    symbol: 'SOL',
    family: 'solana',
    chainId: null,
    rpcUrl: 'https://api.mainnet-beta.solana.com',
    fallbackRpcUrl: 'https://solana-rpc.publicnode.com',
    explorerUrl: 'https://solscan.io',
    explorerTxPath: '/tx/',
    explorerAddressPath: '/account/',
    capabilities: {
      canMonitor: true,
      canInspectTx: true,
      canLiveScan: true,
      canSendNative: true,
      canSendTokens: false,
    },
  },
  {
    slug: 'avalanche',
    name: 'Avalanche C-Chain',
    symbol: 'AVAX',
    family: 'evm',
    chainId: 43114,
    rpcUrl: 'https://avalanche-c-chain-rpc.publicnode.com',
    fallbackRpcUrl: 'https://1rpc.io/avax/c',
    explorerUrl: 'https://snowtrace.io',
    explorerTxPath: '/tx/',
    explorerAddressPath: '/address/',
    capabilities: {
      canMonitor: true,
      canInspectTx: true,
      canLiveScan: true,
      canSendNative: true,
      canSendTokens: true,
    },
  },
  {
    slug: 'arbitrum',
    name: 'Arbitrum One',
    symbol: 'ETH',
    family: 'evm',
    chainId: 42161,
    rpcUrl: 'https://arbitrum-one-rpc.publicnode.com',
    fallbackRpcUrl: 'https://1rpc.io/arb',
    explorerUrl: 'https://arbiscan.io',
    explorerTxPath: '/tx/',
    explorerAddressPath: '/address/',
    capabilities: {
      canMonitor: true,
      canInspectTx: true,
      canLiveScan: true,
      canSendNative: true,
      canSendTokens: true,
    },
  },
  {
    slug: 'optimism',
    name: 'OP Mainnet',
    symbol: 'ETH',
    family: 'evm',
    chainId: 10,
    rpcUrl: 'https://optimism-rpc.publicnode.com',
    fallbackRpcUrl: 'https://1rpc.io/op',
    explorerUrl: 'https://optimistic.etherscan.io',
    explorerTxPath: '/tx/',
    explorerAddressPath: '/address/',
    capabilities: {
      canMonitor: true,
      canInspectTx: true,
      canLiveScan: true,
      canSendNative: true,
      canSendTokens: true,
    },
  },
  {
    slug: 'litecoin',
    name: 'Litecoin',
    symbol: 'LTC',
    family: 'utxo',
    chainId: null,
    rpcUrl: 'https://litecoinspace.org/api',
    fallbackRpcUrl: 'https://api.bitcore.io/api/LTC/mainnet',
    explorerUrl: 'https://litecoinspace.org',
    explorerTxPath: '/tx/',
    explorerAddressPath: '/address/',
    capabilities: {
      canMonitor: true,
      canInspectTx: true,
      canLiveScan: true,
      canSendNative: true,
      canSendTokens: false,
    },
  },
  {
    slug: 'dogecoin',
    name: 'Dogecoin',
    symbol: 'DOGE',
    family: 'utxo',
    chainId: null,
    rpcUrl: 'https://api.bitcore.io/api/DOGE/mainnet',
    fallbackRpcUrl: 'https://api.blockchair.com/dogecoin',
    explorerUrl: 'https://blockchair.com/dogecoin',
    explorerTxPath: '/transaction/',
    explorerAddressPath: '/address/',
    capabilities: {
      canMonitor: true,
      canInspectTx: true,
      canLiveScan: true,
      canSendNative: false,
      canSendTokens: false,
    },
  },
  {
    slug: 'xrpl',
    name: 'XRP Ledger',
    symbol: 'XRP',
    family: 'xrpl',
    chainId: null,
    rpcUrl: 'https://xrplcluster.com',
    fallbackRpcUrl: 'https://s1.ripple.com:51234',
    explorerUrl: 'https://livenet.xrpl.org',
    explorerTxPath: '/transactions/',
    explorerAddressPath: '/accounts/',
    capabilities: {
      canMonitor: true,
      canInspectTx: true,
      canLiveScan: true,
      canSendNative: false,
      canSendTokens: false,
    },
  },
  {
    slug: 'cardano',
    name: 'Cardano',
    symbol: 'ADA',
    family: 'cardano',
    chainId: null,
    rpcUrl: 'https://api.koios.rest/api/v1',
    fallbackRpcUrl: 'https://api.koios.rest/api/v1',
    explorerUrl: 'https://cardanoscan.io',
    explorerTxPath: '/transaction/',
    explorerAddressPath: '/address/',
    capabilities: {
      canMonitor: true,
      canInspectTx: true,
      canLiveScan: true,
      canSendNative: false,
      canSendTokens: false,
    },
  },
];

export function defaultCapabilitiesForFamily(family: string): NetworkCapabilities {
  if (family === 'evm') {
    return {
      canMonitor: true,
      canInspectTx: true,
      canLiveScan: true,
      canSendNative: true,
      canSendTokens: true,
    };
  }
  if (family === 'utxo' || family === 'solana') {
    return {
      canMonitor: true,
      canInspectTx: true,
      canLiveScan: true,
      canSendNative: true,
      canSendTokens: false,
    };
  }
  return {
    canMonitor: true,
    canInspectTx: true,
    canLiveScan: true,
    canSendNative: false,
    canSendTokens: false,
  };
}

export async function seedInitialNetworksIfEmpty() {
  try {
    const [{ total }] = await db.select({ total: count() }).from(networks);
    if (Number(total) === 0) {
      await db.insert(networks).values(
        INITIAL_NETWORKS.map((net) => ({
          ...net,
          isEnabled: true,
          status: 'untested', // Strictly marked untested until live RPC probe succeeds
        }))
      );
    } else {
      // Idempotently sync capabilities & fix dead Dogecoin primary URL without deleting user networks
      const existing = await db.select().from(networks);
      const seedMap = new Map(INITIAL_NETWORKS.map((s) => [s.slug, s]));
      for (const row of existing) {
        const seed = seedMap.get(row.slug);
        if (!seed) continue;

        const updates: Record<string, unknown> = {};
        const caps = row.capabilities as NetworkCapabilities | null;
        if (
          !caps ||
          caps.canInspectTx !== seed.capabilities.canInspectTx ||
          caps.canLiveScan !== seed.capabilities.canLiveScan ||
          caps.canSendNative !== seed.capabilities.canSendNative ||
          caps.canSendTokens !== seed.capabilities.canSendTokens
        ) {
          updates.capabilities = seed.capabilities;
        }
        if (
          row.slug === 'dogecoin' &&
          (row.rpcUrl.includes('dogechain.info') ||
            row.rpcUrl.includes('blockcypher.com') ||
            row.rpcUrl.includes('atomicwallet.io'))
        ) {
          updates.rpcUrl = seed.rpcUrl;
          updates.fallbackRpcUrl = seed.fallbackRpcUrl;
          updates.explorerUrl = seed.explorerUrl;
          updates.explorerTxPath = seed.explorerTxPath;
          updates.explorerAddressPath = seed.explorerAddressPath;
        }
        if (row.slug === 'litecoin' && row.fallbackRpcUrl?.includes('blockcypher.com')) {
          updates.fallbackRpcUrl = seed.fallbackRpcUrl;
        }
        if (Object.keys(updates).length > 0) {
          await db.update(networks).set(updates).where(eq(networks.id, row.id));
        }
      }
    }

    const [{ cfgCount }] = await db.select({ cfgCount: count() }).from(engineConfig);
    if (Number(cfgCount) === 0) {
      await db.insert(engineConfig).values({
        isRunning: true,
        engineState: 'running',
        scanIntervalSeconds: 45,
        activeModules: {
          liveBlockMonitor: true,
          historicalForensics: true,
          cryptoNonceAudit: true,
          smartContractInspector: true,
        },
        alertsEnabled: true,
      });
    }
  } catch (error) {
    console.error('Failed to seed initial networks or engine config:', error);
    throw new Error('Failed to initialize network registry.', { cause: error });
  }
}
