import { inArray } from 'drizzle-orm';
import { ethers } from 'ethers';
import { db } from '../../db/index.ts';
import { flaggedThreats, networks } from '../../db/schema.ts';
import { createEvmProvider, withNetworkFailover, type NetworkRecord } from '../blockchain/adapters.ts';
import { CANONICAL_EVM_TOKENS, detectAddressFamily } from './addressInspector.ts';

const APPROVAL_TOPIC = ethers.id('Approval(address,address,uint256)');
const APPROVAL_FOR_ALL_TOPIC = ethers.id('ApprovalForAll(address,address,bool)');
const MAX_UINT_THRESHOLD = 2n ** 255n;

const KNOWN_SPENDERS: Array<{ address: string; label: string; category: string }> = [
  {
    address: '0x000000000022D473030F116dDEE9F6B43aC78BA3',
    label: 'Uniswap Permit2',
    category: 'dex_router',
  },
  {
    address: '0xEf1c6E67703c7BD7107eed8303Fbe6EC2554BF6B',
    label: 'Uniswap Universal Router',
    category: 'dex_router',
  },
  {
    address: '0x3fC91A3afd70395Cd496C647d5a6CC9D4B2b7FAD',
    label: 'Uniswap Universal Router v1.2',
    category: 'dex_router',
  },
  {
    address: '0x68b3465833fb72A70ecDF485E0e4C7bD8665Fc45',
    label: 'Uniswap SwapRouter02',
    category: 'dex_router',
  },
  {
    address: '0x1111111254EEB25477B68fb85Ed929f73A960582',
    label: '1inch Aggregation Router v5',
    category: 'aggregator',
  },
  {
    address: '0x111111125421cA6dc452d289314280a0f8842A65',
    label: '1inch Aggregation Router v6',
    category: 'aggregator',
  },
  {
    address: '0x10ED43C718714eb63d5aA57B78B54704E256024E',
    label: 'PancakeSwap Router v2 (BSC)',
    category: 'dex_router',
  },
  {
    address: '0x13f4EA83D0bd40E75C8222255bc855a974568Dd4',
    label: 'PancakeSwap SmartRouter v3',
    category: 'dex_router',
  },
  {
    address: '0x1b02dA8Cb0d097eB8D57A175b88c7D8b47997506',
    label: 'SushiSwap Router',
    category: 'dex_router',
  },
  {
    address: '0x00000000000000ADc04C56Bf30aC9d3c0aAF14dC',
    label: 'OpenSea Seaport 1.5',
    category: 'nft_marketplace',
  },
  {
    address: '0x0000000000000068F116a894984e2db1123eB395',
    label: 'OpenSea Seaport 1.6',
    category: 'nft_marketplace',
  },
  {
    address: '0xa5E0829CaCEd8fFDD4De3c43696c57F7D7A678ff',
    label: 'QuickSwap Router (Polygon)',
    category: 'dex_router',
  },
  {
    address: '0x60aE616a2155Ee3d9A68541Ba4544862310933d4',
    label: 'TraderJoe Router (Avalanche)',
    category: 'dex_router',
  },
];

const ERC20_ALLOWANCE_ABI = [
  'function allowance(address owner, address spender) view returns (uint256)',
  'function symbol() view returns (string)',
  'function decimals() view returns (uint8)',
];

const ERC721_APPROVAL_ABI = [
  'function isApprovedForAll(address owner, address operator) view returns (bool)',
];

const REVOKE_EXPLORERS: Record<string, string> = {
  ethereum: 'https://etherscan.io/tokenapprovalchecker',
  bsc: 'https://bscscan.com/tokenapprovalchecker',
  polygon: 'https://polygonscan.com/tokenapprovalchecker',
  arbitrum: 'https://arbiscan.io/tokenapprovalchecker',
  optimism: 'https://optimistic.etherscan.io/tokenapprovalchecker',
  avalanche: 'https://snowtrace.io/tokenapprovalchecker',
};

export interface ActiveTokenApproval {
  id: string;
  networkSlug: string;
  networkName: string;
  tokenAddress: string;
  tokenSymbol: string;
  spenderAddress: string;
  spenderLabel: string;
  spenderCategory: string;
  allowanceFormatted: string;
  isUnlimited: boolean;
  isNftApprovalForAll: boolean;
  isFlaggedSpender: boolean;
  riskLevel: 'high' | 'medium' | 'low';
  revokeUrl: string;
  explorerSpenderUrl: string;
}

export interface ApprovalsScanResult {
  address: string;
  chainsScanned: string[];
  approvals: ActiveTokenApproval[];
  unlimitedCount: number;
  flaggedCount: number;
  explorerLinks: Array<{ networkSlug: string; networkName: string; url: string }>;
  scannedAt: string;
}

export async function scanEvmTokenApprovals(
  rawAddress: string,
  requestedSlugs?: string[]
): Promise<ApprovalsScanResult> {
  const detected = detectAddressFamily(rawAddress);
  if (!detected.valid || detected.family !== 'evm' || !detected.normalized) {
    throw new Error('Token Approvals scanner requires a valid EVM (0x...) address.');
  }
  const owner = detected.normalized;

  const evmSlugs = ['ethereum', 'bsc', 'polygon', 'arbitrum', 'optimism', 'avalanche'];
  const targetSlugs =
    requestedSlugs && requestedSlugs.length > 0
      ? evmSlugs.filter((s) => requestedSlugs.includes(s))
      : evmSlugs;

  const [netRows, threatRows] = await Promise.all([
    db.select().from(networks).where(inArray(networks.slug, targetSlugs)),
    db.select().from(flaggedThreats),
  ]);

  const threatMap = new Map(threatRows.map((t) => [t.identifier.toLowerCase(), t]));
  const knownSpenderMap = new Map(KNOWN_SPENDERS.map((s) => [s.address.toLowerCase(), s]));

  const ownerTopic = ethers.zeroPadValue(owner, 32).toLowerCase();

  const perChainApprovals = await Promise.all(
    netRows.map(async (net) => {
      const foundList: ActiveTokenApproval[] = [];
      const fallbackEndpoint =
        net.slug === 'bsc' && net.fallbackRpcUrl?.includes('1rpc.io/bnb')
          ? 'https://bsc-dataseed.binance.org'
          : net.fallbackRpcUrl;

      const augmentedNet: NetworkRecord = {
        ...(net as NetworkRecord),
        fallbackRpcUrl: fallbackEndpoint,
      };

      try {
        await withNetworkFailover(augmentedNet, async (endpoint) => {
          const provider = createEvmProvider(endpoint, net.chainId);
          const candidatePairs = new Map<
            string,
            { tokenAddress: string; symbol: string; decimals: number; spender: string; isNft: boolean }
          >();

          // 1. Seed canonical token x popular spender checks
          const tokens = CANONICAL_EVM_TOKENS[net.slug] || [];
          for (const tok of tokens) {
            for (const sp of KNOWN_SPENDERS) {
              const key = `${tok.address.toLowerCase()}::${sp.address.toLowerCase()}::erc20`;
              candidatePairs.set(key, {
                tokenAddress: tok.address,
                symbol: tok.symbol,
                decimals: tok.decimals,
                spender: sp.address,
                isNft: false,
              });
            }
          }

          // 2. Query recent Approval & ApprovalForAll logs (~6000 blocks window)
          try {
            const latestBlock = await provider.getBlockNumber();
            const fromBlock = Math.max(0, latestBlock - 6000);
            const [erc20Logs, nftLogs] = await Promise.all([
              provider
                .getLogs({
                  fromBlock,
                  toBlock: latestBlock,
                  topics: [APPROVAL_TOPIC, ownerTopic],
                })
                .catch(() => []),
              provider
                .getLogs({
                  fromBlock,
                  toBlock: latestBlock,
                  topics: [APPROVAL_FOR_ALL_TOPIC, ownerTopic],
                })
                .catch(() => []),
            ]);

            for (const log of erc20Logs.slice(0, 25)) {
              if (log.topics.length >= 3) {
                const spender = ethers.getAddress('0x' + log.topics[2].slice(26));
                const tokAddr = ethers.getAddress(log.address);
                const key = `${tokAddr.toLowerCase()}::${spender.toLowerCase()}::erc20`;
                if (!candidatePairs.has(key)) {
                  candidatePairs.set(key, {
                    tokenAddress: tokAddr,
                    symbol: 'ERC20',
                    decimals: 18,
                    spender,
                    isNft: false,
                  });
                }
              }
            }

            for (const log of nftLogs.slice(0, 15)) {
              if (log.topics.length >= 3) {
                const operator = ethers.getAddress('0x' + log.topics[2].slice(26));
                const nftAddr = ethers.getAddress(log.address);
                const key = `${nftAddr.toLowerCase()}::${operator.toLowerCase()}::nft`;
                candidatePairs.set(key, {
                  tokenAddress: nftAddr,
                  symbol: 'NFT Collection',
                  decimals: 0,
                  spender: operator,
                  isNft: true,
                });
              }
            }
          } catch {
            // RPC log range limit; continue with canonical live allowance verification
          }

          // 3. Verify LIVE on-chain allowance for each candidate in batches of 10 to avoid RPC 429 limits
          const entries = Array.from(candidatePairs.values()).slice(0, 60);
          for (let i = 0; i < entries.length; i += 10) {
            const batch = entries.slice(i, i + 10);
            await Promise.all(
              batch.map(async (entry) => {
              try {
                const knownSp = knownSpenderMap.get(entry.spender.toLowerCase());
                const flaggedSp = threatMap.get(entry.spender.toLowerCase());
                const baseExp = net.explorerUrl.replace(/\/$/, '');

                if (entry.isNft) {
                  const nft = new ethers.Contract(entry.tokenAddress, ERC721_APPROVAL_ABI, provider);
                  const approved = (await nft.isApprovedForAll(owner, entry.spender)) as boolean;
                  if (approved) {
                    foundList.push({
                      id: `${net.slug}-${entry.tokenAddress}-${entry.spender}-nft`,
                      networkSlug: net.slug,
                      networkName: net.name,
                      tokenAddress: entry.tokenAddress,
                      tokenSymbol: entry.symbol,
                      spenderAddress: entry.spender,
                      spenderLabel: flaggedSp?.label || knownSp?.label || 'Unverified Operator',
                      spenderCategory: knownSp?.category || 'unknown',
                      allowanceFormatted: 'All NFTs (ApprovalForAll)',
                      isUnlimited: true,
                      isNftApprovalForAll: true,
                      isFlaggedSpender: Boolean(flaggedSp),
                      riskLevel: flaggedSp || !knownSp ? 'high' : 'medium',
                      revokeUrl: `${REVOKE_EXPLORERS[net.slug] || baseExp}?a=${owner}`,
                      explorerSpenderUrl: `${baseExp}/address/${entry.spender}`,
                    });
                  }
                  return;
                }

                const erc20 = new ethers.Contract(entry.tokenAddress, ERC20_ALLOWANCE_ABI, provider);
                const allowance = (await erc20.allowance(owner, entry.spender)) as bigint;
                if (allowance > 0n) {
                  let sym = entry.symbol;
                  let dec = entry.decimals;
                  if (sym === 'ERC20') {
                    try {
                      sym = (await erc20.symbol()) as string;
                      dec = Number(await erc20.decimals());
                    } catch {
                      // keep default
                    }
                  }
                  const isUnlimited = allowance >= MAX_UINT_THRESHOLD;
                  const formatted = isUnlimited
                    ? 'Unlimited (MaxUint256)'
                    : Number(ethers.formatUnits(allowance, dec)).toLocaleString('en-US', {
                        maximumFractionDigits: 4,
                      });

                  const riskLevel: 'high' | 'medium' | 'low' =
                    flaggedSp || (isUnlimited && !knownSp)
                      ? 'high'
                      : isUnlimited
                      ? 'medium'
                      : 'low';

                  foundList.push({
                    id: `${net.slug}-${entry.tokenAddress}-${entry.spender}`,
                    networkSlug: net.slug,
                    networkName: net.name,
                    tokenAddress: entry.tokenAddress,
                    tokenSymbol: sym,
                    spenderAddress: entry.spender,
                    spenderLabel: flaggedSp?.label || knownSp?.label || 'Unknown Contract Spender',
                    spenderCategory: knownSp?.category || 'unknown',
                    allowanceFormatted: formatted,
                    isUnlimited,
                    isNftApprovalForAll: false,
                    isFlaggedSpender: Boolean(flaggedSp),
                    riskLevel,
                    revokeUrl: `${REVOKE_EXPLORERS[net.slug] || baseExp}?a=${owner}`,
                    explorerSpenderUrl: `${baseExp}/address/${entry.spender}`,
                  });
                }
              } catch {
                // ignore individual token/spender check error
              }
              })
            );
          }
        });
      } catch {
        // chain RPC error
      }
      return foundList;
    })
  );

  const approvals = perChainApprovals.flat().sort((a, b) => {
    const rank = { high: 0, medium: 1, low: 2 };
    return rank[a.riskLevel] - rank[b.riskLevel];
  });

  return {
    address: owner,
    chainsScanned: netRows.map((n) => n.slug),
    approvals,
    unlimitedCount: approvals.filter((a) => a.isUnlimited).length,
    flaggedCount: approvals.filter((a) => a.isFlaggedSpender || a.riskLevel === 'high').length,
    explorerLinks: netRows.map((n) => ({
      networkSlug: n.slug,
      networkName: n.name,
      url: `${REVOKE_EXPLORERS[n.slug] || n.explorerUrl}?a=${owner}`,
    })),
    scannedAt: new Date().toISOString(),
  };
}
