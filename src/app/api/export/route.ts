import { ProjectQuery } from "@/convex/query.config";
import {
  executeWithBackoffAndFallback,
  extractInteractionText,
  getGeminiClient,
} from "@/lib/ai/client";
import { GEMINI_MODELS, getAIConfig } from "@/lib/ai/config";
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

    const ai = getGeminiClient();
    const cfg = getAIConfig();

    const { value: rawText } = await executeWithBackoffAndFallback(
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
            max_output_tokens: 16384,
          },
          api_version: cfg.apiVersion,
        });
        return extractInteractionText(interaction);
      }
    );

    const cleaned = rawText
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    const parsed = JSON.parse(cleaned) as { pages?: ExportPageInput[] };
    if (!parsed?.pages || !Array.isArray(parsed.pages)) {
      throw new Error("Invalid AI export response structure");
    }

    return NextResponse.json({ pages: parsed.pages });
  } catch (error) {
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
