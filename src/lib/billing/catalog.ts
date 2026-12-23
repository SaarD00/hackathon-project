export type PlanCode = "free" | "creator" | "pro" | "studio";
export type TopUpCode = "topup_60" | "topup_200";
export type BillingInterval = "monthly" | "yearly";

export interface PlanTierDefinition {
  code: PlanCode;
  name: string;
  tagline: string;
  capacitySubtitle: string;
  monthlyPriceUsd: number;
  yearlyPriceUsd: number;
  /** Stored in integer sub-credits (25 sub-credits = 1 display cr at 4x multiplier). */
  monthlyCredits: number;
  /** Rollover cap in integer sub-credits. */
  rolloverLimit: number;
  highlighted?: boolean;
  features: string[];
}

export interface TopUpPackDefinition {
  code: TopUpCode;
  name: string;
  priceUsd: number;
  /** Stored in integer sub-credits (25 sub-credits = 1 display cr at 4x multiplier). */
  credits: number;
  capacitySubtitle: string;
  description: string;
}

export type CatalogProductEntry =
  | {
      kind: "subscription";
      productId: string;
      plan: Exclude<PlanCode, "free">;
      interval: BillingInterval;
      /** Integer sub-credits granted per billing cycle. */
      credits: number;
      /** Integer sub-credits rollover ceiling. */
      rolloverLimit: number;
    }
  | {
      kind: "topup";
      productId: string;
      pack: TopUpCode;
      /** Integer sub-credits granted permanently into topUpBalance. */
      credits: number;
    };

/** Free tier: 1,000 sub-credits = 40 display cr (4x multiplier); 2/day cap on gemini-3.5-flash-lite. */
export const FREE_TIER_MONTHLY_CREDITS = 1_000;
export const FREE_TIER_ROLLOVER_LIMIT = 1_000;

/**
 * Subscription plan grants in integer sub-credits (with 4x display credit equivalents):
 * - free:    1,000 sub  (40 cr)    | rollover 1,000 sub   (40 cr)
 * - creator: 15,000 sub (600 cr)   | rollover 30,000 sub  (1,200 cr)
 * - pro:     35,000 sub (1,400 cr) | rollover 70,000 sub  (2,800 cr)
 * - studio:  90,000 sub (3,600 cr) | rollover 180,000 sub (7,200 cr)
 */
export const PLAN_TIERS: readonly PlanTierDefinition[] = [
  {
    code: "free",
    name: "Free",
    tagline: "Explore the infinite canvas and fast AI wireframe drafts.",
    capacitySubtitle: "~10 fast drafts · 2/day cap on Flash-Lite",
    monthlyPriceUsd: 0,
    yearlyPriceUsd: 0,
    monthlyCredits: FREE_TIER_MONTHLY_CREDITS, // 1,000 sub = 40 display cr
    rolloverLimit: FREE_TIER_ROLLOVER_LIMIT, // 1,000 sub = 40 display cr
    features: [
      "40 monthly display credits (2/day cap on Flash-Lite)",
      "Infinite canvas & wireframe tools",
      "Standalone HTML & React export",
    ],
  },
  {
    code: "creator",
    name: "Creator",
    tagline: "For solo designers and indie makers shipping fast.",
    capacitySubtitle: "~75 std frames or ~300 minor edits",
    monthlyPriceUsd: 12,
    yearlyPriceUsd: 120,
    monthlyCredits: 15_000, // 15,000 sub = 600 display cr
    rolloverLimit: 30_000, // 30,000 sub = 1,200 display cr
    features: [
      "600 monthly credits (rolls over up to 1,200)",
      "Auto-refund of unused reserved credits per run",
      "Moodboard style-guide extraction",
      "Multi-page ZIP & AI routing export",
    ],
  },
  {
    code: "pro",
    name: "Pro",
    tagline: "For product builders iterating across full app flows.",
    capacitySubtitle: "~175 std frames or ~58 full pages",
    monthlyPriceUsd: 25,
    yearlyPriceUsd: 240,
    monthlyCredits: 35_000, // 35,000 sub = 1,400 display cr
    rolloverLimit: 70_000, // 70,000 sub = 2,800 display cr
    highlighted: true,
    features: [
      "1,400 monthly credits (rolls over up to 2,800)",
      "Priority model escalation & visual annotations",
      "Unlimited projects & design systems",
      "Stackable permanent top-up packs",
    ],
  },
  {
    code: "studio",
    name: "Studio",
    tagline: "High-volume generation capacity for agencies & teams.",
    capacitySubtitle: "~450 std frames or ~150 full pages",
    monthlyPriceUsd: 59,
    yearlyPriceUsd: 588,
    monthlyCredits: 90_000, // 90,000 sub = 3,600 display cr
    rolloverLimit: 180_000, // 180,000 sub = 7,200 display cr
    features: [
      "3,600 monthly credits (rolls over up to 7,200)",
      "Full design-system & multi-screen export",
      "Highest rollover reserve (7,200 credits)",
      "Priority feature access",
    ],
  },
] as const;

/**
 * One-time top-up pack grants in integer sub-credits (4x display equivalents):
 * - topup_60  ($12): 15,000 sub (600 display cr)
 * - topup_200 ($30): 45,000 sub (1,800 display cr)
 */
export const TOPUP_PACKS: readonly TopUpPackDefinition[] = [
  {
    code: "topup_60",
    name: "Starter Boost",
    priceUsd: 12,
    credits: 15_000, // 15,000 sub = 600 display cr
    capacitySubtitle: "~75 std frames",
    description: "+600 permanent credits. Never expires or resets on monthly cycles.",
  },
  {
    code: "topup_200",
    name: "Studio Pack",
    priceUsd: 30,
    credits: 45_000, // 45,000 sub = 1,800 display cr
    capacitySubtitle: "~225 std frames",
    description: "+1,800 permanent credits. Best value for sprint launches.",
  },
] as const;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidPolarProductId(value?: string | null): value is string {
  if (!value) return false;
  return UUID_REGEX.test(value.trim());
}

function sanitizeProductId(raw?: string | null): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  return isValidPolarProductId(trimmed) ? trimmed : "";
}

function readEnvProductId(primaryKey: string, fallbackKey?: string): string {
  const val =
    (process.env[primaryKey] ?? (fallbackKey ? process.env[fallbackKey] : "")) || "";
  return sanitizeProductId(val);
}

/**
 * Resolves the configured Polar Product ID for a given subscription tier + interval.
 * Ignores empty values or placeholders like `"..."` — returns `""` unless a valid UUID is set.
 */
export function getSubscriptionProductId(
  plan: Exclude<PlanCode, "free">,
  interval: BillingInterval
): string {
  if (plan === "creator" && interval === "monthly") {
    return (
      sanitizeProductId(process.env.NEXT_PUBLIC_POLAR_CREATOR_MONTHLY_PRODUCT_ID) ||
      readEnvProductId("POLAR_CREATOR_MONTHLY_PRODUCT_ID")
    );
  }
  if (plan === "creator" && interval === "yearly") {
    return (
      sanitizeProductId(process.env.NEXT_PUBLIC_POLAR_CREATOR_YEARLY_PRODUCT_ID) ||
      readEnvProductId("POLAR_CREATOR_YEARLY_PRODUCT_ID")
    );
  }
  if (plan === "pro" && interval === "monthly") {
    return (
      sanitizeProductId(process.env.NEXT_PUBLIC_POLAR_PRO_MONTHLY_PRODUCT_ID) ||
      readEnvProductId("POLAR_PRO_MONTHLY_PRODUCT_ID")
    );
  }
  if (plan === "pro" && interval === "yearly") {
    return (
      sanitizeProductId(process.env.NEXT_PUBLIC_POLAR_PRO_YEARLY_PRODUCT_ID) ||
      readEnvProductId("POLAR_PRO_YEARLY_PRODUCT_ID")
    );
  }
  if (plan === "studio" && interval === "monthly") {
    return (
      sanitizeProductId(process.env.NEXT_PUBLIC_POLAR_STUDIO_MONTHLY_PRODUCT_ID) ||
      readEnvProductId("POLAR_STUDIO_MONTHLY_PRODUCT_ID")
    );
  }
  return (
    sanitizeProductId(process.env.NEXT_PUBLIC_POLAR_STUDIO_YEARLY_PRODUCT_ID) ||
    readEnvProductId("POLAR_STUDIO_YEARLY_PRODUCT_ID")
  );
}

export function getTopUpProductId(pack: TopUpCode): string {
  if (pack === "topup_60") {
    return (
      sanitizeProductId(process.env.NEXT_PUBLIC_POLAR_TOPUP_60_PRODUCT_ID) ||
      readEnvProductId("POLAR_TOPUP_60_PRODUCT_ID")
    );
  }
  return (
    sanitizeProductId(process.env.NEXT_PUBLIC_POLAR_TOPUP_200_PRODUCT_ID) ||
    readEnvProductId("POLAR_TOPUP_200_PRODUCT_ID")
  );
}

export function getConfiguredBillingIntervals(): BillingInterval[] {
  const paidPlans: Array<Exclude<PlanCode, "free">> = ["creator", "pro", "studio"];
  const intervals: BillingInterval[] = [];
  if (paidPlans.some((p) => Boolean(getSubscriptionProductId(p, "monthly")))) {
    intervals.push("monthly");
  }
  if (paidPlans.some((p) => Boolean(getSubscriptionProductId(p, "yearly")))) {
    intervals.push("yearly");
  }
  return intervals.length > 0 ? intervals : ["monthly"];
}

export function getConfiguredPlanTiers(
  interval: BillingInterval
): PlanTierDefinition[] {
  return PLAN_TIERS.filter((tier) => {
    if (tier.code === "free") return true;
    return Boolean(getSubscriptionProductId(tier.code, interval));
  });
}

export function getConfiguredTopUpPacks(): TopUpPackDefinition[] {
  return TOPUP_PACKS.filter((pack) => Boolean(getTopUpProductId(pack.code)));
}

/**
 * Builds the runtime map of configured Polar Product UUIDs -> Drawply sub-credit entitlements.
 */
export function buildDrawplyProductsMap(): Record<string, CatalogProductEntry> {
  const map: Record<string, CatalogProductEntry> = {};

  const subEntries: Array<{
    plan: Exclude<PlanCode, "free">;
    interval: BillingInterval;
    credits: number;
    rolloverLimit: number;
  }> = [
    // Creator: 15,000 sub (600 display cr), rollover 30,000 sub (1,200 display cr)
    { plan: "creator", interval: "monthly", credits: 15_000, rolloverLimit: 30_000 },
    { plan: "creator", interval: "yearly", credits: 15_000, rolloverLimit: 30_000 },
    // Pro: 35,000 sub (1,400 display cr), rollover 70,000 sub (2,800 display cr)
    { plan: "pro", interval: "monthly", credits: 35_000, rolloverLimit: 70_000 },
    { plan: "pro", interval: "yearly", credits: 35_000, rolloverLimit: 70_000 },
    // Studio: 90,000 sub (3,600 display cr), rollover 180,000 sub (7,200 display cr)
    { plan: "studio", interval: "monthly", credits: 90_000, rolloverLimit: 180_000 },
    { plan: "studio", interval: "yearly", credits: 90_000, rolloverLimit: 180_000 },
  ];

  for (const item of subEntries) {
    const pid = getSubscriptionProductId(item.plan, item.interval);
    if (pid) {
      map[pid] = {
        kind: "subscription",
        productId: pid,
        plan: item.plan,
        interval: item.interval,
        credits: item.credits,
        rolloverLimit: item.rolloverLimit,
      };
    }
  }

  const topUpEntries: Array<{ pack: TopUpCode; credits: number }> = [
    // TOPUP_60 ($12): 15,000 sub (600 display cr)
    { pack: "topup_60", credits: 15_000 },
    // TOPUP_200 ($30): 45,000 sub (1,800 display cr)
    { pack: "topup_200", credits: 45_000 },
  ];

  for (const item of topUpEntries) {
    const pid = getTopUpProductId(item.pack);
    if (pid) {
      map[pid] = {
        kind: "topup",
        productId: pid,
        pack: item.pack,
        credits: item.credits,
      };
    }
  }

  return map;
}

export function resolveCatalogProduct(
  productId?: string | null
): CatalogProductEntry | null {
  if (!productId) return null;
  const trimmed = productId.trim();
  if (!trimmed) return null;
  const map = buildDrawplyProductsMap();
  return map[trimmed] ?? null;
}

export function getPlanDefinition(code?: string | null): PlanTierDefinition {
  const found = PLAN_TIERS.find((t) => t.code === code);
  return found ?? PLAN_TIERS[0];
}
