import { webhooks } from "@polar-sh/sdk/2026-10";
import { fetchMutation, fetchQuery } from "convex/nextjs";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { resolveCatalogProduct } from "./catalog";

export interface PolarWebhookEnvelope {
  webhookId?: string;
  type: string;
  data: Record<string, unknown>;
}

export function classifyPolarWebhookError(error: unknown): {
  status: 403 | 202 | 400 | 500;
  code: string;
  message: string;
} {
  if (error instanceof webhooks.PolarWebhookVerificationError) {
    return {
      status: 403,
      code: "WEBHOOK_VERIFICATION_FAILED",
      message: "Invalid Polar webhook signature.",
    };
  }
  if (error instanceof webhooks.PolarWebhookUnknownTypeError) {
    return {
      status: 202,
      code: "UNKNOWN_WEBHOOK_EVENT",
      message: "Ignored unknown Polar webhook event type.",
    };
  }
  if (error instanceof webhooks.PolarWebhookError) {
    return {
      status: 400,
      code: "MALFORMED_WEBHOOK",
      message: error.message || "Malformed Polar webhook payload.",
    };
  }
  return {
    status: 500,
    code: "WEBHOOK_INTERNAL_ERROR",
    message: error instanceof Error ? error.message : "Unexpected webhook error.",
  };
}

function getInternalBillingSecret(): string {
  const secret = process.env.INTERNAL_BILLING_SECRET?.trim();
  if (!secret) {
    throw new Error("Missing INTERNAL_BILLING_SECRET in server environment.");
  }
  return secret;
}

function isLikelyConvexUserId(val: unknown): val is Id<"users"> {
  return typeof val === "string" && /^[a-z0-9]{20,}$/i.test(val.trim());
}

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

function asRecord(val: unknown): Record<string, unknown> | null {
  return val && typeof val === "object" && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function asString(val: unknown): string | undefined {
  return typeof val === "string" && val.trim() ? val.trim() : undefined;
}

const SUBSCRIPTION_EVENTS = new Set([
  "subscription.created",
  "subscription.active",
  "subscription.updated",
  "subscription.canceled",
  "subscription.uncanceled",
  "subscription.revoked",
]);

const SUBSCRIPTION_BILLING_REASONS = new Set([
  "subscription_create",
  "subscription_cycle",
  "subscription_update",
]);

async function resolveWebhookUserId(
  data: Record<string, unknown>,
  serverSecret: string
): Promise<Id<"users"> | null> {
  const customer = asRecord(data.customer);
  const metadata = asRecord(data.metadata);
  const subObj = asRecord(data.subscription);
  const subMetadata = asRecord(subObj?.metadata);

  const externalId =
    asString(customer?.external_id) ??
    asString(customer?.externalId) ??
    asString(data.external_customer_id);
  if (isLikelyConvexUserId(externalId)) {
    return externalId;
  }

  const metaUserId = asString(metadata?.userId) ?? asString(subMetadata?.userId);
  if (isLikelyConvexUserId(metaUserId)) {
    return metaUserId;
  }

  const email =
    asString(customer?.email) ??
    asString(data.customer_email) ??
    asString(asRecord(data.user)?.email);

  if (email) {
    const lookedUp = await fetchQuery(api.users.getUserIdByEmail, {
      email,
      serverSecret,
    });
    if (lookedUp) return lookedUp;
  }

  return null;
}

/**
 * Direct idempotent Polar webhook event processor (no Inngest required).
 * Processes ONLY products whose UUID is configured in `.env.local` / environment variables.
 */
export async function processPolarWebhookEvent(envelope: PolarWebhookEnvelope) {
  const eventType = envelope.type;
  const data = envelope.data ?? {};

  if (eventType !== "order.paid" && !SUBSCRIPTION_EVENTS.has(eventType)) {
    return { handled: false, reason: `ignored_event:${eventType}` };
  }

  const serverSecret = getInternalBillingSecret();

  // Extract productId upfront and ignore products not configured in env
  const productObj = asRecord(data.product);
  const productId =
    asString(data.product_id) ??
    asString(data.productId) ??
    asString(productObj?.id);
  const catalogEntry = resolveCatalogProduct(productId);

  if (!catalogEntry) {
    return {
      handled: false,
      reason: "unconfigured_product_id",
      productId: productId ?? null,
      eventType,
    };
  }

  const resolvedUserId = await resolveWebhookUserId(data, serverSecret);
  if (!resolvedUserId) {
    return {
      handled: false,
      reason: "unresolved_user",
      eventType,
    };
  }

  // ── Handle `order.paid` (Configured Top-Ups & Subscription Cycles) ────────
  if (eventType === "order.paid") {
    const orderId = asString(data.id);
    if (!orderId) {
      return { handled: false, reason: "missing_order_id" };
    }

    const billingReason =
      asString(data.billing_reason) ?? asString(data.billingReason) ?? "";
    const priceId =
      asString(data.product_price_id) ??
      asString(data.price_id) ??
      asString(asRecord(data.product_price)?.id);
    const customer = asRecord(data.customer);
    const polarCustomerId =
      asString(data.customer_id) ?? asString(customer?.id) ?? "";

    if (catalogEntry.kind === "topup") {
      const topUpResult = await fetchMutation(
        api.subscription.grantTopUpCredits,
        {
          serverSecret,
          userId: resolvedUserId,
          polarCustomerId: polarCustomerId || undefined,
          credits: catalogEntry.credits,
          idempotencyKey: `order:${orderId}`,
          reason: `polar_topup_${catalogEntry.pack}`,
          meta: {
            orderId,
            productId,
            pack: catalogEntry.pack,
            billingReason,
          },
        }
      );

      return {
        handled: true,
        kind: "topup",
        orderId,
        result: topUpResult,
      };
    }

    const subObj = asRecord(data.subscription);
    const polarSubscriptionId =
      asString(data.subscription_id) ??
      asString(data.subscriptionId) ??
      asString(subObj?.id);

    if (
      polarSubscriptionId &&
      polarCustomerId &&
      (SUBSCRIPTION_BILLING_REASONS.has(billingReason) || !billingReason)
    ) {
      const currentPeriodEnd =
        parseTimestampMs(subObj?.current_period_end) ??
        parseTimestampMs(subObj?.currentPeriodEnd);
      const currentPeriodStart =
        parseTimestampMs(subObj?.current_period_start) ??
        parseTimestampMs(subObj?.currentPeriodStart);
      const subStatus = asString(subObj?.status) ?? "active";

      await fetchMutation(api.subscription.upsertFromPolar, {
        serverSecret,
        userId: resolvedUserId,
        polarCustomerId,
        polarSubscriptionId,
        productId,
        priceId,
        planCode: catalogEntry.plan,
        status: subStatus,
        currentPeriodEnd,
        creditsGrantPerPeriod: catalogEntry.credits,
        creditsRolloverLimit: catalogEntry.rolloverLimit,
      });

      const cycleMarker = currentPeriodEnd ?? currentPeriodStart ?? "initial";
      const grantCursor =
        billingReason === "subscription_update"
          ? `upgrade:${orderId}`
          : `cycle:${polarSubscriptionId}:${cycleMarker}`;

      const grantResult = await fetchMutation(
        api.subscription.grantCreditsIfNeeded,
        {
          serverSecret,
          userId: resolvedUserId,
          polarSubscriptionId,
          grantAmount: catalogEntry.credits,
          rolloverLimit: catalogEntry.rolloverLimit,
          idempotencyKey: `order:${orderId}`,
          grantCursor,
          reason: `polar_${billingReason || "order_paid"}`,
          meta: {
            orderId,
            productId,
            billingReason,
            planCode: catalogEntry.plan,
          },
        }
      );

      return {
        handled: true,
        kind: "subscription_order",
        orderId,
        polarSubscriptionId,
        grantResult,
      };
    }

    return {
      handled: false,
      reason: "unmatched_subscription_order",
      productId,
      billingReason,
    };
  }

  // ── Handle `subscription.*` Lifecycle Events ──────────────────────────────
  if (catalogEntry.kind !== "subscription") {
    return { handled: false, reason: "non_subscription_product_on_sub_event" };
  }

  const polarSubscriptionId = asString(data.id);
  const customer = asRecord(data.customer);
  const polarCustomerId =
    asString(data.customer_id) ?? asString(customer?.id);

  if (!polarSubscriptionId || !polarCustomerId) {
    return { handled: false, reason: "missing_subscription_or_customer_id" };
  }

  const pricesArr = Array.isArray(data.prices) ? data.prices : [];
  const firstPrice = asRecord(pricesArr[0]);
  const priceId =
    asString(data.price_id) ??
    asString(data.product_price_id) ??
    asString(firstPrice?.id);

  const status =
    asString(data.status) ??
    (eventType === "subscription.revoked" ? "revoked" : "active");
  const currentPeriodEnd =
    parseTimestampMs(data.current_period_end) ??
    parseTimestampMs(data.currentPeriodEnd);
  const currentPeriodStart =
    parseTimestampMs(data.current_period_start) ??
    parseTimestampMs(data.currentPeriodStart);
  const trialEndsAt =
    parseTimestampMs(data.trial_end) ?? parseTimestampMs(data.trialEnd);
  const canceledAt =
    parseTimestampMs(data.canceled_at) ?? parseTimestampMs(data.canceledAt);
  const cancelAtPeriodEnd = Boolean(
    data.cancel_at_period_end ?? data.cancelAtPeriodEnd
  );
  const cancelAt = cancelAtPeriodEnd ? currentPeriodEnd : undefined;
  const seats = typeof data.seats === "number" ? data.seats : undefined;

  await fetchMutation(api.subscription.upsertFromPolar, {
    serverSecret,
    userId: resolvedUserId,
    polarCustomerId,
    polarSubscriptionId,
    productId,
    priceId,
    planCode: catalogEntry.plan,
    status,
    currentPeriodEnd,
    trialEndsAt,
    cancelAt,
    canceledAt,
    seats,
    metadata: asRecord(data.metadata) ?? undefined,
    creditsGrantPerPeriod: catalogEntry.credits,
    creditsRolloverLimit: catalogEntry.rolloverLimit,
  });

  const normalizedStatus = status.toLowerCase();
  const shouldGrantOnSubEvent =
    (eventType === "subscription.active" ||
      eventType === "subscription.created") &&
    (normalizedStatus === "active" || normalizedStatus === "trialing");

  if (shouldGrantOnSubEvent) {
    const cycleMarker = currentPeriodEnd ?? currentPeriodStart ?? "initial";
    const grantCursor = `cycle:${polarSubscriptionId}:${cycleMarker}`;

    const grantResult = await fetchMutation(
      api.subscription.grantCreditsIfNeeded,
      {
        serverSecret,
        userId: resolvedUserId,
        polarSubscriptionId,
        grantAmount: catalogEntry.credits,
        rolloverLimit: catalogEntry.rolloverLimit,
        idempotencyKey: `sub:${polarSubscriptionId}:${cycleMarker}`,
        grantCursor,
        reason: `polar_${eventType}`,
        meta: {
          polarSubscriptionId,
          productId,
          planCode: catalogEntry.plan,
          status,
        },
      }
    );

    return {
      handled: true,
      kind: "subscription_event",
      eventType,
      polarSubscriptionId,
      grantResult,
    };
  }

  return {
    handled: true,
    kind: "subscription_state_sync",
    eventType,
    polarSubscriptionId,
    status,
  };
}
