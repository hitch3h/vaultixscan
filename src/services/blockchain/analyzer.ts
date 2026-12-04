import type { FetchedTransactionData, NetworkRecord } from './adapters.ts';
import { auditEcdsaNonceReuse } from './cryptoMath.ts';

export type DetectionCategory =
  | 'never_received_prior_tx'
  | 'unlinked_unknown_destination'
  | 'long_term_dormant_destination'
  | 'contract_without_withdraw'
  | 'incompatible_asset_or_contract_self_send'
  | 'stranded_balance_no_outgoing'
  | 'technical_or_processing_anomaly'
  | 'historical_forensic_evidence'
  | 'normal_contract_interaction'
  | 'normal_transfer';

export type RecoveryAssessmentLabel =
  | 'unknown'
  | 'not_feasible'
  | 'protocol_path'
  | 'admin_rescue_possible'
  | 'proven';

export interface ForensicAnalysisResult {
  shouldRecordCase: boolean;
  detectionCategories: DetectionCategory[];
  evidence: Record<string, unknown>;
  isSpendable: boolean;
  recoveryStatus:
    | 'under_study'
    | 'recoverable_proven'
    | 'unrecoverable_currently';
  technicalAnalysis: string;
  recoveryMethod: string;
  confidenceLevel: 'high' | 'medium' | 'low' | 'none';
  stuckProbability: number;
  recoveryProbability: number;
  heuristicStuckScore: number;
  recoveryAssessmentLabel: RecoveryAssessmentLabel;
  assessmentReasons: string[];
  evidenceSources: string[];
}

const KNOWN_BURN_ADDRESSES = new Set([
  '0x0000000000000000000000000000000000000000',
  '0x0000000000000000000000000000000000000001',
  '0x000000000000000000000000000000000000dead',
  '0xdead000000000000000042069420694206942069',
  '1111111111111111111114olvt2',
  '11111111111111111111111111111111',
  't9yd14nj9j7xab4dbgeix9h8unkkhxuwwb',
]);

// Known XRPL exchange deposit wallets that mandate a Destination Tag
const KNOWN_TAG_REQUIRED_XRPL_EXCHANGES = new Set([
  'rEb8TK3gBgk5auZkwc6sHnwrGVJH8DuaLh', // Binance
  'rEy8TFcrAPvhpKrwyrscNYyqBGUkE9hKaJ', // Binance Cold/Deposit
  'rw2ciyaNshpHe7bCHo4bRWq6pqqynnWKQg', // Coinbase
  'rLHzPsX6oXkzU2qL12kHCH8G8cnZv1rBJh', // Kraken
  'rDsbeomae4FXwgQTJp9Rs64Qg9vDiTCdBv', // Bitstamp
  'rPVMhWBsfF9iMXYj3aAzJVkPDTFNSyWdKy', // Bittrex / Legacy Exchange
  'rDCgaaSAsNBktx8y9wR3M9d8kE1kX2v8A2', // Gatehub
  'rKfzfrk1Rsfxa33K5h1r6n7wY3zU8a1r2W', // Uphold
  'rNxp4h8apvRis6mJf9Sh8C6iRxfrDWN7AV', // Binance Hot
  'rBtttd61FExHC68vsZ844k3v2p5t8yV5c3', // OKX
  'rUzWJkypoTB864d2g6tV1o6F5h6dF2F1aR', // KuCoin
  'rLw6s78t8b6yF9b2T9k6H1X5c2R8Z1m8bS', // Bitfinex
  'rKV8HEL3vTi6q9s9f1s8V8n5R8e6a5t5T',  // Crypto.com
  'rJn2zAPdHK11iqm7J63u5v6r7d3s5a2b3c', // Bybit
]);

/**
 * Multi-indicator forensic analyzer with strict anti-false-positive gating.
 * - Normal smart-contract calls with calldata (DeFi swaps, bridges, routers, mints) are NEVER flagged as contract traps.
 * - Direct plain transfers (calldata === '0x') to non-proxy contracts without rescue selectors ARE inspected carefully.
 * - Checks EIP-1967 proxy implementation selectors & confirmed destination balance.
 * - Replaces arbitrary invented percentages with calibrated heuristicStuckScore & recoveryAssessmentLabel.
 */
export function analyzeTransactionForensics(
  tx: FetchedTransactionData,
  network: NetworkRecord,
  options: { forceRecord?: boolean } = {}
): ForensicAnalysisResult {
  const categories: DetectionCategory[] = [];
  const assessmentReasons: string[] = [];
  const evidenceSources = Array.from(new Set(tx.evidenceSources || ['on_chain_rpc']));

  const destLower = tx.destinationAddress.toLowerCase();
  const parsedAmt = parseFloat(tx.amountFormatted || '0');
  const parsedDestBal = parseFloat(tx.destinationBalance || '0');
  const amountNum = Number.isFinite(parsedAmt) ? parsedAmt : 0;
  const destBalNum = Number.isFinite(parsedDestBal) ? parsedDestBal : 0;
  const hasCalldata = Boolean(tx.calldata && tx.calldata !== '0x' && tx.calldata.length > 2);

  const isContract = Boolean(tx.destinationCodeInfo?.isContract);
  const directHasRescue = Boolean(tx.destinationCodeInfo?.hasAnyRescueSelector);
  const implHasRescue = Boolean(tx.implementationCodeInfo?.hasAnyRescueSelector);
  const effectiveHasRescue = directHasRescue || implHasRescue;
  const effectiveRescueFunctions = Array.from(
    new Set([
      ...(tx.destinationCodeInfo?.detectedRescueFunctions ?? []),
      ...(tx.implementationCodeInfo?.detectedRescueFunctions ?? []),
    ])
  );

  const evidence: Record<string, unknown> = {
    txStatus: tx.txStatus,
    destinationAddress: tx.destinationAddress,
    destinationBalance: tx.destinationBalance ?? null,
    destinationTxCount: tx.destinationTxCount ?? null,
    isContract,
    isEip7702DelegatedEoa: Boolean(tx.destinationCodeInfo?.isEip7702DelegatedEoa),
    eip7702DelegateAddress: tx.destinationCodeInfo?.eip7702DelegateAddress ?? null,
    isMinimalProxyClone: Boolean(tx.destinationCodeInfo?.isMinimalProxyClone),
    minimalProxyTarget: tx.destinationCodeInfo?.minimalProxyTarget ?? null,
    hasCalldata,
    hasRescueSelector: effectiveHasRescue,
    detectedRescueFunctions: effectiveRescueFunctions,
    implementationAddress: tx.implementationAddress ?? null,
    tokenContract: tx.tokenContract,
  };

  // 1. Explicit burn/null address check (requires positive non-dust transferred value)
  const isDirectTokenTransferCalldata = Boolean(
    tx.tokenContract && tx.calldata && tx.calldata.toLowerCase().startsWith('0xa9059cbb')
  );
  const isBurn =
    KNOWN_BURN_ADDRESSES.has(destLower) &&
    amountNum > 0 &&
    (!hasCalldata || isDirectTokenTransferCalldata || amountNum >= 0.0001);
  if (isBurn) {
    categories.push('unlinked_unknown_destination', 'historical_forensic_evidence');
    evidence.burnAddressMatch = true;
    assessmentReasons.push(
      `Confirmed transfer of ${tx.amountFormatted} ${tx.tokenSymbol} to a verified cryptographic burn address.`
    );
  }

  // 2. Token sent directly to its own token contract OR direct manual transfer(recipientContract, amount)
  // Requires positive amount AND either empty calldata or direct ERC-20 transfer(0xa9059cbb) to exclude DEX/bridge internal redeems
  const isTokenSentToSelfContract =
    Boolean(tx.tokenContract) &&
    tx.tokenContract!.toLowerCase() === destLower &&
    tx.txStatus === 'success' &&
    amountNum > 0 &&
    (!hasCalldata || isDirectTokenTransferCalldata);

  const isTokenSentDirectlyToContract =
    isDirectTokenTransferCalldata &&
    isContract &&
    !isTokenSentToSelfContract &&
    !isBurn &&
    tx.txStatus === 'success' &&
    amountNum > 0;

  if (isTokenSentToSelfContract) {
    categories.push('incompatible_asset_or_contract_self_send');
    evidence.tokenSentToOwnContract = true;
    assessmentReasons.push('Direct ERC-20/BEP-20/TRC-20 transfer(0xa9059cbb) sent non-zero tokens directly to the token contract itself.');
  }

  if (isTokenSentDirectlyToContract) {
    categories.push(
      effectiveHasRescue ? 'stranded_balance_no_outgoing' : 'contract_without_withdraw'
    );
    evidence.tokenSentDirectlyToContract = true;
    evidence.bytecodeBytes = tx.destinationCodeInfo?.bytecodeBytes;
    assessmentReasons.push(
      effectiveHasRescue
        ? `Direct ERC-20/BEP-20 transfer(0xa9059cbb) targeted smart contract${tx.destinationCodeInfo?.isMinimalProxyClone ? ' (or EIP-1167 clone implementation)' : ''} holding rescue/withdraw selector(s): ${effectiveRescueFunctions.join(', ')}.`
        : 'Direct ERC-20/BEP-20 transfer(0xa9059cbb) targeted an external smart contract with no standard rescue/withdraw PUSH4 selectors detected.'
    );
  }

  // 3. Accidental plain transfer (calldata === '0x') into a smart contract without withdraw/rescue selectors
  // Crucially: normal ABI calls (hasCalldata === true) are excluded from false-positive "contract trap" labeling!
  const isPlainTransferToContractTrap =
    tx.txStatus === 'success' &&
    isContract &&
    !hasCalldata &&
    !effectiveHasRescue &&
    !isTokenSentToSelfContract &&
    !isTokenSentDirectlyToContract &&
    amountNum > 0 &&
    destBalNum > 0;

  if (isPlainTransferToContractTrap) {
    categories.push('contract_without_withdraw');
    evidence.bytecodeBytes = tx.destinationCodeInfo?.bytecodeBytes;
    assessmentReasons.push(
      'Plain native transfer (empty calldata 0x) succeeded to a non-proxy/non-rescue contract that still holds positive balance.'
    );
  }

  // 4. Plain transfer to a contract that DOES expose rescue/withdraw selectors (or EIP-1967 / EIP-1167 impl rescue)
  const isPlainTransferToRescuableContract =
    tx.txStatus === 'success' &&
    isContract &&
    !hasCalldata &&
    effectiveHasRescue &&
    !isTokenSentToSelfContract &&
    !isTokenSentDirectlyToContract &&
    amountNum > 0 &&
    destBalNum > 0;

  if (isPlainTransferToRescuableContract) {
    categories.push('stranded_balance_no_outgoing');
    assessmentReasons.push(
      `Contract${tx.destinationCodeInfo?.isMinimalProxyClone ? ' (unwrapped via EIP-1167 minimal proxy)' : ''} or its implementation exposes rescue/withdraw selector(s): ${effectiveRescueFunctions.join(', ')}.`
    );
  }

  // 5. Intentional smart contract invocation (ABI calldata present & confirmed)
  const isNormalContractCall =
    tx.txStatus === 'success' &&
    isContract &&
    hasCalldata &&
    !isTokenSentToSelfContract &&
    !isTokenSentDirectlyToContract &&
    !isBurn;
  if (isNormalContractCall) {
    categories.push('normal_contract_interaction');
    assessmentReasons.push(
      'Transaction executed a contract method with non-empty calldata and succeeded; normal protocol interaction rather than accidental transfer.'
    );
  }

  // 6. Destination EOA with zero outgoing nonce while holding remaining balance
  const isZeroOutgoingEoaWithBalance =
    !isContract &&
    !isBurn &&
    tx.destinationTxCount === 0 &&
    tx.txStatus === 'success' &&
    destBalNum > 0 &&
    amountNum > 0;

  if (isZeroOutgoingEoaWithBalance) {
    categories.push('never_received_prior_tx', 'stranded_balance_no_outgoing');
    assessmentReasons.push(
      'Destination EOA currently has nonce 0 (no outgoing transactions recorded), which alone is insufficient to prove key loss.'
    );
  }

  // 7. Failed on-chain transaction
  if (tx.txStatus === 'failed') {
    categories.push('technical_or_processing_anomaly');
    evidence.executionReverted = true;
    assessmentReasons.push(
      'On-chain transaction reverted/failed; value was not permanently trapped at the target (only gas/fee consumed).'
    );
  }

  // 8. XRPL Missing Destination Tag to known custodial exchange wallet
  const isMissingXrplTag =
    network.family === 'xrpl' &&
    tx.txStatus === 'success' &&
    amountNum > 0 &&
    KNOWN_TAG_REQUIRED_XRPL_EXCHANGES.has(tx.destinationAddress) &&
    (tx.rawMeta?.destinationTag === null || tx.rawMeta?.destinationTag === undefined);

  if (isMissingXrplTag) {
    categories.push('technical_or_processing_anomaly', 'incompatible_asset_or_contract_self_send');
    evidence.missingXrplDestinationTag = true;
    assessmentReasons.push(
      'Confirmed XRPL payment to a known exchange deposit address omitted the mandatory Destination Tag.'
    );
  }

  // 9. Deep Cryptographic ECDSA signature inspection (r-reuse, high-s malleability, small-r anomaly)
  let ecdsaProven = false;
  let smallRFlagged = false;
  if (tx.signatures?.length) {
    const sigAudit = auditEcdsaNonceReuse(tx.signatures);
    evidence.signatureAudit = sigAudit;
    evidence.ecdsaTelemetry = {
      inspected: sigAudit.totalSignaturesInspected,
      highSMalleableCount: sigAudit.highSMalleableCount,
      smallRAnomalyCount: sigAudit.smallRAnomalies.length,
    };
    if (sigAudit.duplicateRDetected && sigAudit.collisions.some((c) => c.verified)) {
      ecdsaProven = true;
      categories.push('historical_forensic_evidence');
      assessmentReasons.push('Mathematically verified ECDSA ephemeral nonce k reuse detected.');
    } else if (sigAudit.smallRAnomalies.length > 0) {
      smallRFlagged = true;
      categories.push('technical_or_processing_anomaly');
      assessmentReasons.push(
        `Low-entropy / small-r ECDSA signature coordinate detected (${sigAudit.smallRAnomalies[0].leadingZeroBits} leading zero bits).`
      );
    }
  }

  if (categories.length === 0) {
    categories.push('normal_transfer');
    assessmentReasons.push('Standard on-chain transfer without burn, self-send, or nonce-reuse indicators.');
  }

  const uniqueCategories = Array.from(new Set(categories));

  let heuristicStuckScore = 0;
  let recoveryProb = 0;
  let recoveryAssessmentLabel: RecoveryAssessmentLabel = 'unknown';
  let recoveryStatus: ForensicAnalysisResult['recoveryStatus'] = 'under_study';
  let isSpendable = false;
  let recoveryMethod =
    'Insufficient forensic evidence of loss; verify ownership context and destination activity.';
  let confidenceLevel: ForensicAnalysisResult['confidenceLevel'] = 'low';
  let technicalAnalysis = '';

  if (isBurn) {
    heuristicStuckScore = 100;
    recoveryProb = 0;
    recoveryAssessmentLabel = 'not_feasible';
    recoveryStatus = 'unrecoverable_currently';
    confidenceLevel = 'high';
    recoveryMethod =
      'Mathematically unrecoverable: destination is a provably unspendable burn address.';
    technicalAnalysis =
      'Assets were transmitted to a known cryptographic burn address; private-key preimage recovery is mathematically infeasible.';
  } else if (ecdsaProven) {
    heuristicStuckScore = 95;
    recoveryProb = 100;
    recoveryAssessmentLabel = 'proven';
    recoveryStatus = 'recoverable_proven';
    confidenceLevel = 'high';
    recoveryMethod =
      'ECDSA k-nonce reuse mathematically verified on secp256k1; owner authorization still required before any action.';
    technicalAnalysis =
      'Duplicate r-coordinate across distinct sighash digests allowed mathematical verification on secp256k1.';
  } else if (isMissingXrplTag) {
    heuristicStuckScore = 90;
    recoveryProb = 0; // Do not fabricate percentages; depends on exchange custodial support
    recoveryAssessmentLabel = 'protocol_path';
    recoveryStatus = 'under_study';
    isSpendable = false;
    confidenceLevel = 'high';
    recoveryMethod =
      'Protocol/Custodial Support Path (External Exchange): submit verified XRPL TX hash and sender ownership proof to the receiving exchange support team. Not spendable by this app wallet.';
    technicalAnalysis =
      'XRPL payment reached a known custodial exchange address without a Destination Tag. Asset remains under external exchange custody.';
  } else if (isTokenSentToSelfContract) {
    heuristicStuckScore = 95;
    if (effectiveHasRescue) {
      recoveryProb = 0;
      recoveryAssessmentLabel = 'admin_rescue_possible';
      recoveryStatus = 'under_study';
      isSpendable = false;
      confidenceLevel = 'medium';
      recoveryMethod = `Admin Rescue Candidate (External Contract): contract or proxy implementation exposes rescue selector(s) [${effectiveRescueFunctions.join(', ')}]. Execution requires the contract admin/owner key, not this app wallet.`;
      technicalAnalysis =
        'Token transfer targeted an external token contract itself; deployed bytecode/proxy exposes rescue/sweep selectors requiring external contract admin authority.';
    } else {
      recoveryProb = 0;
      recoveryAssessmentLabel = 'not_feasible';
      recoveryStatus = 'unrecoverable_currently';
      confidenceLevel = 'high';
      recoveryMethod =
        'No withdraw/rescue/sweep selector found in destination bytecode or proxy implementation.';
      technicalAnalysis =
        'Tokens were transferred directly to the token contract address; static PUSH4 bytecode inspection found no rescue selectors.';
    }
  } else if (isTokenSentDirectlyToContract) {
    if (effectiveHasRescue) {
      heuristicStuckScore = 88;
      recoveryProb = 0;
      recoveryAssessmentLabel = 'admin_rescue_possible';
      recoveryStatus = 'under_study';
      isSpendable = false;
      confidenceLevel = 'medium';
      recoveryMethod = `Admin Rescue Candidate (External Contract): destination contract exposes selector(s) [${effectiveRescueFunctions.join(', ')}] — requires external contract owner or depositor governance, not spendable directly from app wallet.`;
      technicalAnalysis = `Direct ERC-20 transfer(0xa9059cbb) of ${tx.amountFormatted} ${tx.tokenSymbol} targeted external contract (${tx.destinationCodeInfo?.bytecodeBytes} bytes) containing rescue/withdraw bytecode selectors.`;
    } else {
      heuristicStuckScore = 65;
      recoveryProb = 0;
      recoveryAssessmentLabel = 'unknown';
      recoveryStatus = 'under_study';
      confidenceLevel = 'medium';
      recoveryMethod =
        'Direct ERC-20 transfer went to an external contract without standard rescue PUSH4 selectors; verify whether destination is an AMM pool/custody contract.';
      technicalAnalysis = `Direct ERC-20 transfer(0xa9059cbb) sent ${tx.amountFormatted} ${tx.tokenSymbol} to contract (${tx.destinationCodeInfo?.bytecodeBytes} bytes); verify verified contract ABI on explorer.`;
    }
  } else if (isPlainTransferToRescuableContract) {
    heuristicStuckScore = 70;
    recoveryProb = 0;
    recoveryAssessmentLabel = 'admin_rescue_possible';
    recoveryStatus = 'under_study';
    confidenceLevel = 'medium';
    recoveryMethod = `Verify contract owner/admin governance for rescue selector(s): ${effectiveRescueFunctions.join(', ')}.`;
    technicalAnalysis = `Plain transfer (${tx.amountFormatted} ${tx.tokenSymbol}) landed on contract holding ${tx.destinationBalance} ${tx.tokenSymbol}; rescue selectors detected in bytecode.`;
  } else if (isPlainTransferToContractTrap) {
    heuristicStuckScore = 75;
    recoveryProb = 0;
    recoveryAssessmentLabel = 'not_feasible';
    recoveryStatus = 'unrecoverable_currently';
    confidenceLevel = 'medium';
    recoveryMethod =
      'Plain native transfer (calldata 0x) went to a contract without detectable rescue selectors; inspect verified source/proxy admin on explorer.';
    technicalAnalysis = `Plain transfer (${tx.amountFormatted} ${tx.tokenSymbol}) to contract (${tx.destinationCodeInfo?.bytecodeBytes} bytes) holding ${tx.destinationBalance} ${tx.tokenSymbol} with no withdraw/rescue PUSH4 selectors.`;
  } else if (smallRFlagged) {
    heuristicStuckScore = 58;
    recoveryProb = 0;
    recoveryAssessmentLabel = 'protocol_path';
    recoveryStatus = 'under_study';
    confidenceLevel = 'medium';
    recoveryMethod =
      'Inspect historical signer transactions for biased RNG / LCG / small-k lattice attack susceptibility.';
    technicalAnalysis =
      'ECDSA signature exhibits abnormally high leading-zero bits in r-coordinate, indicating non-uniform or custom nonce generation.';
  } else if (isNormalContractCall) {
    heuristicStuckScore = 5;
    recoveryProb = 0;
    recoveryAssessmentLabel = 'unknown';
    recoveryStatus = 'under_study';
    confidenceLevel = 'low';
    recoveryMethod =
      'Normal smart-contract call with non-empty calldata; no accidental-loss evidence detected.';
    technicalAnalysis = `Transaction executed contract method (${tx.calldata?.slice(0, 10)}) with status ${tx.txStatus}. Non-empty calldata indicates intentional protocol execution rather than accidental send.`;
  } else if (tx.txStatus === 'failed') {
    heuristicStuckScore = 10;
    recoveryProb = 0;
    recoveryAssessmentLabel = 'unknown';
    recoveryStatus = 'under_study';
    confidenceLevel = 'high';
    recoveryMethod =
      'Transaction reverted on-chain; principal funds remained with sender (only execution fee spent).';
    technicalAnalysis =
      'Receipt status indicates on-chain execution revert/failure. Funds did not get trapped in the destination contract.';
  } else if (isZeroOutgoingEoaWithBalance) {
    heuristicStuckScore = 25;
    recoveryProb = 0;
    recoveryAssessmentLabel = 'unknown';
    recoveryStatus = 'under_study';
    confidenceLevel = 'low';
    recoveryMethod =
      'Destination EOA has nonce 0. Dormancy or zero outgoing transactions does not establish lost private keys.';
    technicalAnalysis =
      'Destination EOA retains positive balance with nonce 0; scientifically insufficient to classify as lost.';
  } else {
    heuristicStuckScore = 5;
    recoveryProb = 0;
    recoveryAssessmentLabel = 'unknown';
    recoveryStatus = 'under_study';
    confidenceLevel = 'low';
    recoveryMethod =
      'Standard confirmed transfer; no stuck-asset or cryptographic vulnerability indicators present.';
    technicalAnalysis =
      'Confirmed transaction exhibits standard transfer structure with no burn, self-send, or ECDSA vulnerability indicators.';
  }

  const isInterestingFinding =
    isBurn ||
    ecdsaProven ||
    smallRFlagged ||
    isTokenSentToSelfContract ||
    isTokenSentDirectlyToContract ||
    isMissingXrplTag ||
    isPlainTransferToContractTrap ||
    isPlainTransferToRescuableContract;

  return {
    shouldRecordCase: Boolean(options.forceRecord || isInterestingFinding),
    detectionCategories: uniqueCategories,
    evidence,
    isSpendable,
    recoveryStatus,
    technicalAnalysis,
    recoveryMethod,
    confidenceLevel,
    stuckProbability: heuristicStuckScore,
    recoveryProbability: recoveryProb,
    heuristicStuckScore,
    recoveryAssessmentLabel,
    assessmentReasons,
    evidenceSources,
  };
}
