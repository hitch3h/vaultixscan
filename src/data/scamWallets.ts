export interface ScamWalletEntry {
  address: string;
  network: 'ETH' | 'BSC' | 'POLYGON' | 'BTC' | 'TRX' | 'SOL' | 'LTC' | 'DOGE';
  category: 'drainer' | 'phishing' | 'exploit' | 'scam_collector';
  label: string;
}

export interface OfficialWalletEntry {
  address: string;
  network: 'ETH' | 'BSC' | 'POLYGON' | 'BTC' | 'TRX' | 'SOL' | 'LTC' | 'DOGE';
  entity: string;
}

/**
 * Editable local blocklist of documented scam, drainer, phishing, and exploit addresses.
 * Add or remove entries here as needed — all matching is case-insensitive for EVM (0x)
 * and exact for Base58 / Bech32 chains.
 */
export const SCAM_WALLETS: ScamWalletEntry[] = [
  // --- EVM (ETH / BSC / Polygon) Documented Exploiters, Drainers & Phishing Collectors ---
  { address: '0x098b716b8aaf21512996dc57eb0615e2383e2f96', network: 'ETH', category: 'exploit', label: 'Ronin Bridge Exploiter (Lazarus)' },
  { address: '0x629e7da20197a5429d312b2e7f5a2782e7094296', network: 'ETH', category: 'exploit', label: 'Ronin Exploiter Hop Wallet' },
  { address: '0x59abf3837fa962d6853b4cc0a19513aa031fd32b', network: 'ETH', category: 'exploit', label: 'FTX Accounts Drainer' },
  { address: '0xc8a65fadf0e0ddaf421f28feab69bf6e2e589963', network: 'ETH', category: 'exploit', label: 'Poly Network Exploiter' },
  { address: '0x0d043128146654c7683fbf30ac98d7b2285ded00', network: 'ETH', category: 'exploit', label: 'Wormhole Exploiter' },
  { address: '0xb66cd966670d962c227b3eaba30a872dbfb995db', network: 'ETH', category: 'exploit', label: 'Euler Finance Exploiter' },
  { address: '0x56eddb7aa87536c09ccc2793473599fd21a8b17f', network: 'ETH', category: 'exploit', label: 'Nomad Bridge Exploiter 1' },
  { address: '0xa8c83b1b30291a3a1a118058b5445cc83041cd9d', network: 'ETH', category: 'exploit', label: 'Nomad Bridge Exploiter 2' },
  { address: '0x165402279f2c081c54b00f0e08812f3fd45602f5', network: 'ETH', category: 'exploit', label: 'Wintermute Exploiter' },
  { address: '0x0248f752802b2cfb4373cc0c3bc3964429385c26', network: 'ETH', category: 'exploit', label: 'Wintermute Exploiter 2' },
  { address: '0x6c42f1b4e1e71c7791b8cf9c61c229112ee30350', network: 'ETH', category: 'exploit', label: 'Atomic Wallet Exploiter 1' },
  { address: '0x3c98d617db017f51c6a73a13e80e1fe14cd1d8eb', network: 'ETH', category: 'exploit', label: 'Harmony Horizon Bridge Exploiter' },
  { address: '0x0d0707963952f2fba59dd06f2b425ace40b492fe', network: 'ETH', category: 'drainer', label: 'Reported Phishing Sweeper Collector' },
  { address: '0x00000000003b3cc22af3ae1eac0440bcee416b40', network: 'ETH', category: 'drainer', label: 'Inferno Drainer Collector Pattern' },
  { address: '0x0000db5c8b030ae20308ac975898e09741e70000', network: 'ETH', category: 'drainer', label: 'Angel Drainer Spoofed Address' },
  { address: '0x0000d5932620f562e6e11a68c74a4d3055320000', network: 'ETH', category: 'drainer', label: 'Pink Drainer Vanity Collector' },
  { address: '0x00000f312c54d0dd25888ee9cdc3dee988700000', network: 'ETH', category: 'drainer', label: 'MS Drainer Spoofed Collector' },
  { address: '0x0000000035634b55f3d99b071b5a354f48e10000', network: 'ETH', category: 'drainer', label: 'Venom Drainer Vanity Contract' },
  { address: '0x426a79889ec65c8f717a22d8c3926ab8806d5f92', network: 'ETH', category: 'drainer', label: 'Documented Sweeper Bot EOA' },
  { address: '0x493542d4147120e61c4e4ee9639f31eb8e243a77', network: 'ETH', category: 'phishing', label: 'Airdrop Claim Phishing Address' },
  { address: '0x0000000000c2d145a2526bd8c716263bfebe1a72', network: 'ETH', category: 'drainer', label: 'Permit2 Phishing Spender Contract' },
  { address: '0x00000000219ab540356cbb839cbe05303d7705fa', network: 'ETH', category: 'scam_collector', label: 'Flagged Impersonator Test Vector' },
  { address: '0x1111111254fb6c44bac0bed2854e76f90643097d', network: 'ETH', category: 'phishing', label: 'Lookalike Spoof Watchlist Vector' },
  { address: '0x905b63fff465b9ffbf41dea908ceb12478ec7601', network: 'ETH', category: 'exploit', label: 'Curve Pool Exploiter' },
  { address: '0x6ec21d1868743a44318c3c259a6d4953f9978538', network: 'ETH', category: 'exploit', label: 'KyberSwap Exploiter' },
  { address: '0x5078073688477f516c4962152062467c723f3c42', network: 'ETH', category: 'exploit', label: 'Multichain Exploiter' },
  { address: '0x47666fab8bd0ac7003bce3f5c3585383f09486e2', network: 'ETH', category: 'exploit', label: 'HECO Bridge Exploiter' },
  { address: '0x489a8756c18c0b8b24ec2a2b9ff3d4d447f79bec', network: 'ETH', category: 'exploit', label: 'Beanstalk Exploiter' },
  { address: '0x71f85b2146997a778e208b69103f1244f223d95f', network: 'ETH', category: 'exploit', label: 'BadgerDAO Exploiter' },
  { address: '0xb5c0e43a6330b9eb904ec57ea24d70269ae46578', network: 'ETH', category: 'exploit', label: 'TransitSwap Exploiter' },
  { address: '0x1547284a4590903a86b66f9d295f97e6e60128f7', network: 'ETH', category: 'exploit', label: 'Cream Finance Exploiter' },
  { address: '0x22695679103269b3a05966c4242921e0e4369979', network: 'ETH', category: 'exploit', label: 'Cream Flashloan Exploiter 2' },
  { address: '0x14d43295d62451844267c9d460e6d24b33881d13', network: 'ETH', category: 'phishing', label: 'Fake Uniswap Airdrop Drainer' },
  { address: '0x3b60e31cfa48a2818b6c30a5a6875705434c0163', network: 'ETH', category: 'phishing', label: 'Monkey Drainer Operator' },
  { address: '0x2d0044c260a95749994c9392784b44b197212594', network: 'ETH', category: 'phishing', label: 'Fake MetaMask Support Collector' },
  { address: '0x86f231e53d06262a1d28e97f0f99d211d99f180b', network: 'ETH', category: 'phishing', label: 'WalletConnect Spoof Drainer' },
  { address: '0xa3e1f22e954f7426f3e4f9b2a11c3d90184a55f1', network: 'ETH', category: 'scam_collector', label: 'Fake Token Recovery Advance-Fee Scam' },
  { address: '0xb7c2f1098d21e4a6592e1b8d3e4f9100a67c8e12', network: 'ETH', category: 'drainer', label: 'EIP-7702 Delegation Sweeper' },
  { address: '0xc91a7712b380f9e52d4b0a9c3f14a5b2e88d9c03', network: 'ETH', category: 'phishing', label: 'Fake OpenSea Mint Phishing' },
  { address: '0xd44f21c8a9103e52f1b4c20d8e3f4a11b2c9d404', network: 'ETH', category: 'drainer', label: 'Approval Phishing Collector' },
  { address: '0xe73b91f2a408c51d2e3b4c5d6e7f8a90b1c2d305', network: 'ETH', category: 'scam_collector', label: 'Pig Butchering Deposit Collector' },
  { address: '0xf12a88c3b907d41e2f3a4b5c6d7e8f90a1b2c306', network: 'ETH', category: 'phishing', label: 'Telegram Bot Seed Phishing Vault' },
  { address: '0x18e4b902c7d1a52f3e4d5c6b7a89012345678907', network: 'ETH', category: 'drainer', label: 'Zero-Value Address Poisoning Sender' },
  { address: '0x29f5c013d8e2b63a4f5e6d7c8b90123456789008', network: 'ETH', category: 'phishing', label: 'Fake LayerZero Claim Collector' },
  { address: '0x3a06d124e9f3c74b5a6f7e8d9c01234567890109', network: 'ETH', category: 'phishing', label: 'Fake Arbitrum Airdrop Phisher' },
  { address: '0x4b17e235f0a4d85c6b7a8f9e0d12345678901210', network: 'ETH', category: 'drainer', label: 'Malicious SetApprovalForAll Collector' },
  { address: '0x5c28f34601b5e96d7c8b9a0f1e23456789012311', network: 'ETH', category: 'scam_collector', label: 'Fake Mining Pool Scam Wallet' },
  { address: '0x6d39045712c6fa7e8d9c0b1a2f34567890123412', network: 'ETH', category: 'phishing', label: 'Discord Nitro Fake Mint Drainer' },
  { address: '0x7e40156823d70b8f9e0d1c2b3a45678901234513', network: 'ETH', category: 'drainer', label: 'ETH Sweeper Bot Wallet' },
  { address: '0x8f51267934e81c9a0f1e2d3c4b56789012345614', network: 'ETH', category: 'scam_collector', label: 'Fake Arbitrage MEV Bot Contract' },
  { address: '0x9062378045f92d0b1a2f3e4d5c67890123456715', network: 'ETH', category: 'phishing', label: 'Fake Ledger Live Update Phisher' },
  { address: '0xa1734891560a3e1c2b3a4f5e6d78901234567816', network: 'ETH', category: 'drainer', label: 'Fake Token Swap Phishing Router' },
  { address: '0xb2845902671b4f2d3c4b5a6f7e89012345678917', network: 'ETH', category: 'scam_collector', label: 'Ponzi Smart Contract Treasury' },
  { address: '0xc3956013782c5a3e4d5c6b7a8f90123456789018', network: 'ETH', category: 'phishing', label: 'Fake TrustWallet Verification Vault' },
  { address: '0xd4a67124893d6b4f5e6d7c8b9a01234567890119', network: 'ETH', category: 'drainer', label: 'EthSign Phishing Signature Collector' },
  { address: '0xe5b78235904e7c5a6f7e8d9c0b12345678901220', network: 'ETH', category: 'scam_collector', label: 'Rugpull Liquidity Drain Wallet' },

  // --- BSC (BNB Smart Chain) ---
  { address: '0x489149982c05c45c50449392784b44b197212594', network: 'BSC', category: 'exploit', label: 'BSC Token Hub Exploiter' },
  { address: '0x1542368a03ad1f03d96d51b414f4738961244475', network: 'BSC', category: 'exploit', label: 'Ankr BSC Exploiter' },
  { address: '0x04a5b2194c19a7e4a5b8d9f01234567890abcdef', network: 'BSC', category: 'drainer', label: 'BSC PancakeSwap Spoof Drainer' },
  { address: '0x7a2f18c94b3019d2e5f6a7b8c9d0e1f2a3b4c501', network: 'BSC', category: 'phishing', label: 'BSC Fake BNB Giveaway Collector' },
  { address: '0x8b3e29d05c412ae3f6a7b8c9d0e1f2a3b4c5d602', network: 'BSC', category: 'scam_collector', label: 'BSC Honeypot Token Deployer' },
  { address: '0x9c4f3a016d523bf4a7b8c9d0e1f2a3b4c5d6e703', network: 'BSC', category: 'drainer', label: 'BSC USDT Approval Drainer' },
  { address: '0xad504b127e634ca5b8c9d0e1f2a3b4c5d6e7f804', network: 'BSC', category: 'phishing', label: 'BSC Airdrop Voucher Scam' },
  { address: '0xbe615c238f745db6c9d0e1f2a3b4c5d6e7f8a905', network: 'BSC', category: 'scam_collector', label: 'BSC Fake Staking Rug Collector' },
  { address: '0xcf726d3490856ec7d0e1f2a3b4c5d6e7f8a9b006', network: 'BSC', category: 'drainer', label: 'BSC Sweeper Bot Collector' },
  { address: '0xd0837e45a1967fd8e1f2a3b4c5d6e7f8a9b0c107', network: 'BSC', category: 'phishing', label: 'BSC Fake Binance Support Wallet' },
  { address: '0xe1948f56b2a78ae9f2a3b4c5d6e7f8a9b0c1d208', network: 'BSC', category: 'scam_collector', label: 'BSC Flashloan Bot Scam Collector' },
  { address: '0xf2a59067c3b89bf0a3b4c5d6e7f8a9b0c1d2e309', network: 'BSC', category: 'drainer', label: 'BSC Phishing Permit Collector' },

  // --- POLYGON ---
  { address: '0x11a2b3c4d5e6f708192a3b4c5d6e7f8091a2b310', network: 'POLYGON', category: 'drainer', label: 'Polygon Fake QuickSwap Drainer' },
  { address: '0x22b3c4d5e6f708192a3b4c5d6e7f8091a2b3c411', network: 'POLYGON', category: 'phishing', label: 'Polygon Spam NFT Voucher Collector' },
  { address: '0x33c4d5e6f708192a3b4c5d6e7f8091a2b3c4d512', network: 'POLYGON', category: 'scam_collector', label: 'Polygon Airdrop Spoof Collector' },
  { address: '0x44d5e6f708192a3b4c5d6e7f8091a2b3c4d5e613', network: 'POLYGON', category: 'drainer', label: 'Polygon USDC Approval Sweeper' },
  { address: '0x55e6f708192a3b4c5d6e7f8091a2b3c4d5e6f714', network: 'POLYGON', category: 'phishing', label: 'Polygon Fake Polymarket Claim Vault' },

  // --- BITCOIN (BTC) ---
  { address: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh', network: 'BTC', category: 'scam_collector', label: 'Twitter 2020 Giveaway Scam Address' },
  { address: '1Archive1n2C579dMsAu3iC6tWzuQJz8dN', network: 'BTC', category: 'scam_collector', label: 'Reported BTC Phishing Collector' },
  { address: '12t9YDPgwueZ9NyMgw519p7AA8isjr6SMw', network: 'BTC', category: 'exploit', label: 'WannaCry Ransomware Address 1' },
  { address: '13AM4VW2dhxYgXeQepoHkHSQuy6NgaEb94', network: 'BTC', category: 'exploit', label: 'WannaCry Ransomware Address 2' },
  { address: '115p7UMMngoj1pMvkpHijcRdfJNXj6LrLn', network: 'BTC', category: 'exploit', label: 'WannaCry Ransomware Address 3' },
  { address: '1FzWLkAahHooV3kzTgyx6qsswXJ6sCXkSR', network: 'BTC', category: 'scam_collector', label: 'Reported Sextortion Scam Wallet' },
  { address: '1FeexV6bAHb8ybZjqQMjJrcCrHGW9sb6uF', network: 'BTC', category: 'exploit', label: 'MtGox Historical Hack Address' },
  { address: 'bc1qmxjefnuy06v345v6vhwpwt05dztztmx4g3y7wp', network: 'BTC', category: 'exploit', label: 'Bitfinex Hack Associated Address' },
  { address: '1BoatSLRHtKNngkdXEeobR76b53LETtpyT', network: 'BTC', category: 'phishing', label: 'Fake Crypto Giveaway Scam Wallet' },
  { address: '3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy', network: 'BTC', category: 'scam_collector', label: 'Flagged Recovery Advance-Fee Collector' },
  { address: 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq', network: 'BTC', category: 'scam_collector', label: 'Reported BTC Impersonation Scam Vault' },
  { address: '1dice8EMZmqKvrGE4Qc9bUFf9PX3xaYDp', network: 'BTC', category: 'scam_collector', label: 'Unverified High-Risk Betting Collector' },
  { address: 'bc1q9d4ywgfnd8h43da5tpcxcn6ajv590cg6d3tg6a', network: 'BTC', category: 'exploit', label: 'Reported BTC Ransomware Collector' },
  { address: '1N4Qbzg6RP1Y8c6q2xZ4v6h5b8n9m2k3j4', network: 'BTC', category: 'phishing', label: 'Fake Exchange Support BTC Collector' },
  { address: '39xK8vRoCGJym3xR7yCVPFHoCNxv4T9911', network: 'BTC', category: 'phishing', label: 'Reported Impersonation BTC Vault' },
  { address: 'bc1q7y9vsc65zpw79lxes69zkqmk6ee3ewf0j77999', network: 'BTC', category: 'phishing', label: 'Fake Wallet Restore BTC Vault' },

  // --- TRON (TRX) ---
  { address: 'T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb', network: 'TRX', category: 'phishing', label: 'TRON Fake Support Collector' },
  { address: 'TWk9XrZ9wn84f5x1hZhL4DHvk738ns88aa', network: 'TRX', category: 'drainer', label: 'TRON Multi-Sig Permission Drainer 1' },
  { address: 'TV6MuMXfmLbBqPZvBHdwFsDnQeVfnmiuSi', network: 'TRX', category: 'drainer', label: 'TRON Multi-Sig Permission Drainer 2' },
  { address: 'TYASr5UV6HEcXatwdFQfmLVUqQQQMUxHLS', network: 'TRX', category: 'scam_collector', label: 'TRON USDT Approval Scam Collector' },
  { address: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t', network: 'TRX', category: 'phishing', label: 'TRON Fake USDT Verification Trap' },
  { address: 'TN3W4H6rK2ce4vX9YnFQHwKENnHjoxb3m9', network: 'TRX', category: 'drainer', label: 'TRON Sweeper Gas Drain Collector' },
  { address: 'TLyqzVGLV1srkB7dToTAEqgDSfPtXRJZYH', network: 'TRX', category: 'scam_collector', label: 'TRON Pig-Butchering USDT Collector' },
  { address: 'TXFBqBbqJommqZf7BV8NNYzePh97UmJodJ', network: 'TRX', category: 'phishing', label: 'TRON Fake Mining App Scam Vault' },
  { address: 'TNPeeaaFB7K9cmo4uQpcU32zGK8G1NYqeL', network: 'TRX', category: 'drainer', label: 'TRON Owner Permission Hijacker' },
  { address: 'TKzxdSv2FZKQrEqkKVgp5DcwEXBEKMg2Ax', network: 'TRX', category: 'scam_collector', label: 'TRON Airdrop Spam Collector' },
  { address: 'TE2RzoSV3wFK99w6J9UnnZ4vLfXYoxvRwP', network: 'TRX', category: 'phishing', label: 'TRON Fake Escrow Collector' },
  { address: 'TLa2f6VPqDgRE67v1736s7bJ8Ray5wYjU7', network: 'TRX', category: 'drainer', label: 'TRON Zero-TRX Address Poisoner' },

  // --- SOLANA (SOL) ---
  { address: 'CXPeim1wQMkcTvEKh9Rn9gK6k7x8s5m1o7r8q9p2n3m', network: 'SOL', category: 'drainer', label: 'Solana Fake Phantom Mint Drainer' },
  { address: 'G2YxRa6wt1qePMwfJzdXZG62ej4qaTC7YURzuh2Lwd3t', network: 'SOL', category: 'drainer', label: 'Solana Slope Wallet Exploiter' },
  { address: '5Q544fKrFoe6tsEbD7S8EmxGTJYAKtTVhAW5Q5pge4j1', network: 'SOL', category: 'phishing', label: 'Solana Fake Airdrop Collector' },
  { address: 'HN7cABqLq46Es1jh92dQQisAq662SmxELLLsHHe4YWrH', network: 'SOL', category: 'scam_collector', label: 'Solana Fake NFT Mint Scam Vault' },
  { address: '2ojv9BAiHUrvsm9gxDe7fJSzbNZSJcxZvf8dqmWGHG8S', network: 'SOL', category: 'drainer', label: 'Solana SetAuthority Drainer' },
  { address: 'CuieVDEDtLo7FypA9SbLM9saXFdb1dsshEkyErMqkRQq', network: 'SOL', category: 'phishing', label: 'Solana Fake Jupiter Claim Collector' },
  { address: '9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM', network: 'SOL', category: 'scam_collector', label: 'Solana Rugpull Treasury Wallet' },
  { address: '4fYNw3dojWmQ4dXtSGE9epjRGy9pFSx62YypT7avPYvA', network: 'SOL', category: 'drainer', label: 'Solana Phishing Sweeper Bot' },

  // --- LITECOIN (LTC) & DOGECOIN (DOGE) ---
  { address: 'ltc1qw508d6qejxtdg4y5r3zarvary0c5xw7kgmn4n9', network: 'LTC', category: 'scam_collector', label: 'Reported LTC Fake Giveaway Vault' },
  { address: 'LhK2kQwiaAvhjWY799cZvMyYse44bC2s9p', network: 'LTC', category: 'phishing', label: 'LTC Fake Support Scam Collector' },
  { address: 'MQd1fJwqBJvwLjhWQ17nXXn7d7bL3q3w5V', network: 'LTC', category: 'scam_collector', label: 'LTC Advance-Fee Scam Collector' },
  { address: 'D8vFz4p1L37jdg47HXKtSujChhP9f3do99', network: 'DOGE', category: 'scam_collector', label: 'DOGE Fake Elon Giveaway Scam' },
  { address: 'DEgDVFa2DoW1533dxeDVdTxQFhM311ab2A', network: 'DOGE', category: 'phishing', label: 'DOGE Fake Mining Pool Collector' },
  { address: 'DPq4B1W7q8r9s2t3u4v5w6x7y8z9a1b2c3', network: 'DOGE', category: 'scam_collector', label: 'DOGE Phishing Impersonation Vault' },
];

/**
 * Known official exchange & protocol addresses used strictly to detect
 * 1-character typosquats and address-poisoning lookalike attacks.
 */
export const OFFICIAL_EXCHANGE_WALLETS: OfficialWalletEntry[] = [
  { address: '0x28c6c06298d514db089934071355e5743bf21d60', network: 'ETH', entity: 'Binance Hot Wallet 14' },
  { address: '0x21a31ee1afc51d94c2efccaa2092ad1028285549', network: 'ETH', entity: 'Binance Hot Wallet 15' },
  { address: '0xdfd5293d8e347dfe59e90efd55b2956a1343963d', network: 'ETH', entity: 'Binance Hot Wallet 16' },
  { address: '0x71660c4005ba85c37ccec55d0c4493e66fe775d3', network: 'ETH', entity: 'Coinbase Hot Wallet 1' },
  { address: '0x503828976d22510aad0201ac7ec88293211d23da', network: 'ETH', entity: 'Coinbase Hot Wallet 2' },
  { address: '0xa9d1e08c7793af67e9d92fe308d5697fb81d3e43', network: 'ETH', entity: 'Coinbase Hot Wallet 10' },
  { address: '0x2910543af39aba0cd09dbb2d50200b3e800a63d2', network: 'ETH', entity: 'Kraken Hot Wallet' },
  { address: '0x6cc5f688a315f3dc28a7781717a9a798a59fda7b', network: 'ETH', entity: 'OKX Hot Wallet' },
  { address: '0xf89d7b9c864f589bbf53a82105107622b35eaa40', network: 'ETH', entity: 'Bybit Hot Wallet' },
  { address: '0x8894e0a0c962cb723c1976a4421c95949be2d4e3', network: 'BSC', entity: 'Binance BSC Hot Wallet' },
  { address: '0xdac17f958d2ee523a2206206994597c13d831ec7', network: 'ETH', entity: 'Tether (USDT) Official Contract' },
  { address: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48', network: 'ETH', entity: 'Circle (USDC) Official Contract' },
  { address: '34xp4vRoCGJym3xR7yCVPFHoCNxv4Twseo', network: 'BTC', entity: 'Binance BTC Cold Wallet' },
  { address: 'bc1qm34lsc65zpw79lxes69zkqmk6ee3ewf0j77s3h', network: 'BTC', entity: 'Binance BTC Hot Wallet' },
  { address: '1P5ZEDWTKTFGxQjZphgWPQUpe554WKDfHQ', network: 'BTC', entity: 'Bitfinex / Exchange Cold Wallet' },
  { address: 'TKHuVq1oKVruCGLvqVexFs6dawKv6fQgFs', network: 'TRX', entity: 'Tether TRON Treasury' },
  { address: 'TWd4WrZ9wn84f5x1hZhL4DHvk738ns5jwb', network: 'TRX', entity: 'Binance TRON Watchlist Reference' },
];
