/**
 * Verification suite for Drawply Polar Billing & Atomic Two-Bucket Credit Ledger.
 * Run with: `node scripts/test-billing.ts` (Node 24+)
 */
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import module from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

// Resolve `@/*` aliases and extensionless TypeScript/JS imports natively in Node 24+
function tryResolveFile(candidateBase: string): string | null {
  const exts = ["", ".ts", ".tsx", ".mts", ".js", ".mjs", ".cjs"];
  for (const ext of exts) {
    const full = candidateBase + ext;
    if (fs.existsSync(full) && fs.statSync(full).isFile()) {
      return pathToFileURL(full).href;
    }
  }
  for (const ext of [".ts", ".tsx", ".js", ".mjs"]) {
    const idx = path.join(candidateBase, "index" + ext);
    if (fs.existsSync(idx) && fs.statSync(idx).isFile()) {
      return pathToFileURL(idx).href;
    }
  }
  return null;
}

type ResolveContext = { parentURL?: string };
type NextResolveFn = (specifier: string, context: ResolveContext) => unknown;

const modWithHooks = module as unknown as {
  registerHooks: (hooks: {
    resolve: (
      specifier: string,
      context: ResolveContext,
      nextResolve: NextResolveFn
    ) => unknown;
  }) => void;
};

modWithHooks.registerHooks({
  resolve(
    specifier: string,
    context: ResolveContext,
    nextResolve: NextResolveFn
  ) {
    if (specifier === "server-only") {
      return { url: "data:text/javascript,export {};", shortCircuit: true };
    }
    if (specifier.startsWith("next/")) {
      const nextSub = tryResolveFile(
        path.join(projectRoot, "node_modules", ...specifier.split("/"))
      );
      if (nextSub) return { url: nextSub, shortCircuit: true };
    }
    if (specifier.startsWith("@/")) {
      const target = path.join(projectRoot, "src", specifier.slice(2));
      const found = tryResolveFile(target);
      if (found) return { url: found, shortCircuit: true };
    }
    if (
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      context.parentURL?.startsWith("file:")
    ) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL));
      if (!parentDir.includes("node_modules")) {
        const target = path.resolve(parentDir, specifier);
        const found = tryResolveFile(target);
        if (found) return { url: found, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  },
});

function signStandardWebhook(
  rawBody: string,
  msgId: string,
  timestampSec: string,
  rawSecret: string
): string {
  // Polar SDK accepts raw UTF-8 string secrets or `whsec_<base64>` Standard Webhooks secrets
  const keyBytes = rawSecret.startsWith("whsec_")
    ? Buffer.from(rawSecret.slice("whsec_".length), "base64")
    : Buffer.from(rawSecret, "utf8");
  const toSign = `${msgId}.${timestampSec}.${rawBody}`;
  const sig = crypto.createHmac("sha256", keyBytes).update(toSign).digest("base64");
  return `v1,${sig}`;
}

async function run() {
  const testSecret = `whsec_${Buffer.from("drawply-polar-test-secret-32byte").toString("base64")}`;
  process.env.POLAR_WEBHOOK_SECRET = testSecret;
  process.env.INTERNAL_BILLING_SECRET = "test-internal-billing-secret";

  const { NextRequest } = await import("next/server");
  const { POST: webhookPost } = await import(
    "../src/app/api/billing/webhook/route"
  );
  const {
    calculateTwoBucketDebit,
    calculateRolloverGrant,
    calculateSplitRefund,
    calculateSettlementRefund,
  } = await import("../src/lib/billing/ledger");
  const {
    withCreditGate,
    InsufficientCreditsError,
  } = await import("../src/lib/billing/gate");
  const {
    CREDIT_DISPLAY_MULTIPLIER,
    toDisplayCredits,
    formatDisplayCredits,
    formatActionRange,
  } = await import("../src/lib/billing/credit-display");
  const {
    GENERATION_CAPS,
    MODEL_PRICING,
    calculateRawAiCostUsd,
    computeMaxOutputTokens,
    InputExceedsCapError,
    normalizeProviderUsage,
    settleGenerationCredits,
  } = await import("../src/lib/billing/credit-engine");
  const {
    DuplicateRequestError,
    getSafeAnthropicThinkingConfig,
    runCappedGeneration,
  } = await import("../src/lib/billing/run-capped");
  const {
    isValidPolarProductId,
    buildDrawplyProductsMap,
    getConfiguredBillingIntervals,
    getConfiguredPlanTiers,
    getConfiguredTopUpPacks,
  } = await import("../src/lib/billing/catalog");

  console.log("0️⃣ Testing env-driven catalog filtering (ignores '...' placeholders)...");
  process.env.NEXT_PUBLIC_POLAR_CREATOR_MONTHLY_PRODUCT_ID =
    "dd130568-8882-4e8d-90ca-5d0384a2877c";
  process.env.NEXT_PUBLIC_POLAR_PRO_MONTHLY_PRODUCT_ID =
    "8f81fe33-f5d1-48c9-8b5c-95cd997bdf3e";
  process.env.NEXT_PUBLIC_POLAR_CREATOR_YEARLY_PRODUCT_ID = "...";
  process.env.NEXT_PUBLIC_POLAR_PRO_YEARLY_PRODUCT_ID = "...";
  process.env.NEXT_PUBLIC_POLAR_STUDIO_MONTHLY_PRODUCT_ID = "...";
  process.env.NEXT_PUBLIC_POLAR_STUDIO_YEARLY_PRODUCT_ID = "...";
  process.env.NEXT_PUBLIC_POLAR_TOPUP_60_PRODUCT_ID = "...";
  process.env.NEXT_PUBLIC_POLAR_TOPUP_200_PRODUCT_ID = "...";

  assert.equal(isValidPolarProductId("..."), false);
  assert.equal(
    isValidPolarProductId("dd130568-8882-4e8d-90ca-5d0384a2877c"),
    true
  );
  assert.deepEqual(getConfiguredBillingIntervals(), ["monthly"]);
  assert.deepEqual(
    getConfiguredPlanTiers("monthly").map((t) => t.code),
    ["free", "creator", "pro"]
  );
  assert.equal(getConfiguredTopUpPacks().length, 0);
  assert.equal(Object.keys(buildDrawplyProductsMap()).length, 2);

  console.log("1️⃣ Testing Polar webhook HTTP status mapping (400 / 403 / 202)...");

  // 1a. Missing signature headers -> 400
  const missingHdrReq = new NextRequest("http://localhost:3000/api/billing/webhook", {
    method: "POST",
    body: JSON.stringify({ type: "order.paid", data: {} }),
  });
  const missingHdrRes = await webhookPost(missingHdrReq);
  assert.equal(missingHdrRes.status, 400, "Missing headers must return 400");

  // 1b. Invalid HMAC signature -> 403
  const nowSec = String(Math.floor(Date.now() / 1000));
  const validShapeUnknownEvent = JSON.stringify({
    type: "unknown.future_event",
    timestamp: new Date().toISOString(),
    data: { id: "evt_1" },
  });
  const badSigReq = new NextRequest("http://localhost:3000/api/billing/webhook", {
    method: "POST",
    headers: {
      "webhook-id": "msg_invalid_sig",
      "webhook-timestamp": nowSec,
      "webhook-signature": "v1,aW52YWxpZHNpZ25hdHVyZXZhbHVlMTIzNDU2Nzg5MA==",
    },
    body: validShapeUnknownEvent,
  });
  const badSigRes = await webhookPost(badSigReq);
  assert.equal(badSigRes.status, 403, "Invalid signature must return 403");

  // 1c. Valid signature + unknown event type -> 202 (no infinite Polar retries)
  const unknownMsgId = "msg_unknown_type_1";
  const unknownSig = signStandardWebhook(
    validShapeUnknownEvent,
    unknownMsgId,
    nowSec,
    testSecret
  );
  const unknownTypeReq = new NextRequest("http://localhost:3000/api/billing/webhook", {
    method: "POST",
    headers: {
      "webhook-id": unknownMsgId,
      "webhook-timestamp": nowSec,
      "webhook-signature": unknownSig,
    },
    body: validShapeUnknownEvent,
  });
  const unknownTypeRes = await webhookPost(unknownTypeReq);
  assert.equal(unknownTypeRes.status, 202, "Unknown event type with valid sig must return 202");

  // 1d. Valid signature + malformed non-JSON body -> 400
  const malformedBody = "{not-valid-json";
  const malformedMsgId = "msg_malformed_1";
  const malformedSig = signStandardWebhook(
    malformedBody,
    malformedMsgId,
    nowSec,
    testSecret
  );
  const malformedReq = new NextRequest("http://localhost:3000/api/billing/webhook", {
    method: "POST",
    headers: {
      "webhook-id": malformedMsgId,
      "webhook-timestamp": nowSec,
      "webhook-signature": malformedSig,
    },
    body: malformedBody,
  });
  const malformedRes = await webhookPost(malformedReq);
  assert.equal(malformedRes.status, 400, "Malformed JSON payload must return 400");

  console.log("2️⃣ Testing duplicate webhook/order idempotency & rollover cap...");

  // In-memory ledger simulator matching `convex/subscription.ts` invariants
  const seenLedgerKeys = new Set<string>();
  const account = {
    creditsBalance: 80,
    topUpBalance: 50,
    lastGrantCursor: "",
  };

  function simulateGrantCreditsIfNeeded(args: {
    grantAmount: number;
    rolloverLimit: number;
    idempotencyKey: string;
    grantCursor: string;
  }) {
    if (seenLedgerKeys.has(args.idempotencyKey)) {
      return { granted: false, reason: "duplicate_idempotency_key" };
    }
    if (account.lastGrantCursor && account.lastGrantCursor === args.grantCursor) {
      return { granted: false, reason: "duplicate_cycle_cursor" };
    }
    const { nextMonthly, deltaMonthly } = calculateRolloverGrant({
      currentMonthly: account.creditsBalance,
      grantAmount: args.grantAmount,
      rolloverLimit: args.rolloverLimit,
    });
    account.creditsBalance = nextMonthly;
    account.lastGrantCursor = args.grantCursor;
    seenLedgerKeys.add(args.idempotencyKey);
    return { granted: true, deltaMonthly };
  }

  // Creator plan grant: +60 with 120 rollover cap (80 + 60 -> capped at 120; topUpBalance stays 50)
  const firstGrant = simulateGrantCreditsIfNeeded({
    grantAmount: 60,
    rolloverLimit: 120,
    idempotencyKey: "order:ord_cycle_1",
    grantCursor: "cycle:sub_1:1798761600000",
  });
  assert.equal(firstGrant.granted, true);
  assert.equal(account.creditsBalance, 120, "Monthly balance must cap at rolloverLimit 120");
  assert.equal(account.topUpBalance, 50, "Top-up balance must never be touched by cycle grants");

  // Duplicate delivery of same order -> skipped
  const dupOrderGrant = simulateGrantCreditsIfNeeded({
    grantAmount: 60,
    rolloverLimit: 120,
    idempotencyKey: "order:ord_cycle_1",
    grantCursor: "cycle:sub_1:1798761600000",
  });
  assert.equal(dupOrderGrant.granted, false);
  assert.equal(dupOrderGrant.reason, "duplicate_idempotency_key");
  assert.equal(account.creditsBalance, 120);

  // Concurrent `subscription.active` event for the exact same cycle cursor -> also skipped!
  const sameCycleSubEvent = simulateGrantCreditsIfNeeded({
    grantAmount: 60,
    rolloverLimit: 120,
    idempotencyKey: "sub:sub_1:1798761600000",
    grantCursor: "cycle:sub_1:1798761600000",
  });
  assert.equal(sameCycleSubEvent.granted, false);
  assert.equal(sameCycleSubEvent.reason, "duplicate_cycle_cursor");
  assert.equal(account.creditsBalance, 120);

  console.log("3️⃣ Testing two-bucket drain order (creditsBalance -> topUpBalance)...");

  // Start with 2 monthly credits and 10 top-up credits; spend 5 -> drains all 2 monthly + 3 top-up
  const splitDebit = calculateTwoBucketDebit(
    { creditsBalance: 2, topUpBalance: 10 },
    5
  );
  assert.equal(splitDebit.ok, true);
  assert.equal(splitDebit.debitMonthly, 2, "Must drain all 2 monthly credits first");
  assert.equal(splitDebit.debitTopUp, 3, "Remaining 3 credits must come from topUpBalance");
  assert.equal(splitDebit.nextMonthly, 0);
  assert.equal(splitDebit.nextTopUp, 7);
  assert.equal(splitDebit.totalRemaining, 7);

  // Spend 8 when only 7 remain -> rejected
  const insufficient = calculateTwoBucketDebit(
    { creditsBalance: splitDebit.nextMonthly, topUpBalance: splitDebit.nextTopUp },
    8
  );
  assert.equal(insufficient.ok, false);
  assert.equal(insufficient.totalRemaining, 7);

  console.log("4️⃣ Testing withCreditGate atomic reserve, 402 rejection, and exact split auto-refund...");

  let liveBuckets = { creditsBalance: 1, topUpBalance: 3 };
  const gateLedger = new Map<string, { debitMonthly: number; debitTopUp: number }>();

  const testAdapter = {
    async consume({
      amount,
      idempotencyKey,
    }: {
      userId: string;
      amount: number;
      idempotencyKey: string;
      reason: string;
    }) {
      const existing = gateLedger.get(idempotencyKey);
      if (existing) {
        return {
          ok: true,
          duplicate: true,
          debitMonthly: existing.debitMonthly,
          debitTopUp: existing.debitTopUp,
          balance: liveBuckets.creditsBalance + liveBuckets.topUpBalance,
        };
      }
      const res = calculateTwoBucketDebit(liveBuckets, amount);
      if (!res.ok) {
        return {
          ok: false,
          debitMonthly: 0,
          debitTopUp: 0,
          balance: res.totalRemaining,
        };
      }
      liveBuckets = {
        creditsBalance: res.nextMonthly,
        topUpBalance: res.nextTopUp,
      };
      gateLedger.set(idempotencyKey, {
        debitMonthly: res.debitMonthly,
        debitTopUp: res.debitTopUp,
      });
      return {
        ok: true,
        debitMonthly: res.debitMonthly,
        debitTopUp: res.debitTopUp,
        balance: res.totalRemaining,
      };
    },
    async refund({
      debitMonthly,
      debitTopUp,
      idempotencyKey,
      consumeIdempotencyKey,
    }: {
      userId: string;
      debitMonthly: number;
      debitTopUp: number;
      idempotencyKey: string;
      consumeIdempotencyKey: string;
      reason: string;
    }) {
      if (gateLedger.has(idempotencyKey) || !gateLedger.has(consumeIdempotencyKey)) {
        return {
          refunded: false,
          balance: liveBuckets.creditsBalance + liveBuckets.topUpBalance,
        };
      }
      const restored = calculateSplitRefund(liveBuckets, {
        debitMonthly,
        debitTopUp,
      });
      liveBuckets = {
        creditsBalance: restored.creditsBalance,
        topUpBalance: restored.topUpBalance,
      };
      gateLedger.set(idempotencyKey, { debitMonthly, debitTopUp });
      return { refunded: true, balance: restored.total };
    },
  };

  // 4a. AI call throws after reserving 2 credits (1 monthly + 1 top-up) -> exact 1+1 split restored!
  await assert.rejects(
    () =>
      withCreditGate(
        {
          userId: "user_test_1",
          requestId: "req_throw_1",
          amount: 2,
          reason: "test_ai_throw",
          enforce: true,
          adapter: testAdapter,
        },
        async () => {
          // Mid-flight check: balance was reserved before AI ran!
          assert.equal(liveBuckets.creditsBalance, 0);
          assert.equal(liveBuckets.topUpBalance, 2);
          throw new Error("Upstream Gemini 503 failure");
        }
      ),
    /Upstream Gemini 503 failure/
  );
  assert.equal(liveBuckets.creditsBalance, 1, "Monthly bucket must be restored to 1 on throw");
  assert.equal(liveBuckets.topUpBalance, 3, "Top-up bucket must be restored to 3 on throw");

  // 4b. AI call returns `{ ok: false }` structured failure -> also auto-refunded!
  const structuredFail = await withCreditGate(
    {
      userId: "user_test_1",
      requestId: "req_soft_fail_1",
      amount: 2,
      reason: "test_ai_soft_fail",
      enforce: true,
      adapter: testAdapter,
      isFailureResult: (r) => !r.ok,
    },
    async () => ({ ok: false as const })
  );
  assert.equal(structuredFail.ok, false);
  assert.equal(liveBuckets.creditsBalance, 1);
  assert.equal(liveBuckets.topUpBalance, 3);

  // 4c. Successful AI call consumes 2 credits (1 monthly + 1 top-up -> 0 monthly, 2 top-up left)
  const okRes = await withCreditGate(
    {
      userId: "user_test_1",
      requestId: "req_success_1",
      amount: 2,
      reason: "test_ai_ok",
      enforce: true,
      adapter: testAdapter,
    },
    async () => ({ ok: true as const })
  );
  assert.equal(okRes.ok, true);
  assert.equal(liveBuckets.creditsBalance, 0);
  assert.equal(liveBuckets.topUpBalance, 2);

  // 4d. Requesting 3 credits when 2 remain -> throws InsufficientCreditsError (402)
  await assert.rejects(
    () =>
      withCreditGate(
        {
          userId: "user_test_1",
          requestId: "req_402_1",
          amount: 3,
          reason: "test_ai_402",
          enforce: true,
          adapter: testAdapter,
        },
        async () => ({ ok: true })
      ),
    (err: unknown) =>
      err instanceof InsufficientCreditsError &&
      err.status === 402 &&
      err.code === "INSUFFICIENT_CREDITS" &&
      err.balance === 2
  );

  console.log("5️⃣ Testing 4x credit display formatting & whole-number invariants...");
  assert.equal(CREDIT_DISPLAY_MULTIPLIER, 4);
  assert.equal(toDisplayCredits(25), 1);
  assert.equal(toDisplayCredits(1_000), 40);
  assert.equal(toDisplayCredits(15_000), 600);
  assert.equal(toDisplayCredits(35_000), 1_400);
  assert.equal(toDisplayCredits(90_000), 3_600);
  assert.equal(toDisplayCredits(45_000), 1_800);
  assert.equal(formatDisplayCredits(35_000), "1,400");
  assert.equal(formatDisplayCredits(90_000), "3,600");
  assert.equal(
    formatActionRange(
      GENERATION_CAPS.standard_frame.minChargeSub,
      GENERATION_CAPS.standard_frame.reserveCapSub
    ),
    "4–8 cr"
  );
  assert.equal(
    formatActionRange(
      GENERATION_CAPS.minor_diff_edit.minChargeSub,
      GENERATION_CAPS.minor_diff_edit.reserveCapSub
    ),
    "1–2 cr"
  );

  console.log("6️⃣ Testing computeMaxOutputTokens (cold cache, Haiku >100K, INPUT_EXCEEDS_CAP)...");
  // Standard frame: 200 sub-credits = $0.034 budget on gemini-helium ($1.50/$7.50, cold cacheWrite $1.875)
  const warmMaxOut = computeMaxOutputTokens({
    action: "standard_frame",
    model: "gemini-helium",
    estimatedInputTokens: 4_000,
    assumeColdCacheWrite: false,
  });
  const coldMaxOut = computeMaxOutputTokens({
    action: "standard_frame",
    model: "gemini-helium",
    estimatedInputTokens: 4_000,
    assumeColdCacheWrite: true,
  });
  assert.ok(coldMaxOut < warmMaxOut, "Cold cache write pricing must yield a tighter output cap");
  assert.ok(warmMaxOut <= GENERATION_CAPS.standard_frame.hardMaxOutCap);

  // Haiku >100K input tokens switches from $0.10/$0.50 to $0.50/$2.50 tier
  assert.ok(MODEL_PRICING["claude-haiku-5-5"].highContextThreshold === 100_000);
  const haikuNormalMaxOut = computeMaxOutputTokens({
    action: "full_page", // 600 sub = $0.102 budget
    model: "claude-haiku-5-5",
    estimatedInputTokens: 80_000, // $0.008 input -> remaining $0.094 -> capped at hardMaxOutCap 13_500
  });
  assert.equal(haikuNormalMaxOut, GENERATION_CAPS.full_page.hardMaxOutCap);

  // 150,000 tokens on Haiku high-context tier ($0.50/1M in = $0.075, $2.50/1M out):
  // Remaining on full_page ($0.102) = $0.027 -> floor(0.027 / 2.5 * 1e6) = 10,800 (< 13,500 hard cap!)
  const haikuHighCtxMaxOut = computeMaxOutputTokens({
    action: "full_page",
    model: "claude-haiku-5-5",
    estimatedInputTokens: 150_000,
  });
  assert.equal(haikuHighCtxMaxOut, 10_800, "Haiku >100K must use $0.50/$2.50 high-context rates");

  // INPUT_EXCEEDS_CAP when input >= budget (e.g. minor_diff_edit budget is $0.0085; 10K helium input = $0.015)
  assert.throws(
    () =>
      computeMaxOutputTokens({
        action: "minor_diff_edit",
        model: "gemini-helium",
        estimatedInputTokens: 10_000,
      }),
    (err: unknown) =>
      err instanceof InputExceedsCapError &&
      err.code === "INPUT_EXCEEDS_CAP" &&
      err.status === 422
  );

  console.log("7️⃣ Testing settleGenerationCredits (-1e-6 float guard, clamp, capOverflow)...");
  // Exact boundary: 6 display cr = 150 sub-credits = 1.5 * $0.017 = $0.0255
  // Even with JS floating point (0.00425 * 6), -1e-6 guard must keep it at 150 (not 175!)
  const exactBoundary = settleGenerationCredits({
    action: "standard_frame", // min 100, cap 200
    rawAiCostUsd: 0.00425 * 6,
  });
  assert.equal(exactBoundary.billedSub, 150);
  assert.equal(exactBoundary.refundSub, 50);
  assert.equal(exactBoundary.capOverflow, false);
  assert.equal(exactBoundary.overflowUsd, 0);

  // Below minCharge -> clamped up to minChargeSub (100)
  const belowMin = settleGenerationCredits({
    action: "standard_frame",
    rawAiCostUsd: 0.001,
  });
  assert.equal(belowMin.billedSub, 100);
  assert.equal(belowMin.refundSub, 100);
  assert.equal(belowMin.capOverflow, false);

  // Above budget ($0.034 for standard_frame) -> clamped to 200, refundSub = 0, capOverflow = true
  const overflowed = settleGenerationCredits({
    action: "standard_frame",
    rawAiCostUsd: 0.044,
  });
  assert.equal(overflowed.billedSub, 200);
  assert.equal(overflowed.refundSub, 0);
  assert.equal(overflowed.capOverflow, true);
  assert.ok(Math.abs(overflowed.overflowUsd - 0.01) < 1e-6);

  console.log("8️⃣ Testing normalizeProviderUsage (Anthropic vs Google/OpenAI & thinking tokens)...");
  // Anthropic: inputTokens is already fresh (separate from cacheRead & cacheWrite)
  const anthropicNorm = normalizeProviderUsage("anthropic", {
    inputTokens: 1_000,
    outputTokens: 500,
    thinkingTokens: 300,
    cacheReadTokens: 4_000,
    cacheWriteTokens: 2_000,
    outputIncludesThinking: false,
  });
  assert.equal(anthropicNorm.freshInputTokens, 1_000);
  assert.equal(anthropicNorm.outputTokens, 800);
  assert.equal(anthropicNorm.totalInputTokens, 7_000);

  // Google: inputTokens includes cached tokens -> subtract cacheRead & cacheWrite
  const googleNorm = normalizeProviderUsage("google", {
    inputTokens: 5_000,
    outputTokens: 1_000,
    thinkingTokens: 400,
    cacheReadTokens: 3_000,
    cacheWriteTokens: 0,
    outputIncludesThinking: false,
  });
  assert.equal(googleNorm.freshInputTokens, 2_000);
  assert.equal(googleNorm.outputTokens, 1_400);
  const googleCost = calculateRawAiCostUsd("gemini-helium", googleNorm);
  // (2000 * 1.50 + 1400 * 7.50 + 3000 * 0.075) / 1e6 = (3000 + 10500 + 225) / 1e6 = 0.013725
  assert.ok(Math.abs(googleCost - 0.013725) < 1e-8);

  // Claude 5.6 thinking guardrail: never between_tools
  assert.equal(getSafeAnthropicThinkingConfig("claude-sonnet-5-6", false), undefined);
  assert.deepEqual(getSafeAnthropicThinkingConfig("claude-sonnet-5-6", true), {
    type: "adaptive",
  });

  console.log("9️⃣ Testing runCappedGeneration (topUp-first refund, 0-refund audit row, dup guard, enforce=false)...");
  let cappedBuckets = { creditsBalance: 100, topUpBalance: 500 };
  const cappedLedger = new Map<string, { debitMonthly: number; debitTopUp: number }>();
  const settleAuditRows: Array<{
    idempotencyKey: string;
    refundSub: number;
    refundTopUp: number;
    refundMonthly: number;
    rawAiCostUsd: number;
    capOverflow: boolean;
  }> = [];

  const cappedAdapter = {
    async consume(args: {
      userId: string;
      amount: number;
      idempotencyKey: string;
      reason: string;
    }) {
      const existing = cappedLedger.get(args.idempotencyKey);
      if (existing) {
        return {
          ok: true,
          duplicate: true,
          debitMonthly: existing.debitMonthly,
          debitTopUp: existing.debitTopUp,
          balance: cappedBuckets.creditsBalance + cappedBuckets.topUpBalance,
        };
      }
      const res = calculateTwoBucketDebit(cappedBuckets, args.amount);
      if (!res.ok) {
        return {
          ok: false,
          duplicate: false,
          debitMonthly: 0,
          debitTopUp: 0,
          balance: res.totalRemaining,
        };
      }
      cappedBuckets = {
        creditsBalance: res.nextMonthly,
        topUpBalance: res.nextTopUp,
      };
      cappedLedger.set(args.idempotencyKey, {
        debitMonthly: res.debitMonthly,
        debitTopUp: res.debitTopUp,
      });
      return {
        ok: true,
        duplicate: false,
        debitMonthly: res.debitMonthly,
        debitTopUp: res.debitTopUp,
        balance: res.totalRemaining,
      };
    },
    async settle(args: {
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
    }) {
      const restored = calculateSettlementRefund(cappedBuckets, {
        refundSub: args.refundSub,
        debitTopUp: args.debitTopUp,
        debitMonthly: args.debitMonthly,
      });
      cappedBuckets = {
        creditsBalance: restored.nextMonthly,
        topUpBalance: restored.nextTopUp,
      };
      settleAuditRows.push({
        idempotencyKey: args.idempotencyKey,
        refundSub: args.refundSub,
        refundTopUp: restored.refundTopUp,
        refundMonthly: restored.refundMonthly,
        rawAiCostUsd: args.rawAiCostUsd,
        capOverflow: args.capOverflow,
      });
      return {
        settled: true,
        duplicate: false,
        refundMonthly: restored.refundMonthly,
        refundTopUp: restored.refundTopUp,
        balance: restored.total,
      };
    },
    async refund(args: {
      userId: string;
      debitMonthly: number;
      debitTopUp: number;
      idempotencyKey: string;
      consumeIdempotencyKey: string;
      reason: string;
    }) {
      const restored = calculateSplitRefund(cappedBuckets, {
        debitMonthly: args.debitMonthly,
        debitTopUp: args.debitTopUp,
      });
      cappedBuckets = {
        creditsBalance: restored.creditsBalance,
        topUpBalance: restored.topUpBalance,
      };
      return { refunded: true, balance: restored.total };
    },
  };

  // 9a. Reserve 200 sub (100 monthly + 100 topUp -> 0 monthly, 400 topUp).
  // Actual cost $0.013725 -> 100 sub billed (4 cr), 100 sub refunded -> ALL 100 refunded to topUpBalance first!
  const run1 = await runCappedGeneration(
    {
      action: "standard_frame",
      model: "gemini-helium",
      requestId: "cap_req_1",
      userId: "user_1",
      estimatedInputTokens: 2_000,
      enforce: true,
      adapter: cappedAdapter,
      extractUsage: () => [
        {
          model: "gemini-helium",
          usage: {
            inputTokens: 5_000,
            outputTokens: 1_000,
            thinkingTokens: 400,
            cacheReadTokens: 3_000,
            outputIncludesThinking: false,
          },
        },
      ],
    },
    async ({ maxOutputTokens }) => {
      assert.ok(maxOutputTokens > 0 && maxOutputTokens <= 6_500);
      return { ok: true };
    }
  );
  assert.deepEqual(run1.credits, {
    reserved: 8,
    billed: 4,
    refunded: 4,
    balanceBefore: 24,
    balanceAfter: 20,
    enforced: true,
  });
  assert.equal(
    run1.credits.balanceBefore! - run1.credits.billed,
    run1.credits.balanceAfter,
    "balanceBefore - billed must equal balanceAfter"
  );
  assert.equal(cappedBuckets.creditsBalance, 0, "Monthly remains 0 because topUp refunded first");
  assert.equal(cappedBuckets.topUpBalance, 500, "All 100 unused sub-credits restored to topUpBalance");
  assert.equal(settleAuditRows.length, 1);
  assert.equal(settleAuditRows[0].refundTopUp, 100);
  assert.equal(settleAuditRows[0].refundMonthly, 0);

  // 9b. Duplicate requestId aborts with DuplicateRequestError (409) and never executes LLM
  let dupExecuted = false;
  await assert.rejects(
    () =>
      runCappedGeneration(
        {
          action: "standard_frame",
          model: "gemini-helium",
          requestId: "cap_req_1",
          userId: "user_1",
          estimatedInputTokens: 2_000,
          enforce: true,
          adapter: cappedAdapter,
          extractUsage: () => [],
        },
        async () => {
          dupExecuted = true;
          return { ok: true };
        }
      ),
    (err: unknown) =>
      err instanceof DuplicateRequestError &&
      err.status === 409 &&
      err.code === "DUPLICATE_REQUEST"
  );
  assert.equal(dupExecuted, false, "Duplicate requestId must abort before running LLM");

  // 9c. Zero-refund settlement (capOverflow = true) STILL writes an audit ledger row!
  const run2 = await runCappedGeneration(
    {
      action: "standard_frame",
      model: "gemini-helium",
      requestId: "cap_req_overflow",
      userId: "user_1",
      estimatedInputTokens: 2_000,
      enforce: true,
      adapter: cappedAdapter,
      extractUsage: () => [
        {
          model: "gemini-helium",
          usage: {
            inputTokens: 4_000,
            outputTokens: 6_000, // 4000*1.5 + 6000*7.5 = $0.051 > $0.034 budget
          },
        },
      ],
    },
    async () => ({ ok: true })
  );
  assert.deepEqual(run2.credits, {
    reserved: 8,
    billed: 8,
    refunded: 0,
    balanceBefore: 20,
    balanceAfter: 12,
    enforced: true,
  });
  assert.equal(run2.settlement.capOverflow, true);
  assert.equal(settleAuditRows.length, 2, "0-refund settlement must still insert an audit row");
  assert.equal(settleAuditRows[1].refundSub, 0);
  assert.equal(settleAuditRows[1].capOverflow, true);

  // 9d. Enforcement-off pass-through: computes maxOutputTokens & simulated settlement without touching adapter
  let adapterTouched = false;
  const untouchedAdapter = {
    async consume() {
      adapterTouched = true;
      throw new Error("should not call consume");
    },
    async settle() {
      adapterTouched = true;
      throw new Error("should not call settle");
    },
    async refund() {
      adapterTouched = true;
      throw new Error("should not call refund");
    },
  };
  const passThrough = await runCappedGeneration(
    {
      action: "standard_frame",
      model: "gemini-helium",
      requestId: "cap_req_passthrough",
      estimatedInputTokens: 2_000,
      enforce: false,
      adapter: untouchedAdapter,
      extractUsage: () => [
        {
          model: "gemini-helium",
          usage: { inputTokens: 2_000, outputTokens: 1_500 },
        },
      ],
    },
    async ({ maxOutputTokens }) => {
      assert.ok(maxOutputTokens > 0 && maxOutputTokens <= 6_500);
      return { ok: true };
    }
  );
  assert.equal(adapterTouched, false, "enforce=false must not call Convex ledger mutations");
  assert.equal(passThrough.enforced, false);
  assert.equal(passThrough.credits.reserved, 8);
  assert.equal(passThrough.credits.billed, 4);
  assert.equal(passThrough.credits.refunded, 4);

  console.log("✅ ALL_POLAR_BILLING_CHECKS_PASSED");
}

run().catch((err) => {
  console.error("❌ BILLING_TEST_FAILED:", err);
  process.exit(1);
});
