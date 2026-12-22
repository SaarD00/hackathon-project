import { NextRequest, NextResponse } from "next/server";
import { fetchQuery } from "convex/nextjs";
import { convexAuthNextjsToken } from "@convex-dev/auth/nextjs/server";
import { api } from "../../../../../convex/_generated/api";
import { getAIConfig } from "@/lib/ai/config";
import { MODEL_PRICING_USD_PER_1M } from "@/lib/ai/pricing";

export async function GET(request: NextRequest) {
  const cfg = getAIConfig();
  if (!cfg.telemetryEnabled) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const limitParam = request.nextUrl.searchParams.get("limit");
  const limit = limitParam ? Math.max(1, Math.min(200, Number(limitParam) || 50)) : 50;

  try {
    let token: string | undefined;
    try {
      token = (await convexAuthNextjsToken()) ?? undefined;
    } catch {
      token = undefined;
    }

    const [summary, generations] = await Promise.all([
      fetchQuery(api.aiTelemetry.getTelemetrySummary, { limit: 200 }, token ? { token } : undefined),
      fetchQuery(api.aiTelemetry.listRecentGenerations, { limit }, token ? { token } : undefined),
    ]);

    return NextResponse.json({
      billingEnabled: false,
      providerMode: cfg.providerMode,
      enablePaidProviders: cfg.enablePaidProviders,
      rateLimits: { rpm: cfg.rpmLimit, rpd: cfg.rpdLimit },
      pricing: MODEL_PRICING_USD_PER_1M,
      summary,
      generations,
    });
  } catch (err) {
    return NextResponse.json({
      billingEnabled: false,
      providerMode: cfg.providerMode,
      enablePaidProviders: cfg.enablePaidProviders,
      rateLimits: { rpm: cfg.rpmLimit, rpd: cfg.rpdLimit },
      pricing: MODEL_PRICING_USD_PER_1M,
      summary: {
        billingEnabled: false,
        totalRequests: 0,
        passedCount: 0,
        escalatedCount: 0,
        refundedCount: 0,
        rateLimitedCount: 0,
        totalInputTokens: 0,
        totalOutputTokens: 0,
        totalThinkingTokens: 0,
        totalCachedTokens: 0,
        cacheHitRate: 0,
        totalSimulatedCostUsd: 0,
        totalSimulatedCredits: 0,
      },
      generations: [],
      warning:
        err instanceof Error
          ? `Convex telemetry unavailable (push schema with npx convex dev --once): ${err.message}`
          : "Convex telemetry unavailable.",
    });
  }
}
