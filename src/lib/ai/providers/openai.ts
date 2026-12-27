import { getAIConfig, OPENAI_MODELS } from "../config";
import type { ImagePayload, TokenUsage } from "../types";
import type { ProviderBuildRequest, ProviderBuildResponse, UIProviderAdapter } from "./types";

const OPENAI_RESPONSES_URL = "https://api.openai.com/v1/responses";
const OPENAI_EMBEDDINGS_URL = "https://api.openai.com/v1/embeddings";

function getOpenAIApiKey(): string {
  if (typeof window !== "undefined") {
    throw new Error("OpenAI API client must only be used server-side.");
  }
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) {
    throw new Error("Missing OPENAI_API_KEY in server environment.");
  }
  return key;
}

export interface OpenAIResponsesResult {
  text: string;
  model: string;
  responseId: string | null;
  usage: TokenUsage;
}

function normalizeOpenAIUsage(raw: Record<string, unknown> | null | undefined): TokenUsage {
  if (!raw) {
    return { inputTokens: 0, outputTokens: 0, thinkingTokens: 0, cachedTokens: 0 };
  }
  const inputDetails = (raw.input_tokens_details ?? null) as Record<string, unknown> | null;
  const outputDetails = (raw.output_tokens_details ?? null) as Record<string, unknown> | null;
  return {
    inputTokens: Math.max(0, Number(raw.input_tokens ?? 0) || 0),
    outputTokens: Math.max(0, Number(raw.output_tokens ?? 0) || 0),
    thinkingTokens: Math.max(0, Number(outputDetails?.reasoning_tokens ?? 0) || 0),
    cachedTokens: Math.max(0, Number(inputDetails?.cached_tokens ?? 0) || 0),
  };
}

/**
 * Calls OpenAI's Responses API with `gpt-6-luna`, supporting both non-streaming
 * and real-time SSE streaming (`onDelta`) plus multimodal image input.
 */
export async function runOpenAIResponses(params: {
  model?: string;
  systemPrompt: string;
  userText: string;
  image?: ImagePayload | null;
  referenceImages?: ImagePayload[] | null;
  maxOutputTokens?: number;
  previousResponseId?: string | null;
  jsonMode?: boolean;
  onDelta?: (chunk: string) => void;
}): Promise<OpenAIResponsesResult> {
  const apiKey = getOpenAIApiKey();
  // Lock generative calls to gpt-6-luna per active account model allowlist
  const model = OPENAI_MODELS.LUNA;

  const content: Array<Record<string, unknown>> = [
    { type: "input_text", text: params.userText },
  ];

  if (params.image?.base64 && params.image.mimeType) {
    content.push({
      type: "input_text",
      text: "[IMAGE 1 — LAYOUT FRAME / WIREFRAME: Use this image strictly for spatial layout, section order, and structure.]",
    });
    content.push({
      type: "input_image",
      image_url: `data:${params.image.mimeType};base64,${params.image.base64}`,
      detail: "high",
    });
  }

  const refs = (params.referenceImages ?? []).filter(
    (r) => r?.base64 && r?.mimeType
  );
  refs.forEach((ref, idx) => {
    content.push({
      type: "input_text",
      text: `[STYLE REFERENCE #${idx + 1}: Extract colors, typography feel, radii, borders, shadows, and component styling ONLY. Do NOT copy its layout.]`,
    });
    content.push({
      type: "input_image",
      image_url: `data:${ref.mimeType};base64,${ref.base64}`,
      detail: "high",
    });
  });

  // Always run gpt-6-luna at maximum capacity (high reasoning, high vision detail, 32K output ceiling)
  const MAX_LUNA_OUTPUT_TOKENS = 32_768;
  const body: Record<string, unknown> = {
    model,
    instructions: params.systemPrompt,
    input: [{ role: "user", content }],
    stream: Boolean(params.onDelta),
    reasoning: { effort: "high" },
    max_output_tokens: Math.max(
      MAX_LUNA_OUTPUT_TOKENS,
      Math.floor(params.maxOutputTokens ?? MAX_LUNA_OUTPUT_TOKENS)
    ),
  };

  if (params.previousResponseId) {
    body.previous_response_id = params.previousResponseId;
  }

  if (params.jsonMode) {
    body.text = { format: { type: "json_object" } };
  }

  const maxAttempts = 2;
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const response = await fetch(OPENAI_RESPONSES_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errText = await response.text().catch(() => "");
        let detail = errText;
        try {
          const parsed = JSON.parse(errText) as { error?: { message?: string } };
          if (parsed?.error?.message) detail = parsed.error.message;
        } catch {
          // Use raw text
        }
        const err = new Error(
          `OpenAI ${response.status}: ${detail || response.statusText}`
        ) as Error & { status?: number };
        err.status = response.status;

        // If the API rejects `reasoning` on this model tier, strip it once and retry cleanly
        if (
          response.status === 400 &&
          body.reasoning &&
          /reasoning|effort|unsupported/i.test(detail) &&
          attempt + 1 < maxAttempts
        ) {
          delete body.reasoning;
          lastError = err;
          continue;
        }

        if ((response.status === 429 || response.status >= 500) && attempt + 1 < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, 650 * (attempt + 1)));
          lastError = err;
          continue;
        }
        throw err;
      }

      if (params.onDelta && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let fullText = "";
        let responseId: string | null = null;
        let usage: TokenUsage = {
          inputTokens: 0,
          outputTokens: 0,
          thinkingTokens: 0,
          cachedTokens: 0,
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          let sepIdx: number;
          while ((sepIdx = buffer.indexOf("\n\n")) !== -1) {
            const rawEvent = buffer.slice(0, sepIdx);
            buffer = buffer.slice(sepIdx + 2);

            let eventType = "";
            const dataLines: string[] = [];
            for (const line of rawEvent.split("\n")) {
              if (line.startsWith("event:")) {
                eventType = line.slice(6).trim();
              } else if (line.startsWith("data:")) {
                dataLines.push(line.slice(5).trim());
              }
            }

            if (dataLines.length === 0) continue;
            const joined = dataLines.join("\n");
            if (joined === "[DONE]") continue;

            let parsed: Record<string, unknown>;
            try {
              parsed = JSON.parse(joined) as Record<string, unknown>;
            } catch {
              continue;
            }

            const kind = String(parsed.type ?? eventType);
            if (kind === "response.output_text.delta" && typeof parsed.delta === "string") {
              fullText += parsed.delta;
              params.onDelta(parsed.delta);
            } else if (kind === "response.completed") {
              const respObj = parsed.response as Record<string, unknown> | undefined;
              if (typeof respObj?.id === "string") responseId = respObj.id;
              if (respObj?.usage && typeof respObj.usage === "object") {
                usage = normalizeOpenAIUsage(respObj.usage as Record<string, unknown>);
              }
            } else if (kind === "response.created") {
              const respObj = parsed.response as Record<string, unknown> | undefined;
              if (typeof respObj?.id === "string") responseId = respObj.id;
            } else if (kind === "error" || kind === "response.failed") {
              const errObj = (parsed.error ?? (parsed.response as Record<string, unknown> | undefined)?.error) as
                | { message?: string }
                | undefined;
              throw new Error(errObj?.message || "OpenAI streaming response failed.");
            }
          }
        }

        return { text: fullText, model, responseId, usage };
      }

      // Non-streaming JSON response
      const data = (await response.json()) as {
        id?: string;
        output_text?: string;
        output?: Array<{
          type?: string;
          content?: Array<{ type?: string; text?: string }>;
        }>;
        usage?: Record<string, unknown>;
      };

      let text = typeof data.output_text === "string" ? data.output_text : "";
      if (!text && Array.isArray(data.output)) {
        const chunks: string[] = [];
        for (const item of data.output) {
          if (item?.type === "message" && Array.isArray(item.content)) {
            for (const part of item.content) {
              if (part?.type === "output_text" && typeof part.text === "string") {
                chunks.push(part.text);
              }
            }
          }
        }
        text = chunks.join("");
      }

      return {
        text,
        model,
        responseId: typeof data.id === "string" ? data.id : null,
        usage: normalizeOpenAIUsage(data.usage),
      };
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt + 1 >= maxAttempts) throw lastError;
    }
  }

  throw lastError ?? new Error("OpenAI request failed.");
}

/**
 * Generates vector embeddings using one of the two allowed embedding models:
 * - `text-embedding-3-small` (default)
 * - `text-embedding-ada-002`
 */
export async function createOpenAIEmbedding(params: {
  input: string | string[];
  model?: "text-embedding-3-small" | "text-embedding-ada-002";
}): Promise<number[][]> {
  const apiKey = getOpenAIApiKey();
  const model = params.model ?? OPENAI_MODELS.EMBED_SMALL;

  const response = await fetch(OPENAI_EMBEDDINGS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model, input: params.input }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`OpenAI Embeddings ${response.status}: ${errText || response.statusText}`);
  }

  const data = (await response.json()) as {
    data?: Array<{ embedding: number[] }>;
  };
  return (data.data ?? []).map((item) => item.embedding);
}

/**
 * Active OpenAI adapter locked to the allowed account models.
 */
export const openaiAdapter: UIProviderAdapter = {
  provider: "openai",
  supportedModels: [OPENAI_MODELS.LUNA] as const,

  isEnabled(): boolean {
    const cfg = getAIConfig();
    return (
      (cfg.providerMode === "openai-luna" || cfg.enablePaidProviders) &&
      Boolean(process.env.OPENAI_API_KEY?.trim())
    );
  },

  async generate(request: ProviderBuildRequest): Promise<ProviderBuildResponse> {
    if (!this.isEnabled()) {
      throw new Error(
        "OpenAI adapter is disabled. Set OPENAI_API_KEY and AI_PROVIDER_MODE=openai-luna to enable."
      );
    }
    const res = await runOpenAIResponses({
      model: OPENAI_MODELS.LUNA,
      systemPrompt: request.systemPrompt,
      userText: request.userPrompt,
      image: request.image,
      maxOutputTokens: request.maxOutputTokens,
    });
    return {
      text: res.text,
      model: res.model,
      interactionId: res.responseId,
      usage: res.usage,
    };
  },
};
