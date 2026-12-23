import {
  CREDIT_DISPLAY_MULTIPLIER,
  MAX_AI_COST_PER_CREDIT_USD,
  SETTLEMENT_STEP_SUB,
  SUB_CREDITS_PER_CREDIT,
} from "./credit-display";

export {
  CREDIT_DISPLAY_MULTIPLIER,
  MAX_AI_COST_PER_CREDIT_USD,
  SETTLEMENT_STEP_SUB,
  SUB_CREDITS_PER_CREDIT,
};

export type ModelProvider = "google" | "openai" | "anthropic";

export type GenerationAction =
  | "minor_diff_edit"
  | "structural_diff_edit"
  | "fast_draft"
  | "standard_frame"
  | "complex_frame"
  | "pro_boost"
  | "full_page";

export interface ModelRatesPerMillion {
  in: number;
  out: number;
  cacheRead: number;
  cacheWrite: number;
}

export interface ModelPricingEntry extends ModelRatesPerMillion {
  provider: ModelProvider;
  /** Optional input-token threshold above which `highContext` rates apply (e.g. Haiku >100K). */
  highContextThreshold?: number;
  highContext?: ModelRatesPerMillion;
}

/**
 * Model pricing table in USD per 1,000,000 tokens (`in / out / cacheRead / cacheWrite`).
 */
export const MODEL_PRICING: Record<string, ModelPricingEntry> = {
  "gemini-3.5-flash-lite": {
    provider: "google",
    in: 0.3,
    out: 2.5,
    cacheRead: 0.03,
    cacheWrite: 0.3,
  },
  "gemini-helium": {
    provider: "google",
    in: 1.5,
    out: 7.5,
    cacheRead: 0.075,
    cacheWrite: 1.875,
  },
  "gemini-4-hydrogen": {
    provider: "google",
    in: 1.5,
    out: 7.5,
    cacheRead: 0.075,
    cacheWrite: 1.875,
  },
  "gpt-6-luna": {
    provider: "openai",
    in: 0.1,
    out: 0.5,
    cacheRead: 0.01,
    cacheWrite: 0.1,
  },
  "gpt-6.1-terra": {
    provider: "openai",
    in: 1.0,
    out: 5.0,
    cacheRead: 0.05,
    cacheWrite: 1.25,
  },
  "gpt-6.2-sol": {
    provider: "openai",
    in: 2.0,
    out: 10.0,
    cacheRead: 0.1,
    cacheWrite: 2.5,
  },
  "claude-haiku-5-5": {
    provider: "anthropic",
    in: 0.1,
    out: 0.5,
    cacheRead: 0.01,
    cacheWrite: 0.125,
    highContextThreshold: 100_000,
    highContext: {
      in: 0.5,
      out: 2.5,
      cacheRead: 0.05,
      cacheWrite: 0.625,
    },
  },
  "claude-sonnet-5-6": {
    provider: "anthropic",
    in: 2.0,
    out: 10.0,
    cacheRead: 0.1,
    cacheWrite: 2.5,
  },
  "claude-opus-5-6": {
    provider: "anthropic",
    in: 4.0,
    out: 20.0,
    cacheRead: 0.2,
    cacheWrite: 5.0,
  },
};

export interface GenerationCapEntry {
  action: GenerationAction;
  label: string;
  description: string;
  reserveCapSub: number;
  minChargeSub: number;
  hardMaxOutCap: number;
  defaultModel: string;
}

/**
 * Per-action reserve ceilings, minimum charges, hard output token caps, and default models.
 * All credit figures are in integer sub-credits (25 sub-credits = 1 display credit).
 */
export const GENERATION_CAPS: Record<GenerationAction, GenerationCapEntry> = {
  minor_diff_edit: {
    action: "minor_diff_edit",
    label: "Minor Diff Edit",
    description: "Copy, color, or spacing tweaks via compact search-replace patch",
    reserveCapSub: 50,
    minChargeSub: 25,
    hardMaxOutCap: 1_200,
    defaultModel: "claude-haiku-5-5",
  },
  structural_diff_edit: {
    action: "structural_diff_edit",
    label: "Structural Edit",
    description: "Section layout changes, component refactors, and visual annotations",
    reserveCapSub: 100,
    minChargeSub: 50,
    hardMaxOutCap: 2_000,
    defaultModel: "gemini-helium",
  },
  fast_draft: {
    action: "fast_draft",
    label: "Fast Draft",
    description: "Quick single-screen wireframe draft or style-guide extraction",
    reserveCapSub: 100,
    minChargeSub: 50,
    hardMaxOutCap: 6_500,
    defaultModel: "gemini-3.5-flash-lite",
  },
  standard_frame: {
    action: "standard_frame",
    label: "Standard Frame",
    description: "Full single-screen responsive React & Tailwind UI build",
    reserveCapSub: 200,
    minChargeSub: 100,
    hardMaxOutCap: 6_500,
    defaultModel: "gemini-helium",
  },
  complex_frame: {
    action: "complex_frame",
    label: "Complex Frame",
    description: "Dense interactive dashboard, multi-state flow, or rich data UI",
    reserveCapSub: 300,
    minChargeSub: 150,
    hardMaxOutCap: 8_000,
    defaultModel: "claude-sonnet-5-6",
  },
  pro_boost: {
    action: "pro_boost",
    label: "Pro Boost",
    description: "Flagship frontier-model reasoning pass for intricate UI craft",
    reserveCapSub: 600,
    minChargeSub: 300,
    hardMaxOutCap: 6_000,
    defaultModel: "claude-opus-5-6",
  },
  full_page: {
    action: "full_page",
    label: "Full Page / Multi-Screen",
    description: "Long-form landing page or multi-page AI export & routing pass",
    reserveCapSub: 600,
    minChargeSub: 300,
    hardMaxOutCap: 13_500,
    defaultModel: "gemini-helium",
  },
};

export interface NormalizedTokenUsage {
  freshInputTokens: number;
  outputTokens: number;
  thinkingTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
  totalInputTokens: number;
}

export interface RawProviderUsage {
  inputTokens: number;
  outputTokens: number;
  thinkingTokens?: number;
  cacheReadTokens?: number;
  cacheWriteTokens?: number;
  /**
   * When `false`, `thinkingTokens` are added on top of `outputTokens` so billable
   * output reflects total generated tokens. Defaults to `true` (already included).
   */
  outputIncludesThinking?: boolean;
}

export class InputExceedsCapError extends Error {
  public readonly status = 422 as const;
  public readonly code = "INPUT_EXCEEDS_CAP" as const;
  public readonly inputCostUsd: number;
  public readonly budgetUsd: number;
  public readonly action: GenerationAction;

  constructor(action: GenerationAction, inputCostUsd: number, budgetUsd: number) {
    super(
      `Prompt/context cost ($${inputCostUsd.toFixed(5)}) exceeds the ${action} credit budget ($${budgetUsd.toFixed(5)}). Shorten the prompt or choose a higher action tier.`
    );
    this.name = "InputExceedsCapError";
    this.action = action;
    this.inputCostUsd = inputCostUsd;
    this.budgetUsd = budgetUsd;
  }
}

export function resolveModelPricing(
  model: string,
  totalInputTokens = 0
): ModelRatesPerMillion & { provider: ModelProvider } {
  const normalized = model.trim().toLowerCase();
  const entry =
    MODEL_PRICING[normalized] ??
    MODEL_PRICING["gemini-helium"];

  if (
    entry.highContext &&
    entry.highContextThreshold !== undefined &&
    totalInputTokens > entry.highContextThreshold
  ) {
    return {
      provider: entry.provider,
      ...entry.highContext,
    };
  }

  return {
    provider: entry.provider,
    in: entry.in,
    out: entry.out,
    cacheRead: entry.cacheRead,
    cacheWrite: entry.cacheWrite,
  };
}

export function inferProviderFromModel(model: string): ModelProvider {
  const m = model.trim().toLowerCase();
  if (MODEL_PRICING[m]) return MODEL_PRICING[m].provider;
  if (m.startsWith("claude")) return "anthropic";
  if (m.startsWith("gpt")) return "openai";
  return "google";
}

/**
 * Normalizes provider-specific token usage into a single canonical accounting shape:
 * - Anthropic: `inputTokens` is already fresh non-cached input (separate from cacheRead/cacheWrite).
 * - Google / OpenAI: `inputTokens` includes cached tokens, so cacheRead & cacheWrite are subtracted.
 * - Thinking tokens: added to `outputTokens` when `outputIncludesThinking === false`.
 */
export function normalizeProviderUsage(
  provider: ModelProvider,
  raw: RawProviderUsage
): NormalizedTokenUsage {
  const rawInput = Math.max(0, Math.floor(raw.inputTokens || 0));
  const rawOutput = Math.max(0, Math.floor(raw.outputTokens || 0));
  const thinkingTokens = Math.max(0, Math.floor(raw.thinkingTokens || 0));
  const cacheReadTokens = Math.max(0, Math.floor(raw.cacheReadTokens || 0));
  const cacheWriteTokens = Math.max(0, Math.floor(raw.cacheWriteTokens || 0));

  const freshInputTokens =
    provider === "anthropic"
      ? rawInput
      : Math.max(0, rawInput - cacheReadTokens - cacheWriteTokens);

  const totalOutputTokens =
    raw.outputIncludesThinking === false
      ? rawOutput + thinkingTokens
      : rawOutput;

  return {
    freshInputTokens,
    outputTokens: totalOutputTokens,
    thinkingTokens,
    cacheReadTokens,
    cacheWriteTokens,
    totalInputTokens: freshInputTokens + cacheReadTokens + cacheWriteTokens,
  };
}

/**
 * Calculates raw AI provider cost in USD from normalized token usage.
 */
export function calculateRawAiCostUsd(
  model: string,
  usage: Pick<
    NormalizedTokenUsage,
    "freshInputTokens" | "outputTokens" | "cacheReadTokens" | "cacheWriteTokens"
  >
): number {
  const freshIn = Math.max(0, usage.freshInputTokens || 0);
  const out = Math.max(0, usage.outputTokens || 0);
  const cacheRead = Math.max(0, usage.cacheReadTokens || 0);
  const cacheWrite = Math.max(0, usage.cacheWriteTokens || 0);
  const totalInput = freshIn + cacheRead + cacheWrite;

  const rates = resolveModelPricing(model, totalInput);
  const cost =
    (freshIn * rates.in +
      out * rates.out +
      cacheRead * rates.cacheRead +
      cacheWrite * rates.cacheWrite) /
    1_000_000;

  return Number(cost.toFixed(8));
}

export interface ComputeMaxOutputTokensParams {
  action: GenerationAction;
  model?: string;
  estimatedInputTokens: number;
  estimatedCacheReadTokens?: number;
  estimatedCacheWriteTokens?: number;
  /**
   * When true, assumes worst-case cold prompt-cache write pricing on uncached input
   * so output ceiling still guarantees raw COGS stays within `reserveCapSub`.
   */
  assumeColdCacheWrite?: boolean;
}

/**
 * Computes the strict `maxOutputTokens` guardrail for an LLM call so total raw AI COGS
 * cannot exceed `GENERATION_CAPS[action].reserveCapSub` ($0.017 per 100 sub-credits).
 * Throws `InputExceedsCapError` (`code: "INPUT_EXCEEDS_CAP"`) if input cost >= budget.
 */
export function computeMaxOutputTokens(
  params: ComputeMaxOutputTokensParams
): number {
  const cap = GENERATION_CAPS[params.action];
  const model = params.model?.trim() || cap.defaultModel;
  const budgetUsd =
    (cap.reserveCapSub / SUB_CREDITS_PER_CREDIT) * MAX_AI_COST_PER_CREDIT_USD;

  const estIn = Math.max(0, Math.floor(params.estimatedInputTokens || 0));
  const estCacheRead = Math.max(0, Math.floor(params.estimatedCacheReadTokens || 0));
  const explicitCacheWrite =
    params.estimatedCacheWriteTokens !== undefined
      ? Math.max(0, Math.floor(params.estimatedCacheWriteTokens))
      : undefined;

  const freshInputTokens =
    params.assumeColdCacheWrite && explicitCacheWrite === undefined ? 0 : estIn;
  const cacheWriteTokens =
    explicitCacheWrite !== undefined
      ? explicitCacheWrite
      : params.assumeColdCacheWrite
        ? estIn
        : 0;

  const totalInputTokens = freshInputTokens + estCacheRead + cacheWriteTokens;
  const rates = resolveModelPricing(model, totalInputTokens);

  const inputCostUsd =
    (freshInputTokens * rates.in +
      estCacheRead * rates.cacheRead +
      cacheWriteTokens * rates.cacheWrite) /
    1_000_000;

  if (inputCostUsd >= budgetUsd) {
    throw new InputExceedsCapError(params.action, inputCostUsd, budgetUsd);
  }

  const remainingUsd = budgetUsd - inputCostUsd;
  const budgetMaxOutput = Math.floor((remainingUsd / rates.out) * 1_000_000);
  if (budgetMaxOutput <= 0) {
    throw new InputExceedsCapError(params.action, inputCostUsd, budgetUsd);
  }

  return Math.min(cap.hardMaxOutCap, budgetMaxOutput);
}

export interface SettlementResult {
  action: GenerationAction;
  reserveCapSub: number;
  minChargeSub: number;
  billedSub: number;
  refundSub: number;
  rawAiCostUsd: number;
  budgetUsd: number;
  capOverflow: boolean;
  overflowUsd: number;
}

/**
 * Settles actual raw AI cost into integer sub-credits:
 * - Converts USD -> sub-credits ($0.017 = 100 sub-credits).
 * - Rounds up in 25 sub-credit steps (`SETTLEMENT_STEP_SUB`) with `-1e-6` float guard.
 * - Clamps between `[minChargeSub, reserveCapSub]`.
 * - Flags `capOverflow` and `overflowUsd` if actual raw cost exceeded the action budget.
 */
export function settleGenerationCredits(params: {
  action: GenerationAction;
  rawAiCostUsd: number;
}): SettlementResult {
  const cap = GENERATION_CAPS[params.action];
  const rawCost = Math.max(0, params.rawAiCostUsd || 0);
  const budgetUsd =
    (cap.reserveCapSub / SUB_CREDITS_PER_CREDIT) * MAX_AI_COST_PER_CREDIT_USD;

  const exactSubCredits =
    (rawCost / MAX_AI_COST_PER_CREDIT_USD) * SUB_CREDITS_PER_CREDIT;
  const steps = Math.max(
    0,
    Math.ceil(exactSubCredits / SETTLEMENT_STEP_SUB - 1e-6)
  );
  const uncappedSub = steps * SETTLEMENT_STEP_SUB;

  const billedSub = Math.min(
    cap.reserveCapSub,
    Math.max(cap.minChargeSub, uncappedSub)
  );
  const refundSub = Math.max(0, cap.reserveCapSub - billedSub);

  const capOverflow = rawCost > budgetUsd + 1e-9;
  const overflowUsd = capOverflow
    ? Number(Math.max(0, rawCost - budgetUsd).toFixed(8))
    : 0;

  return {
    action: params.action,
    reserveCapSub: cap.reserveCapSub,
    minChargeSub: cap.minChargeSub,
    billedSub,
    refundSub,
    rawAiCostUsd: Number(rawCost.toFixed(8)),
    budgetUsd: Number(budgetUsd.toFixed(8)),
    capOverflow,
    overflowUsd,
  };
}
