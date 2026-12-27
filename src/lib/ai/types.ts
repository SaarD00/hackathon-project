export type AIProviderMode = "gemini-dev" | "paid-hybrid" | "openai-luna";

export type Complexity = "simple" | "standard" | "complex";

export type EditScope = "trivial_tweak" | "structural_edit" | "new_screen";

export type ThinkingLevel = "minimal" | "low" | "medium" | "high" | "xhigh";

export type AllowedImageMime = "image/png" | "image/jpeg" | "image/webp";

export interface ImagePayload {
  base64: string;
  mimeType: AllowedImageMime;
  byteLength: number;
}

export interface StyleGuideContext {
  colors?: string;
  typography?: string;
  themeName?: string;
}

export type PipelineStreamEvent =
  | { type: "stage"; stage: "triage" | "spec" | "building" | "validating" | "escalating"; model?: string; label?: string }
  | { type: "delta"; text: string; reset?: boolean }
  | { type: "thought"; text: string };

export interface PipelineRequest {
  projectId?: string;
  prompt: string;
  image?: ImagePayload | null;
  referenceImages?: ImagePayload[] | null;
  annotationsSummary?: string | null;
  currentCode?: string | null;
  existingDesignContext?: string | null;
  previousInteractionId?: string | null;
  styleGuide?: StyleGuideContext | null;
  forceModel?: string | null;
  convexToken?: string | null;
  maxOutputTokens?: number | null;
  onStreamEvent?: (event: PipelineStreamEvent) => void;
}

export interface TriageResult {
  source: "rules" | "decision_api" | "fallback";
  complexity: Complexity;
  editScope: EditScope;
  needsSpecExtraction: boolean;
  needsSpecProbability: number;
  confidence?: number;
  probabilities?: {
    complexity?: Record<string, number>;
    editScope?: Record<string, number>;
  };
  inputTokens: number;
  latencyMs: number;
  routeReason: string;
}

export interface ExtractedLayoutSpec {
  sections: string[];
  layoutNotes: string;
  palette: string[];
  extractedCopy: string[];
}

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  thinkingTokens: number;
  cachedTokens: number;
}

export interface ValidationResult {
  passed: boolean;
  errors: string[];
}

export interface PatchBlock {
  search: string;
  replace: string;
}

export interface PatchResult {
  applied: boolean;
  patchedCode: string | null;
  blocks: PatchBlock[];
  failedHunks: string[];
}

export interface GenerateResponseUsage extends TokenUsage {
  simulatedCostUsd: number;
  simulatedCredits: number;
  billingEnabled: false;
}

export interface GenerateResponseTelemetry {
  stage: string;
  routeReason: string;
  triageSource: TriageResult["source"];
  complexity: Complexity;
  latencyMs: number;
  refunded: boolean;
  specExtracted: boolean;
  fallbackUsed: boolean;
  quotaExhausted?: boolean;
  rateLimited?: boolean;
  modelCalls: Array<{
    stage: string;
    model: string;
    inputTokens: number;
    outputTokens: number;
    thinkingTokens: number;
    cachedTokens: number;
    latencyMs: number;
  }>;
}

export interface GenerateResponse {
  ok: boolean;
  mode: EditScope;
  model: string;
  escalated: boolean;
  interactionId: string | null;
  code: string | null;
  patch: PatchBlock[] | null;
  validation: ValidationResult;
  usage: GenerateResponseUsage;
  credits?: {
    reserved: number;
    billed: number;
    refunded: number;
    balanceBefore?: number;
    balanceAfter?: number;
    enforced?: boolean;
  };
  telemetry?: GenerateResponseTelemetry;
  error?: {
    code: string;
    message: string;
    retryAfterMs?: number;
  };
}

export interface TelemetryLogEntry {
  projectId?: string;
  model: string;
  stage: string;
  mode: string;
  routeReason: string;
  inputTokens: number;
  outputTokens: number;
  thinkingTokens: number;
  cachedTokens: number;
  latencyMs: number;
  validationPassed: boolean;
  escalated: boolean;
  status: "ok" | "error" | "rate_limited";
  refunded: boolean;
  simulatedCostUsd: number;
  simulatedCredits: number;
  billingEnabled: false;
  interactionId?: string;
  errorCode?: string;
  createdAt: number;
}
