import { NextRequest, NextResponse } from "next/server";
import { fetchMutation, fetchQuery } from "convex/nextjs";
import { api } from "../../../../convex/_generated/api";
import { sendWaitlistConfirmationEmail } from "@/lib/email/waitlist-email";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Simple in-memory IP rate limiter (12 signups per 10 minutes per IP)
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 12;
const ipHits = new Map<string, { count: number; resetAt: number }>();

function checkIpRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = ipHits.get(ip);
  if (!entry || entry.resetAt <= now) {
    ipHits.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_MAX_REQUESTS) {
    return false;
  }
  entry.count += 1;
  return true;
}

export async function GET() {
  try {
    const result = await fetchQuery(api.waitlist.getCount, {});
    return NextResponse.json({ ok: true, count: result.count });
  } catch (error) {
    console.error("Waitlist count error:", error);
    return NextResponse.json({ ok: true, count: 0 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const forwarded = request.headers.get("x-forwarded-for");
    const ip = forwarded?.split(",")[0]?.trim() || "local";

    if (!checkIpRateLimit(ip)) {
      return NextResponse.json(
        {
          ok: false,
          error: "Too many waitlist attempts. Please wait a few minutes and try again.",
        },
        { status: 429 }
      );
    }

    const body = (await request.json().catch(() => null)) as {
      email?: unknown;
      name?: unknown;
      role?: unknown;
      source?: unknown;
    } | null;

    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { ok: false, error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const name = typeof body?.name === "string" ? body.name.trim().slice(0, 80) : undefined;
    const role = typeof body?.role === "string" ? body.role.trim().slice(0, 60) : undefined;
    const source = typeof body?.source === "string" ? body.source.trim().slice(0, 40) : "landing";

    const result = await fetchMutation(api.waitlist.join, {
      email,
      name: name || undefined,
      role: role || undefined,
      source: source || undefined,
    });

    let emailSent = false;
    if (!result.alreadyJoined) {
      const emailResult = await sendWaitlistConfirmationEmail({
        email,
        name: name || undefined,
        role: role || undefined,
        position: result.position,
      });
      emailSent = emailResult.sent;
    }

    return NextResponse.json({
      ok: true,
      alreadyJoined: result.alreadyJoined,
      position: result.position,
      total: result.total,
      emailSent,
      message: result.alreadyJoined
        ? `You're already on the Drawply waitlist (#${result.position}).`
        : `You're on the waitlist! You're #${result.position} in line.`,
    });
  } catch (error) {
    console.error("Waitlist POST error:", error);
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Could not join the waitlist right now. Please try again.",
      },
      { status: 500 }
    );
  }
}
