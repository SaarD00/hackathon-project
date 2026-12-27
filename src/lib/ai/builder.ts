import {
  executeWithBackoffAndFallback,
  extractInteractionText,
  extractTokenUsage,
  getGeminiClient,
} from "./client";
import { getAIConfig, isOpenAILunaMode, OPENAI_MODELS, STAGE_CONFIG } from "./config";
import { runOpenAIResponses } from "./providers/openai";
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
  referenceImages?: ImagePayload[] | null;
  styleGuide?: StyleGuideContext | null;
  spec?: ExtractedLayoutSpec | null;
  existingDesignContext?: string | null;
  forceModel?: string | null;
  validationErrors?: string[] | null;
  isEscalation?: boolean;
  maxOutputTokens?: number | null;
  onDelta?: (chunk: string) => void;
  onThought?: (text: string) => void;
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
    referenceImageCount: params.referenceImages?.length ?? 0,
    existingDesignContext: params.existingDesignContext,
  });
  const inputPayload = buildMultimodalInput(
    userText,
    params.image,
    params.referenceImages
  );

  // Active OpenAI mode: route all generative builds to gpt-6-luna with live streaming
  if (isOpenAILunaMode()) {
    const res = await runOpenAIResponses({
      model: OPENAI_MODELS.LUNA,
      systemPrompt: STATIC_UI_SYSTEM_PROMPT,
      userText,
      image: params.image,
      referenceImages: params.referenceImages,
      maxOutputTokens: 32_768,
      onDelta: params.onDelta,
    });
    return {
      text: stripCodeFences(res.text),
      model: res.model,
      interactionId: res.responseId,
      fallbackUsed: false,
      usage: res.usage,
      latencyMs: Date.now() - startedAt,
    };
  }

  const exec = await executeWithBackoffAndFallback(preferredModel, async (model) => {
    const ai = getGeminiClient();
    if (params.onDelta) {
      const stream = await ai.interactions.create({
        model,
        store: cfg.interactionsStore,
        stream: true,
        system_instruction: STATIC_UI_SYSTEM_PROMPT,
        input: inputPayload,
        generation_config: {
          thinking_level: stage.thinkingLevel,
          max_output_tokens: cappedMaxOut,
        },
        api_version: cfg.apiVersion,
      });

      let fullText = "";
      let interactionId: string | null = null;
      let finalUsage: Parameters<typeof extractTokenUsage>[0] = null;

      for await (const event of stream) {
        if (event.event_type === "step.delta") {
          const delta = event.delta as {
            type?: string;
            text?: string;
            summary?: { text?: string } | string;
          };
          if (delta?.type === "text" && typeof delta.text === "string" && delta.text.length > 0) {
            fullText += delta.text;
            params.onDelta(delta.text);
          } else if (delta?.type === "thought_summary" && params.onThought) {
            const thoughtText =
              typeof delta.summary === "string"
                ? delta.summary
                : typeof delta.summary?.text === "string"
                  ? delta.summary.text
                  : typeof delta.text === "string"
                    ? delta.text
                    : "";
            if (thoughtText) params.onThought(thoughtText);
          }
          if (event.metadata?.total_usage) {
            finalUsage = event.metadata.total_usage;
          }
        } else if (event.event_type === "interaction.completed") {
          if (event.interaction?.id) interactionId = event.interaction.id;
          if (event.interaction?.usage) finalUsage = event.interaction.usage;
        } else if (event.event_type === "interaction.created") {
          if (event.interaction?.id) interactionId = event.interaction.id;
        }
      }

      return {
        rawText: fullText,
        interactionId,
        usage: finalUsage,
      };
    }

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
    return {
      rawText: extractInteractionText(interaction),
      interactionId: interaction.id ?? null,
      usage: interaction.usage,
    };
  });

  const text = stripCodeFences(exec.value.rawText);
  return {
    text,
    model: exec.modelUsed,
    interactionId: exec.value.interactionId,
    fallbackUsed: exec.fallbackUsed,
    usage: extractTokenUsage(exec.value.usage),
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
  referenceImages?: ImagePayload[] | null;
  annotationsSummary?: string | null;
  styleGuide?: StyleGuideContext | null;
  previousInteractionId?: string | null;
  patchErrors?: string[] | null;
  isEscalation?: boolean;
  maxOutputTokens?: number | null;
  onDelta?: (chunk: string) => void;
  onThought?: (text: string) => void;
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
    referenceImageCount: params.referenceImages?.length ?? 0,
  });
  const inputPayload = buildMultimodalInput(
    userText,
    params.image,
    params.referenceImages
  );

  // Active OpenAI mode: route all diff edits to gpt-6-luna with live streaming
  if (isOpenAILunaMode()) {
    const res = await runOpenAIResponses({
      model: OPENAI_MODELS.LUNA,
      systemPrompt: STATIC_DIFF_SYSTEM_PROMPT,
      userText,
      image: params.image,
      referenceImages: params.referenceImages,
      maxOutputTokens: 32_768,
      previousResponseId:
        params.editScope === "structural_edit" ? params.previousInteractionId : undefined,
      onDelta: params.onDelta,
    });
    return {
      text: res.text.trim(),
      model: res.model,
      interactionId: res.responseId,
      fallbackUsed: false,
      usage: res.usage,
      latencyMs: Date.now() - startedAt,
    };
  }

  // Only pass previous_interaction_id when store=true (Interactions API requirement)
  const prevId =
    cfg.interactionsStore &&
    params.editScope === "structural_edit" &&
    params.previousInteractionId
      ? params.previousInteractionId
      : undefined;

  const exec = await executeWithBackoffAndFallback(stage.model, async (model) => {
    const ai = getGeminiClient();
    if (params.onDelta) {
      const stream = await ai.interactions.create({
        model,
        store: cfg.interactionsStore,
        stream: true,
        system_instruction: STATIC_DIFF_SYSTEM_PROMPT,
        input: inputPayload,
        ...(prevId ? { previous_interaction_id: prevId } : {}),
        generation_config: {
          thinking_level: stage.thinkingLevel,
          max_output_tokens: cappedMaxOut,
        },
        api_version: cfg.apiVersion,
      });

      let fullText = "";
      let interactionId: string | null = null;
      let finalUsage: Parameters<typeof extractTokenUsage>[0] = null;

      for await (const event of stream) {
        if (event.event_type === "step.delta") {
          const delta = event.delta as {
            type?: string;
            text?: string;
            summary?: { text?: string } | string;
          };
          if (delta?.type === "text" && typeof delta.text === "string" && delta.text.length > 0) {
            fullText += delta.text;
            params.onDelta(delta.text);
          } else if (delta?.type === "thought_summary" && params.onThought) {
            const thoughtText =
              typeof delta.summary === "string"
                ? delta.summary
                : typeof delta.summary?.text === "string"
                  ? delta.summary.text
                  : typeof delta.text === "string"
                    ? delta.text
                    : "";
            if (thoughtText) params.onThought(thoughtText);
          }
          if (event.metadata?.total_usage) {
            finalUsage = event.metadata.total_usage;
          }
        } else if (event.event_type === "interaction.completed") {
          if (event.interaction?.id) interactionId = event.interaction.id;
          if (event.interaction?.usage) finalUsage = event.interaction.usage;
        } else if (event.event_type === "interaction.created") {
          if (event.interaction?.id) interactionId = event.interaction.id;
        }
      }

      return {
        rawText: fullText,
        interactionId,
        usage: finalUsage,
      };
    }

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
    return {
      rawText: extractInteractionText(interaction),
      interactionId: interaction.id ?? null,
      usage: interaction.usage,
    };
  });

  return {
    text: exec.value.rawText.trim(),
    model: exec.modelUsed,
    interactionId: exec.value.interactionId,
    fallbackUsed: exec.fallbackUsed,
    usage: extractTokenUsage(exec.value.usage),
    latencyMs: Date.now() - startedAt,
  };
}
