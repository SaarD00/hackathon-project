import { convexAuthNextjsToken } from "@convex-dev/auth/nextjs/server";
import { fetchQuery } from "convex/nextjs";
import { NextRequest, NextResponse } from "next/server";
import { api } from "../../../../../convex/_generated/api";
import { getPolarClient, resolveCatalogProduct } from "@/lib/polar";

export async function POST(request: NextRequest) {
  try {
    const token = await convexAuthNextjsToken();
    if (!token) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }

    const user = await fetchQuery(api.users.getCurrentUser, {}, { token });
    if (!user?._id) {
      return NextResponse.json(
        { error: "Authenticated user record not found." },
        { status: 401 }
      );
    }

    const body = (await request.json().catch(() => null)) as {
      productId?: unknown;
    } | null;

    const productId =
      typeof body?.productId === "string" ? body.productId.trim() : "";
    if (!productId) {
      return NextResponse.json(
        { error: "Missing productId in request body." },
        { status: 400 }
      );
    }

    const catalogItem = resolveCatalogProduct(productId);
    if (!catalogItem) {
      return NextResponse.json(
        {
          error:
            "Unknown or unconfigured Polar productId. Check your POLAR_*_PRODUCT_ID environment variables.",
        },
        { status: 400 }
      );
    }

    const origin = request.nextUrl.origin;
    const appUrl = (
      origin && /^https?:\/\//i.test(origin)
        ? origin
        : process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000"
    ).replace(/\/$/, "");

    const polar = getPolarClient();
    const checkout = await polar.checkouts.create({
      products: [productId],
      external_customer_id: String(user._id),
      ...(typeof user.email === "string" && user.email.trim()
        ? { customer_email: user.email.trim() }
        : {}),
      success_url: `${appUrl}/billing/success?checkout_id={CHECKOUT_ID}`,
      metadata: {
        userId: String(user._id),
        kind: catalogItem.kind,
      },
    });

    return NextResponse.json({
      url: checkout.url,
      checkoutId: checkout.id,
    });
  } catch (error) {
    console.error("Polar checkout creation failed:", error);
    return NextResponse.json(
      {
        error: "Failed to create Polar checkout session.",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
