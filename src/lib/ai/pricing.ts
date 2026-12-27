import type { TokenUsage } from "./types";

export const BILLING_ENABLED = false as const;

/**
 * Paid-tier list rates (USD per 1M tokens) used strictly to estimate
 * production COGS during DEV/TESTING on the Google AI Studio Free Tier.
 * No real billing or credit blocking is active.
 */
export interface ModelPricing {
  inputPer1M: number;
  outputPer1M: number;
  cachedInputPer1M: number;
  provider: "google" | "anthropic" | "openai";
  paidOnly?: boolean;
}

export const MODEL_PRICING_USD_PER_1M: Record<string, ModelPricing> = {
  // Active Gemini dev-tier models
  "gemini-decision-2": {
    inputPer1M: 0.1,
    outputPer1M: 0.0,
    cachedInputPer1M: 0.0,
    provider: "google",
  },
  "gemini-3.5-flash-lite": {
    inputPer1M: 0.3,
    outputPer1M: 2.5,
    cachedInputPer1M: 0.03,
    provider: "google",
  },
  "gemini-helium": {
    inputPer1M: 1.5,
    outputPer1M: 7.5,
    cachedInputPer1M: 0.075, // 95% off implicit context cache reads
    provider: "google",
  },
  "gemini-4-hydrogen": {
    inputPer1M: 1.5,
    outputPer1M: 7.5,
    cachedInputPer1M: 0.075,
    provider: "google",
  },

  // Active OpenAI model (current dev mode)
  "gpt-6-luna": {
    inputPer1M: 0.1,
    outputPer1M: 0.5,
    cachedInputPer1M: 0.01,
    provider: "openai",
  },

  // Future stubbed paid-tier models (inactive unless ENABLE_PAID_PROVIDERS=true)
  "claude-sonnet-5-6": {
    inputPer1M: 3.0,
    outputPer1M: 15.0,
    cachedInputPer1M: 0.3,
    provider: "anthropic",
    paidOnly: true,
  },
  "claude-opus-5-6": {
    inputPer1M: 15.0,
    outputPer1M: 75.0,
    cachedInputPer1M: 1.5,
    provider: "anthropic",
    paidOnly: true,
  },
  "gpt-6.1-terra": {
    inputPer1M: 2.5,
    outputPer1M: 10.0,
    cachedInputPer1M: 0.25,
    provider: "openai",
    paidOnly: true,
  },
  "gpt-6.2-sol": {
    inputPer1M: 5.0,
    outputPer1M: 20.0,
    cachedInputPer1M: 0.5,
    provider: "openai",
    paidOnly: true,
  },
};

const FALLBACK_PRICING: ModelPricing = {
  inputPer1M: 1.5,
  outputPer1M: 7.5,
  cachedInputPer1M: 0.075,
  provider: "google",
};

/** 1 simulated Drawply credit = $0.01 estimated COGS (dev telemetry only). */
export const USD_PER_SIMULATED_CREDIT = 0.01;

export function getModelPricing(model: string): ModelPricing {
  return MODEL_PRICING_USD_PER_1M[model] ?? FALLBACK_PRICING;
}

/**
 * Estimates simulated USD cost for a single model call.
 * - Non-cached input tokens billed at inputPer1M
 * - Cached input tokens billed at cachedInputPer1M
 * - Output + thinking tokens billed at outputPer1M
 */
export function computeSimulatedCostUsd(
  model: string,
  usage: TokenUsage
): number {
  const rate = getModelPricing(model);
  const inputTokens = Math.max(0, usage.inputTokens || 0);
  const cachedTokens = Math.min(inputTokens, Math.max(0, usage.cachedTokens || 0));
  const uncachedInputTokens = inputTokens - cachedTokens;
  const outputTokens = Math.max(0, usage.outputTokens || 0);
  const thinkingTokens = Math.max(0, usage.thinkingTokens || 0);
  // OpenAI's output_tokens already includes reasoning_tokens; Gemini reports them separately.
  const billableOutputTokens =
    rate.provider === "openai" ? outputTokens : outputTokens + thinkingTokens;

  const inputCost = (uncachedInputTokens / 1_000_000) * rate.inputPer1M;
  const cachedCost = (cachedTokens / 1_000_000) * rate.cachedInputPer1M;
  const outputCost = (billableOutputTokens / 1_000_000) * rate.outputPer1M;

  return Number((inputCost + cachedCost + outputCost).toFixed(6));
}

export function computeSimulatedCredits(simulatedCostUsd: number): number {
  if (simulatedCostUsd <= 0) return 0;
  return Number((simulatedCostUsd / USD_PER_SIMULATED_CREDIT).toFixed(4));
}
