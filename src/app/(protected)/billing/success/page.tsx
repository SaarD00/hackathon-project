"use client";

import "@/app/landing.css";
import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "convex/react";
import { ArrowRight, CheckCircle2, Clock, Loader2 } from "lucide-react";
import { api } from "../../../../../convex/_generated/api";
import DrawplyLogo from "@/components/landing/DrawplyLogo";
import { formatDisplayCredits } from "@/lib/billing/credit-display";

function BillingSuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const checkoutId = searchParams.get("checkout_id");

  const hasEntitlement = useQuery(api.subscription.hasEntitlement, {});
  const creditBalance = useQuery(api.subscription.getCreditBalance, {});

  const baselineCreditsRef = useRef<number | null>(null);
  const syncTriggeredRef = useRef(false);
  const [timedOut, setTimedOut] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  // Pull-sync directly from Polar on landing so credits activate immediately
  // even when webhooks are delayed or not forwarded to localhost.
  useEffect(() => {
    if (syncTriggeredRef.current) return;
    syncTriggeredRef.current = true;
    fetch("/api/billing/sync", { method: "POST" }).catch(() => {
      // Webhook or manual retry on /billing will still reconcile
    });
  }, []);

  // Capture initial balance on first load so top-up pack purchases also trigger confirmation
  useEffect(() => {
    if (creditBalance && baselineCreditsRef.current === null) {
      baselineCreditsRef.current = creditBalance.total;
    }
  }, [creditBalance]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setTimedOut(true);
    }, 45_000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const topUpIncreased =
      creditBalance !== undefined &&
      creditBalance !== null &&
      baselineCreditsRef.current !== null &&
      creditBalance.total > baselineCreditsRef.current;

    const hasPaidPlanOrTopUp =
      hasEntitlement === true ||
      topUpIncreased ||
      (creditBalance?.topUpCredits ?? 0) > 0;

    if (hasPaidPlanOrTopUp) {
      setConfirmed(true);
      const redirectTimer = window.setTimeout(() => {
        router.replace("/dashboard");
      }, 1600);
      return () => window.clearTimeout(redirectTimer);
    }
  }, [hasEntitlement, creditBalance, router]);

  return (
    <div className="drawply-landing min-h-screen bg-[#06060B] text-[#E4E1EE] flex flex-col items-center justify-center px-4 py-16 relative overflow-x-clip">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[440px] iso-grid-bg opacity-80"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[340px] hero-horizon-line opacity-55"
      />

      <div className="dp-dash-enter dp-dash-card dp-dash-featured relative z-10 w-full max-w-[440px] rounded-[22px] p-7 sm:p-8 text-center space-y-5 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 h-px hero-horizon-rim opacity-80"
        />

        <div className="flex justify-center">
          <DrawplyLogo className="w-10 h-10" />
        </div>

        {confirmed ? (
          <>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/12 border border-emerald-400/30 text-emerald-300 text-[11.5px] font-dp-code uppercase tracking-[0.05em]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Credits Activated</span>
            </div>
            <h1 className="font-dp-display text-[24px] font-bold tracking-[-0.025em] text-metallic">
              Your workspace is upgraded
            </h1>
            <p className="text-[13.5px] leading-[21px] text-[#918FA1]">
              {creditBalance
                ? `You now have ${formatDisplayCredits(creditBalance.total)} credits ready (${formatDisplayCredits(creditBalance.monthlyCredits)} monthly · ${formatDisplayCredits(creditBalance.topUpCredits)} top-up). Redirecting to your workspace…`
                : "Redirecting to your Drawply workspace…"}
            </p>
            <div className="pt-2 flex justify-center">
              <span className="dp-grad-pill">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center justify-center gap-2 h-10 px-6 rounded-full bg-[#090A18] hover:bg-[#101226] text-white text-[13px] font-medium transition-colors"
                >
                  <span>Continue to Workspace</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </span>
            </div>
          </>
        ) : timedOut ? (
          <>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/12 border border-amber-400/30 text-amber-200 text-[11.5px] font-dp-code uppercase tracking-[0.05em]">
              <Clock className="w-3.5 h-3.5" />
              <span>Finalizing Sync</span>
            </div>
            <h1 className="font-dp-display text-[22px] font-bold tracking-[-0.02em] text-metallic">
              Payment received — syncing credits
            </h1>
            <p className="text-[13.5px] leading-[21px] text-[#918FA1]">
              Polar confirmed your checkout, and your credits will appear as soon
              as synchronization finishes.
            </p>
            {checkoutId && (
              <p className="text-[11px] font-dp-code text-[#918FA1]/80 truncate">
                Checkout ID: {checkoutId}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <Link
                href="/billing"
                className="inline-flex items-center justify-center h-10 px-5 rounded-full bg-[#181824] hover:bg-[#222232] border border-[#3D3D4E]/70 text-[13px] font-medium text-[#E4E1EE] transition-colors"
              >
                Back to Billing
              </Link>
              <span className="dp-grad-pill">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center justify-center gap-1.5 h-10 px-5 rounded-full bg-[#090A18] hover:bg-[#101226] text-[13px] font-medium text-white transition-colors"
                >
                  <span>Go to Workspace</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </span>
            </div>
          </>
        ) : (
          <>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#181824] border border-[#C3C0FF]/30 text-[#C3C0FF] text-[11.5px] font-dp-code uppercase tracking-[0.05em]">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Syncing Entitlement</span>
            </div>
            <h1 className="font-dp-display text-[22px] font-bold tracking-[-0.02em] text-metallic">
              Activating your Drawply credits…
            </h1>
            <p className="text-[13.5px] leading-[21px] text-[#918FA1]">
              Confirming your ledger update with Polar and Convex. This usually
              takes just a few seconds.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

export default function BillingSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#06060B] flex items-center justify-center text-[#918FA1]">
          <Loader2 className="w-5 h-5 animate-spin" />
        </div>
      }
    >
      <BillingSuccessContent />
    </Suspense>
  );
}
