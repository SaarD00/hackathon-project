"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "../../convex/_generated/api";
import { useCreateCheckoutMutation } from "@/redux/api/billing";
import {
  getSubscriptionProductId,
  getTopUpProductId,
  type BillingInterval,
  type PlanCode,
  type TopUpCode,
} from "@/lib/billing/catalog";

export function useBilling() {
  const creditBalance = useQuery(api.subscription.getCreditBalance, {});
  const hasEntitlement = useQuery(api.subscription.hasEntitlement, {});
  const [createCheckout, { isLoading }] = useCreateCheckoutMutation();
  const [activeCheckoutKey, setActiveCheckoutKey] = useState<string | null>(
    null
  );

  const launchCheckoutByProductId = async (productId: string, key: string) => {
    if (!productId) {
      toast.error(
        "Polar product ID is not configured in environment variables yet."
      );
      return;
    }

    setActiveCheckoutKey(key);
    try {
      const res = await createCheckout({ productId }).unwrap();
      if (res?.url) {
        window.location.assign(res.url);
      } else {
        toast.error("Checkout URL was missing from server response.");
        setActiveCheckoutKey(null);
      }
    } catch (err) {
      const errObj = err as { data?: { error?: string; details?: string } };
      toast.error(
        errObj?.data?.error ||
          errObj?.data?.details ||
          "Could not start Polar checkout. Please try again."
      );
      setActiveCheckoutKey(null);
    }
  };

  const startSubscriptionCheckout = async (
    plan: Exclude<PlanCode, "free">,
    interval: BillingInterval
  ) => {
    const productId = getSubscriptionProductId(plan, interval);
    await launchCheckoutByProductId(productId, `${plan}:${interval}`);
  };

  const startTopUpCheckout = async (pack: TopUpCode) => {
    const productId = getTopUpProductId(pack);
    await launchCheckoutByProductId(productId, pack);
  };

  return {
    creditBalance,
    hasEntitlement: Boolean(hasEntitlement),
    isCheckingOut: isLoading || activeCheckoutKey !== null,
    activeCheckoutKey,
    startSubscriptionCheckout,
    startTopUpCheckout,
  };
}
