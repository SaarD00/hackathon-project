import { fetchMutation } from "convex/nextjs";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { runDiffOnlyEdit, runSingleShotBuild } from "./builder";
import { isRateLimitError, QuotaExhaustedError } from "./client";
import { getAIConfig, isOpenAILunaMode, OPENAI_MODELS, PREFLIGHT_LIMITS } from "./config";
import { applyPatchBlocks } from "./patch";
import { checkDevRateLimit, validateRequestTextLimits } from "./preflight";
import { computeSimulatedCostUsd, computeSimulatedCredits } from "./pricing";
import { syncProjectStyleGuideFromCode } from "./style-sync";
import { extractLayoutSpec, triageRequest } from "./triage";
import { validateGeneratedTsx } from "./validate";
import type {
  GenerateResponse,
  GenerateResponseTelemetry,
  PipelineRequest,
  TelemetryLogEntry,
  TokenUsage,
} from "./types";

function sumUsage(calls: Array<{ usage: TokenUsage }>): TokenUsage {
  return calls.reduce<TokenUsage>(
    (acc, c) => ({
      inputTokens: acc.inputTokens + c.usage.inputTokens,
      outputTokens: acc.outputTokens + c.usage.outputTokens,
      thinkingTokens: acc.thinkingTokens + c.usage.thinkingTokens,
      cachedTokens: acc.cachedTokens + c.usage.cachedTokens,
    }),
    { inputTokens: 0, outputTokens: 0, thinkingTokens: 0, cachedTokens: 0 }
  );
}

function isLikelyConvexId(id?: string): id is string {
  return Boolean(id && /^[a-z0-9]{20,}$/i.test(id.trim()));
}

async function persistTelemetry(
  entry: TelemetryLogEntry,
  convexToken?: string | null
): Promise<void> {
  if (!process.env.NEXT_PUBLIC_CONVEX_URL) return;
  try {
    await fetchMutation(
      api.aiTelemetry.logGeneration,
      {
        projectId: isLikelyConvexId(entry.projectId)
          ? (entry.projectId as Id<"projects">)
          : undefined,
        model: entry.model,
        stage: entry.stage,
        mode: entry.mode,
        routeReason: entry.routeReason,
        inputTokens: entry.inputTokens,
        outputTokens: entry.outputTokens,
        thinkingTokens: entry.thinkingTokens,
        cachedTokens: entry.cachedTokens,
        latencyMs: entry.latencyMs,
        validationPassed: entry.validationPassed,
        escalated: entry.escalated,
        status: entry.status,
        refunded: entry.refunded,
        simulatedCostUsd: entry.simulatedCostUsd,
        simulatedCredits: entry.simulatedCredits,
        billingEnabled: entry.billingEnabled,
        interactionId: entry.interactionId,
        errorCode: entry.errorCode,
        createdAt: entry.createdAt,
      },
      convexToken ? { token: convexToken } : undefined
    );
  } catch (err) {
    // Telemetry failures must never break user-facing generation responses
    console.warn("Could not persist AI telemetry to Convex:", err);
  }
}

/**
 * Orchestrates Drawply's 5-stage design-to-code AI engine:
 * Stage 0: Pre-flight validation & dev rate limit
 * Stage 1: Plain TS rules -> gemini-decision-2 triage -> optional flash-lite spec extract
 * Stage 2: Single-shot UI build (or Stage 4 diff-only follow-up edit)
 * Stage 3: Deterministic ts.transpileModule validation + single escalation to gemini-4-hydrogen
 * Stage 4: Rate-limit resilience & telemetry logging (billingEnabled: false)
 */
export async function runDesignToCodePipeline(
  req: PipelineRequest
): Promise<GenerateResponse> {
  const startedAt = Date.now();
  const cfg = getAIConfig();
  const modelCalls: GenerateResponseTelemetry["modelCalls"] = [];
  let totalCostUsd = 0;

  const trackCall = (stage: string, model: string, usage: TokenUsage, latencyMs: number) => {
    totalCostUsd += computeSimulatedCostUsd(model, usage);
    modelCalls.push({
      stage,
      model,
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
      thinkingTokens: usage.thinkingTokens,
      cachedTokens: usage.cachedTokens,
      latencyMs,
    });
  };

  // Stage 0a: text/payload guards
  const textErr = validateRequestTextLimits({
    prompt: req.prompt,
    currentCode: req.currentCode,
    hasImage: Boolean(req.image),
  });
  if (textErr) {
    return {
      ok: false,
      mode: req.currentCode ? "structural_edit" : "new_screen",
      model: "none",
      escalated: false,
      interactionId: null,
      code: null,
      patch: null,
      validation: { passed: false, errors: [textErr.message] },
      usage: {
        inputTokens: 0,
        outputTokens: 0,
        thinkingTokens: 0,
        cachedTokens: 0,
        simulatedCostUsd: 0,
        simulatedCredits: 0,
        billingEnabled: false,
      },
      error: { code: textErr.code, message: textErr.message },
    };
  }

  // Stage 0b: lightweight dev rate limit (RPM/RPD)
  const rate = await checkDevRateLimit(req.projectId, req.convexToken);
  if (!rate.allowed) {
    const message =
      rate.reason === "rpd_exceeded"
        ? `Dev daily quota cap reached (${cfg.rpdLimit}/day per project). Resets in ~${Math.ceil(rate.retryAfterMs / 60_000)}m.`
        : `Too many requests in dev mode (${cfg.rpmLimit}/min per project). Retry in ${Math.ceil(rate.retryAfterMs / 1000)}s.`;

    await persistTelemetry(
      {
        projectId: req.projectId,
        model: "rate-limiter",
        stage: "preflight",
        mode: req.currentCode ? "structural_edit" : "new_screen",
        routeReason: `rate_limit:${rate.reason}:${rate.source}`,
        inputTokens: 0,
        outputTokens: 0,
        thinkingTokens: 0,
        cachedTokens: 0,
        latencyMs: Date.now() - startedAt,
        validationPassed: false,
        escalated: false,
        status: "rate_limited",
        refunded: true,
        simulatedCostUsd: 0,
        simulatedCredits: 0,
        billingEnabled: false,
        errorCode: rate.reason.toUpperCase(),
        createdAt: Date.now(),
      },
      req.convexToken
    );

    return {
      ok: false,
      mode: req.currentCode ? "structural_edit" : "new_screen",
      model: "none",
      escalated: false,
      interactionId: null,
      code: null,
      patch: null,
      validation: { passed: false, errors: [message] },
      usage: {
        inputTokens: 0,
        outputTokens: 0,
        thinkingTokens: 0,
        cachedTokens: 0,
        simulatedCostUsd: 0,
        simulatedCredits: 0,
        billingEnabled: false,
      },
      telemetry: {
        stage: "preflight",
        routeReason: `rate_limit:${rate.reason}:${rate.source}`,
        triageSource: "rules",
        complexity: "simple",
        latencyMs: Date.now() - startedAt,
        refunded: true,
        specExtracted: false,
        fallbackUsed: false,
        rateLimited: true,
        quotaExhausted: rate.reason === "rpd_exceeded",
        modelCalls,
      },
      error: {
        code: "RATE_LIMITED",
        message,
        retryAfterMs: rate.retryAfterMs,
      },
    };
  }

  // Stage 1: zero-output-token triage + optional spec extraction
  req.onStreamEvent?.({
    type: "stage",
    stage: "triage",
    label: "Analyzing wireframe & intent…",
  });
  const triage = await triageRequest({
    prompt: req.prompt,
    image: req.image,
    currentCode: req.currentCode,
  });

  if (triage.source === "decision_api") {
    trackCall(
      "triage",
      "gemini-decision-2",
      {
        inputTokens: triage.inputTokens,
        outputTokens: 0,
        thinkingTokens: 0,
        cachedTokens: 0,
      },
      triage.latencyMs
    );
  }

  let extractedSpec = null;
  if (triage.needsSpecExtraction && req.image) {
    req.onStreamEvent?.({
      type: "stage",
      stage: "spec",
      label: "Extracting layout structure…",
    });
    const specOut = await extractLayoutSpec({
      prompt: req.prompt,
      image: req.image,
    });
    extractedSpec = specOut.spec;
    trackCall("spec_extract", specOut.model, specOut.usage, specOut.latencyMs);
  }

  let escalated = false;
  let fallbackUsed = false;
  let finalModel = "gemini-helium";
  let finalInteractionId: string | null = null;
  let finalCode: string | null = null;
  let finalPatch = null;
  let validation = { passed: false, errors: [] as string[] };
  let finalStage = triage.editScope === "new_screen" ? "single_shot_build" : "diff_edit";

  try {
    if (triage.editScope === "new_screen" || !req.currentCode) {
      // Stage 2: single-shot full screen build
      req.onStreamEvent?.({
        type: "stage",
        stage: "building",
        model: isOpenAILunaMode()
          ? OPENAI_MODELS.LUNA
          : req.forceModel?.trim() || (triage.complexity === "simple" ? "gemini-3.5-flash-lite" : "gemini-helium"),
        label: "Composing UI in real time…",
      });
      const build = await runSingleShotBuild({
        complexity: triage.complexity,
        userPrompt: req.prompt,
        image: req.image,
        referenceImages: req.referenceImages,
        styleGuide: req.styleGuide,
        spec: extractedSpec,
        existingDesignContext: req.existingDesignContext,
        forceModel: req.forceModel,
        maxOutputTokens: req.maxOutputTokens,
        onDelta: req.onStreamEvent
          ? (text) => req.onStreamEvent?.({ type: "delta", text })
          : undefined,
        onThought: req.onStreamEvent
          ? (text) => req.onStreamEvent?.({ type: "thought", text })
          : undefined,
      });
      trackCall("build", build.model, build.usage, build.latencyMs);
      finalModel = build.model;
      finalInteractionId = build.interactionId;
      fallbackUsed = build.fallbackUsed;
      finalCode = build.text;

      // Stage 3: deterministic validation
      req.onStreamEvent?.({
        type: "stage",
        stage: "validating",
        model: build.model,
        label: "Validating layout & TypeScript…",
      });
      validation = validateGeneratedTsx(build.text);

      // Single escalation cap (1 retry max) to protect Free Tier quota
      if (!validation.passed && PREFLIGHT_LIMITS.maxEscalationRetries >= 1) {
        escalated = true;
        finalStage = "escalation_build";
        req.onStreamEvent?.({
          type: "stage",
          stage: "escalating",
          model: isOpenAILunaMode() ? OPENAI_MODELS.LUNA : "gemini-4-hydrogen",
          label: "Refining syntax & polish…",
        });
        req.onStreamEvent?.({ type: "delta", text: "", reset: true });
        const retry = await runSingleShotBuild({
          complexity: "complex",
          userPrompt: req.prompt,
          image: req.image,
          referenceImages: req.referenceImages,
          styleGuide: req.styleGuide,
          spec: extractedSpec,
          existingDesignContext: req.existingDesignContext,
          validationErrors: validation.errors,
          isEscalation: true,
          maxOutputTokens: req.maxOutputTokens,
          onDelta: req.onStreamEvent
            ? (text) => req.onStreamEvent?.({ type: "delta", text })
            : undefined,
          onThought: req.onStreamEvent
            ? (text) => req.onStreamEvent?.({ type: "thought", text })
            : undefined,
        });
        trackCall("escalation", retry.model, retry.usage, retry.latencyMs);
        finalModel = retry.model;
        finalInteractionId = retry.interactionId ?? finalInteractionId;
        fallbackUsed = fallbackUsed || retry.fallbackUsed;
        finalCode = retry.text;
        validation = validateGeneratedTsx(retry.text);
      }
    } else {
      // Stage 4: diff-only follow-up edit (with optional annotation image + spatial summary)
      req.onStreamEvent?.({
        type: "stage",
        stage: "building",
        model: isOpenAILunaMode()
          ? OPENAI_MODELS.LUNA
          : triage.editScope === "trivial_tweak"
            ? "gemini-3.5-flash-lite"
            : "gemini-helium",
        label: "Applying live design edits…",
      });
      const edit = await runDiffOnlyEdit({
        editScope: triage.editScope,
        userPrompt: req.prompt,
        currentCode: req.currentCode,
        image: req.image,
        referenceImages: req.referenceImages,
        annotationsSummary: req.annotationsSummary,
        styleGuide: req.styleGuide,
        previousInteractionId: req.previousInteractionId,
        maxOutputTokens: req.maxOutputTokens,
        onDelta: req.onStreamEvent
          ? (text) => req.onStreamEvent?.({ type: "delta", text })
          : undefined,
        onThought: req.onStreamEvent
          ? (text) => req.onStreamEvent?.({ type: "thought", text })
          : undefined,
      });
      trackCall("diff_edit", edit.model, edit.usage, edit.latencyMs);
      finalModel = edit.model;
      finalInteractionId = edit.interactionId;
      fallbackUsed = edit.fallbackUsed;

      req.onStreamEvent?.({
        type: "stage",
        stage: "validating",
        model: edit.model,
        label: "Validating patch…",
      });
      let patchResult = applyPatchBlocks(req.currentCode, edit.text);
      finalPatch = patchResult.blocks.length > 0 ? patchResult.blocks : null;

      if (patchResult.applied && patchResult.patchedCode) {
        finalCode = patchResult.patchedCode;
        validation = validateGeneratedTsx(patchResult.patchedCode);
      } else {
        validation = { passed: false, errors: patchResult.failedHunks };
      }

      // Single escalation retry if patch failed to apply or failed TS validation
      if (!validation.passed && PREFLIGHT_LIMITS.maxEscalationRetries >= 1) {
        escalated = true;
        finalStage = "escalation_edit";
        req.onStreamEvent?.({
          type: "stage",
          stage: "escalating",
          model: isOpenAILunaMode() ? OPENAI_MODELS.LUNA : "gemini-4-hydrogen",
          label: "Refining patch & validating…",
        });
        req.onStreamEvent?.({ type: "delta", text: "", reset: true });
        const retryEdit = await runDiffOnlyEdit({
          editScope: "structural_edit",
          userPrompt: req.prompt,
          currentCode: req.currentCode,
          image: req.image,
          referenceImages: req.referenceImages,
          annotationsSummary: req.annotationsSummary,
          styleGuide: req.styleGuide,
          previousInteractionId: finalInteractionId,
          patchErrors: validation.errors,
          isEscalation: true,
          onDelta: req.onStreamEvent
            ? (text) => req.onStreamEvent?.({ type: "delta", text })
            : undefined,
          onThought: req.onStreamEvent
            ? (text) => req.onStreamEvent?.({ type: "thought", text })
            : undefined,
        });
        trackCall("escalation_edit", retryEdit.model, retryEdit.usage, retryEdit.latencyMs);
        finalModel = retryEdit.model;
        finalInteractionId = retryEdit.interactionId ?? finalInteractionId;
        fallbackUsed = fallbackUsed || retryEdit.fallbackUsed;

        patchResult = applyPatchBlocks(req.currentCode, retryEdit.text);
        finalPatch = patchResult.blocks.length > 0 ? patchResult.blocks : finalPatch;
        if (patchResult.applied && patchResult.patchedCode) {
          finalCode = patchResult.patchedCode;
          validation = validateGeneratedTsx(patchResult.patchedCode);
        } else {
          validation = { passed: false, errors: patchResult.failedHunks };
        }
      }
    }

    const totalUsage = sumUsage(
      modelCalls.map((c) => ({
        usage: {
          inputTokens: c.inputTokens,
          outputTokens: c.outputTokens,
          thinkingTokens: c.thinkingTokens,
          cachedTokens: c.cachedTokens,
        },
      }))
    );

    const roundedCost = Number(totalCostUsd.toFixed(6));
    const refunded = !validation.passed;
    const simulatedCredits = refunded ? 0 : computeSimulatedCredits(roundedCost);
    const totalLatencyMs = Date.now() - startedAt;

    // Continuously keep the project's Style Guide & Typography synced with the latest generated/edited screen
    if (validation.passed && finalCode) {
      await syncProjectStyleGuideFromCode({
        projectId: req.projectId,
        code: finalCode,
        convexToken: req.convexToken,
      });
    }

    await persistTelemetry(
      {
        projectId: req.projectId,
        model: finalModel,
        stage: finalStage,
        mode: triage.editScope,
        routeReason: triage.routeReason,
        inputTokens: totalUsage.inputTokens,
        outputTokens: totalUsage.outputTokens,
        thinkingTokens: totalUsage.thinkingTokens,
        cachedTokens: totalUsage.cachedTokens,
        latencyMs: totalLatencyMs,
        validationPassed: validation.passed,
        escalated,
        status: validation.passed ? "ok" : "error",
        refunded,
        simulatedCostUsd: roundedCost,
        simulatedCredits,
        billingEnabled: false,
        interactionId: finalInteractionId ?? undefined,
        errorCode: validation.passed ? undefined : "VALIDATION_FAILED",
        createdAt: Date.now(),
      },
      req.convexToken
    );

    return {
      ok: validation.passed,
      mode: triage.editScope,
      model: finalModel,
      escalated,
      interactionId: finalInteractionId,
      code: validation.passed ? finalCode : null,
      patch: finalPatch,
      validation,
      usage: {
        ...totalUsage,
        simulatedCostUsd: roundedCost,
        simulatedCredits,
        billingEnabled: false,
      },
      telemetry: {
        stage: finalStage,
        routeReason: triage.routeReason,
        triageSource: triage.source,
        complexity: triage.complexity,
        latencyMs: totalLatencyMs,
        refunded,
        specExtracted: Boolean(extractedSpec),
        fallbackUsed,
        modelCalls,
      },
      ...(validation.passed
        ? {}
        : {
            error: {
              code: "VALIDATION_FAILED",
              message: `Validation failed after 1 retry (${validation.errors[0] || "unknown TS error"}). Marked refunded: true (0 simulated credits).`,
            },
          }),
    };
  } catch (err) {
    const quotaHit = err instanceof QuotaExhaustedError;
    const rateHit = quotaHit || isRateLimitError(err);
    const dailyExhausted = quotaHit ? err.dailyExhausted : false;
    const message =
      err instanceof Error ? err.message : "Unexpected generation failure.";

    const totalUsage = sumUsage(
      modelCalls.map((c) => ({
        usage: {
          inputTokens: c.inputTokens,
          outputTokens: c.outputTokens,
          thinkingTokens: c.thinkingTokens,
          cachedTokens: c.cachedTokens,
        },
      }))
    );
    const roundedCost = Number(totalCostUsd.toFixed(6));
    const totalLatencyMs = Date.now() - startedAt;

    await persistTelemetry(
      {
        projectId: req.projectId,
        model: finalModel,
        stage: finalStage,
        mode: triage.editScope,
        routeReason: triage.routeReason,
        inputTokens: totalUsage.inputTokens,
        outputTokens: totalUsage.outputTokens,
        thinkingTokens: totalUsage.thinkingTokens,
        cachedTokens: totalUsage.cachedTokens,
        latencyMs: totalLatencyMs,
        validationPassed: false,
        escalated,
        status: rateHit ? "rate_limited" : "error",
        refunded: true,
        simulatedCostUsd: roundedCost,
        simulatedCredits: 0,
        billingEnabled: false,
        interactionId: finalInteractionId ?? undefined,
        errorCode: rateHit ? "RESOURCE_EXHAUSTED" : "GENERATION_ERROR",
        createdAt: Date.now(),
      },
      req.convexToken
    );

    return {
      ok: false,
      mode: triage.editScope,
      model: finalModel,
      escalated,
      interactionId: finalInteractionId,
      code: null,
      patch: finalPatch,
      validation: { passed: false, errors: [message] },
      usage: {
        ...totalUsage,
        simulatedCostUsd: roundedCost,
        simulatedCredits: 0,
        billingEnabled: false,
      },
      telemetry: {
        stage: finalStage,
        routeReason: triage.routeReason,
        triageSource: triage.source,
        complexity: triage.complexity,
        latencyMs: totalLatencyMs,
        refunded: true,
        specExtracted: Boolean(extractedSpec),
        fallbackUsed,
        quotaExhausted: dailyExhausted,
        rateLimited: rateHit,
        modelCalls,
      },
      error: {
        code: dailyExhausted
          ? "QUOTA_EXHAUSTED"
          : rateHit
            ? "RATE_LIMITED"
            : "GENERATION_ERROR",
        message,
      },
    };
  }
}
