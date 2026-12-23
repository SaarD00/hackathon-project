import { NextRequest, NextResponse } from "next/server";
import { convexAuthNextjsToken } from "@convex-dev/auth/nextjs/server";
import { StyleGuideQuery } from "@/convex/query.config";
import { runDesignToCodePipeline } from "@/lib/ai/pipeline";
import { validateImageBuffer } from "@/lib/ai/preflight";
import type { GenerateResponse, ImagePayload, StyleGuideContext } from "@/lib/ai/types";
import {
  BillingAuthRequiredError,
  DuplicateRequestError,
  InputExceedsCapError,
  InsufficientCreditsError,
  runCappedGeneration,
} from "@/lib/billing/run-capped";
import { GENERATION_CAPS, type GenerationAction } from "@/lib/billing/credit-engine";
import { extractRequestId } from "@/lib/billing/gate";

export const maxDuration = 60;

async function loadStyleGuideContext(projectId?: string): Promise<StyleGuideContext | null> {
  if (!projectId || !/^[a-z0-9]{20,}$/i.test(projectId.trim())) return null;
  try {
    const res = await StyleGuideQuery(projectId);
    const guide = res.styleGuide?._valueJSON as unknown as {
      theme?: string;
      colorSections?: Record<
        string,
        { title: string; swatches: Array<{ name: string; hexColor: string }> }
      >;
      typography?: Array<{
        styles: Array<{
          name: string;
          fontFamily: string;
          fontWeight: string;
          fontSize: string;
          lineHeight: string;
        }>;
      }>;
    } | null;

    if (!guide) return null;

    const colors = guide.colorSections
      ? Object.values(guide.colorSections)
          .map((sec) => sec.swatches.map((s) => `${s.name}: ${s.hexColor}`).join(", "))
          .join("; ")
      : undefined;

    const typography = guide.typography
      ? guide.typography
          .map((t) =>
            t.styles
              .map((s) => `${s.name}: ${s.fontFamily} ${s.fontWeight} ${s.fontSize}/${s.lineHeight}`)
              .join(", ")
          )
          .join("; ")
      : undefined;

    return { themeName: guide.theme, colors, typography };
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get("content-type") || "";
    let projectId: string | undefined;
    let prompt = "";
    let currentCode: string | null = null;
    let previousInteractionId: string | null = null;
    let forceModel: string | null = null;
    let annotationsSummary: string | null = null;
    let image: ImagePayload | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const rawProjectId = formData.get("projectId");
      projectId = typeof rawProjectId === "string" && rawProjectId.trim() ? rawProjectId.trim() : undefined;

      const rawPrompt = formData.get("prompt");
      prompt = typeof rawPrompt === "string" ? rawPrompt : "";

      const rawCode = formData.get("currentCode");
      currentCode = typeof rawCode === "string" && rawCode.trim() ? rawCode : null;

      const rawPrev = formData.get("previousInteractionId");
      previousInteractionId = typeof rawPrev === "string" && rawPrev.trim() ? rawPrev.trim() : null;

      const rawForceModel = formData.get("forceModel");
      forceModel = typeof rawForceModel === "string" && rawForceModel.trim() ? rawForceModel.trim() : null;

      const rawAnnotations = formData.get("annotationsSummary");
      annotationsSummary = typeof rawAnnotations === "string" && rawAnnotations.trim() ? rawAnnotations.trim() : null;

      const imageFile = formData.get("image");
      if (imageFile instanceof File && imageFile.size > 0) {
        const bytes = new Uint8Array(await imageFile.arrayBuffer());
        const checked = validateImageBuffer(bytes, imageFile.type);
        if ("ok" in checked && checked.ok === false) {
          return NextResponse.json(
            {
              ok: false,
              mode: currentCode ? "structural_edit" : "new_screen",
              model: "none",
              escalated: false,
              interactionId: null,
              code: null,
              patch: null,
              validation: { passed: false, errors: [checked.message] },
              usage: {
                inputTokens: 0,
                outputTokens: 0,
                thinkingTokens: 0,
                cachedTokens: 0,
                simulatedCostUsd: 0,
                simulatedCredits: 0,
                billingEnabled: false,
              },
              error: { code: checked.code, message: checked.message },
            },
            { status: checked.status }
          );
        }
        image = checked as ImagePayload;
      }
    } else {
      const body = (await request.json().catch(() => null)) as {
        projectId?: string;
        prompt?: string;
        currentCode?: string;
        previousInteractionId?: string;
        forceModel?: string;
        annotationsSummary?: string;
        imageBase64?: string;
        imageMimeType?: string;
      } | null;

      if (!body || typeof body !== "object") {
        return NextResponse.json(
          { ok: false, error: { code: "INVALID_JSON", message: "Invalid JSON request body." } },
          { status: 400 }
        );
      }

      projectId = body.projectId?.trim() || undefined;
      prompt = typeof body.prompt === "string" ? body.prompt : "";
      currentCode = typeof body.currentCode === "string" && body.currentCode.trim() ? body.currentCode : null;
      previousInteractionId = body.previousInteractionId?.trim() || null;
      forceModel = body.forceModel?.trim() || null;
      annotationsSummary = body.annotationsSummary?.trim() || null;

      if (body.imageBase64 && body.imageMimeType) {
        const cleanBase64 = body.imageBase64.replace(/^data:[^;]+;base64,/, "");
        const bytes = new Uint8Array(Buffer.from(cleanBase64, "base64"));
        const checked = validateImageBuffer(bytes, body.imageMimeType);
        if ("ok" in checked && checked.ok === false) {
          return NextResponse.json(
            {
              ok: false,
              mode: currentCode ? "structural_edit" : "new_screen",
              model: "none",
              escalated: false,
              interactionId: null,
              code: null,
              patch: null,
              validation: { passed: false, errors: [checked.message] },
              usage: {
                inputTokens: 0,
                outputTokens: 0,
                thinkingTokens: 0,
                cachedTokens: 0,
                simulatedCostUsd: 0,
                simulatedCredits: 0,
                billingEnabled: false,
              },
              error: { code: checked.code, message: checked.message },
            },
            { status: checked.status }
          );
        }
        image = checked as ImagePayload;
      }
    }

    let convexToken: string | null = null;
    try {
      convexToken = (await convexAuthNextjsToken()) ?? null;
    } catch {
      convexToken = null;
    }

    const requestId = extractRequestId(request);
    const styleGuide = await loadStyleGuideContext(projectId);

    const action: GenerationAction = currentCode
      ? "structural_diff_edit"
      : forceModel === "gemini-3.5-flash-lite"
        ? "fast_draft"
        : "standard_frame";

    const estimatedInputTokens =
      Math.ceil(
        (prompt.length +
          (currentCode?.length ?? 0) +
          (annotationsSummary?.length ?? 0)) /
          4
      ) +
      (image ? 1_200 : 0) +
      1_500;

    const capped = await runCappedGeneration<GenerateResponse>(
      {
        action,
        model: forceModel ?? undefined,
        requestId,
        estimatedInputTokens,
        reason: "ai_design_generate",
        meta: { projectId },
        isFailureResult: (r) => !r.ok,
        extractUsage: (r) => {
          const calls = r.telemetry?.modelCalls ?? [];
          if (calls.length > 0) {
            return calls.map((c) => ({
              stage: c.stage,
              model: c.model,
              usage: {
                inputTokens: c.inputTokens,
                outputTokens: c.outputTokens,
                thinkingTokens: c.thinkingTokens,
                cacheReadTokens: c.cachedTokens,
                outputIncludesThinking: false,
              },
            }));
          }
          return [
            {
              stage: r.telemetry?.stage ?? "build",
              model: r.model || GENERATION_CAPS[action].defaultModel,
              usage: {
                inputTokens: r.usage.inputTokens,
                outputTokens: r.usage.outputTokens,
                thinkingTokens: r.usage.thinkingTokens,
                cacheReadTokens: r.usage.cachedTokens,
                outputIncludesThinking: false,
              },
            },
          ];
        },
      },
      ({ maxOutputTokens }) =>
        runDesignToCodePipeline({
          projectId,
          prompt,
          image,
          annotationsSummary,
          currentCode,
          previousInteractionId,
          styleGuide,
          forceModel,
          convexToken,
          maxOutputTokens,
        })
    );

    const result = {
      ...capped.result,
      credits: capped.credits,
    };

    const status = result.ok
      ? 200
      : result.error?.code === "RATE_LIMITED" || result.error?.code === "QUOTA_EXHAUSTED"
        ? 429
        : result.error?.code === "PROMPT_TOO_LARGE" ||
            result.error?.code === "CODE_TOO_LARGE" ||
            result.error?.code === "IMAGE_TOO_LARGE"
          ? 413
          : result.error?.code === "EMPTY_REQUEST"
            ? 400
            : 500;

    return NextResponse.json(result, { status });
  } catch (error) {
    if (error instanceof InputExceedsCapError) {
      return NextResponse.json(
        {
          ok: false,
          mode: "new_screen",
          model: "none",
          escalated: false,
          interactionId: null,
          code: null,
          patch: null,
          validation: { passed: false, errors: [error.message] },
          usage: {
            inputTokens: 0,
            outputTokens: 0,
            thinkingTokens: 0,
            cachedTokens: 0,
            simulatedCostUsd: 0,
            simulatedCredits: 0,
            billingEnabled: false,
          },
          error: {
            code: "INPUT_EXCEEDS_CAP",
            message: error.message,
          },
        },
        { status: 422 }
      );
    }
    if (error instanceof DuplicateRequestError) {
      return NextResponse.json(
        {
          ok: false,
          error: { code: error.code, message: error.message },
        },
        { status: 409 }
      );
    }
    if (error instanceof InsufficientCreditsError) {
      return NextResponse.json(
        {
          ok: false,
          mode: "new_screen",
          model: "none",
          escalated: false,
          interactionId: null,
          code: null,
          patch: null,
          validation: { passed: false, errors: [error.message] },
          usage: {
            inputTokens: 0,
            outputTokens: 0,
            thinkingTokens: 0,
            cachedTokens: 0,
            simulatedCostUsd: 0,
            simulatedCredits: 0,
            billingEnabled: true,
          },
          error: {
            code: "INSUFFICIENT_CREDITS",
            message: error.message,
          },
        },
        { status: 402 }
      );
    }
    if (error instanceof BillingAuthRequiredError) {
      return NextResponse.json(
        {
          ok: false,
          error: { code: error.code, message: error.message },
        },
        { status: 401 }
      );
    }
    return NextResponse.json(
      {
        ok: false,
        mode: "new_screen",
        model: "none",
        escalated: false,
        interactionId: null,
        code: null,
        patch: null,
        validation: {
          passed: false,
          errors: [error instanceof Error ? error.message : "Internal server error."],
        },
        usage: {
          inputTokens: 0,
          outputTokens: 0,
          thinkingTokens: 0,
          cachedTokens: 0,
          simulatedCostUsd: 0,
          simulatedCredits: 0,
          billingEnabled: false,
        },
        error: {
          code: "INTERNAL_ERROR",
          message: error instanceof Error ? error.message : "Unexpected server error.",
        },
      },
      { status: 500 }
    );
  }
}
