import { ProjectQuery } from "@/convex/query.config";
import {
  executeWithBackoffAndFallback,
  extractInteractionText,
  extractTokenUsage,
  getGeminiClient,
} from "@/lib/ai/client";
import { GEMINI_MODELS, getAIConfig, isOpenAILunaMode, OPENAI_MODELS } from "@/lib/ai/config";
import { runOpenAIResponses } from "@/lib/ai/providers/openai";
import { extractRequestId } from "@/lib/billing/gate";
import {
  BillingAuthRequiredError,
  DuplicateRequestError,
  InputExceedsCapError,
  InsufficientCreditsError,
  runCappedGeneration,
} from "@/lib/billing/run-capped";
import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 60;

interface ExportPageInput {
  title?: string;
  filename: string;
  html: string;
}

export async function POST(request: NextRequest) {
  try {
    const { projectId, pages } = (await request.json()) as {
      projectId?: string;
      pages?: ExportPageInput[];
    };

    if (!projectId) {
      return NextResponse.json({ error: "No projectId provided" }, { status: 400 });
    }

    if (!pages || !Array.isArray(pages) || pages.length === 0) {
      return NextResponse.json({ error: "No pages provided" }, { status: 400 });
    }

    const project = await ProjectQuery(projectId);
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    if (process.env.NODE_ENV === "production") {
      return NextResponse.json(
        { error: "AI Export can only be used once per project in production." },
        { status: 403 }
      );
    }

    const systemPrompt = `You are an expert React and UI developer. The user will provide an array of pages containing generated HTML or React TSX code for a multi-page web application.
Your task is to analyze the content of all pages and update navigation links (\`href\` attributes on \`<a>\` tags) so they link to the matching exported page filenames (e.g. "index.html", "page-2.html").
DO NOT alter visual styling, Tailwind classes, layout, imports, or component logic. ONLY update navigation \`href\` values where appropriate.
Return ONLY valid JSON of the form {"pages":[{"filename":"...","html":"..."}]} preserving every original filename.`;

    const userPrompt = `Here are the pages to wire up:\n\n${JSON.stringify(pages, null, 2)}`;

    const requestId = extractRequestId(request);
    const estimatedInputTokens = Math.ceil(
      (systemPrompt.length + userPrompt.length) / 4
    );

    const capped = await runCappedGeneration<{
      pages: ExportPageInput[];
      modelUsed: string;
      usage: {
        inputTokens: number;
        outputTokens: number;
        thinkingTokens: number;
        cachedTokens: number;
      };
    }>(
      {
        action: "full_page",
        model: isOpenAILunaMode() ? OPENAI_MODELS.LUNA : GEMINI_MODELS.FLASH_LITE,
        requestId,
        estimatedInputTokens,
        reason: "multi_page_ai_export",
        meta: { projectId, pageCount: pages.length },
        extractUsage: (out) => [
          {
            stage: "export",
            model: out.modelUsed,
            usage: {
              inputTokens: out.usage.inputTokens,
              outputTokens: out.usage.outputTokens,
              thinkingTokens: out.usage.thinkingTokens,
              cacheReadTokens: out.usage.cachedTokens,
              outputIncludesThinking: false,
            },
          },
        ],
      },
      async ({ maxOutputTokens }) => {
        let rawText = "";
        let modelUsed = "";
        let usage = {
          inputTokens: 0,
          outputTokens: 0,
          thinkingTokens: 0,
          cachedTokens: 0,
        };

        if (isOpenAILunaMode()) {
          const res = await runOpenAIResponses({
            model: OPENAI_MODELS.LUNA,
            systemPrompt,
            userText: userPrompt,
            maxOutputTokens,
            jsonMode: true,
          });
          rawText = res.text;
          modelUsed = res.model;
          usage = res.usage;
        } else {
          const ai = getGeminiClient();
          const cfg = getAIConfig();

          const exec = await executeWithBackoffAndFallback(
            GEMINI_MODELS.FLASH_LITE,
            async (model) => {
              const interaction = await ai.interactions.create({
                model,
                store: false,
                system_instruction: systemPrompt,
                input: userPrompt,
                response_mime_type: "application/json",
                generation_config: {
                  thinking_level: "low",
                  temperature: 0.1,
                  max_output_tokens: maxOutputTokens,
                },
                api_version: cfg.apiVersion,
              });
              return {
                rawText: extractInteractionText(interaction),
                usage: extractTokenUsage(interaction.usage),
              };
            }
          );
          rawText = exec.value.rawText;
          modelUsed = exec.modelUsed;
          usage = exec.value.usage;
        }

        const cleaned = rawText
          .trim()
          .replace(/^```(?:json)?\s*/i, "")
          .replace(/\s*```$/i, "")
          .trim();

        const parsed = JSON.parse(cleaned) as { pages?: ExportPageInput[] };
        if (!parsed?.pages || !Array.isArray(parsed.pages)) {
          throw new Error("Invalid AI export response structure");
        }
        return {
          pages: parsed.pages,
          modelUsed,
          usage,
        };
      }
    );

    return NextResponse.json({
      pages: capped.result.pages,
      credits: capped.credits,
    });
  } catch (error) {
    if (error instanceof InputExceedsCapError) {
      return NextResponse.json(
        { error: "INPUT_EXCEEDS_CAP", details: error.message },
        { status: 422 }
      );
    }
    if (error instanceof DuplicateRequestError) {
      return NextResponse.json(
        { error: error.code, details: error.message },
        { status: 409 }
      );
    }
    if (error instanceof InsufficientCreditsError) {
      return NextResponse.json(
        { error: "INSUFFICIENT_CREDITS", details: error.message, balance: error.balance },
        { status: 402 }
      );
    }
    if (error instanceof BillingAuthRequiredError) {
      return NextResponse.json(
        { error: error.code, details: error.message },
        { status: 401 }
      );
    }
    console.error("Export API Error:", error);
    return NextResponse.json(
      {
        error: "Failed to generate export",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
