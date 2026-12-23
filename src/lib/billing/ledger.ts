export interface TwoBucketBalance {
  creditsBalance: number;
  topUpBalance: number;
}

export interface TwoBucketDebitResult {
  ok: boolean;
  debitMonthly: number;
  debitTopUp: number;
  nextMonthly: number;
  nextTopUp: number;
  totalRemaining: number;
}

/**
 * Pure two-bucket debit calculator (integer sub-credits):
 * Always drains `creditsBalance` (monthly expiring/rollover bucket) first,
 * then drains `topUpBalance` (permanent purchased top-up packs).
 */
export function calculateTwoBucketDebit(
  current: TwoBucketBalance,
  amount: number
): TwoBucketDebitResult {
  const safeMonthly = Math.max(0, Math.floor(current.creditsBalance));
  const safeTopUp = Math.max(0, Math.floor(current.topUpBalance));
  const needed = Math.max(0, Math.floor(amount));

  if (needed === 0) {
    return {
      ok: true,
      debitMonthly: 0,
      debitTopUp: 0,
      nextMonthly: safeMonthly,
      nextTopUp: safeTopUp,
      totalRemaining: safeMonthly + safeTopUp,
    };
  }

  if (safeMonthly + safeTopUp < needed) {
    return {
      ok: false,
      debitMonthly: 0,
      debitTopUp: 0,
      nextMonthly: safeMonthly,
      nextTopUp: safeTopUp,
      totalRemaining: safeMonthly + safeTopUp,
    };
  }

  const debitMonthly = Math.min(safeMonthly, needed);
  const debitTopUp = needed - debitMonthly;
  const nextMonthly = safeMonthly - debitMonthly;
  const nextTopUp = safeTopUp - debitTopUp;

  return {
    ok: true,
    debitMonthly,
    debitTopUp,
    nextMonthly,
    nextTopUp,
    totalRemaining: nextMonthly + nextTopUp,
  };
}

/**
 * Pure rollover grant calculator (integer sub-credits):
 * Adds `grantAmount` to `creditsBalance` capped at `rolloverLimit`.
 * Never touches `topUpBalance`.
 */
export function calculateRolloverGrant(params: {
  currentMonthly: number;
  grantAmount: number;
  rolloverLimit: number;
}): { nextMonthly: number; deltaMonthly: number } {
  const currentMonthly = Math.max(0, Math.floor(params.currentMonthly));
  const grantAmount = Math.max(0, Math.floor(params.grantAmount));
  const cap = Math.max(grantAmount, Math.floor(params.rolloverLimit));

  const nextMonthly = Math.min(cap, currentMonthly + grantAmount);
  return {
    nextMonthly,
    deltaMonthly: nextMonthly - currentMonthly,
  };
}

/**
 * Pure full-refund calculator restoring exact `debitMonthly` and `debitTopUp` splits.
 */
export function calculateSplitRefund(
  current: TwoBucketBalance,
  split: { debitMonthly: number; debitTopUp: number }
): TwoBucketBalance & { total: number } {
  const nextMonthly =
    Math.max(0, Math.floor(current.creditsBalance)) +
    Math.max(0, Math.floor(split.debitMonthly));
  const nextTopUp =
    Math.max(0, Math.floor(current.topUpBalance)) +
    Math.max(0, Math.floor(split.debitTopUp));
  return {
    creditsBalance: nextMonthly,
    topUpBalance: nextTopUp,
    total: nextMonthly + nextTopUp,
  };
}

/**
 * Pure settlement unused-reserve refund calculator:
 * Restores unused reserved sub-credits to `topUpBalance` FIRST (up to `debitTopUp`),
 * then restores the remainder to `creditsBalance`.
 */
export function calculateSettlementRefund(
  current: TwoBucketBalance,
  params: {
    refundSub: number;
    debitTopUp: number;
    debitMonthly: number;
  }
): {
  refundTopUp: number;
  refundMonthly: number;
  nextMonthly: number;
  nextTopUp: number;
  total: number;
} {
  const safeMonthly = Math.max(0, Math.floor(current.creditsBalance));
  const safeTopUp = Math.max(0, Math.floor(current.topUpBalance));
  const safeDebitTopUp = Math.max(0, Math.floor(params.debitTopUp));
  const safeDebitMonthly = Math.max(0, Math.floor(params.debitMonthly));
  const maxRefundable = safeDebitTopUp + safeDebitMonthly;
  const safeRefund = Math.min(
    maxRefundable,
    Math.max(0, Math.floor(params.refundSub))
  );

  const refundTopUp = Math.min(safeRefund, safeDebitTopUp);
  const refundMonthly = Math.max(0, safeRefund - refundTopUp);
  const nextTopUp = safeTopUp + refundTopUp;
  const nextMonthly = safeMonthly + refundMonthly;

  return {
    refundTopUp,
    refundMonthly,
    nextMonthly,
    nextTopUp,
    total: nextMonthly + nextTopUp,
  };
}
