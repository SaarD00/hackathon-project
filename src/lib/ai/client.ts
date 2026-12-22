import { GoogleGenAI } from "@google/genai";
import { FALLBACK_CHAIN, getAIConfig } from "./config";
import type { TokenUsage } from "./types";

let cachedClient: GoogleGenAI | null = null;
let cachedKey: string | null = null;

/**
 * Resolves the server-side Gemini API key without ever exposing it to the client.
 * Prefers GEMINI_API_KEY, falling back to GOOGLE_GENERATIVE_AI_API_KEY for compatibility
 * with existing dev .env.local setups.
 */
export function getServerGeminiApiKey(): string | null {
  if (typeof window !== "undefined") {
    throw new Error("Gemini API client must only be instantiated server-side.");
  }
  const key =
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
    null;
  return key || null;
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = getServerGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      "Missing GEMINI_API_KEY (or GOOGLE_GENERATIVE_AI_API_KEY) in server environment."
    );
  }

  if (!cachedClient || cachedKey !== apiKey) {
    const cfg = getAIConfig();
    cachedClient = new GoogleGenAI({
      apiKey,
      apiVersion: cfg.apiVersion,
    });
    cachedKey = apiKey;
  }

  return cachedClient;
}

/**
 * Extracts normalized token usage from either Decisions API or Interactions API usage metadata.
 */
export function extractTokenUsage(
  usage?: {
    total_input_tokens?: number;
    total_output_tokens?: number;
    total_thought_tokens?: number;
    total_cached_tokens?: number;
  } | null
): TokenUsage {
  if (!usage) {
    return {
      inputTokens: 0,
      outputTokens: 0,
      thinkingTokens: 0,
      cachedTokens: 0,
    };
  }
  return {
    inputTokens: Math.max(0, usage.total_input_tokens ?? 0),
    outputTokens: Math.max(0, usage.total_output_tokens ?? 0),
    thinkingTokens: Math.max(0, usage.total_thought_tokens ?? 0),
    cachedTokens: Math.max(0, usage.total_cached_tokens ?? 0),
  };
}

/**
 * Reads `output_text` helper from an Interaction response, falling back to joining
 * trailing `model_output` step text blocks if needed.
 */
export function extractInteractionText(interaction: {
  output_text?: string | undefined;
  steps?: Array<{
    type?: string;
    content?: Array<{ type?: string; text?: string }>;
  }>;
}): string {
  if (typeof interaction.output_text === "string" && interaction.output_text.length > 0) {
    return interaction.output_text;
  }

  const steps = interaction.steps;
  if (!Array.isArray(steps) || steps.length === 0) return "";

  const collected: string[] = [];
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i];
    if (step?.type === "model_output" && Array.isArray(step.content)) {
      const texts = step.content
        .filter((c) => c?.type === "text" && typeof c.text === "string")
        .map((c) => c.text as string);
      if (texts.length > 0) {
        collected.unshift(texts.join(""));
      }
    } else if (collected.length > 0) {
      break;
    }
  }

  return collected.join("");
}

export function isRateLimitError(error: unknown): boolean {
  if (!error) return false;
  const errObj = error as { status?: number; code?: number | string; message?: string };
  if (errObj.status === 429 || errObj.code === 429 || errObj.code === "RESOURCE_EXHAUSTED") {
    return true;
  }
  const msg = String(errObj.message ?? error).toUpperCase();
  return msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED") || msg.includes("RATE LIMIT");
}

export function isTransientCapacityError(error: unknown): boolean {
  if (!error) return false;
  const errObj = error as { status?: number; code?: number | string; message?: string };
  if (
    errObj.status === 503 ||
    errObj.status === 502 ||
    errObj.status === 504 ||
    errObj.code === 503 ||
    errObj.code === "UNAVAILABLE" ||
    errObj.code === "OVERLOADED"
  ) {
    return true;
  }
  const msg = String(errObj.message ?? error).toUpperCase();
  return (
    msg.includes("503") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("HIGH DEMAND") ||
    msg.includes("OVERLOADED") ||
    msg.includes("TRY AGAIN LATER")
  );
}

export function isDailyQuotaExhausted(error: unknown): boolean {
  if (!error) return false;
  const msg = String((error as { message?: string })?.message ?? error).toUpperCase();
  return (
    msg.includes("QUOTA") &&
    (msg.includes("DAY") || msg.includes("DAILY") || msg.includes("RPD") || msg.includes("EXCEEDED"))
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function computeJitteredBackoff(attempt: number, baseMs: number, maxMs: number): number {
  const exp = Math.min(maxMs, baseMs * Math.pow(2, attempt));
  const jitter = Math.floor(Math.random() * Math.min(400, exp * 0.4));
  return exp + jitter;
}

export interface FallbackExecutionResult<T> {
  value: T;
  modelUsed: string;
  fallbackUsed: boolean;
  attempts: number;
}

export class QuotaExhaustedError extends Error {
  public readonly dailyExhausted: boolean;
  constructor(message: string, dailyExhausted: boolean) {
    super(message);
    this.name = "QuotaExhaustedError";
    this.dailyExhausted = dailyExhausted;
  }
}

/**
 * Executes a Gemini model call with bounded exponential backoff + jitter on HTTP 429
 * and automatic model fallback: gemini-helium -> gemini-4-hydrogen -> gemini-3.5-flash-lite.
 */
export async function executeWithBackoffAndFallback<T>(
  preferredModel: string,
  fn: (model: string) => Promise<T>,
  options?: { allowFallback?: boolean }
): Promise<FallbackExecutionResult<T>> {
  const cfg = getAIConfig();
  const allowFallback = options?.allowFallback ?? true;

  const candidateModels = allowFallback
    ? [
        preferredModel,
        ...FALLBACK_CHAIN.filter((m) => m !== preferredModel),
      ]
    : [preferredModel];

  let lastError: unknown = null;
  let totalAttempts = 0;
  let sawDailyQuota = false;

  for (let mIdx = 0; mIdx < candidateModels.length; mIdx++) {
    const model = candidateModels[mIdx];

    for (let attempt = 0; attempt < cfg.backoff.maxAttemptsPerModel; attempt++) {
      totalAttempts += 1;
      try {
        const value = await fn(model);
        return {
          value,
          modelUsed: model,
          fallbackUsed: mIdx > 0,
          attempts: totalAttempts,
        };
      } catch (err) {
        lastError = err;
        const rateLimited = isRateLimitError(err);
        const transientUnavailable = isTransientCapacityError(err);
        if (!rateLimited && !transientUnavailable) {
          throw err;
        }
        if (rateLimited && isDailyQuotaExhausted(err)) {
          sawDailyQuota = true;
          // Skip retries on this model when daily quota is exhausted; fall back to next model
          break;
        }
        // On 503 high-demand spikes, skip straight to fallback after 1 attempt to stay fast
        if (transientUnavailable) {
          break;
        }
        if (attempt < cfg.backoff.maxAttemptsPerModel - 1) {
          const delay = computeJitteredBackoff(
            attempt,
            cfg.backoff.baseDelayMs,
            cfg.backoff.maxDelayMs
          );
          await sleep(delay);
        }
      }
    }
  }

  const msg = sawDailyQuota
    ? "Gemini Free Tier daily quota (RPD) exhausted across available dev models. Please wait for reset or switch API key."
    : `All available dev models are temporarily rate-limited or busy (429/503): ${lastError instanceof Error ? lastError.message : "unknown error"}`;

  throw new QuotaExhaustedError(msg, sawDailyQuota);
}
