"use client";

import "@/app/landing.css";
import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  CreditCard,
  Loader2,
  RefreshCw,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import DrawplyLogo from "@/components/landing/DrawplyLogo";
import { useBilling } from "@/hooks/use-billing";
import {
  FREE_TIER_MONTHLY_CREDITS,
  FREE_TIER_ROLLOVER_LIMIT,
  getConfiguredBillingIntervals,
  getConfiguredPlanTiers,
  getConfiguredTopUpPacks,
  type BillingInterval,
  type PlanCode,
} from "@/lib/billing/catalog";
import {
  formatActionRange,
  formatDisplayCredits,
} from "@/lib/billing/credit-display";
import { GENERATION_CAPS } from "@/lib/billing/credit-engine";

function handleSpotlightMove(e: React.MouseEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
}

function BillingContent() {
  const searchParams = useSearchParams();
  const portalNotice = searchParams.get("portal");

  const availableIntervals = useMemo(() => getConfiguredBillingIntervals(), []);
  const [interval, setInterval] = useState<BillingInterval>(
    availableIntervals[0] ?? "monthly"
  );

  const visibleTiers = useMemo(
    () => getConfiguredPlanTiers(interval),
    [interval]
  );
  const visibleTopUps = useMemo(() => getConfiguredTopUpPacks(), []);

  const {
    creditBalance,
    isCheckingOut,
    activeCheckoutKey,
    startSubscriptionCheckout,
    startTopUpCheckout,
  } = useBilling();

  const rawPlan = creditBalance?.plan;
  const currentPlan: PlanCode =
    rawPlan === "creator" || rawPlan === "pro" || rawPlan === "studio"
      ? rawPlan
      : "free";

  const [isSyncing, setIsSyncing] = useState(false);
  const autoSyncedRef = useRef(false);

  const handleSyncFromPolar = async (silent = false) => {
    setIsSyncing(true);
    try {
      const res = await fetch("/api/billing/sync", { method: "POST" });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        synced?: boolean;
        downgradedToFree?: boolean;
        error?: string;
      } | null;
      if (!silent) {
        if (data?.downgradedToFree) {
          toast.success("Subscription removed — reverted to Free plan (40 cr).");
        } else if (data?.synced) {
          toast.success("Synced your active Polar subscription & credits!");
        } else if (data?.ok) {
          toast.info("Subscription is already up to date.");
        } else {
          toast.error(data?.error || "Could not sync from Polar.");
        }
      }
    } catch {
      if (!silent) toast.error("Network error while syncing from Polar.");
    } finally {
      setIsSyncing(false);
    }
  };

  // Automatically reconcile with Polar once on load so both upgrades and cancellations reflect immediately
  useEffect(() => {
    if (creditBalance && !autoSyncedRef.current) {
      autoSyncedRef.current = true;
      void handleSyncFromPolar(true);
    }
  }, [creditBalance]);

  const totalCredits = creditBalance?.total ?? FREE_TIER_MONTHLY_CREDITS;
  const monthlyCredits = creditBalance?.monthlyCredits ?? FREE_TIER_MONTHLY_CREDITS;
  const topUpCredits = creditBalance?.topUpCredits ?? 0;
  const rolloverLimit = creditBalance?.rolloverLimit ?? FREE_TIER_ROLLOVER_LIMIT;
  const showTopUpBucket = visibleTopUps.length > 0 || topUpCredits > 0;
  const renewalDate = creditBalance?.currentPeriodEnd
    ? new Date(creditBalance.currentPeriodEnd).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;

  const monthlyFillPct =
    rolloverLimit > 0
      ? Math.max(4, Math.min(100, Math.round((monthlyCredits / rolloverLimit) * 100)))
      : 0;

  const gridColsClass =
    visibleTiers.length >= 4
      ? "lg:grid-cols-4"
      : visibleTiers.length === 3
        ? "lg:grid-cols-3"
        : "lg:grid-cols-2";

  return (
    <div className="drawply-landing min-h-screen bg-[#06060B] text-[#E4E1EE] antialiased selection:bg-[#4F46E5] selection:text-white relative overflow-x-clip">
      {/* Subtle Drawply architectural grid & horizon glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[440px] iso-grid-bg opacity-80"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[340px] hero-horizon-line opacity-55"
      />

      {/* Top Navigation — matches Dashboard Home header rhythm */}
      <header className="sticky top-0 z-40 bg-[#06060B]/75 backdrop-blur-md">
        <div className="w-full max-w-[1160px] mx-auto px-4 sm:px-6 pt-5 pb-4 flex items-center justify-between gap-4 border-b border-[#3D3D4E]/30">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2.5 rounded-[12px] px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7BD0FF] select-none shrink-0"
            >
              <DrawplyLogo />
              <span className="text-[16px] leading-[24px] tracking-[-0.2px] font-semibold text-[#E4E1EE]">
                Drawply
              </span>
            </Link>
            <span className="text-[#3D3D4E] select-none hidden sm:inline">/</span>
            <span className="text-[13.5px] text-[#918FA1] font-medium hidden sm:inline">
              Billing
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-[#11111A] hover:bg-[#181824] border border-[#3D3D4E]/60 hover:border-[#C3C0FF]/40 text-[12.5px] font-medium text-[#C7C4D8] hover:text-[#E4E1EE] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#918FA1]" />
              <span className="hidden sm:inline">Workspace</span>
            </Link>

            <button
              type="button"
              onClick={() => void handleSyncFromPolar(false)}
              disabled={isSyncing}
              title="Sync active subscription from Polar"
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-[#11111A] hover:bg-[#181824] border border-[#3D3D4E]/60 hover:border-[#C3C0FF]/40 text-[12.5px] font-medium text-[#C7C4D8] hover:text-[#E4E1EE] transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#918FA1] ${isSyncing ? "animate-spin text-[#C3C0FF]" : ""}`}
              />
              <span className="hidden sm:inline">
                {isSyncing ? "Syncing" : "Sync"}
              </span>
            </button>

            <a
              href="/api/billing/portal"
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#181824] hover:bg-[#222232] border border-[#C3C0FF]/28 hover:border-[#C3C0FF]/50 text-[12.5px] font-medium text-[#E4E1EE] transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
            >
              <CreditCard className="w-3.5 h-3.5 text-[#C3C0FF]" />
              <span>Manage</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#918FA1]" />
            </a>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-[1160px] mx-auto px-4 sm:px-6 pt-10 pb-20 space-y-12">
        {portalNotice === "unavailable" && (
          <div
            role="status"
            className="dp-dash-enter rounded-[14px] px-4 py-3 bg-[#11111A] border border-[#C3C0FF]/25 text-[13px] text-[#C7C4D8] flex items-center gap-3"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#7BD0FF] shrink-0" />
            <span>
              Your Polar Customer Portal becomes available right after your first
              subscription checkout.
            </span>
          </div>
        )}

        {/* Editorial Page Title */}
        <section className="dp-dash-enter flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-[11px] font-dp-code uppercase tracking-[0.12em] text-[#918FA1]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C3C0FF]" />
              <span>Workspace Billing</span>
            </div>
            <h1 className="font-dp-display text-[30px] sm:text-[38px] leading-[1.12] font-bold tracking-[-0.03em] text-metallic">
              Plans &amp; Credits
            </h1>
            <p className="text-[14px] leading-[22px] text-[#918FA1] max-w-lg">
              Manage your subscription tier, monitor live credit pools, and scale
              AI generation capacity as your workspace grows.
            </p>
          </div>
        </section>

        {/* Live Credit Ledger Strip */}
        <section
          aria-label="Credit balance summary"
          onMouseMove={handleSpotlightMove}
          className="dp-dash-enter dp-dash-card rounded-[20px] p-6 sm:p-7 overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 top-0 h-px hero-horizon-rim opacity-50"
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Primary Balance Readout */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#181824] border border-[#3D3D4E]/70 text-[11px] font-dp-code uppercase tracking-[0.06em] text-[#C3C0FF]">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      currentPlan === "free" ? "bg-[#918FA1]" : "bg-emerald-400"
                    }`}
                  />
                  <span>{currentPlan} tier</span>
                </span>
                {creditBalance?.status &&
                  creditBalance.status !== "free" &&
                  creditBalance.status !== "active" && (
                    <span className="px-2.5 py-1 rounded-full bg-[#181824] border border-[#3D3D4E]/60 text-[11px] font-dp-code uppercase tracking-[0.04em] text-[#918FA1]">
                      {creditBalance.status}
                    </span>
                  )}
                {renewalDate && (
                  <span className="text-[12px] font-dp-code text-[#918FA1]">
                    Renews {renewalDate}
                  </span>
                )}
              </div>

              <div className="flex items-baseline gap-3">
                <span className="font-dp-display text-[40px] sm:text-[46px] leading-none font-bold tracking-[-0.04em] text-metallic tabular-nums">
                  {formatDisplayCredits(totalCredits)}
                </span>
                <span className="text-[14px] text-[#918FA1] font-medium">
                  credits available
                </span>
              </div>

              {/* Clean capacity bar */}
              <div className="space-y-1.5 max-w-md">
                <div className="h-1.5 w-full rounded-full bg-[#181824] overflow-hidden border border-white/[0.04]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#4F46E5] via-[#C3C0FF] to-[#7BD0FF] transition-all duration-500"
                    style={{ width: `${monthlyFillPct}%` }}
                  />
                </div>
                <p className="text-[12px] text-[#918FA1]">
                  {showTopUpBucket
                    ? "Monthly credits spend first and roll over up to your tier cap. Unused reserved credits are auto-refunded after each run (top-up pool first)."
                    : "Unused monthly credits roll over up to your plan’s cap, and unused reserved credits are automatically refunded after every generation."}
                </p>
              </div>
            </div>

            {/* Compact Hairline Metric Cells */}
            <div
              className={`lg:col-span-5 grid gap-3 ${
                showTopUpBucket ? "grid-cols-2" : "grid-cols-1 sm:grid-cols-2"
              }`}
            >
              <div className="rounded-[14px] p-4 bg-[#0C0C14]/85 border border-[#3D3D4E]/45">
                <span className="text-[11px] font-dp-code uppercase tracking-[0.06em] text-[#918FA1]">
                  Monthly Pool
                </span>
                <p className="mt-2 font-dp-code text-[22px] font-semibold tabular-nums text-[#E4E1EE]">
                  {formatDisplayCredits(monthlyCredits)}
                  <span className="text-[12px] font-normal text-[#918FA1]">
                    {" "}
                    / {formatDisplayCredits(rolloverLimit)}
                  </span>
                </p>
                <p className="mt-1 text-[11.5px] text-[#918FA1]">
                  Rollover cap
                </p>
              </div>

              {showTopUpBucket ? (
                <div className="rounded-[14px] p-4 bg-[#0C0C14]/85 border border-[#7BD0FF]/25">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-dp-code uppercase tracking-[0.06em] text-[#918FA1]">
                      Top-Up Pool
                    </span>
                    <Zap className="w-3.5 h-3.5 text-[#7BD0FF]" />
                  </div>
                  <p className="mt-2 font-dp-code text-[22px] font-semibold tabular-nums text-[#E4E1EE]">
                    {formatDisplayCredits(topUpCredits)}
                  </p>
                  <p className="mt-1 text-[11.5px] text-[#7BD0FF]/85">
                    Never expires
                  </p>
                </div>
              ) : (
                <div className="rounded-[14px] p-4 bg-[#0C0C14]/85 border border-[#3D3D4E]/45">
                  <span className="text-[11px] font-dp-code uppercase tracking-[0.06em] text-[#918FA1]">
                    Billing Cycle
                  </span>
                  <p className="mt-2 font-dp-code text-[18px] font-semibold text-[#E4E1EE] capitalize">
                    {currentPlan === "free" ? "Free" : "Active"}
                  </p>
                  <p className="mt-1 text-[11.5px] text-[#918FA1]">
                    {renewalDate ? renewalDate : "No active charge"}
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Subscription Plans */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-dp-display text-[20px] sm:text-[22px] font-semibold tracking-[-0.02em] text-[#E4E1EE]">
                Subscription Plans
              </h2>
              <p className="text-[13.5px] text-[#918FA1]">
                Choose the monthly credit allowance that fits your design workflow.
              </p>
            </div>

            {availableIntervals.length > 1 && (
              <div
                role="group"
                aria-label="Billing interval"
                className="inline-flex items-center self-start p-1 rounded-full bg-[#11111A] border border-[#3D3D4E]/55"
              >
                {availableIntervals.includes("monthly") && (
                  <button
                    type="button"
                    onClick={() => setInterval("monthly")}
                    className={`px-4 py-1.5 rounded-full text-[12.5px] font-medium transition-all cursor-pointer ${
                      interval === "monthly"
                        ? "bg-[#222232] text-[#E4E1EE] border border-[#C3C0FF]/25 shadow-sm"
                        : "text-[#918FA1] hover:text-[#E4E1EE]"
                    }`}
                  >
                    Monthly
                  </button>
                )}
                {availableIntervals.includes("yearly") && (
                  <button
                    type="button"
                    onClick={() => setInterval("yearly")}
                    className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[12.5px] font-medium transition-all cursor-pointer ${
                      interval === "yearly"
                        ? "bg-[#222232] text-[#E4E1EE] border border-[#C3C0FF]/25 shadow-sm"
                        : "text-[#918FA1] hover:text-[#E4E1EE]"
                    }`}
                  >
                    <span>Yearly</span>
                    <span className="px-1.5 py-0.5 rounded-full bg-[#4F46E5]/25 text-[10px] font-dp-code text-[#C3C0FF]">
                      -20%
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>

          <div className={`grid grid-cols-1 md:grid-cols-2 ${gridColsClass} gap-5`}>
            {visibleTiers.map((tier, idx) => {
              const isCurrent = currentPlan === tier.code;
              const isFree = tier.code === "free";
              const displayPrice =
                interval === "monthly"
                  ? tier.monthlyPriceUsd
                  : Math.round(tier.yearlyPriceUsd / 12);
              const buttonKey = `${tier.code}:${interval}`;
              const isBusy = activeCheckoutKey === buttonKey;

              return (
                <article
                  key={tier.code}
                  onMouseMove={handleSpotlightMove}
                  style={{ animationDelay: `${idx * 60}ms` }}
                  className={`dp-dash-enter dp-dash-card flex flex-col justify-between rounded-[20px] p-6 overflow-hidden ${
                    tier.highlighted ? "dp-dash-featured" : ""
                  }`}
                >
                  {tier.highlighted && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-6 top-0 h-px hero-horizon-rim opacity-80"
                    />
                  )}

                  <div className="space-y-5">
                    {/* Plan Name & Badge */}
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-dp-display text-[17px] font-semibold tracking-[-0.015em] text-[#E4E1EE]">
                        {tier.name}
                      </h3>
                      {isCurrent ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-400/30 text-[10.5px] font-dp-code uppercase tracking-[0.05em] text-emerald-300">
                          Active
                        </span>
                      ) : tier.highlighted ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#4F46E5]/20 border border-[#C3C0FF]/35 text-[10.5px] font-dp-code uppercase tracking-[0.05em] text-[#C3C0FF]">
                          Popular
                        </span>
                      ) : null}
                    </div>

                    <p className="text-[13px] leading-[20px] text-[#918FA1] min-h-[40px]">
                      {tier.tagline}
                    </p>

                    {/* Price */}
                    <div className="pt-1">
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-dp-display text-[36px] leading-none font-bold tracking-[-0.035em] text-metallic tabular-nums">
                          ${displayPrice}
                        </span>
                        <span className="text-[13px] text-[#918FA1]">/mo</span>
                      </div>
                      <p className="text-[11.5px] font-dp-code text-[#918FA1] mt-1.5">
                        {isFree
                          ? "Free forever"
                          : interval === "yearly"
                            ? `$${tier.yearlyPriceUsd} billed annually`
                            : "Billed monthly"}
                      </p>
                    </div>

                    {/* Credit Allowance Pill */}
                    <div className="rounded-[12px] px-3.5 py-2.5 bg-[#0C0C14]/85 border border-[#3D3D4E]/45 space-y-1">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-dp-code text-[#E4E1EE] font-medium">
                          {formatDisplayCredits(tier.monthlyCredits)} cr / mo
                        </span>
                        <span className="font-dp-code text-[11px] text-[#918FA1]">
                          cap {formatDisplayCredits(tier.rolloverLimit)}
                        </span>
                      </div>
                      <p className="text-[11px] font-dp-code text-[#7BD0FF]/80">
                        {tier.capacitySubtitle}
                      </p>
                    </div>

                    <div className="hairline-divider" />

                    {/* Features */}
                    <ul className="space-y-2.5">
                      {tier.features.map((feat) => (
                        <li
                          key={feat}
                          className="flex items-start gap-2.5 text-[13px] leading-[19px] text-[#C7C4D8]"
                        >
                          <Check
                            className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                              tier.highlighted
                                ? "text-[#7BD0FF]"
                                : "text-[#C3C0FF]/80"
                            }`}
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Action CTA */}
                  <div className="pt-7">
                    {isFree ? (
                      <div className="w-full h-10 rounded-full bg-[#0C0C14] border border-[#3D3D4E]/45 flex items-center justify-center text-[12.5px] font-medium text-[#918FA1]">
                        {isCurrent ? "Current Plan" : "Included Base Tier"}
                      </div>
                    ) : isCurrent ? (
                      <a
                        href="/api/billing/portal"
                        className="w-full h-10 rounded-full bg-[#181824] hover:bg-[#222232] border border-[#C3C0FF]/30 flex items-center justify-center gap-1.5 text-[12.5px] font-medium text-[#E4E1EE] transition-colors"
                      >
                        <span>Manage Subscription</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#918FA1]" />
                      </a>
                    ) : tier.highlighted ? (
                      <span className="dp-grad-pill w-full">
                        <button
                          type="button"
                          disabled={isCheckingOut}
                          onClick={() =>
                            void startSubscriptionCheckout(
                              tier.code as Exclude<PlanCode, "free">,
                              interval
                            )
                          }
                          className="w-full h-10 rounded-full bg-[#090A18] hover:bg-[#101226] text-[13px] font-medium text-white flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {isBusy ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C3C0FF]" />
                              <span>Opening Checkout...</span>
                            </>
                          ) : (
                            <span>Upgrade to {tier.name}</span>
                          )}
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={isCheckingOut}
                        onClick={() =>
                          void startSubscriptionCheckout(
                            tier.code as Exclude<PlanCode, "free">,
                            interval
                          )
                        }
                        className="w-full h-10 rounded-full bg-[#181824] hover:bg-[#222232] text-[#E4E1EE] border border-[#3D3D4E]/75 hover:border-[#C3C0FF]/45 text-[13px] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {isBusy ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C3C0FF]" />
                            <span>Opening Checkout...</span>
                          </>
                        ) : (
                          <span>Upgrade to {tier.name}</span>
                        )}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Permanent One-Time Top-Up Packs (shown only if configured in .env.local) */}
        {visibleTopUps.length > 0 && (
          <section className="space-y-5 pt-2">
            <div className="space-y-1">
              <h2 className="font-dp-display text-[20px] sm:text-[22px] font-semibold tracking-[-0.02em] text-[#E4E1EE]">
                One-Time Top-Up Packs
              </h2>
              <p className="text-[13.5px] text-[#918FA1]">
                Top-up credits stack permanently and are only spent after your
                monthly pool reaches zero.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {visibleTopUps.map((pack) => {
                const isBusy = activeCheckoutKey === pack.code;
                return (
                  <div
                    key={pack.code}
                    onMouseMove={handleSpotlightMove}
                    className="dp-dash-card rounded-[18px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 overflow-hidden"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2.5">
                        <span className="font-dp-display text-[16px] font-semibold text-[#E4E1EE]">
                          {pack.name}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#7BD0FF]/10 border border-[#7BD0FF]/28 text-[11px] font-dp-code text-[#7BD0FF]">
                          +{formatDisplayCredits(pack.credits)} cr
                        </span>
                        <span className="text-[11px] font-dp-code text-[#918FA1]">
                          {pack.capacitySubtitle}
                        </span>
                      </div>
                      <p className="text-[12.5px] text-[#918FA1]">
                        {pack.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={isCheckingOut}
                      onClick={() => void startTopUpCheckout(pack.code)}
                      className="shrink-0 h-10 px-5 rounded-full bg-[#181824] hover:bg-[#222232] border border-[#3D3D4E]/75 hover:border-[#7BD0FF]/45 text-[13px] font-medium text-[#E4E1EE] flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {isBusy ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7BD0FF]" />
                          <span>Opening...</span>
                        </>
                      ) : (
                        <span>Buy for ${pack.priceUsd}</span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}
        {/* Action Credit Cost Guide & Auto-Refund Policy */}
        <section className="space-y-5 pt-2">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1">
              <h2 className="font-dp-display text-[20px] sm:text-[22px] font-semibold tracking-[-0.02em] text-[#E4E1EE]">
                Credit Usage per Action
              </h2>
              <p className="text-[13.5px] text-[#918FA1]">
                We reserve the action ceiling up front and settle actual token usage
                on completion — unused credits are automatically refunded.
              </p>
            </div>
            <span className="inline-flex items-center self-start sm:self-auto gap-1.5 px-3 py-1 rounded-full bg-[#11111A] border border-[#3D3D4E]/60 text-[11px] font-dp-code text-[#C3C0FF]">
              Auto-refunds top-up pool first
            </span>
          </div>

          <div
            onMouseMove={handleSpotlightMove}
            className="dp-dash-card rounded-[18px] overflow-hidden"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#3D3D4E]/45 text-[11px] font-dp-code uppercase tracking-[0.06em] text-[#918FA1]">
                    <th className="py-3 px-5 font-medium">Action</th>
                    <th className="py-3 px-4 font-medium hidden md:table-cell">
                      Default Model
                    </th>
                    <th className="py-3 px-5 font-medium text-right">
                      Credit Range
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#3D3D4E]/30 text-[13px]">
                  {Object.values(GENERATION_CAPS).map((cap) => (
                    <tr
                      key={cap.action}
                      className="hover:bg-white/[0.02] transition-colors"
                    >
                      <td className="py-3.5 px-5">
                        <div className="font-medium text-[#E4E1EE]">
                          {cap.label}
                        </div>
                        <div className="text-[12px] text-[#918FA1] mt-0.5">
                          {cap.description}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 hidden md:table-cell">
                        <span className="px-2 py-0.5 rounded-md bg-[#0C0C14] border border-[#3D3D4E]/50 font-dp-code text-[11.5px] text-[#C7C4D8]">
                          {cap.defaultModel}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <span className="font-dp-code font-medium text-[#7BD0FF] tabular-nums">
                          {formatActionRange(cap.minChargeSub, cap.reserveCapSub)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default function BillingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#06060B] flex items-center justify-center text-[#918FA1]">
          <Loader2 className="w-5 h-5 animate-spin" />
        </div>
      }
    >
      <BillingContent />
    </Suspense>
  );
}
