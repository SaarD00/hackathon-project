import { MoodBoardImagesQuery, StyleGuideQuery } from "@/convex/query.config";
import { prompts } from "@/prompts";
import { google } from "@ai-sdk/google";
import { streamText } from "ai";
import { NextRequest, NextResponse } from "next/server";
import {
  BillingAuthRequiredError,
  extractRequestId,
  InsufficientCreditsError,
  withCreditGate,
} from "@/lib/billing/gate";
import {
  computeMaxOutputTokens,
  GENERATION_CAPS,
  InputExceedsCapError,
} from "@/lib/billing/credit-engine";

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const imageFile = formData.get("image") as File | null;
    const projectId = formData.get("projectId") as string;
    const prompt = formData.get("prompt") as string | null;
    const uiSpecData = formData.get("uiSpecData") as string | null;

    if (!projectId) {
      return NextResponse.json(
        { error: "No projectId provided" },
        { status: 400 },
      );
    }

    if (!imageFile && !uiSpecData) {
      return NextResponse.json(
        { error: "No image file or UI spec data provided" },
        { status: 400 },
      );
    }

    let imageData: string | null = null;
    if (imageFile) {
      if (!imageFile.type.startsWith("image/")) {
        return NextResponse.json(
          { error: "Invalid file type. Only images are allowed." },
          { status: 400 },
        );
      }
      const image = await imageFile.arrayBuffer();
      imageData = Buffer.from(image).toString("base64");
    }

    const styleGuide = await StyleGuideQuery(projectId);
    const guide = styleGuide.styleGuide._valueJSON as unknown as {
      colorSections: Record<string, { title: string; swatches: { name: string; hexColor: string; description?: string }[] }>;
      typography: { title: string; styles: { name: string; description?: string; fontFamily: string; fontWeight: string; fontSize: string; lineHeight: string }[] }[];
    };

    const inspirationImages = await MoodBoardImagesQuery(projectId);
    const images = inspirationImages.moodBoardImages._valueJSON as unknown as {
      url: string;
    }[];

    const imgurl = images.map((img) => img.url).filter(Boolean).slice(0, 3);
    const colours = guide?.colorSections ? Object.values(guide.colorSections) : [];
    const typography = guide?.typography || [];

    let systemPrompt: string;
    let userPrompt: string;

    if (uiSpecData) {
      systemPrompt = prompts.generativeUiRefinement.system;
      userPrompt = `Available Colors: ${colours
        .map((color) => color.swatches.map((s) => s.hexColor).join(", "))
        .join("; ")}\n\n`;
      if (prompt) {
        userPrompt += `USER REQUEST: "${prompt}"\n\n`;
      }
      userPrompt += `CURRENT HTML:\n\`\`\`html\n${uiSpecData}\n\`\`\``;
    } else {
      systemPrompt = prompts.generativeUi.system;
      userPrompt = `StyleGuide:
Colors: ${colours
          .map((color) =>
            color.swatches
              .map((swatch) => `${swatch.name}: ${swatch.hexColor}`)
              .join(", "),
          )
          .join("; ")}
Typography: ${typography
          .map((t) =>
            t.styles
              .map((s) => `${s.name}: ${s.fontFamily} ${s.fontWeight} ${s.fontSize}/${s.lineHeight}`)
              .join(", "),
          )
          .join("; ")}
Viewport: 1920x1080 desktop.`;

      if (prompt) {
        userPrompt += `\n\nUser specific request: ${prompt}`;
      }
    }

    const requestId = extractRequestId(request);
    const legacyAction = uiSpecData ? "structural_diff_edit" : "standard_frame";
    const estimatedInputTokens =
      Math.ceil((systemPrompt.length + userPrompt.length) / 4) +
      (imageData ? 1_200 : 0);
    const maxOutputTokens = computeMaxOutputTokens({
      action: legacyAction,
      estimatedInputTokens,
    });

    return await withCreditGate(
      {
        requestId,
        amount: GENERATION_CAPS[legacyAction].reserveCapSub,
        reason: "legacy_ui_generate",
        meta: { projectId, action: legacyAction, maxOutputTokens },
        isFailureResult: (res) => res.status >= 400,
      },
      async () => {
        const result = streamText({
      model: google("gemini-3.8-flash"),
      maxOutputTokens,
      providerOptions: {
        google: {
          reasoningEffort: 'low',
          thinkingBudget: 0.0001,
        }
      },
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: userPrompt,
            },
            ...(imageData ? [{
              type: "image" as const,
              image: imageData,
            }] : []),
            ...(!uiSpecData ? imgurl.map((url) => ({
              type: "image" as const,
              image: url,
            })) : []),
          ],
        },
      ],
      system: systemPrompt,
      temperature: 0.5,
      headers: {
        'x-gemini-service-tier': 'priority',
      },
    });

    const iterator = result.fullStream[Symbol.asyncIterator]();
    let firstTextChunk = "";

    // Pull ahead until we get the first text chunk or detect an upstream error
    // so HTTP 403/429/500 errors return proper JSON error codes instead of an empty 200 stream.
    while (true) {
      const next = await iterator.next();
      if (next.done) break;
      const part = next.value as { type?: string; text?: string; textDelta?: string; error?: unknown };
      if (part.type === "error") {
        const rawErr = part.error as { statusCode?: number; status?: number; message?: string; data?: { error?: { message?: string; status?: string } } } | undefined;
        const statusCode = rawErr?.statusCode ?? rawErr?.status ?? 500;
        const detail =
          rawErr?.data?.error?.message ||
          rawErr?.message ||
          String(part.error ?? "Gemini stream error");
        return NextResponse.json(
          {
            error: "Failed to gen ui",
            details: detail,
            status: rawErr?.data?.error?.status,
          },
          { status: statusCode >= 400 && statusCode < 600 ? statusCode : 500 }
        );
      }
      if (part.type === "text-delta") {
        const chunkText = part.text ?? part.textDelta ?? "";
        if (chunkText.length > 0) {
          firstTextChunk = chunkText;
          break;
        }
      }
    }

    if (!firstTextChunk) {
      return NextResponse.json(
        {
          error: "Failed to gen ui",
          details: "Model returned an empty response. Check your Gemini API key permissions and quota.",
        },
        { status: 502 }
      );
    }

    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();

        try {
          controller.enqueue(encoder.encode(firstTextChunk));

          while (true) {
            const next = await iterator.next();
            if (next.done) break;
            const part = next.value as { type?: string; text?: string; textDelta?: string; error?: unknown };
            if (part.type === "error") {
              controller.error(part.error instanceof Error ? part.error : new Error(String(part.error)));
              return;
            }
            if (part.type === "text-delta") {
              const chunkText = part.text ?? part.textDelta ?? "";
              if (chunkText.length > 0) {
                controller.enqueue(encoder.encode(chunkText));
              }
            }
          }

          controller.close();
        } catch (error) {
          controller.error(error);
        }
      },
    });

        return new Response(stream, {
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-cache",
            Connection: "keep-alive",
          },
        });
      }
    );
  } catch (error) {
    if (error instanceof InputExceedsCapError) {
      return NextResponse.json(
        { error: "INPUT_EXCEEDS_CAP", details: error.message },
        { status: 422 }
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
    return NextResponse.json(
      {
        error: "Failed to gen ui",
        details: error instanceof Error ? error.message : "idk",

      },
      { status: 500 }

    )
  }
}
