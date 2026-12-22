import { getAIConfig } from "../config";
import type { ProviderBuildRequest, ProviderBuildResponse, UIProviderAdapter } from "./types";

/**
 * Stubbed Anthropic adapter for future paid-tier routing:
 * - claude-sonnet-5-6
 * - claude-opus-5-6
 *
 * Strictly inactive unless ENABLE_PAID_PROVIDERS=true, AI_PROVIDER_MODE=paid-hybrid,
 * AND ANTHROPIC_API_KEY is configured server-side.
 */
export const anthropicAdapter: UIProviderAdapter = {
  provider: "anthropic",
  supportedModels: ["claude-sonnet-5-6", "claude-opus-5-6"] as const,

  isEnabled(): boolean {
    const cfg = getAIConfig();
    return cfg.enablePaidProviders && Boolean(process.env.ANTHROPIC_API_KEY);
  },

  async generate(request: ProviderBuildRequest): Promise<ProviderBuildResponse> {
    if (!this.isEnabled()) {
      throw new Error(
        `Anthropic adapter is disabled in dev mode (requested ${request.model}). Set ENABLE_PAID_PROVIDERS=true, AI_PROVIDER_MODE=paid-hybrid, and ANTHROPIC_API_KEY to enable.`
      );
    }
    throw new Error(
      `Anthropic adapter stub for ${request.model} is not yet activated. Keep AI_PROVIDER_MODE="gemini-dev" until paid-tier rollout.`
    );
  },
};
