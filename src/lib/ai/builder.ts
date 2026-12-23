import {
  executeWithBackoffAndFallback,
  extractInteractionText,
  extractTokenUsage,
  getGeminiClient,
} from "./client";
import { getAIConfig, STAGE_CONFIG } from "./config";
import {
  buildEditPatchPromptText,
  buildMultimodalInput,
  buildNewScreenPromptText,
  STATIC_DIFF_SYSTEM_PROMPT,
  STATIC_UI_SYSTEM_PROMPT,
} from "./prompts";
import { stripCodeFences } from "./validate";
import type {
  Complexity,
  ExtractedLayoutSpec,
  ImagePayload,
  StyleGuideContext,
  ThinkingLevel,
  TokenUsage,
} from "./types";

export interface BuildCallResult {
  text: string;
  model: string;
  interactionId: string | null;
  fallbackUsed: boolean;
  usage: TokenUsage;
  latencyMs: number;
}

function selectNewScreenStage(complexity: Complexity): {
  model: string;
  thinkingLevel: ThinkingLevel;
  maxOutputTokens: number;
} {
  if (complexity === "simple") {
    return STAGE_CONFIG.simpleBuild;
  }
  return STAGE_CONFIG.standardBuild;
}

/**
 * Stage 2 — Single-Shot UI Build (one model renders the whole screen).
 * Uses a static-first `developer_instructions` prefix so implicit context caching
 * hits on Gemini 4+ models, and places text BEFORE the image block in `input`.
 */
export async function runSingleShotBuild(params: {
  complexity: Complexity;
  userPrompt: string;
  image?: ImagePayload | null;
  styleGuide?: StyleGuideContext | null;
  spec?: ExtractedLayoutSpec | null;
  forceModel?: string | null;
  validationErrors?: string[] | null;
  isEscalation?: boolean;
  maxOutputTokens?: number | null;
}): Promise<BuildCallResult> {
  const startedAt = Date.now();
  const cfg = getAIConfig();

  const stage = params.isEscalation
    ? STAGE_CONFIG.escalationBuild
    : selectNewScreenStage(params.complexity);
  const cappedMaxOut =
    params.maxOutputTokens && params.maxOutputTokens > 0
      ? Math.min(stage.maxOutputTokens, params.maxOutputTokens)
      : stage.maxOutputTokens;

  const preferredModel = params.forceModel?.trim() || stage.model;
  const userText = buildNewScreenPromptText({
    userPrompt: params.userPrompt,
    styleGuide: params.styleGuide,
    spec: params.spec,
    validationErrors: params.validationErrors,
  });
  const inputPayload = buildMultimodalInput(userText, params.image);

  const exec = await executeWithBackoffAndFallback(preferredModel, async (model) => {
    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model,
      store: cfg.interactionsStore,
      // Static byte-identical prefix first for implicit context caching
      system_instruction: STATIC_UI_SYSTEM_PROMPT,
      input: inputPayload,
      generation_config: {
        thinking_level: stage.thinkingLevel,
        max_output_tokens: cappedMaxOut,
      },
      api_version: cfg.apiVersion,
    });
    return interaction;
  });

  const interaction = exec.value;
  const text = stripCodeFences(extractInteractionText(interaction));
  return {
    text,
    model: exec.modelUsed,
    interactionId: interaction.id ?? null,
    fallbackUsed: exec.fallbackUsed,
    usage: extractTokenUsage(interaction.usage),
    latencyMs: Date.now() - startedAt,
  };
}

/**
 * Stage 4 — Diff-Only Follow-Up Edit using compact SEARCH/REPLACE patch blocks.
 * - trivial_tweak -> gemini-3.5-flash-lite
 * - structural_edit -> gemini-helium (or escalated gemini-4-hydrogen)
 * Chains `previous_interaction_id` when server-side storage is enabled (`GEMINI_INTERACTIONS_STORE=true`).
 */
export async function runDiffOnlyEdit(params: {
  editScope: "trivial_tweak" | "structural_edit";
  userPrompt: string;
  currentCode: string;
  image?: ImagePayload | null;
  annotationsSummary?: string | null;
  styleGuide?: StyleGuideContext | null;
  previousInteractionId?: string | null;
  patchErrors?: string[] | null;
  isEscalation?: boolean;
  maxOutputTokens?: number | null;
}): Promise<BuildCallResult> {
  const startedAt = Date.now();
  const cfg = getAIConfig();

  const stage = params.isEscalation
    ? STAGE_CONFIG.escalationBuild
    : params.editScope === "trivial_tweak"
      ? STAGE_CONFIG.trivialEdit
      : STAGE_CONFIG.structuralEdit;
  const cappedMaxOut =
    params.maxOutputTokens && params.maxOutputTokens > 0
      ? Math.min(stage.maxOutputTokens, params.maxOutputTokens)
      : stage.maxOutputTokens;

  const userText = buildEditPatchPromptText({
    userPrompt: params.userPrompt,
    currentCode: params.currentCode,
    annotationsSummary: params.annotationsSummary,
    styleGuide: params.styleGuide,
    patchErrors: params.patchErrors,
  });
  const inputPayload = buildMultimodalInput(userText, params.image);

  // Only pass previous_interaction_id when store=true (Interactions API requirement)
  const prevId =
    cfg.interactionsStore &&
    params.editScope === "structural_edit" &&
    params.previousInteractionId
      ? params.previousInteractionId
      : undefined;

  const exec = await executeWithBackoffAndFallback(stage.model, async (model) => {
    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model,
      store: cfg.interactionsStore,
      system_instruction: STATIC_DIFF_SYSTEM_PROMPT,
      input: inputPayload,
      ...(prevId ? { previous_interaction_id: prevId } : {}),
      generation_config: {
        thinking_level: stage.thinkingLevel,
        max_output_tokens: cappedMaxOut,
      },
      api_version: cfg.apiVersion,
    });
    return interaction;
  });

  const interaction = exec.value;
  return {
    text: extractInteractionText(interaction).trim(),
    model: exec.modelUsed,
    interactionId: interaction.id ?? null,
    fallbackUsed: exec.fallbackUsed,
    usage: extractTokenUsage(interaction.usage),
    latencyMs: Date.now() - startedAt,
  };
}
