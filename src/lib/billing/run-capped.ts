import { fetchMutation } from "convex/nextjs";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { toDisplayCredits } from "./credit-display";
import {
  calculateRawAiCostUsd,
  computeMaxOutputTokens,
  GENERATION_CAPS,
  inferProviderFromModel,
  InputExceedsCapError,
  normalizeProviderUsage,
  settleGenerationCredits,
  type GenerationAction,
  type ModelProvider,
  type RawProviderUsage,
  type SettlementResult,
} from "./credit-engine";
import {
  BillingAuthRequiredError,
  InsufficientCreditsError,
  isBillingEnforcementEnabled,
  resolveAuthenticatedBillingUserId,
  type CreditConsumeResponse,
  type CreditRefundResponse,
} from "./gate";

if (typeof window !== "undefined") {
  throw new Error("src/lib/billing/run-capped.ts is server-only.");
}

export class DuplicateRequestError extends Error {
  public readonly status = 409 as const;
  public readonly code = "DUPLICATE_REQUEST" as const;
  public readonly requestId: string;

  constructor(requestId: string) {
    super(`Duplicate generation request (${requestId}) already reserved.`);
    this.name = "DuplicateRequestError";
    this.requestId = requestId;
  }
}

export interface CreditSettleResponse {
  settled: boolean;
  duplicate?: boolean;
  refundMonthly: number;
  refundTopUp: number;
  balance: number;
}

export interface CappedLedgerAdapter {
  consume: (args: {
    userId: string;
    amount: number;
    idempotencyKey: string;
    reason: string;
    meta?: Record<string, unknown>;
  }) => Promise<CreditConsumeResponse>;
  settle: (args: {
    userId: string;
    idempotencyKey: string;
    consumeIdempotencyKey: string;
    reserveCapSub: number;
    billedSub: number;
    refundSub: number;
    debitMonthly: number;
    debitTopUp: number;
    rawAiCostUsd: number;
    capOverflow: boolean;
    overflowUsd: number;
    reason: string;
    meta?: Record<string, unknown>;
  }) => Promise<CreditSettleResponse>;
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

const convexCappedLedgerAdapter: CappedLedgerAdapter = {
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
  async settle(args) {
    const serverSecret = getInternalBillingSecret();
    return await fetchMutation(api.subscription.settleCredits, {
      serverSecret,
      userId: args.userId as Id<"users">,
      idempotencyKey: args.idempotencyKey,
      consumeIdempotencyKey: args.consumeIdempotencyKey,
      reserveCapSub: args.reserveCapSub,
      billedSub: args.billedSub,
      refundSub: args.refundSub,
      debitMonthly: args.debitMonthly,
      debitTopUp: args.debitTopUp,
      rawAiCostUsd: args.rawAiCostUsd,
      capOverflow: args.capOverflow,
      overflowUsd: args.overflowUsd,
      reason: args.reason,
      meta: args.meta,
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

export interface ModelUsageEntry {
  model: string;
  provider?: ModelProvider;
  usage: RawProviderUsage;
  stage?: string;
}

export interface DisplayCreditsSummary {
  reserved: number;
  billed: number;
  refunded: number;
  balanceBefore?: number;
  balanceAfter?: number;
  enforced?: boolean;
}

/**
 * Claude 5.6 guardrail helper:
 * Always omit `thinking` or use `{ type: "adaptive" }` — NEVER `between_tools`.
 */
export function getSafeAnthropicThinkingConfig(
  model: string,
  enableAdaptive = false
): { type: "adaptive" } | undefined {
  const m = model.trim().toLowerCase();
  if (!m.startsWith("claude-")) return undefined;
  return enableAdaptive ? { type: "adaptive" } : undefined;
}

export interface RunCappedGenerationOptions<T> {
  action: GenerationAction;
  model?: string;
  requestId: string;
  userId?: string;
  estimatedInputTokens: number;
  estimatedCacheReadTokens?: number;
  estimatedCacheWriteTokens?: number;
  assumeColdCacheWrite?: boolean;
  reason?: string;
  meta?: Record<string, unknown>;
  /**
   * Extracts all model calls / token usages from the execution result.
   * For multi-call pipelines (e.g. escalation retries), return every call so
   * full summed raw AI COGS is settled and audited in `meta`.
   */
  extractUsage: (result: NoInfer<T>) => ModelUsageEntry[];
  /**
   * Optional predicate for functions returning `{ ok: false }` instead of throwing.
   * Triggers a full split-exact refund of the reserved cap.
   */
  isFailureResult?: (result: NoInfer<T>) => boolean;
  /** Optional override for unit tests or dry runs. */
  enforce?: boolean;
  adapter?: CappedLedgerAdapter;
}

export interface RunCappedGenerationOutput<T> {
  result: T;
  maxOutputTokens: number;
  enforced: boolean;
  settlement: SettlementResult;
  /** Whole-number display credits (4x multiplier) for API responses & UI toasts. */
  credits: DisplayCreditsSummary;
  totalRawAiCostUsd: number;
  callBreakdown: Array<{
    stage?: string;
    model: string;
    provider: ModelProvider;
    rawCostUsd: number;
    freshInputTokens: number;
    outputTokens: number;
    thinkingTokens: number;
    cacheReadTokens: number;
    cacheWriteTokens: number;
  }>;
}

/**
 * Full Reserve -> Guardrail -> Settle wrapper for AI generation routes:
 * 1. Computes `maxOutputTokens` from `GENERATION_CAPS[action]` (throws `InputExceedsCapError` -> 422).
 * 2. Reserves `reserveCapSub` atomically (`gen:${requestId}`); aborts with `DuplicateRequestError` (409)
 *    on duplicate `requestId` so double-clicks never re-run the LLM.
 * 3. Runs `execute({ maxOutputTokens, model, anthropicThinking })`.
 * 4. Sums raw AI COGS across all model calls (including escalation retries), settles in 25 sub-credit steps,
 *    refunds unused reserve (`topUpBalance` first, then `creditsBalance`), and always writes an audit ledger row.
 * 5. Refunds the exact `debitMonthly`/`debitTopUp` split on error or failure result.
 * 6. When `BILLING_ENFORCEMENT_ENABLED=false`, still enforces `maxOutputTokens` and returns simulated settlement.
 */
export async function runCappedGeneration<T>(
  options: RunCappedGenerationOptions<T>,
  execute: (ctx: {
    maxOutputTokens: number;
    model: string;
    anthropicThinking: { type: "adaptive" } | undefined;
  }) => Promise<T>
): Promise<RunCappedGenerationOutput<T>> {
  const cap = GENERATION_CAPS[options.action];
  const model = options.model?.trim() || cap.defaultModel;

  // Step 1: Always compute output token guardrail ceiling (even when enforcement is off)
  const maxOutputTokens = computeMaxOutputTokens({
    action: options.action,
    model,
    estimatedInputTokens: options.estimatedInputTokens,
    estimatedCacheReadTokens: options.estimatedCacheReadTokens,
    estimatedCacheWriteTokens: options.estimatedCacheWriteTokens,
    assumeColdCacheWrite: options.assumeColdCacheWrite,
  });

  const enforced = options.enforce ?? isBillingEnforcementEnabled();
  const anthropicThinking = getSafeAnthropicThinkingConfig(model, false);

  const summarizeUsage = (result: T) => {
    const entries = options.extractUsage(result) ?? [];
    const callBreakdown = entries.map((entry) => {
      const provider = entry.provider ?? inferProviderFromModel(entry.model);
      const normalized = normalizeProviderUsage(provider, entry.usage);
      const rawCostUsd = calculateRawAiCostUsd(entry.model, normalized);
      return {
        stage: entry.stage,
        model: entry.model,
        provider,
        rawCostUsd,
        freshInputTokens: normalized.freshInputTokens,
        outputTokens: normalized.outputTokens,
        thinkingTokens: normalized.thinkingTokens,
        cacheReadTokens: normalized.cacheReadTokens,
        cacheWriteTokens: normalized.cacheWriteTokens,
      };
    });
    const totalRawAiCostUsd = Number(
      callBreakdown.reduce((sum, c) => sum + c.rawCostUsd, 0).toFixed(8)
    );
    return { callBreakdown, totalRawAiCostUsd };
  };

  // Pass-through mode when BILLING_ENFORCEMENT_ENABLED=false:
  // still computes maxOutputTokens and returns simulated settlement!
  if (!enforced) {
    const result = await execute({ maxOutputTokens, model, anthropicThinking });
    const { callBreakdown, totalRawAiCostUsd } = summarizeUsage(result);
    const failed = options.isFailureResult?.(result) ?? false;
    const settlement: SettlementResult = failed
      ? {
          action: options.action,
          reserveCapSub: cap.reserveCapSub,
          minChargeSub: cap.minChargeSub,
          billedSub: 0,
          refundSub: cap.reserveCapSub,
          rawAiCostUsd: totalRawAiCostUsd,
          budgetUsd: Number(((cap.reserveCapSub / 100) * 0.017).toFixed(8)),
          capOverflow: false,
          overflowUsd: 0,
        }
      : settleGenerationCredits({
          action: options.action,
          rawAiCostUsd: totalRawAiCostUsd,
        });

    return {
      result,
      maxOutputTokens,
      enforced: false,
      settlement,
      credits: {
        reserved: toDisplayCredits(settlement.reserveCapSub),
        billed: toDisplayCredits(settlement.billedSub),
        refunded: toDisplayCredits(settlement.refundSub),
        enforced: false,
      },
      totalRawAiCostUsd,
      callBreakdown,
    };
  }

  // Step 2: Enforced Reserve -> Execute -> Settle/Refund
  const adapter = options.adapter ?? convexCappedLedgerAdapter;
  const resolvedUserId =
    options.userId ?? String(await resolveAuthenticatedBillingUserId());

  const cleanRequestId = options.requestId.trim() || crypto.randomUUID();
  const consumeKey = `gen:${cleanRequestId}`;
  const settleKey = `settle:${cleanRequestId}`;
  const refundKey = `refund:${cleanRequestId}`;
  const reason = options.reason ?? `ai_${options.action}`;

  const debit = await adapter.consume({
    userId: resolvedUserId,
    amount: cap.reserveCapSub,
    idempotencyKey: consumeKey,
    reason,
    meta: {
      ...options.meta,
      action: options.action,
      model,
      maxOutputTokens,
      reserveCapSub: cap.reserveCapSub,
    },
  });

  if (debit.duplicate) {
    throw new DuplicateRequestError(cleanRequestId);
  }

  if (!debit.ok) {
    throw new InsufficientCreditsError(debit.balance, cap.reserveCapSub);
  }

  // Exact balance before this generation reserved `debit.debitMonthly + debit.debitTopUp`
  const reservedSub = debit.debitMonthly + debit.debitTopUp;
  const balanceBeforeSub = debit.balance + reservedSub;

  const performFullRefund = async (failureReason: string) => {
    try {
      return await adapter.refund({
        userId: resolvedUserId,
        debitMonthly: debit.debitMonthly,
        debitTopUp: debit.debitTopUp,
        idempotencyKey: refundKey,
        consumeIdempotencyKey: consumeKey,
        reason: `${reason}_refund`,
        meta: {
          ...options.meta,
          action: options.action,
          failureReason,
        },
      });
    } catch (refundErr) {
      console.error("Failed to refund reserved sub-credits:", refundErr);
      return null;
    }
  };

  try {
    const result = await execute({ maxOutputTokens, model, anthropicThinking });
    const { callBreakdown, totalRawAiCostUsd } = summarizeUsage(result);

    if (options.isFailureResult?.(result)) {
      const refundRes = await performFullRefund("pipeline_returned_failure");
      const zeroSettlement: SettlementResult = {
        action: options.action,
        reserveCapSub: cap.reserveCapSub,
        minChargeSub: cap.minChargeSub,
        billedSub: 0,
        refundSub: reservedSub,
        rawAiCostUsd: totalRawAiCostUsd,
        budgetUsd: Number(((cap.reserveCapSub / 100) * 0.017).toFixed(8)),
        capOverflow: false,
        overflowUsd: 0,
      };
      return {
        result,
        maxOutputTokens,
        enforced: true,
        settlement: zeroSettlement,
        credits: {
          reserved: toDisplayCredits(reservedSub),
          billed: 0,
          refunded: toDisplayCredits(reservedSub),
          balanceBefore: toDisplayCredits(balanceBeforeSub),
          balanceAfter: toDisplayCredits(refundRes?.balance ?? balanceBeforeSub),
          enforced: true,
        },
        totalRawAiCostUsd,
        callBreakdown,
      };
    }

    const settlement = settleGenerationCredits({
      action: options.action,
      rawAiCostUsd: totalRawAiCostUsd,
    });

    let settleRes: CreditSettleResponse | null = null;
    try {
      settleRes = await adapter.settle({
        userId: resolvedUserId,
        idempotencyKey: settleKey,
        consumeIdempotencyKey: consumeKey,
        reserveCapSub: settlement.reserveCapSub,
        billedSub: settlement.billedSub,
        refundSub: settlement.refundSub,
        debitMonthly: debit.debitMonthly,
        debitTopUp: debit.debitTopUp,
        rawAiCostUsd: settlement.rawAiCostUsd,
        capOverflow: settlement.capOverflow,
        overflowUsd: settlement.overflowUsd,
        reason: `${reason}_settle`,
        meta: {
          ...options.meta,
          action: options.action,
          model,
          callCount: callBreakdown.length,
          calls: callBreakdown,
        },
      });
    } catch (settleErr) {
      console.error("Failed to settle reserved sub-credits:", settleErr);
    }

    // Derive final billed/refunded from the actual ledger settlement so math is always exact:
    // reservedSub - actualRefundSub === actualBilledSub, and balanceBefore - actualBilledSub === balanceAfter
    const actualRefundSub =
      settleRes && settleRes.settled
        ? settleRes.refundMonthly + settleRes.refundTopUp
        : 0;
    const actualBilledSub = Math.max(0, reservedSub - actualRefundSub);
    const balanceAfterSub = settleRes?.balance ?? debit.balance;

    return {
      result,
      maxOutputTokens,
      enforced: true,
      settlement: {
        ...settlement,
        billedSub: actualBilledSub,
        refundSub: actualRefundSub,
      },
      credits: {
        reserved: toDisplayCredits(reservedSub),
        billed: toDisplayCredits(actualBilledSub),
        refunded: toDisplayCredits(actualRefundSub),
        balanceBefore: toDisplayCredits(balanceBeforeSub),
        balanceAfter: toDisplayCredits(balanceAfterSub),
        enforced: true,
      },
      totalRawAiCostUsd,
      callBreakdown,
    };
  } catch (err) {
    await performFullRefund(
      err instanceof Error ? err.message.slice(0, 160) : "unhandled_exception"
    );
    throw err;
  }
}

export {
  BillingAuthRequiredError,
  InputExceedsCapError,
  InsufficientCreditsError,
};
