import type { ImagePayload, TokenUsage } from "../types";

export interface ProviderBuildRequest {
  model: string;
  systemPrompt: string;
  userPrompt: string;
  image?: ImagePayload | null;
  maxOutputTokens: number;
  temperature: number;
  previousInteractionId?: string | null;
}

export interface ProviderBuildResponse {
  text: string;
  model: string;
  interactionId: string | null;
  usage: TokenUsage;
}

export interface UIProviderAdapter {
  readonly provider: "anthropic" | "openai";
  readonly supportedModels: readonly string[];
  isEnabled(): boolean;
  generate(request: ProviderBuildRequest): Promise<ProviderBuildResponse>;
}
