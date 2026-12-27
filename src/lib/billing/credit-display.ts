/**
 * Client-safe credit display utilities for Drawply's 4x display multiplier.
 *
 * Internal ledger unit: integer sub-credits (100 sub-credits = 1.00 base credit = $0.017 max raw AI COGS).
 * Settlement step: 25 sub-credits = 0.25 base credits = 1 display credit ($0.00425 max raw AI COGS).
 *
 * Because every grant and settlement step is a multiple of 25 sub-credits,
 * the 4x display multiplier produces clean whole integers with zero decimals.
 */

export const SUB_CREDITS_PER_CREDIT = 100;
export const SETTLEMENT_STEP_SUB = 25;
export const MAX_AI_COST_PER_CREDIT_USD = 0.017;
export const CREDIT_DISPLAY_MULTIPLIER = 4;

/** Sub-credits per 1 whole display credit (100 / 4 = 25). */
export const SUB_CREDITS_PER_DISPLAY_CREDIT =
  SUB_CREDITS_PER_CREDIT / CREDIT_DISPLAY_MULTIPLIER;

/**
 * Converts integer sub-credits into whole display credits (4x multiplier).
 * Examples: 25 -> 1, 100 -> 4, 1_000 -> 40, 15_000 -> 600, 35_000 -> 1400, 90_000 -> 3600.
 */
export function toDisplayCredits(subCredits: number): number {
  if (!Number.isFinite(subCredits)) return 0;
  return Math.round(
    (subCredits * CREDIT_DISPLAY_MULTIPLIER) / SUB_CREDITS_PER_CREDIT
  );
}

/**
 * Formats integer sub-credits as a whole-number display string (no decimals).
 * Example: 35_000 -> "1,400"
 */
export function formatDisplayCredits(subCredits: number): string {
  return toDisplayCredits(subCredits).toLocaleString("en-US", {
    maximumFractionDigits: 0,
  });
}

/**
 * Formats integer sub-credits compactly for tight UI pills (e.g., navbar badge).
 * Keeps exact integers up to 9,999 so every single credit spend (e.g. 1,400 -> 1,396)
 * is immediately visible, and abbreviates 10,000+ to 10k / 1.2m.
 */
export function formatCompactDisplayCredits(subCredits: number): string {
  const display = toDisplayCredits(subCredits);
  const abs = Math.abs(display);
  if (abs >= 1_000_000) {
    return `${(display / 1_000_000).toFixed(1).replace(/\.0$/, "")}m`;
  }
  if (abs >= 10_000) {
    return `${(display / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  }
  return display.toLocaleString("en-US", { maximumFractionDigits: 0 });
}

/**
 * Formats a generation action's min..cap sub-credit range in display credits.
 * Example: (100, 200) -> "4–8 cr"
 */
export function formatActionRange(minSub: number, capSub: number): string {
  const minDisplay = toDisplayCredits(minSub);
  const capDisplay = toDisplayCredits(capSub);
  if (minDisplay === capDisplay) {
    return `${minDisplay.toLocaleString("en-US", { maximumFractionDigits: 0 })} cr`;
  }
  return `${minDisplay.toLocaleString("en-US", { maximumFractionDigits: 0 })}–${capDisplay.toLocaleString("en-US", { maximumFractionDigits: 0 })} cr`;
}
