import { convexAuthNextjsToken } from "@convex-dev/auth/nextjs/server";
import { fetchMutation, fetchQuery } from "convex/nextjs";
import { NextResponse } from "next/server";
import { api } from "../../../../../convex/_generated/api";
import { getPolarClient, resolveCatalogProduct } from "@/lib/polar";

function parseTimestampMs(val: unknown): number | undefined {
  if (typeof val === "number" && Number.isFinite(val)) {
    return val > 1e12 ? Math.floor(val) : Math.floor(val * 1000);
  }
  if (typeof val === "string" && val.trim()) {
    const parsed = Date.parse(val);
    if (!Number.isNaN(parsed)) return parsed;
  }
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val.getTime();
  }
  return undefined;
}

/**
 * Authenticated pull-sync from Polar Customer State -> Convex `subscriptions` & `creditsLedger`.
 * Guarantees instant plan & credit activation after checkout redirect even when webhooks
 * are delayed or not forwarded to localhost, using the exact same idempotency keys & cursors
 * as `/api/billing/webhook` so credits are never double-granted.
 */
export async function POST() {
  try {
    const token = await convexAuthNextjsToken();
    if (!token) {
      return NextResponse.json(
        { ok: false, error: "Authentication required." },
        { status: 401 }
      );
    }

    const user = await fetchQuery(api.users.getCurrentUser, {}, { token });
    if (!user?._id) {
      return NextResponse.json(
        { ok: false, error: "Authenticated user not found." },
        { status: 401 }
      );
    }

    const serverSecret = process.env.INTERNAL_BILLING_SECRET?.trim();
    if (!serverSecret) {
      return NextResponse.json(
        { ok: false, error: "Missing INTERNAL_BILLING_SECRET on server." },
        { status: 500 }
      );
    }

    const polar = getPolarClient();
    let customerState: Awaited<
      ReturnType<typeof polar.customers.getStateExternal>
    > | null = null;

    try {
      customerState = await polar.customers.getStateExternal(String(user._id));
    } catch {
      // Fallback: look up customer by email if external_id was not attached
      if (typeof user.email === "string" && user.email.trim()) {
        try {
          const list = await polar.customers.list({
            email: user.email.trim().toLowerCase(),
            limit: 1,
          });
          const first = list.items?.[0];
          if (first?.id) {
            customerState = await polar.customers.getState(first.id);
          }
        } catch {
          customerState = null;
        }
      }
    }

    if (!customerState) {
      const reconciled = await fetchMutation(
        api.subscription.reconcileNoActiveSubscription,
        { serverSecret, userId: user._id }
      );
      return NextResponse.json({
        ok: true,
        synced: reconciled.downgraded,
        downgradedToFree: reconciled.downgraded,
        reason: reconciled.downgraded ? "downgraded_to_free" : "no_polar_customer",
      });
    }

    const activeSubs = Array.isArray(customerState.active_subscriptions)
      ? customerState.active_subscriptions
      : [];

    if (activeSubs.length === 0) {
      const reconciled = await fetchMutation(
        api.subscription.reconcileNoActiveSubscription,
        { serverSecret, userId: user._id }
      );
      return NextResponse.json({
        ok: true,
        synced: reconciled.downgraded,
        downgradedToFree: reconciled.downgraded,
        syncedCount: 0,
      });
    }

    let syncedCount = 0;

    for (const sub of activeSubs) {
      const rec = sub as unknown as Record<string, unknown>;
      const polarSubId = typeof rec.id === "string" ? rec.id : "";
      const productId =
        typeof rec.product_id === "string" ? rec.product_id : "";
      if (!polarSubId || !productId) continue;

      const catalogItem = resolveCatalogProduct(productId);
      if (!catalogItem || catalogItem.kind !== "subscription") continue;

      const status =
        typeof rec.status === "string" ? rec.status.toLowerCase() : "active";
      const currentPeriodEnd = parseTimestampMs(rec.current_period_end);
      const currentPeriodStart = parseTimestampMs(rec.current_period_start);
      const trialEndsAt = parseTimestampMs(rec.trial_end);
      const canceledAt = parseTimestampMs(rec.canceled_at);
      const cancelAt = rec.cancel_at_period_end ? currentPeriodEnd : undefined;

      await fetchMutation(api.subscription.upsertFromPolar, {
        serverSecret,
        userId: user._id,
        polarCustomerId: customerState.id,
        polarSubscriptionId: polarSubId,
        productId,
        planCode: catalogItem.plan,
        status,
        currentPeriodEnd,
        trialEndsAt,
        cancelAt,
        canceledAt,
        creditsGrantPerPeriod: catalogItem.credits,
        creditsRolloverLimit: catalogItem.rolloverLimit,
      });

      if (status === "active" || status === "trialing") {
        const cycleMarker = currentPeriodEnd ?? currentPeriodStart ?? "initial";
        const grantCursor = `cycle:${polarSubId}:${cycleMarker}`;

        await fetchMutation(api.subscription.grantCreditsIfNeeded, {
          serverSecret,
          userId: user._id,
          polarSubscriptionId: polarSubId,
          grantAmount: catalogItem.credits,
          rolloverLimit: catalogItem.rolloverLimit,
          idempotencyKey: `sub:${polarSubId}:${cycleMarker}`,
          grantCursor,
          reason: "polar_sync_active_subscription",
          meta: {
            polarSubscriptionId: polarSubId,
            productId,
            planCode: catalogItem.plan,
          },
        });
      }

      syncedCount += 1;
    }

    return NextResponse.json({
      ok: true,
      synced: syncedCount > 0,
      syncedCount,
    });
  } catch (error) {
    console.error("Polar sync error:", error);
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Failed to sync Polar state",
      },
      { status: 500 }
    );
  }
}
