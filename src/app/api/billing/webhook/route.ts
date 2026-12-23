import { webhooks } from "@polar-sh/sdk/2026-10";
import { NextRequest, NextResponse } from "next/server";
import {
  classifyPolarWebhookError,
  processPolarWebhookEvent,
} from "@/lib/billing/webhook-processor";

export async function POST(request: NextRequest) {
  const webhookSecret = process.env.POLAR_WEBHOOK_SECRET?.trim();
  if (!webhookSecret) {
    console.error("Missing POLAR_WEBHOOK_SECRET in server environment.");
    return NextResponse.json(
      { error: "Webhook secret is not configured." },
      { status: 500 }
    );
  }

  // Always read raw text before verification — never request.json()
  const rawBody = await request.text();
  const webhookId = request.headers.get("webhook-id") ?? "";
  const webhookTimestamp = request.headers.get("webhook-timestamp") ?? "";
  const webhookSignature = request.headers.get("webhook-signature") ?? "";

  if (!rawBody || !webhookId || !webhookTimestamp || !webhookSignature) {
    return NextResponse.json(
      { error: "Missing raw webhook body or Standard Webhooks signature headers." },
      { status: 400 }
    );
  }

  let event: Awaited<ReturnType<typeof webhooks.validateEvent>>;
  try {
    event = await webhooks.validateEvent(
      rawBody,
      {
        "webhook-id": webhookId,
        "webhook-timestamp": webhookTimestamp,
        "webhook-signature": webhookSignature,
      },
      webhookSecret
    );
  } catch (error) {
    const mapped = classifyPolarWebhookError(error);
    return NextResponse.json(
      { received: mapped.status === 202, code: mapped.code, error: mapped.message },
      { status: mapped.status }
    );
  }

  const envelope = {
    webhookId,
    type: event.type,
    data: (event as unknown as { data: Record<string, unknown> }).data ?? {},
  };

  try {
    const result = await processPolarWebhookEvent(envelope);
    return NextResponse.json({ received: true, result }, { status: 200 });
  } catch (processingError) {
    console.error("Polar webhook processing failed:", processingError);
    return NextResponse.json(
      {
        received: false,
        error:
          processingError instanceof Error
            ? processingError.message
            : "Webhook processing failed",
      },
      { status: 500 }
    );
  }
}
