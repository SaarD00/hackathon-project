import type { AIProviderMode, ThinkingLevel } from "./types";

export const GEMINI_MODELS = {
  DECISION: "gemini-decision-2",
  FLASH_LITE: "gemini-3.5-flash-lite",
  HELIUM: "gemini-helium",
  HYDROGEN: "gemini-4-hydrogen",
} as const;

export const FALLBACK_CHAIN: readonly string[] = [
  GEMINI_MODELS.HELIUM,
  GEMINI_MODELS.HYDROGEN,
  GEMINI_MODELS.FLASH_LITE,
];

export const STAGE_CONFIG = {
  specExtraction: {
    model: GEMINI_MODELS.FLASH_LITE,
    thinkingLevel: "minimal" as ThinkingLevel,
    maxOutputTokens: 1024,
    temperature: 0.1,
  },
  simpleBuild: {
    model: GEMINI_MODELS.FLASH_LITE,
    thinkingLevel: "low" as ThinkingLevel,
    maxOutputTokens: 8192,
    temperature: 0.35,
  },
  trivialEdit: {
    model: GEMINI_MODELS.FLASH_LITE,
    thinkingLevel: "low" as ThinkingLevel,
    maxOutputTokens: 4096,
    temperature: 0.2,
  },
  standardBuild: {
    model: GEMINI_MODELS.HELIUM,
    thinkingLevel: "low" as ThinkingLevel,
    maxOutputTokens: 12288,
    temperature: 0.4,
  },
  structuralEdit: {
    model: GEMINI_MODELS.HELIUM,
    thinkingLevel: "low" as ThinkingLevel,
    maxOutputTokens: 8192,
    temperature: 0.25,
  },
  escalationBuild: {
    model: GEMINI_MODELS.HYDROGEN,
    thinkingLevel: "low" as ThinkingLevel,
    maxOutputTokens: 16384,
    temperature: 0.25,
  },
} as const;

export const PREFLIGHT_LIMITS = {
  maxImageBytes: 4 * 1024 * 1024, // 4 MB decoded
  maxPromptChars: 4_000,
  maxCurrentCodeChars: 120_000,
  largeCodeThresholdChars: 40_000,
  specExtractionThreshold: 0.6,
  maxEscalationRetries: 1,
  allowedMimeTypes: ["image/png", "image/jpeg", "image/webp"] as const,
} as const;

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export function getAIConfig() {
  const modeEnv = process.env.AI_PROVIDER_MODE;
  const providerMode: AIProviderMode =
    modeEnv === "paid-hybrid" ? "paid-hybrid" : "gemini-dev";

  const enablePaidProviders =
    process.env.ENABLE_PAID_PROVIDERS === "true" && providerMode === "paid-hybrid";

  const interactionsStore = process.env.GEMINI_INTERACTIONS_STORE === "true";

  const telemetryEnabled =
    process.env.NODE_ENV !== "production" ||
    process.env.ENABLE_AI_TELEMETRY === "true";

  const rpmLimit = parsePositiveInt(process.env.AI_DEV_RPM_LIMIT, 8);
  const rpdLimit = parsePositiveInt(process.env.AI_DEV_RPD_LIMIT, 80);

  return {
    providerMode,
    enablePaidProviders,
    interactionsStore,
    telemetryEnabled,
    billingEnabled: false as const,
    rpmLimit,
    rpdLimit,
    backoff: {
      maxAttemptsPerModel: 2,
      baseDelayMs: 600,
      maxDelayMs: 3_500,
    },
    apiVersion: "v1beta" as const,
  };
}
