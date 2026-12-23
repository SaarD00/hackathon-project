import { convexAuthNextjsToken } from "@convex-dev/auth/nextjs/server";
import { fetchQuery } from "convex/nextjs";
import { NextRequest, NextResponse } from "next/server";
import { api } from "../../../../../convex/_generated/api";
import { getPolarClient } from "@/lib/polar";

export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const appUrl = (
    origin && /^https?:\/\//i.test(origin)
      ? origin
      : process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000"
  ).replace(/\/$/, "");

  try {
    const token = await convexAuthNextjsToken();
    if (!token) {
      return NextResponse.redirect(`${appUrl}/auth/sign-in`);
    }

    const user = await fetchQuery(api.users.getCurrentUser, {}, { token });
    if (!user?._id) {
      return NextResponse.redirect(`${appUrl}/auth/sign-in`);
    }

    const subInfo = await fetchQuery(
      api.subscription.getMySubscriptionForPortal,
      {},
      { token }
    );

    const polar = getPolarClient();
    const returnUrl = `${appUrl}/billing`;

    if (subInfo?.polarCustomerId) {
      const session = await polar.customerSessions.create({
        customer_id: subInfo.polarCustomerId,
        return_url: returnUrl,
      });
      return NextResponse.redirect(session.customer_portal_url);
    }

    // Fallback: verify customer exists in Polar by external_customer_id (Convex user._id)
    try {
      const customerState = await polar.customers.getStateExternal(
        String(user._id)
      );
      if (customerState?.id) {
        const session = await polar.customerSessions.create({
          customer_id: customerState.id,
          return_url: returnUrl,
        });
        return NextResponse.redirect(session.customer_portal_url);
      }
    } catch {
      // Customer has not checked out on Polar yet
    }

    return NextResponse.redirect(`${appUrl}/billing?portal=unavailable`);
  } catch (error) {
    console.error("Polar customer portal error:", error);
    return NextResponse.redirect(`${appUrl}/billing?portal=error`);
  }
}
