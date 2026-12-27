import { NextRequest } from "next/server";
import { convexAuthNextjsToken } from "@convex-dev/auth/nextjs/server";
import { StyleGuideQuery } from "@/convex/query.config";
import { isOpenAILunaMode, OPENAI_MODELS } from "@/lib/ai/config";
import { runDesignToCodePipeline } from "@/lib/ai/pipeline";
import { validateImageBuffer } from "@/lib/ai/preflight";
import type {
  GenerateResponse,
  ImagePayload,
  StyleGuideContext,
} from "@/lib/ai/types";
import {
  GENERATION_CAPS,
  inferProviderFromModel,
  type GenerationAction,
} from "@/lib/billing/credit-engine";
import { extractRequestId } from "@/lib/billing/gate";
import {
  BillingAuthRequiredError,
  DuplicateRequestError,
  InputExceedsCapError,
  InsufficientCreditsError,
  runCappedGeneration,
} from "@/lib/billing/run-capped";

export const maxDuration = 60;

async function loadStyleGuideContext(
  projectId?: string
): Promise<StyleGuideContext | null> {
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
          .map((sec) =>
            sec.swatches.map((s) => `${s.name}: ${s.hexColor}`).join(", ")
          )
          .join("; ")
      : undefined;

    const typography = guide.typography
      ? guide.typography
          .map((t) =>
            t.styles
              .map(
                (s) =>
                  `${s.name}: ${s.fontFamily} ${s.fontWeight} ${s.fontSize}/${s.lineHeight}`
              )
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
  let projectId: string | undefined;
  let prompt = "";
  let currentCode: string | null = null;
  let previousInteractionId: string | null = null;
  let forceModel: string | null = null;
  let annotationsSummary: string | null = null;
  let existingDesignContext: string | null = null;
  let image: ImagePayload | null = null;
  const referenceImages: ImagePayload[] = [];

  try {
    const formData = await request.formData();
    const rawProjectId = formData.get("projectId");
    projectId =
      typeof rawProjectId === "string" && rawProjectId.trim()
        ? rawProjectId.trim()
        : undefined;

    const rawPrompt = formData.get("prompt");
    prompt = typeof rawPrompt === "string" ? rawPrompt : "";

    const rawCode = formData.get("currentCode");
    currentCode =
      typeof rawCode === "string" && rawCode.trim() ? rawCode : null;

    const rawPrev = formData.get("previousInteractionId");
    previousInteractionId =
      typeof rawPrev === "string" && rawPrev.trim() ? rawPrev.trim() : null;

    const rawForceModel = formData.get("forceModel");
    forceModel =
      typeof rawForceModel === "string" && rawForceModel.trim()
        ? rawForceModel.trim()
        : null;

    const rawAnnotations = formData.get("annotationsSummary");
    annotationsSummary =
      typeof rawAnnotations === "string" && rawAnnotations.trim()
        ? rawAnnotations.trim()
        : null;

    const rawExistingContext = formData.get("existingDesignContext");
    existingDesignContext =
      typeof rawExistingContext === "string" && rawExistingContext.trim()
        ? rawExistingContext.trim().slice(0, 6_000)
        : null;

    const imageFile = formData.get("image");
    if (imageFile instanceof File && imageFile.size > 0) {
      const bytes = new Uint8Array(await imageFile.arrayBuffer());
      const checked = validateImageBuffer(bytes, imageFile.type);
      if ("ok" in checked && checked.ok === false) {
        return new Response(
          JSON.stringify({
            ok: false,
            error: { code: checked.code, message: checked.message },
          }),
          {
            status: checked.status,
            headers: { "Content-Type": "application/json" },
          }
        );
      }
      image = checked as ImagePayload;
    }

    const refFiles = formData.getAll("referenceImages").slice(0, 4);
    for (const refFile of refFiles) {
      if (!(refFile instanceof File) || refFile.size === 0) continue;
      const bytes = new Uint8Array(await refFile.arrayBuffer());
      const checked = validateImageBuffer(bytes, refFile.type);
      if ("ok" in checked && checked.ok === false) {
        return new Response(
          JSON.stringify({
            ok: false,
            error: { code: checked.code, message: checked.message },
          }),
          {
            status: checked.status,
            headers: { "Content-Type": "application/json" },
          }
        );
      }
      referenceImages.push(checked as ImagePayload);
    }
  } catch (err) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: {
          code: "INVALID_REQUEST",
          message: err instanceof Error ? err.message : "Invalid form data.",
        },
      }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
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
        (annotationsSummary?.length ?? 0) +
        (existingDesignContext?.length ?? 0)) /
        4
    ) +
    (image ? 1_200 : 0) +
    referenceImages.length * 1_000 +
    1_500;

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const sendEvent = (event: string, data: unknown) => {
        try {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        } catch {
          // Client disconnected
        }
      };

      try {
        const capped = await runCappedGeneration<GenerateResponse>(
          {
            action,
            model: isOpenAILunaMode() ? OPENAI_MODELS.LUNA : (forceModel ?? undefined),
            requestId,
            estimatedInputTokens,
            reason: "ai_design_generate",
            meta: { projectId, streaming: true },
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
                    outputIncludesThinking: inferProviderFromModel(c.model) === "openai",
                  },
                }));
              }
              const usedModel = r.model || GENERATION_CAPS[action].defaultModel;
              return [
                {
                  stage: r.telemetry?.stage ?? "build",
                  model: usedModel,
                  usage: {
                    inputTokens: r.usage.inputTokens,
                    outputTokens: r.usage.outputTokens,
                    thinkingTokens: r.usage.thinkingTokens,
                    cacheReadTokens: r.usage.cachedTokens,
                    outputIncludesThinking: inferProviderFromModel(usedModel) === "openai",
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
              referenceImages: referenceImages.length > 0 ? referenceImages : undefined,
              annotationsSummary,
              currentCode,
              existingDesignContext,
              previousInteractionId,
              styleGuide,
              forceModel,
              convexToken,
              maxOutputTokens,
              onStreamEvent: (ev) => {
                sendEvent(ev.type, ev);
              },
            })
        );

        sendEvent("result", {
          ...capped.result,
          credits: capped.credits,
        });
      } catch (error) {
        if (error instanceof InsufficientCreditsError) {
          sendEvent("error", {
            status: 402,
            code: "INSUFFICIENT_CREDITS",
            message: error.message,
          });
        } else if (error instanceof InputExceedsCapError) {
          sendEvent("error", {
            status: 422,
            code: "INPUT_EXCEEDS_CAP",
            message: error.message,
          });
        } else if (error instanceof DuplicateRequestError) {
          sendEvent("error", {
            status: 409,
            code: error.code,
            message: error.message,
          });
        } else if (error instanceof BillingAuthRequiredError) {
          sendEvent("error", {
            status: 401,
            code: error.code,
            message: error.message,
          });
        } else {
          sendEvent("error", {
            status: 500,
            code: "INTERNAL_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Unexpected server error.",
          });
        }
      } finally {
        try {
          controller.close();
        } catch {
          // Already closed
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
