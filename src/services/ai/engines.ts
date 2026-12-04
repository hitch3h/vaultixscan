import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { db } from '../../db/index.ts';
import { aiUsageLogs } from '../../db/schema.ts';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured in server secrets. Configure GEMINI_API_KEY in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface MultiEngineAiInput {
  userId?: number;
  networkSlug: string;
  txHash?: string;
  sourceAddress?: string;
  destinationAddress?: string;
  amountFormatted?: string;
  tokenSymbol?: string;
  tokenContract?: string | null;
  onChainEvidence?: Record<string, unknown>;
  userHypothesis?: string;
  language?: 'ar' | 'en' | 'fr';
}

export interface MultiEngineAiReport {
  investigatorModule: {
    patternClassification: string;
    anomalyIndicators: string[];
    forensicNarrative: string;
  };
  cryptographicModule: {
    signatureScheme: string;
    entropyAndKeyAnalysis: string;
    mathematicalFeasibility: string;
    protocolRecoveryPaths: string[];
  };
  vulnerabilityModule: {
    relevantHistoricalCVEs: string[];
    smartContractAttackOrRescueSurface: string;
    sandboxVerificationRecommendation: string;
  };
  probabilityModule: {
    stuckProbabilityAssessment: number;
    recoveryProbabilityAssessment: number;
    issueCategory: string;
    availableEvidenceSummary: string;
    possibleRecoveryMethod: string;
    confidenceLevel: 'high' | 'medium' | 'low' | 'none';
    honestTechnicalLimitation: string;
  };
  generatedAt: string;
  modelUsed: string;
}

const LANG_MAP: Record<string, string> = {
  ar: 'Arabic (العربية) with precise cryptographic and blockchain engineering terminology',
  en: 'English with precise cryptographic and blockchain engineering terminology',
  fr: 'French (Français) with precise cryptographic and blockchain engineering terminology',
};

function isTransientAiError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('429') ||
    msg.includes('503') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('UNAVAILABLE') ||
    msg.toLowerCase().includes('timeout')
  );
}

async function callGeminiWithRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts && isTransientAiError(err)) {
        const delayMs = 600 * 2 ** (attempt - 1);
        await new Promise((r) => setTimeout(r, delayMs));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

async function logAiUsage(params: {
  userId?: number;
  moduleName: string;
  modelUsed: string;
  promptTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
  status: 'success' | 'error' | 'rate_limited';
  latencyMs: number;
  errorMessage?: string;
}) {
  try {
    await db.insert(aiUsageLogs).values({
      userId: params.userId ?? null,
      moduleName: params.moduleName,
      modelUsed: params.modelUsed,
      promptTokens: params.promptTokens ?? 0,
      outputTokens: params.outputTokens ?? 0,
      totalTokens: params.totalTokens ?? 0,
      status: params.status,
      latencyMs: params.latencyMs,
      errorMessage: params.errorMessage ?? null,
    });
  } catch {
    // Non-fatal observability write
  }
}

function sanitizeContext(input: Record<string, unknown>): Record<string, unknown> {
  const forbiddenKeys = new Set([
    'mnemonic',
    'privateKey',
    'pin',
    'encryptedMnemonic',
    'WALLET_VAULT_SECRET',
  ]);
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    if (forbiddenKeys.has(k)) continue;
    clean[k] = v;
  }
  return clean;
}

export async function runMultiModuleAiInvestigation(
  input: MultiEngineAiInput
): Promise<MultiEngineAiReport> {
  const ai = getGeminiClient();
  const targetLang = LANG_MAP[input.language || 'ar'] || LANG_MAP.ar;
  const startedAt = Date.now();
  const modelUsed = 'gemini-4-hydrogen';

  const systemInstruction = `You are the multi-engine scientific, cryptographic, and blockchain forensic research system for "Lost Crypto Recovery AI".
STRICT SCIENTIFIC & ETHICAL CONSTRAINTS:
1. NEVER claim that a private key can be extracted from a public address without a mathematically proven cryptographic flaw (e.g., ECDSA k-nonce reuse, documented weak PRNG CVE like Randstorm/Android SecureRandom, or user-supplied legitimate backup material).
2. If a private key is lost and no protocol/contract rescue function or documented cryptographic flaw applies, you MUST set recoveryProbabilityAssessment to 0 and explicitly state in honestTechnicalLimitation why recovery is mathematically infeasible under secp256k1/Ed25519 hardness.
3. NEVER invent fake transaction hashes, fake block numbers, or fake balances. Reason strictly from the provided on-chain evidence.
4. Advisory output ONLY: AI analysis never certifies confirmed on-chain recovery or executes transfers.
5. Distinguish clearly between: (a) protocol/custodial recovery (e.g., missing XRP Destination Tag), (b) smart contract admin rescue functions, (c) cryptographic signature/PRNG flaws, and (d) permanently unspendable burn/lost keys.
6. Write all narrative text fields in ${targetLang}.`;

  const sanitizedInput = sanitizeContext({
    networkSlug: input.networkSlug,
    txHash: input.txHash,
    sourceAddress: input.sourceAddress,
    destinationAddress: input.destinationAddress,
    amountFormatted: input.amountFormatted,
    tokenSymbol: input.tokenSymbol,
    tokenContract: input.tokenContract,
    onChainEvidence: input.onChainEvidence,
    userHypothesis: input.userHypothesis?.slice(0, 1500),
  });

  const prompt = `Analyze the following real blockchain case / research target across all four independent scientific modules (A: AI Blockchain Investigator, B: Cryptographic Research Engine, C: Vulnerability Research Engine, D: Recovery Probability Engine):

Target Data:
${JSON.stringify(sanitizedInput, null, 2)}

Provide structured, mathematically rigorous output matching the JSON schema.`;

  try {
    const response = await callGeminiWithRetry(() =>
      ai.models.generateContent({
        model: modelUsed,
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.HIGH,
          },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              investigatorModule: {
                type: Type.OBJECT,
                properties: {
                  patternClassification: { type: Type.STRING },
                  anomalyIndicators: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  forensicNarrative: { type: Type.STRING },
                },
                required: [
                  'patternClassification',
                  'anomalyIndicators',
                  'forensicNarrative',
                ],
              },
              cryptographicModule: {
                type: Type.OBJECT,
                properties: {
                  signatureScheme: { type: Type.STRING },
                  entropyAndKeyAnalysis: { type: Type.STRING },
                  mathematicalFeasibility: { type: Type.STRING },
                  protocolRecoveryPaths: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: [
                  'signatureScheme',
                  'entropyAndKeyAnalysis',
                  'mathematicalFeasibility',
                  'protocolRecoveryPaths',
                ],
              },
              vulnerabilityModule: {
                type: Type.OBJECT,
                properties: {
                  relevantHistoricalCVEs: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  smartContractAttackOrRescueSurface: { type: Type.STRING },
                  sandboxVerificationRecommendation: { type: Type.STRING },
                },
                required: [
                  'relevantHistoricalCVEs',
                  'smartContractAttackOrRescueSurface',
                  'sandboxVerificationRecommendation',
                ],
              },
              probabilityModule: {
                type: Type.OBJECT,
                properties: {
                  stuckProbabilityAssessment: { type: Type.INTEGER },
                  recoveryProbabilityAssessment: { type: Type.INTEGER },
                  issueCategory: { type: Type.STRING },
                  availableEvidenceSummary: { type: Type.STRING },
                  possibleRecoveryMethod: { type: Type.STRING },
                  confidenceLevel: { type: Type.STRING },
                  honestTechnicalLimitation: { type: Type.STRING },
                },
                required: [
                  'stuckProbabilityAssessment',
                  'recoveryProbabilityAssessment',
                  'issueCategory',
                  'availableEvidenceSummary',
                  'possibleRecoveryMethod',
                  'confidenceLevel',
                  'honestTechnicalLimitation',
                ],
              },
            },
            required: [
              'investigatorModule',
              'cryptographicModule',
              'vulnerabilityModule',
              'probabilityModule',
            ],
          },
        },
      })
    );

    const text = response.text;
    if (!text) {
      throw new Error('Gemini API returned an empty response.');
    }

    const usage = response.usageMetadata;
    await logAiUsage({
      userId: input.userId,
      moduleName: 'multi_module_investigation',
      modelUsed,
      promptTokens: usage?.promptTokenCount,
      outputTokens: usage?.candidatesTokenCount,
      totalTokens: usage?.totalTokenCount,
      status: 'success',
      latencyMs: Date.now() - startedAt,
    });

    const parsed = JSON.parse(text) as Omit<
      MultiEngineAiReport,
      'generatedAt' | 'modelUsed'
    >;

    const rawConf = parsed.probabilityModule.confidenceLevel?.toLowerCase();
    const normalizedConf: 'high' | 'medium' | 'low' | 'none' =
      rawConf === 'high' || rawConf === 'medium' || rawConf === 'low' || rawConf === 'none'
        ? rawConf
        : 'medium';

    return {
      ...parsed,
      probabilityModule: {
        ...parsed.probabilityModule,
        confidenceLevel: normalizedConf,
        stuckProbabilityAssessment: Math.max(
          0,
          Math.min(100, Math.round(parsed.probabilityModule.stuckProbabilityAssessment))
        ),
        recoveryProbabilityAssessment: Math.max(
          0,
          Math.min(100, Math.round(parsed.probabilityModule.recoveryProbabilityAssessment))
        ),
      },
      generatedAt: new Date().toISOString(),
      modelUsed,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'AI error';
    await logAiUsage({
      userId: input.userId,
      moduleName: 'multi_module_investigation',
      modelUsed,
      status: msg.includes('429') ? 'rate_limited' : 'error',
      latencyMs: Date.now() - startedAt,
      errorMessage: msg.slice(0, 300),
    });
    throw err;
  }
}

export async function runStandaloneModuleQuery(
  moduleName: 'investigator' | 'cryptographic' | 'vulnerability' | 'probability',
  queryText: string,
  contextData: Record<string, unknown>,
  language: 'ar' | 'en' | 'fr' = 'ar',
  userId?: number
): Promise<{ module: string; analysis: string; modelUsed: string; generatedAt: string }> {
  const ai = getGeminiClient();
  const targetLang = LANG_MAP[language] || LANG_MAP.ar;
  const startedAt = Date.now();
  const modelUsed = 'gemini-4-hydrogen';

  const modulePrompts: Record<string, string> = {
    investigator:
      'Role: AI Blockchain Investigator. Analyze on-chain transaction flows, destination address patterns, token contract transfers, and multi-indicator stuck-asset signatures.',
    cryptographic:
      'Role: Cryptographic Research Engine. Analyze ECDSA/EdDSA signature schemes, secp256k1/Ed25519 curve mathematics, RFC6979 vs weak PRNG key generation, BIP-39/BIP-32 derivation paths, and protocol-level recovery mechanisms.',
    vulnerability:
      'Role: Vulnerability Research Engine. Analyze documented historical cryptographic CVEs (e.g., Randstorm, Blockchain.info 2014 nonce reuse, Android SecureRandom, Parity Multisig, ERC-20 self-transfer traps) strictly for legitimate research and isolated sandbox testing.',
    probability:
      'Role: Recovery Probability Engine. Provide a strictly realistic mathematical assessment of stuck probability, recovery probability (0% if no cryptographic/protocol vector exists), evidence, and technical limitations.',
  };

  try {
    const response = await callGeminiWithRetry(() =>
      ai.models.generateContent({
        model: modelUsed,
        contents: `Research Query:\n${queryText.slice(0, 2000)}\n\nProvided Technical Context:\n${JSON.stringify(
          sanitizeContext(contextData),
          null,
          2
        )}`,
        config: {
          systemInstruction: `${modulePrompts[moduleName]}
Respond in ${targetLang}. Never fabricate transaction hashes, balances, or fake recovery probabilities. Be mathematically honest and precise.`,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.HIGH,
          },
        },
      })
    );

    if (!response.text) {
      throw new Error('Gemini API returned an empty response.');
    }

    const usage = response.usageMetadata;
    await logAiUsage({
      userId,
      moduleName,
      modelUsed,
      promptTokens: usage?.promptTokenCount,
      outputTokens: usage?.candidatesTokenCount,
      totalTokens: usage?.totalTokenCount,
      status: 'success',
      latencyMs: Date.now() - startedAt,
    });

    return {
      module: moduleName,
      analysis: response.text,
      modelUsed,
      generatedAt: new Date().toISOString(),
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'AI query error';
    await logAiUsage({
      userId,
      moduleName,
      modelUsed,
      status: msg.includes('429') ? 'rate_limited' : 'error',
      latencyMs: Date.now() - startedAt,
      errorMessage: msg.slice(0, 300),
    });
    throw err;
  }
}
