import { getAuthUserId } from "@convex-dev/auth/server";
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const logGeneration = mutation({
  args: {
    projectId: v.optional(v.id("projects")),
    model: v.string(),
    stage: v.string(),
    mode: v.string(),
    routeReason: v.string(),
    inputTokens: v.number(),
    outputTokens: v.number(),
    thinkingTokens: v.number(),
    cachedTokens: v.number(),
    latencyMs: v.number(),
    validationPassed: v.boolean(),
    escalated: v.boolean(),
    status: v.string(),
    refunded: v.boolean(),
    simulatedCostUsd: v.number(),
    simulatedCredits: v.number(),
    billingEnabled: v.boolean(),
    interactionId: v.optional(v.string()),
    errorCode: v.optional(v.string()),
    createdAt: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    const id = await ctx.db.insert("aiGenerations", {
      ...args,
      userId: userId ?? undefined,
    });
    return id;
  },
});

export const listRecentGenerations = query({
  args: {
    limit: v.optional(v.number()),
    projectId: v.optional(v.id("projects")),
  },
  handler: async (ctx, { limit = 50, projectId }) => {
    const safeLimit = Math.max(1, Math.min(200, Math.floor(limit)));
    if (projectId) {
      const rows = await ctx.db
        .query("aiGenerations")
        .withIndex("by_projectId", (q) => q.eq("projectId", projectId))
        .collect();
      return rows.sort((a, b) => b.createdAt - a.createdAt).slice(0, safeLimit);
    }
    return await ctx.db
      .query("aiGenerations")
      .withIndex("by_createdAt")
      .order("desc")
      .take(safeLimit);
  },
});

export const getTelemetrySummary = query({
  args: {
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { limit = 200 }) => {
    const safeLimit = Math.max(1, Math.min(500, Math.floor(limit)));
    const rows = await ctx.db
      .query("aiGenerations")
      .withIndex("by_createdAt")
      .order("desc")
      .take(safeLimit);

    let totalInputTokens = 0;
    let totalOutputTokens = 0;
    let totalThinkingTokens = 0;
    let totalCachedTokens = 0;
    let totalSimulatedCostUsd = 0;
    let totalSimulatedCredits = 0;
    let escalatedCount = 0;
    let refundedCount = 0;
    let passedCount = 0;
    let rateLimitedCount = 0;

    for (const r of rows) {
      totalInputTokens += r.inputTokens;
      totalOutputTokens += r.outputTokens;
      totalThinkingTokens += r.thinkingTokens;
      totalCachedTokens += r.cachedTokens;
      totalSimulatedCostUsd += r.simulatedCostUsd;
      totalSimulatedCredits += r.simulatedCredits;
      if (r.escalated) escalatedCount += 1;
      if (r.refunded) refundedCount += 1;
      if (r.validationPassed) passedCount += 1;
      if (r.status === "rate_limited") rateLimitedCount += 1;
    }

    const totalRequests = rows.length;
    const cacheHitRate =
      totalInputTokens > 0 ? totalCachedTokens / totalInputTokens : 0;

    return {
      billingEnabled: false,
      totalRequests,
      passedCount,
      escalatedCount,
      refundedCount,
      rateLimitedCount,
      totalInputTokens,
      totalOutputTokens,
      totalThinkingTokens,
      totalCachedTokens,
      cacheHitRate: Number(cacheHitRate.toFixed(4)),
      totalSimulatedCostUsd: Number(totalSimulatedCostUsd.toFixed(6)),
      totalSimulatedCredits: Number(totalSimulatedCredits.toFixed(4)),
    };
  },
});

export const checkAndConsumeRateLimit = mutation({
  args: {
    projectKey: v.string(),
    rpmLimit: v.number(),
    rpdLimit: v.number(),
  },
  handler: async (ctx, { projectKey, rpmLimit, rpdLimit }) => {
    const now = Date.now();
    const minuteWindow = Math.floor(now / 60_000);
    const dayWindow = Math.floor(now / 86_400_000);

    const rpmKey = `${projectKey}:rpm:${minuteWindow}`;
    const rpdKey = `${projectKey}:rpd:${dayWindow}`;

    const [rpmRow, rpdRow] = await Promise.all([
      ctx.db
        .query("aiRateLimits")
        .withIndex("by_bucketKey", (q) => q.eq("bucketKey", rpmKey))
        .first(),
      ctx.db
        .query("aiRateLimits")
        .withIndex("by_bucketKey", (q) => q.eq("bucketKey", rpdKey))
        .first(),
    ]);

    const currentRpm = rpmRow ? rpmRow.count : 0;
    const currentRpd = rpdRow ? rpdRow.count : 0;

    if (currentRpm >= rpmLimit) {
      const retryAfterMs = (minuteWindow + 1) * 60_000 - now;
      return {
        allowed: false,
        reason: "rpm_exceeded" as const,
        retryAfterMs: Math.max(1_000, retryAfterMs),
        remainingRpm: 0,
        remainingRpd: Math.max(0, rpdLimit - currentRpd),
      };
    }

    if (currentRpd >= rpdLimit) {
      const retryAfterMs = (dayWindow + 1) * 86_400_000 - now;
      return {
        allowed: false,
        reason: "rpd_exceeded" as const,
        retryAfterMs: Math.max(60_000, retryAfterMs),
        remainingRpm: Math.max(0, rpmLimit - currentRpm),
        remainingRpd: 0,
      };
    }

    if (rpmRow) {
      await ctx.db.patch(rpmRow._id, { count: currentRpm + 1 });
    } else {
      await ctx.db.insert("aiRateLimits", {
        bucketKey: rpmKey,
        count: 1,
        expiresAt: (minuteWindow + 2) * 60_000,
      });
    }

    if (rpdRow) {
      await ctx.db.patch(rpdRow._id, { count: currentRpd + 1 });
    } else {
      await ctx.db.insert("aiRateLimits", {
        bucketKey: rpdKey,
        count: 1,
        expiresAt: (dayWindow + 2) * 86_400_000,
      });
    }

    return {
      allowed: true,
      reason: "ok" as const,
      retryAfterMs: 0,
      remainingRpm: Math.max(0, rpmLimit - currentRpm - 1),
      remainingRpd: Math.max(0, rpdLimit - currentRpd - 1),
    };
  },
});
