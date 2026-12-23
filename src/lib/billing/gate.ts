import { convexAuthNextjsToken } from "@convex-dev/auth/nextjs/server";
import { fetchMutation, fetchQuery } from "convex/nextjs";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

if (typeof window !== "undefined") {
  throw new Error("src/lib/billing/gate.ts is server-only.");
}

export function isBillingEnforcementEnabled(): boolean {
  return (
    (process.env.BILLING_ENFORCEMENT_ENABLED ?? "false")
      .trim()
      .toLowerCase() === "true"
  );
}

export class InsufficientCreditsError extends Error {
  public readonly status = 402 as const;
  public readonly code = "INSUFFICIENT_CREDITS" as const;
  public readonly balance: number;
  public readonly required: number;

  constructor(balance: number, required: number) {
    super(
      `Insufficient credits (${balance} available, ${required} required). Upgrade or top up on /billing.`
    );
    this.name = "InsufficientCreditsError";
    this.balance = balance;
    this.required = required;
  }
}

export class BillingAuthRequiredError extends Error {
  public readonly status = 401 as const;
  public readonly code = "AUTH_REQUIRED" as const;

  constructor(message = "Sign in required to use AI generation.") {
    super(message);
    this.name = "BillingAuthRequiredError";
  }
}

export interface CreditConsumeResponse {
  ok: boolean;
  duplicate?: boolean;
  debitMonthly: number;
  debitTopUp: number;
  balance: number;
  subscriptionId?: string;
}

export interface CreditRefundResponse {
  refunded: boolean;
  duplicate?: boolean;
  balance: number;
}

export interface CreditGateAdapter {
  consume: (args: {
    userId: string;
    amount: number;
    idempotencyKey: string;
    reason: string;
    meta?: Record<string, unknown>;
  }) => Promise<CreditConsumeResponse>;
  refund: (args: {
    userId: string;
    debitMonthly: number;
    debitTopUp: number;
    idempotencyKey: string;
    consumeIdempotencyKey: string;
    reason: string;
    meta?: Record<string, unknown>;
  }) => Promise<CreditRefundResponse>;
}

function getInternalBillingSecret(): string {
  const secret = process.env.INTERNAL_BILLING_SECRET?.trim();
  if (!secret) {
    throw new Error("Missing INTERNAL_BILLING_SECRET in server environment.");
  }
  return secret;
}

const convexCreditGateAdapter: CreditGateAdapter = {
  async consume({ userId, amount, idempotencyKey, reason, meta }) {
    const serverSecret = getInternalBillingSecret();
    return await fetchMutation(api.subscription.consumeCredits, {
      serverSecret,
      userId: userId as Id<"users">,
      amount,
      idempotencyKey,
      reason,
      meta,
    });
  },
  async refund({
    userId,
    debitMonthly,
    debitTopUp,
    idempotencyKey,
    consumeIdempotencyKey,
    reason,
    meta,
  }) {
    const serverSecret = getInternalBillingSecret();
    return await fetchMutation(api.subscription.refundCredits, {
      serverSecret,
      userId: userId as Id<"users">,
      debitMonthly,
      debitTopUp,
      idempotencyKey,
      consumeIdempotencyKey,
      reason,
      meta,
    });
  },
};

export async function resolveAuthenticatedBillingUserId(): Promise<Id<"users">> {
  const token = await convexAuthNextjsToken();
  if (!token) {
    throw new BillingAuthRequiredError();
  }
  const user = await fetchQuery(api.users.getCurrentUser, {}, { token });
  if (!user?._id) {
    throw new BillingAuthRequiredError();
  }
  return user._id;
}

export function extractRequestId(
  request: Request,
  bodyOrFormRequestId?: string | null
): string {
  const fromHeader = request.headers.get("x-request-id")?.trim();
  if (fromHeader && fromHeader.length <= 128) return fromHeader;
  const fromBody = bodyOrFormRequestId?.trim();
  if (fromBody && fromBody.length <= 128) return fromBody;
  return crypto.randomUUID();
}

export interface WithCreditGateOptions<T> {
  userId?: string;
  requestId: string;
  amount: number;
  reason: string;
  meta?: Record<string, unknown>;
  /**
   * Optional predicate for functions that return a structured `{ ok: false }`
   * error object instead of throwing — triggers automatic credit refund as well.
   */
  isFailureResult?: (result: T) => boolean;
  /**
   * Optional test override for unit testing without live Convex HTTP calls.
   */
  enforce?: boolean;
  adapter?: CreditGateAdapter;
}

/**
 * Atomically reserves `amount` credits (`gen:<requestId>`) BEFORE executing `fn`,
 * draining `creditsBalance` first and `topUpBalance` second.
 * Automatically refunds the exact split (`refund:<requestId>`) if `fn` throws or fails.
 */
export async function withCreditGate<T>(
  options: WithCreditGateOptions<T>,
  fn: () => Promise<T>
): Promise<T> {
  const enforced = options.enforce ?? isBillingEnforcementEnabled();
  if (!enforced) {
    return await fn();
  }

  const adapter = options.adapter ?? convexCreditGateAdapter;
  const resolvedUserId =
    options.userId ?? String(await resolveAuthenticatedBillingUserId());

  const cleanRequestId = options.requestId.trim() || crypto.randomUUID();
  const consumeKey = `gen:${cleanRequestId}`;
  const refundKey = `refund:${cleanRequestId}`;

  const debit = await adapter.consume({
    userId: resolvedUserId,
    amount: options.amount,
    idempotencyKey: consumeKey,
    reason: options.reason,
    meta: options.meta,
  });

  if (!debit.ok) {
    throw new InsufficientCreditsError(debit.balance, options.amount);
  }

  const performRefund = async (failureReason: string) => {
    try {
      await adapter.refund({
        userId: resolvedUserId,
        debitMonthly: debit.debitMonthly,
        debitTopUp: debit.debitTopUp,
        idempotencyKey: refundKey,
        consumeIdempotencyKey: consumeKey,
        reason: `${options.reason}_refund`,
        meta: { ...options.meta, failureReason },
      });
    } catch (refundErr) {
      console.error("Failed to refund reserved credits:", refundErr);
    }
  };

  try {
    const result = await fn();
    if (options.isFailureResult?.(result)) {
      await performRefund("pipeline_returned_failure");
    }
    return result;
  } catch (err) {
    await performRefund(
      err instanceof Error ? err.message.slice(0, 160) : "unhandled_exception"
    );
    throw err;
  }
}
