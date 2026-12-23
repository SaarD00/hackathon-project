import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { Doc, Id } from "./_generated/dataModel";
import { mutation, MutationCtx, query } from "./_generated/server";

// Stored as integer sub-credits (25 sub-credits = 1 display cr at 4x multiplier).
// Free tier: 1,000 sub-credits = 40 display cr.
const FREE_MONTHLY_CREDITS = 1_000;
const FREE_ROLLOVER_LIMIT = 1_000;

function assertInternalBillingSecret(provided: string): void {
  const expected = process.env.INTERNAL_BILLING_SECRET?.trim();
  if (!expected || !provided || provided.length !== expected.length) {
    throw new Error("Unauthorized billing mutation.");
  }
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ provided.charCodeAt(i);
  }
  if (diff !== 0) {
    throw new Error("Unauthorized billing mutation.");
  }
}

async function getOrCreateAccountSubscriptionRow(
  ctx: MutationCtx,
  userId: Id<"users">
): Promise<Doc<"subscriptions">> {
  const existing = await ctx.db
    .query("subscriptions")
    .withIndex("by_userId", (q) => q.eq("userId", userId))
    .first();

  if (existing) return existing;

  const now = Date.now();
  const subId = await ctx.db.insert("subscriptions", {
    userId,
    planCode: "free",
    status: "free",
    creditsBalance: FREE_MONTHLY_CREDITS,
    topUpBalance: 0,
    creditsGrantPerPeriod: FREE_MONTHLY_CREDITS,
    creditsRolloverLimit: FREE_ROLLOVER_LIMIT,
    updatedAt: now,
  });

  const created = await ctx.db.get(subId);
  if (!created) {
    throw new Error("Failed to initialize user credit account.");
  }
  return created;
}

/**
 * Auth-scoped entitlement check via `getAuthUserId(ctx)`.
 * Accepts optional `userId` only for legacy preload call compatibility — NEVER trusts it.
 */
export const hasEntitlement = query({
  args: { userId: v.optional(v.id("users")) },
  handler: async (ctx) => {
    const authUserId = await getAuthUserId(ctx);
    if (!authUserId) return false;

    const now = Date.now();
    const subs = await ctx.db
      .query("subscriptions")
      .withIndex("by_userId", (q) => q.eq("userId", authUserId))
      .collect();

    for (const sub of subs) {
      const status = String(sub.status || "").toLowerCase();
      const plan = String(sub.planCode || "free").toLowerCase();
      const periodOk = sub.currentPeriodEnd == null || sub.currentPeriodEnd > now;
      if ((status === "active" || status === "trialing") && plan !== "free" && periodOk) {
        return true;
      }
    }
    return false;
  },
});

/**
 * Auth-scoped live two-bucket credit balance query for Navbar & /billing UI.
 */
export const getCreditBalance = query({
  args: {},
  handler: async (ctx) => {
    const authUserId = await getAuthUserId(ctx);
    if (!authUserId) {
      return null;
    }

    const sub = await ctx.db
      .query("subscriptions")
      .withIndex("by_userId", (q) => q.eq("userId", authUserId))
      .first();

    if (!sub) {
      return {
        plan: "free" as const,
        monthlyCredits: FREE_MONTHLY_CREDITS,
        topUpCredits: 0,
        total: FREE_MONTHLY_CREDITS,
        rolloverLimit: FREE_ROLLOVER_LIMIT,
        currentPeriodEnd: null,
        status: "free",
        hasPolarCustomer: false,
      };
    }

    const monthlyCredits = Math.max(0, sub.creditsBalance ?? 0);
    const topUpCredits = Math.max(0, sub.topUpBalance ?? 0);
    const rawPlan = (sub.planCode || "free").toLowerCase();
    const plan =
      rawPlan === "creator" || rawPlan === "pro" || rawPlan === "studio"
        ? rawPlan
        : ("free" as const);

    return {
      plan,
      monthlyCredits,
      topUpCredits,
      total: monthlyCredits + topUpCredits,
      rolloverLimit: sub.creditsRolloverLimit ?? FREE_ROLLOVER_LIMIT,
      currentPeriodEnd: sub.currentPeriodEnd ?? null,
      status: sub.status || "free",
      hasPolarCustomer: Boolean(sub.polarCustomerId),
    };
  },
});

/**
 * Auth-scoped helper for `/api/billing/portal` to look up stored Polar customer ID.
 */
export const getMySubscriptionForPortal = query({
  args: {},
  handler: async (ctx) => {
    const authUserId = await getAuthUserId(ctx);
    if (!authUserId) return null;

    const sub = await ctx.db
      .query("subscriptions")
      .withIndex("by_userId", (q) => q.eq("userId", authUserId))
      .first();

    if (!sub) return null;
    return {
      polarCustomerId: sub.polarCustomerId ?? null,
      polarSubscriptionId: sub.polarSubscriptionId ?? null,
      planCode: sub.planCode ?? "free",
      status: sub.status,
    };
  },
});

/**
 * Secret-guarded subscription state reconciliation from Polar webhooks.
 * Reconciles by `polarSubscriptionId` OR `userId` so duplicate rows are never created.
 * Preserves `creditsBalance`, `topUpBalance`, and `lastGrantCursor` across switches/out-of-order events.
 */
export const upsertFromPolar = mutation({
  args: {
    serverSecret: v.string(),
    userId: v.id("users"),
    polarCustomerId: v.string(),
    polarSubscriptionId: v.string(),
    productId: v.optional(v.string()),
    priceId: v.optional(v.string()),
    planCode: v.union(
      v.literal("free"),
      v.literal("creator"),
      v.literal("pro"),
      v.literal("studio")
    ),
    status: v.string(),
    currentPeriodEnd: v.optional(v.number()),
    trialEndsAt: v.optional(v.number()),
    cancelAt: v.optional(v.number()),
    canceledAt: v.optional(v.number()),
    seats: v.optional(v.number()),
    metadata: v.optional(v.any()),
    creditsGrantPerPeriod: v.number(),
    creditsRolloverLimit: v.number(),
  },
  handler: async (ctx, args) => {
    assertInternalBillingSecret(args.serverSecret);
    const now = Date.now();

    let existing = await ctx.db
      .query("subscriptions")
      .withIndex("by_polarSubscriptionId", (q) =>
        q.eq("polarSubscriptionId", args.polarSubscriptionId)
      )
      .first();

    if (!existing) {
      existing = await ctx.db
        .query("subscriptions")
        .withIndex("by_userId", (q) => q.eq("userId", args.userId))
        .first();
    }

    const normalizedStatus = args.status.trim().toLowerCase();
    const isRevoked = normalizedStatus === "revoked";

    if (existing) {
      const prevMonthly = Math.max(0, existing.creditsBalance ?? 0);
      const preservedTopUp = Math.max(0, existing.topUpBalance ?? 0);
      const nextMonthly = isRevoked ? 0 : prevMonthly;

      await ctx.db.patch(existing._id, {
        userId: args.userId,
        polarCustomerId: args.polarCustomerId,
        polarSubscriptionId: args.polarSubscriptionId,
        productId: args.productId,
        priceId: args.priceId,
        planCode: isRevoked ? "free" : args.planCode,
        status: normalizedStatus,
        currentPeriodEnd: args.currentPeriodEnd,
        trialEndsAt: args.trialEndsAt,
        cancelAt: args.cancelAt,
        canceledAt: args.canceledAt,
        seats: args.seats,
        metadata: args.metadata,
        creditsBalance: nextMonthly,
        topUpBalance: preservedTopUp,
        creditsGrantPerPeriod: isRevoked ? FREE_MONTHLY_CREDITS : args.creditsGrantPerPeriod,
        creditsRolloverLimit: isRevoked ? FREE_ROLLOVER_LIMIT : args.creditsRolloverLimit,
        updatedAt: now,
      });

      if (isRevoked && prevMonthly > 0) {
        const revokeKey = `revoke:${args.polarSubscriptionId}:${args.canceledAt ?? now}`;
        const existingRevoke = await ctx.db
          .query("creditsLedger")
          .withIndex("by_idempotencyKey", (q) => q.eq("idempotencyKey", revokeKey))
          .first();
        if (!existingRevoke) {
          await ctx.db.insert("creditsLedger", {
            userId: args.userId,
            subscriptionId: existing._id,
            amount: prevMonthly,
            deltaMonthly: -prevMonthly,
            deltaTopUp: 0,
            type: "revoke",
            reason: "polar_subscription_revoked",
            idempotencyKey: revokeKey,
            createdAt: now,
          });
        }
      }

      return { subscriptionId: existing._id, created: false };
    }

    const insertedId = await ctx.db.insert("subscriptions", {
      userId: args.userId,
      polarCustomerId: args.polarCustomerId,
      polarSubscriptionId: args.polarSubscriptionId,
      productId: args.productId,
      priceId: args.priceId,
      planCode: isRevoked ? "free" : args.planCode,
      status: normalizedStatus,
      currentPeriodEnd: args.currentPeriodEnd,
      trialEndsAt: args.trialEndsAt,
      cancelAt: args.cancelAt,
      canceledAt: args.canceledAt,
      seats: args.seats,
      metadata: args.metadata,
      creditsBalance: 0,
      topUpBalance: 0,
      creditsGrantPerPeriod: isRevoked ? FREE_MONTHLY_CREDITS : args.creditsGrantPerPeriod,
      creditsRolloverLimit: isRevoked ? FREE_ROLLOVER_LIMIT : args.creditsRolloverLimit,
      updatedAt: now,
    });

    return { subscriptionId: insertedId, created: true };
  },
});

/**
 * Secret-guarded idempotent subscription cycle credit grant.
 * Checks both `creditsLedger.by_idempotencyKey` AND `sub.lastGrantCursor` so duplicate
 * `subscription.active` + `order.paid` events for the same cycle never double-grant.
 * Caps `creditsBalance` at `creditsRolloverLimit` and NEVER modifies `topUpBalance`.
 */
export const grantCreditsIfNeeded = mutation({
  args: {
    serverSecret: v.string(),
    userId: v.id("users"),
    polarSubscriptionId: v.optional(v.string()),
    grantAmount: v.number(),
    rolloverLimit: v.number(),
    idempotencyKey: v.string(),
    grantCursor: v.string(),
    reason: v.optional(v.string()),
    meta: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    assertInternalBillingSecret(args.serverSecret);

    const dupLedger = await ctx.db
      .query("creditsLedger")
      .withIndex("by_idempotencyKey", (q) => q.eq("idempotencyKey", args.idempotencyKey))
      .first();
    if (dupLedger) {
      return { granted: false, reason: "duplicate_idempotency_key" as const };
    }

    let sub: Doc<"subscriptions"> | null = null;
    if (args.polarSubscriptionId) {
      sub = await ctx.db
        .query("subscriptions")
        .withIndex("by_polarSubscriptionId", (q) =>
          q.eq("polarSubscriptionId", args.polarSubscriptionId)
        )
        .first();
    }
    if (!sub) {
      sub = await getOrCreateAccountSubscriptionRow(ctx, args.userId);
    }

    if (sub.lastGrantCursor && sub.lastGrantCursor === args.grantCursor) {
      return { granted: false, reason: "duplicate_cycle_cursor" as const };
    }

    const currentMonthly = Math.max(0, sub.creditsBalance ?? 0);
    const grant = Math.max(0, Math.floor(args.grantAmount));
    const cap = Math.max(grant, Math.floor(args.rolloverLimit));
    const nextMonthly = Math.min(cap, currentMonthly + grant);
    const deltaMonthly = nextMonthly - currentMonthly;
    const now = Date.now();

    await ctx.db.patch(sub._id, {
      creditsBalance: nextMonthly,
      lastGrantCursor: args.grantCursor,
      updatedAt: now,
    });

    await ctx.db.insert("creditsLedger", {
      userId: args.userId,
      subscriptionId: sub._id,
      amount: grant,
      deltaMonthly,
      deltaTopUp: 0,
      type: "grant",
      reason: args.reason ?? "subscription_cycle_grant",
      idempotencyKey: args.idempotencyKey,
      meta: args.meta,
      createdAt: now,
    });

    return {
      granted: true,
      deltaMonthly,
      creditsBalance: nextMonthly,
      topUpBalance: Math.max(0, sub.topUpBalance ?? 0),
    };
  },
});

/**
 * Secret-guarded idempotent permanent top-up credit grant.
 * Stacks into `topUpBalance` and is never wiped by monthly subscription resets.
 */
export const grantTopUpCredits = mutation({
  args: {
    serverSecret: v.string(),
    userId: v.id("users"),
    polarCustomerId: v.optional(v.string()),
    credits: v.number(),
    idempotencyKey: v.string(),
    reason: v.optional(v.string()),
    meta: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    assertInternalBillingSecret(args.serverSecret);

    const dupLedger = await ctx.db
      .query("creditsLedger")
      .withIndex("by_idempotencyKey", (q) => q.eq("idempotencyKey", args.idempotencyKey))
      .first();
    if (dupLedger) {
      return { granted: false, reason: "duplicate_idempotency_key" as const };
    }

    const sub = await getOrCreateAccountSubscriptionRow(ctx, args.userId);
    const addCredits = Math.max(0, Math.floor(args.credits));
    const currentTopUp = Math.max(0, sub.topUpBalance ?? 0);
    const nextTopUp = currentTopUp + addCredits;
    const now = Date.now();

    await ctx.db.patch(sub._id, {
      topUpBalance: nextTopUp,
      ...(args.polarCustomerId && !sub.polarCustomerId
        ? { polarCustomerId: args.polarCustomerId }
        : {}),
      updatedAt: now,
    });

    await ctx.db.insert("creditsLedger", {
      userId: args.userId,
      subscriptionId: sub._id,
      amount: addCredits,
      deltaMonthly: 0,
      deltaTopUp: addCredits,
      type: "topup",
      reason: args.reason ?? "polar_topup_purchase",
      idempotencyKey: args.idempotencyKey,
      meta: args.meta,
      createdAt: now,
    });

    return {
      granted: true,
      topUpBalance: nextTopUp,
      total: Math.max(0, sub.creditsBalance ?? 0) + nextTopUp,
    };
  },
});

/**
 * Secret-guarded atomic two-bucket credit reservation/debit.
 * Always drains `creditsBalance` (monthly) first, then `topUpBalance` (permanent).
 */
export const consumeCredits = mutation({
  args: {
    serverSecret: v.string(),
    userId: v.id("users"),
    amount: v.number(),
    idempotencyKey: v.string(),
    reason: v.optional(v.string()),
    meta: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    assertInternalBillingSecret(args.serverSecret);

    const needed = Math.max(1, Math.floor(args.amount));
    const existing = await ctx.db
      .query("creditsLedger")
      .withIndex("by_idempotencyKey", (q) => q.eq("idempotencyKey", args.idempotencyKey))
      .first();

    const sub = await getOrCreateAccountSubscriptionRow(ctx, args.userId);
    const currentMonthly = Math.max(0, sub.creditsBalance ?? 0);
    const currentTopUp = Math.max(0, sub.topUpBalance ?? 0);

    if (existing) {
      return {
        ok: true as const,
        duplicate: true,
        debitMonthly: Math.abs(existing.deltaMonthly),
        debitTopUp: Math.abs(existing.deltaTopUp),
        balance: currentMonthly + currentTopUp,
        subscriptionId: sub._id,
      };
    }

    if (currentMonthly + currentTopUp < needed) {
      return {
        ok: false as const,
        duplicate: false,
        debitMonthly: 0,
        debitTopUp: 0,
        balance: currentMonthly + currentTopUp,
        subscriptionId: sub._id,
      };
    }

    const debitMonthly = Math.min(currentMonthly, needed);
    const debitTopUp = needed - debitMonthly;
    const nextMonthly = currentMonthly - debitMonthly;
    const nextTopUp = currentTopUp - debitTopUp;
    const now = Date.now();

    await ctx.db.patch(sub._id, {
      creditsBalance: nextMonthly,
      topUpBalance: nextTopUp,
      updatedAt: now,
    });

    await ctx.db.insert("creditsLedger", {
      userId: args.userId,
      subscriptionId: sub._id,
      amount: needed,
      deltaMonthly: -debitMonthly,
      deltaTopUp: -debitTopUp,
      type: "consume",
      reason: args.reason ?? "ai_generation",
      idempotencyKey: args.idempotencyKey,
      meta: args.meta,
      createdAt: now,
    });

    return {
      ok: true as const,
      duplicate: false,
      debitMonthly,
      debitTopUp,
      balance: nextMonthly + nextTopUp,
      subscriptionId: sub._id,
    };
  },
});

/**
 * Secret-guarded atomic credit refund restoring the exact `debitMonthly` & `debitTopUp` split.
 */
export const refundCredits = mutation({
  args: {
    serverSecret: v.string(),
    userId: v.id("users"),
    debitMonthly: v.number(),
    debitTopUp: v.number(),
    idempotencyKey: v.string(),
    consumeIdempotencyKey: v.optional(v.string()),
    reason: v.optional(v.string()),
    meta: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    assertInternalBillingSecret(args.serverSecret);

    const existingRefund = await ctx.db
      .query("creditsLedger")
      .withIndex("by_idempotencyKey", (q) => q.eq("idempotencyKey", args.idempotencyKey))
      .first();

    const sub = await getOrCreateAccountSubscriptionRow(ctx, args.userId);
    const currentMonthly = Math.max(0, sub.creditsBalance ?? 0);
    const currentTopUp = Math.max(0, sub.topUpBalance ?? 0);

    if (existingRefund) {
      return {
        refunded: false,
        duplicate: true,
        balance: currentMonthly + currentTopUp,
      };
    }

    if (args.consumeIdempotencyKey) {
      const originalConsume = await ctx.db
        .query("creditsLedger")
        .withIndex("by_idempotencyKey", (q) =>
          q.eq("idempotencyKey", args.consumeIdempotencyKey!)
        )
        .first();
      if (!originalConsume) {
        return {
          refunded: false,
          duplicate: false,
          balance: currentMonthly + currentTopUp,
        };
      }
    }

    const restoreMonthly = Math.max(0, Math.floor(args.debitMonthly));
    const restoreTopUp = Math.max(0, Math.floor(args.debitTopUp));
    const totalRestore = restoreMonthly + restoreTopUp;
    if (totalRestore === 0) {
      return {
        refunded: false,
        duplicate: false,
        balance: currentMonthly + currentTopUp,
      };
    }

    const nextMonthly = currentMonthly + restoreMonthly;
    const nextTopUp = currentTopUp + restoreTopUp;
    const now = Date.now();

    await ctx.db.patch(sub._id, {
      creditsBalance: nextMonthly,
      topUpBalance: nextTopUp,
      updatedAt: now,
    });

    await ctx.db.insert("creditsLedger", {
      userId: args.userId,
      subscriptionId: sub._id,
      amount: totalRestore,
      deltaMonthly: restoreMonthly,
      deltaTopUp: restoreTopUp,
      type: "refund",
      reason: args.reason ?? "ai_generation_failed_refund",
      idempotencyKey: args.idempotencyKey,
      meta: args.meta,
      createdAt: now,
    });

    return {
      refunded: true,
      duplicate: false,
      balance: nextMonthly + nextTopUp,
    };
  },
});

/**
 * Secret-guarded atomic post-generation settlement (`settle:${requestId}`).
 * Refunds unused reserved sub-credits to `topUpBalance` FIRST, then `creditsBalance`.
 * Always inserts a `"settle"` audit ledger row even when `refundSub === 0` so
 * `rawAiCostUsd`, `capOverflow`, and `overflowUsd` remain logged for margin auditing.
 */
export const settleCredits = mutation({
  args: {
    serverSecret: v.string(),
    userId: v.id("users"),
    idempotencyKey: v.string(),
    consumeIdempotencyKey: v.optional(v.string()),
    reserveCapSub: v.number(),
    billedSub: v.number(),
    refundSub: v.number(),
    debitMonthly: v.number(),
    debitTopUp: v.number(),
    rawAiCostUsd: v.number(),
    capOverflow: v.boolean(),
    overflowUsd: v.number(),
    reason: v.optional(v.string()),
    meta: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    assertInternalBillingSecret(args.serverSecret);

    const existingSettle = await ctx.db
      .query("creditsLedger")
      .withIndex("by_idempotencyKey", (q) => q.eq("idempotencyKey", args.idempotencyKey))
      .first();

    const sub = await getOrCreateAccountSubscriptionRow(ctx, args.userId);
    const currentMonthly = Math.max(0, sub.creditsBalance ?? 0);
    const currentTopUp = Math.max(0, sub.topUpBalance ?? 0);

    if (existingSettle) {
      return {
        settled: false,
        duplicate: true,
        refundMonthly: existingSettle.deltaMonthly,
        refundTopUp: existingSettle.deltaTopUp,
        balance: currentMonthly + currentTopUp,
      };
    }

    if (args.consumeIdempotencyKey) {
      const originalConsume = await ctx.db
        .query("creditsLedger")
        .withIndex("by_idempotencyKey", (q) =>
          q.eq("idempotencyKey", args.consumeIdempotencyKey!)
        )
        .first();
      if (!originalConsume) {
        return {
          settled: false,
          duplicate: false,
          refundMonthly: 0,
          refundTopUp: 0,
          balance: currentMonthly + currentTopUp,
        };
      }
    }

    const safeDebitTopUp = Math.max(0, Math.floor(args.debitTopUp));
    const safeDebitMonthly = Math.max(0, Math.floor(args.debitMonthly));
    const maxRefundable = safeDebitTopUp + safeDebitMonthly;
    const safeRefund = Math.min(
      maxRefundable,
      Math.max(0, Math.floor(args.refundSub))
    );

    // Refund permanent topUpBalance FIRST, then monthly creditsBalance
    const refundTopUp = Math.min(safeRefund, safeDebitTopUp);
    const refundMonthly = Math.max(0, safeRefund - refundTopUp);
    const nextTopUp = currentTopUp + refundTopUp;
    const nextMonthly = currentMonthly + refundMonthly;
    const now = Date.now();

    if (refundTopUp > 0 || refundMonthly > 0) {
      await ctx.db.patch(sub._id, {
        creditsBalance: nextMonthly,
        topUpBalance: nextTopUp,
        updatedAt: now,
      });
    }

    // Always write a settlement audit row even when refund is 0
    await ctx.db.insert("creditsLedger", {
      userId: args.userId,
      subscriptionId: sub._id,
      amount: safeRefund,
      deltaMonthly: refundMonthly,
      deltaTopUp: refundTopUp,
      type: "settle",
      reason: args.reason ?? "ai_generation_settle",
      idempotencyKey: args.idempotencyKey,
      meta: {
        ...(args.meta && typeof args.meta === "object" ? args.meta : {}),
        reserveCapSub: Math.max(0, Math.floor(args.reserveCapSub)),
        billedSub: Math.max(0, Math.floor(args.billedSub)),
        refundSub: safeRefund,
        rawAiCostUsd: args.rawAiCostUsd,
        capOverflow: args.capOverflow,
        overflowUsd: args.overflowUsd,
      },
      createdAt: now,
    });

    return {
      settled: true,
      duplicate: false,
      refundMonthly,
      refundTopUp,
      balance: nextMonthly + nextTopUp,
    };
  },
});

/**
 * Secret-guarded reconciliation called by `/api/billing/sync` when Polar reports
 * zero active subscriptions for a user. Downgrades any stale paid subscription row
 * cleanly back to the Free tier (1,000 sub-credits = 40 display cr) while preserving
 * `topUpBalance` and `polarCustomerId`.
 */
export const reconcileNoActiveSubscription = mutation({
  args: {
    serverSecret: v.string(),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    assertInternalBillingSecret(args.serverSecret);

    const existing = await ctx.db
      .query("subscriptions")
      .withIndex("by_userId", (q) => q.eq("userId", args.userId))
      .first();

    if (!existing) {
      return { downgraded: false, reason: "no_row" as const };
    }

    const currentPlan = String(existing.planCode || "free").toLowerCase();
    const currentStatus = String(existing.status || "free").toLowerCase();
    if (currentPlan === "free" && currentStatus === "free") {
      return { downgraded: false, reason: "already_free" as const };
    }

    const now = Date.now();
    await ctx.db.patch(existing._id, {
      planCode: "free",
      status: "free",
      polarSubscriptionId: undefined,
      productId: undefined,
      priceId: undefined,
      currentPeriodEnd: undefined,
      trialEndsAt: undefined,
      cancelAt: undefined,
      canceledAt: now,
      lastGrantCursor: undefined,
      creditsBalance: FREE_MONTHLY_CREDITS,
      creditsGrantPerPeriod: FREE_MONTHLY_CREDITS,
      creditsRolloverLimit: FREE_ROLLOVER_LIMIT,
      topUpBalance: Math.max(0, existing.topUpBalance ?? 0),
      updatedAt: now,
    });

    return {
      downgraded: true,
      creditsBalance: FREE_MONTHLY_CREDITS,
      topUpBalance: Math.max(0, existing.topUpBalance ?? 0),
    };
  },
});

/**
 * Optional secret-guarded dry-run migration helper for legacy dev rows that stored
 * unscaled base credits (e.g. 5 / 60 / 150 / 400) instead of integer sub-credits.
 * Defaults to `dryRun: true` and is NEVER auto-run.
 */
export const migrateLegacyCreditsToSubCredits = mutation({
  args: {
    serverSecret: v.string(),
    dryRun: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    assertInternalBillingSecret(args.serverSecret);
    const dryRun = args.dryRun ?? true;

    const tierSubGrants: Record<string, { grant: number; rollover: number }> = {
      free: { grant: 1_000, rollover: 1_000 },
      creator: { grant: 15_000, rollover: 30_000 },
      pro: { grant: 35_000, rollover: 70_000 },
      studio: { grant: 90_000, rollover: 180_000 },
    };

    const allSubs = await ctx.db.query("subscriptions").collect();
    const candidates: Array<{
      subscriptionId: Id<"subscriptions">;
      planCode: string;
      before: {
        creditsBalance: number;
        topUpBalance: number;
        creditsGrantPerPeriod: number;
        creditsRolloverLimit: number;
      };
      after: {
        creditsBalance: number;
        topUpBalance: number;
        creditsGrantPerPeriod: number;
        creditsRolloverLimit: number;
      };
    }> = [];

    for (const sub of allSubs) {
      // Legacy unscaled rows had creditsGrantPerPeriod <= 500 (5 / 60 / 150 / 400)
      if ((sub.creditsGrantPerPeriod ?? 0) > 500) continue;

      const plan = String(sub.planCode || "free").toLowerCase();
      const target = tierSubGrants[plan] ?? tierSubGrants.free;
      const prevGrant = Math.max(1, sub.creditsGrantPerPeriod || 5);
      const scale = target.grant / prevGrant;

      const nextBalance = Math.min(
        target.rollover,
        Math.round(Math.max(0, sub.creditsBalance ?? 0) * scale)
      );
      const nextTopUp = Math.round(Math.max(0, sub.topUpBalance ?? 0) * 250);

      candidates.push({
        subscriptionId: sub._id,
        planCode: plan,
        before: {
          creditsBalance: sub.creditsBalance ?? 0,
          topUpBalance: sub.topUpBalance ?? 0,
          creditsGrantPerPeriod: sub.creditsGrantPerPeriod ?? 0,
          creditsRolloverLimit: sub.creditsRolloverLimit ?? 0,
        },
        after: {
          creditsBalance: nextBalance,
          topUpBalance: nextTopUp,
          creditsGrantPerPeriod: target.grant,
          creditsRolloverLimit: target.rollover,
        },
      });

      if (!dryRun) {
        await ctx.db.patch(sub._id, {
          creditsBalance: nextBalance,
          topUpBalance: nextTopUp,
          creditsGrantPerPeriod: target.grant,
          creditsRolloverLimit: target.rollover,
          updatedAt: Date.now(),
        });
      }
    }

    return {
      dryRun,
      scanned: allSubs.length,
      matchedLegacyRows: candidates.length,
      migrated: dryRun ? 0 : candidates.length,
      candidates,
    };
  },
});
