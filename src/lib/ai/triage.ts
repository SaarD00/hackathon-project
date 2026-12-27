import { getGeminiClient, extractInteractionText, extractTokenUsage } from "./client";
import {
  getAIConfig,
  GEMINI_MODELS,
  isOpenAILunaMode,
  OPENAI_MODELS,
  PREFLIGHT_LIMITS,
  STAGE_CONFIG,
} from "./config";
import { runOpenAIResponses } from "./providers/openai";
import { buildMultimodalInput, STATIC_SPEC_EXTRACT_PROMPT } from "./prompts";
import type {
  Complexity,
  EditScope,
  ExtractedLayoutSpec,
  ImagePayload,
  TokenUsage,
  TriageResult,
} from "./types";

const TRIVIAL_TWEAK_RE =
  /\b(color|colour|bg|background|text|copy|rename|label|title|button text|spacing|padding|margin|gap|font|size|radius|rounded|border|opacity|shadow|align|center|uppercase|lowercase|typo|wording)\b/i;

const STRUCTURAL_RE =
  /\b(add section|new section|redesign|layout|sidebar|grid|columns?|modal|drawer|table|chart|dashboard|reorder|move|split|tabs?|pricing|hero|footer|navbar|refactor|overhaul|responsive|mobile layout|multi-step|wizard)\b/i;

/**
 * Deterministic Stage 1 fast-path routing rules (0 API calls).
 * Returns null when the request is ambiguous and should consult `gemini-decision-2`.
 */
export function runDeterministicTriageRules(params: {
  prompt: string;
  hasImage: boolean;
  currentCode?: string | null;
}): TriageResult | null {
  const prompt = params.prompt.trim();
  const code = params.currentCode?.trim() ?? "";
  const hasExistingCode = code.length > 0;

  // Empty prompt + image only => clearly new wireframe-to-screen build
  if (!hasExistingCode && params.hasImage && prompt.length === 0) {
    return {
      source: "rules",
      complexity: "standard",
      editScope: "new_screen",
      needsSpecExtraction: true,
      needsSpecProbability: 0.75,
      confidence: 0.9,
      inputTokens: 0,
      latencyMs: 0,
      routeReason: "rule:empty_prompt_with_image_new_screen",
    };
  }

  // Existing code + visual annotation image => route directly to structural_edit on a strong vision model
  if (hasExistingCode && params.hasImage) {
    return {
      source: "rules",
      complexity: "standard",
      editScope: "structural_edit",
      needsSpecExtraction: false,
      needsSpecProbability: 0.0,
      confidence: 0.92,
      inputTokens: 0,
      latencyMs: 0,
      routeReason: "rule:annotated_edit_with_image",
    };
  }

  // Huge existing code file => structural edit on high-capacity builder
  if (hasExistingCode && code.length >= PREFLIGHT_LIMITS.largeCodeThresholdChars) {
    return {
      source: "rules",
      complexity: "complex",
      editScope: "structural_edit",
      needsSpecExtraction: false,
      needsSpecProbability: 0.0,
      confidence: 0.92,
      inputTokens: 0,
      latencyMs: 0,
      routeReason: "rule:large_existing_code_structural",
    };
  }

  // Short existing-code tweak matching obvious copy/color/spacing keywords
  if (
    hasExistingCode &&
    !params.hasImage &&
    prompt.length > 0 &&
    prompt.length <= 140 &&
    TRIVIAL_TWEAK_RE.test(prompt) &&
    !STRUCTURAL_RE.test(prompt)
  ) {
    return {
      source: "rules",
      complexity: "simple",
      editScope: "trivial_tweak",
      needsSpecExtraction: false,
      needsSpecProbability: 0.0,
      confidence: 0.9,
      inputTokens: 0,
      latencyMs: 0,
      routeReason: "rule:keyword_trivial_tweak",
    };
  }

  // Simple standalone component prompt with no image & no existing code
  if (
    !hasExistingCode &&
    !params.hasImage &&
    prompt.length > 0 &&
    prompt.length <= 80 &&
    /\b(login card|button|badge|alert|toast|toggle|empty state|spinner|avatar)\b/i.test(prompt)
  ) {
    return {
      source: "rules",
      complexity: "simple",
      editScope: "new_screen",
      needsSpecExtraction: false,
      needsSpecProbability: 0.0,
      confidence: 0.85,
      inputTokens: 0,
      latencyMs: 0,
      routeReason: "rule:short_simple_component_new_screen",
    };
  }

  return null;
}

/**
 * Stage 1 triage: plain TS rules first, then `gemini-decision-2` (0 output tokens)
 * via the Decisions API (`v1beta`) for ambiguous sketches or edits.
 */
export async function triageRequest(params: {
  prompt: string;
  image?: ImagePayload | null;
  currentCode?: string | null;
}): Promise<TriageResult> {
  const hasImage = Boolean(params.image);
  const hasExistingCode = Boolean(params.currentCode && params.currentCode.trim().length > 0);

  const ruleHit = runDeterministicTriageRules({
    prompt: params.prompt,
    hasImage,
    currentCode: params.currentCode,
  });
  if (ruleHit) return ruleHit;

  const startedAt = Date.now();
  const cfg = getAIConfig();

  // In OpenAI gpt-6-luna mode, skip Gemini Decisions API and route cleanly via heuristics
  if (isOpenAILunaMode()) {
    return {
      source: "rules",
      complexity: hasExistingCode ? "standard" : "standard",
      editScope: hasExistingCode ? "structural_edit" : "new_screen",
      needsSpecExtraction: false,
      needsSpecProbability: 0,
      inputTokens: 0,
      latencyMs: Date.now() - startedAt,
      routeReason: "openai_luna:rule_default_standard",
    };
  }

  try {
    const ai = getGeminiClient();
    const textSummary = [
      `Has existing code: ${hasExistingCode ? `yes (${params.currentCode?.length ?? 0} chars)` : "no"}`,
      `Has wireframe image: ${hasImage ? "yes" : "no"}`,
      `User prompt: ${params.prompt.trim() || "(none)"}`,
    ].join("\n");

    const decisionInput = params.image
      ? [
          { type: "text" as const, text: textSummary },
          {
            type: "image" as const,
            data: params.image.base64,
            mime_type: params.image.mimeType,
          },
        ]
      : textSummary;

    const result = await ai.decisions.create({
      model: GEMINI_MODELS.DECISION,
      api_version: cfg.apiVersion,
      input: decisionInput,
      questions: {
        complexity: {
          type: "choice",
          instructions: "How complex is this UI design-to-code task?",
          criteria: {
            simple: "Single small card, form, button group, or tiny copy/color/spacing change.",
            standard: "Full single web/mobile screen or standard multi-section layout.",
            complex: "Dense dashboard, data tables, multi-panel workspace, or major structural refactor.",
          },
        },
        editScope: {
          type: "choice",
          instructions: "What kind of operation is the user requesting?",
          criteria: {
            trivial_tweak: "Small text, color, spacing, border-radius, or typography edit on existing code.",
            structural_edit: "Layout, section addition/removal, navigation, or component refactor on existing code.",
            new_screen: "Building a brand-new UI screen from a prompt or wireframe image.",
          },
        },
        needsSpecExtraction: {
          type: "noul",
          instructions:
            "Does this request contain a busy sketch/wireframe image that would benefit from extracting a compact JSON layout spec before generating code?",
          criteria: {
            true_description: "Multi-region wireframe/sketch with labels, columns, cards, or visual hierarchy to extract first.",
            false_description: "Text-only request, trivial edit, or very simple single-element sketch.",
          },
        },
      },
    });

    const complexityAns = result.answers?.complexity;
    const scopeAns = result.answers?.editScope;
    const specAns = result.answers?.needsSpecExtraction;

    const rawComplexity = complexityAns?.type === "choice" ? complexityAns.choice : "standard";
    const complexity: Complexity =
      rawComplexity === "simple" || rawComplexity === "standard" || rawComplexity === "complex"
        ? rawComplexity
        : "standard";

    const rawScope =
      scopeAns?.type === "choice"
        ? scopeAns.choice
        : hasExistingCode
          ? "structural_edit"
          : "new_screen";
    let editScope: EditScope =
      rawScope === "trivial_tweak" ||
      rawScope === "structural_edit" ||
      rawScope === "new_screen"
        ? rawScope
        : hasExistingCode
          ? "structural_edit"
          : "new_screen";

    // Guardrail: cannot perform diff edit if no existing code was supplied
    if (!hasExistingCode && editScope !== "new_screen") {
      editScope = "new_screen";
    }

    const needsSpecProbability = specAns?.type === "noul" ? specAns.noul : 0;
    const needsSpecExtraction =
      hasImage &&
      editScope === "new_screen" &&
      needsSpecProbability >= PREFLIGHT_LIMITS.specExtractionThreshold;

    const usage = extractTokenUsage(result.usage);
    const confidence =
      scopeAns?.type === "choice" ? scopeAns.confidence : complexityAns?.confidence;

    return {
      source: "decision_api",
      complexity,
      editScope,
      needsSpecExtraction,
      needsSpecProbability,
      confidence,
      probabilities: {
        complexity: complexityAns?.type === "choice" ? complexityAns.probabilities : undefined,
        editScope: scopeAns?.type === "choice" ? scopeAns.probabilities : undefined,
      },
      inputTokens: usage.inputTokens,
      latencyMs: Date.now() - startedAt,
      routeReason: `decision_api:scope=${editScope},complexity=${complexity},specP=${needsSpecProbability.toFixed(2)}`,
    };
  } catch (err) {
    console.warn("Decisions API triage unavailable, falling back to heuristic:", err);
    return {
      source: "fallback",
      complexity: hasExistingCode ? "standard" : "standard",
      editScope: hasExistingCode ? "structural_edit" : "new_screen",
      needsSpecExtraction: false,
      needsSpecProbability: 0,
      inputTokens: 0,
      latencyMs: Date.now() - startedAt,
      routeReason: "fallback:decision_api_error_default_standard",
    };
  }
}

export interface SpecExtractionOutput {
  spec: ExtractedLayoutSpec | null;
  usage: TokenUsage;
  model: string;
  latencyMs: number;
}

/**
 * Optional Stage 1b: compact JSON layout spec extraction using `gemini-3.5-flash-lite`
 * (`thinking_level: "minimal"`). Fails softly so UI generation can continue.
 */
export async function extractLayoutSpec(params: {
  prompt: string;
  image: ImagePayload;
}): Promise<SpecExtractionOutput> {
  const startedAt = Date.now();
  const cfg = getAIConfig();
  const stage = STAGE_CONFIG.specExtraction;

  try {
    let rawText = "";
    let usage: TokenUsage = { inputTokens: 0, outputTokens: 0, thinkingTokens: 0, cachedTokens: 0 };
    let usedModel: string = stage.model;

    if (isOpenAILunaMode()) {
      const res = await runOpenAIResponses({
        model: OPENAI_MODELS.LUNA,
        systemPrompt: STATIC_SPEC_EXTRACT_PROMPT,
        userText: `User Context: ${params.prompt.trim() || "(none)"}`,
        image: params.image,
        maxOutputTokens: stage.maxOutputTokens,
        jsonMode: true,
      });
      rawText = res.text.trim();
      usage = res.usage;
      usedModel = res.model;
    } else {
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: stage.model,
        store: false,
        input: buildMultimodalInput(
          `${STATIC_SPEC_EXTRACT_PROMPT}\n\nUser Context: ${params.prompt.trim() || "(none)"}`,
          params.image
        ),
        generation_config: {
          thinking_level: stage.thinkingLevel,
          max_output_tokens: stage.maxOutputTokens,
        },
        api_version: cfg.apiVersion,
      });

      rawText = extractInteractionText(interaction).trim();
      usage = extractTokenUsage(interaction.usage);
    }

    const cleaned = rawText
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    let parsed: ExtractedLayoutSpec | null = null;
    try {
      const candidate = JSON.parse(cleaned) as Partial<ExtractedLayoutSpec>;
      parsed = {
        sections: Array.isArray(candidate.sections)
          ? candidate.sections.map(String).slice(0, 16)
          : [],
        layoutNotes: typeof candidate.layoutNotes === "string" ? candidate.layoutNotes.slice(0, 400) : "",
        palette: Array.isArray(candidate.palette)
          ? candidate.palette.map(String).slice(0, 12)
          : [],
        extractedCopy: Array.isArray(candidate.extractedCopy)
          ? candidate.extractedCopy.map(String).slice(0, 20)
          : [],
      };
    } catch {
      parsed = null;
    }

    return {
      spec: parsed,
      usage,
      model: usedModel,
      latencyMs: Date.now() - startedAt,
    };
  } catch (err) {
    console.warn("Optional spec extraction failed softly:", err);
    return {
      spec: null,
      usage: { inputTokens: 0, outputTokens: 0, thinkingTokens: 0, cachedTokens: 0 },
      model: stage.model,
      latencyMs: Date.now() - startedAt,
    };
  }
}
