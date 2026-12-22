import { getAIConfig } from "../config";
import type { ProviderBuildRequest, ProviderBuildResponse, UIProviderAdapter } from "./types";

/**
 * Stubbed OpenAI adapter for future paid-tier routing:
 * - gpt-6.1-terra
 * - gpt-6.2-sol
 *
 * Strictly inactive unless ENABLE_PAID_PROVIDERS=true, AI_PROVIDER_MODE=paid-hybrid,
 * AND OPENAI_API_KEY is configured server-side.
 */
export const openaiAdapter: UIProviderAdapter = {
  provider: "openai",
  supportedModels: ["gpt-6.1-terra", "gpt-6.2-sol"] as const,

  isEnabled(): boolean {
    const cfg = getAIConfig();
    return cfg.enablePaidProviders && Boolean(process.env.OPENAI_API_KEY);
  },

  async generate(request: ProviderBuildRequest): Promise<ProviderBuildResponse> {
    if (!this.isEnabled()) {
      throw new Error(
        `OpenAI adapter is disabled in dev mode (requested ${request.model}). Set ENABLE_PAID_PROVIDERS=true, AI_PROVIDER_MODE=paid-hybrid, and OPENAI_API_KEY to enable.`
      );
    }
    throw new Error(
      `OpenAI adapter stub for ${request.model} is not yet activated. Keep AI_PROVIDER_MODE="gemini-dev" until paid-tier rollout.`
    );
  },
};
