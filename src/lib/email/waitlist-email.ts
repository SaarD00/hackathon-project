import { Resend } from "resend";

interface WaitlistEmailParams {
  email: string;
  name?: string;
  role?: string;
  position: number;
}

export interface WaitlistEmailResult {
  sent: boolean;
  id?: string;
  reason?: string;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildConfirmationHtml({
  name,
  position,
  appUrl,
}: {
  name?: string;
  position: number;
  appUrl: string;
}): string {
  const greeting = name ? `Hey ${escapeHtml(name)},` : "Hey there,";
  const safeUrl = escapeHtml(appUrl);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>You're on the Drawply Waitlist</title>
</head>
<body style="margin:0;padding:0;background-color:#050509;color:#E4E1EE;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Inter,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#050509;padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#0D0D18;border:1px solid rgba(165,180,252,0.22);border-radius:20px;overflow:hidden;">
          <tr>
            <td style="padding:32px 32px 24px 32px;">
              <div style="display:inline-block;padding:5px 12px;border-radius:999px;background-color:rgba(99,102,241,0.16);border:1px solid rgba(195,192,255,0.28);color:#D8D4FF;font-size:12px;font-weight:600;letter-spacing:0.02em;margin-bottom:20px;">
                Drawply · Early Access
              </div>
              <h1 style="margin:0 0 12px 0;font-size:24px;line-height:30px;font-weight:700;color:#FFFFFF;letter-spacing:-0.02em;">
                You're #${position} on the waitlist.
              </h1>
              <p style="margin:0 0 16px 0;font-size:15px;line-height:24px;color:#B8B4CC;">
                ${greeting}
              </p>
              <p style="margin:0 0 20px 0;font-size:15px;line-height:24px;color:#B8B4CC;">
                Thanks for reserving your spot on <strong style="color:#FFFFFF;">Drawply</strong> — the infinite AI canvas for product teams. We're onboarding builders in small batches every week and will send your private invite as soon as your workspace is ready.
              </p>
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 24px 0;">
                <tr>
                  <td style="border-radius:999px;background-color:#4F46E5;">
                    <a href="${safeUrl}" style="display:inline-block;padding:11px 22px;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:600;">
                      Visit Drawply →
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:0;font-size:12.5px;line-height:19px;color:#7C7E8C;border-top:1px solid rgba(255,255,255,0.08);padding-top:18px;">
                You received this email because you signed up for early access at Drawply. No spam, ever.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Sends a waitlist confirmation email via the official Resend SDK (`resend`).
 * Fails softly if `RESEND_API_KEY` is missing or sending fails so signups never break.
 */
export async function sendWaitlistConfirmationEmail(
  params: WaitlistEmailParams
): Promise<WaitlistEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return { sent: false, reason: "RESEND_API_KEY not configured" };
  }

  const resend = new Resend(apiKey);
  const from =
    process.env.WAITLIST_FROM_EMAIL?.trim() || "onboarding@resend.dev";
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || "https://drawply.app";

  try {
    const html = buildConfirmationHtml({
      name: params.name,
      position: params.position,
      appUrl,
    });
    const text = [
      params.name ? `Hey ${params.name},` : "Hey there,",
      "",
      `You're #${params.position} on the Drawply waitlist!`,
      "We're onboarding product teams and solo builders every week and will email your invite as soon as your spot opens.",
      "",
      `— Drawply (${appUrl})`,
    ].join("\n");

    const { data, error } = await resend.emails.send({
      from,
      to: params.email,
      subject: `You're #${params.position} on the Drawply waitlist`,
      html,
      text,
    });

    if (error) {
      console.error("Resend waitlist confirmation failed:", error);
      return { sent: false, reason: error.message };
    }

    // Optional founder notification when WAITLIST_NOTIFY_EMAIL is set
    const notifyEmail = process.env.WAITLIST_NOTIFY_EMAIL?.trim();
    if (notifyEmail && notifyEmail.toLowerCase() !== params.email.toLowerCase()) {
      const details = [
        `Spot: #${params.position}`,
        `Email: ${params.email}`,
        params.name ? `Name: ${params.name}` : null,
        params.role ? `Role: ${params.role}` : null,
      ]
        .filter(Boolean)
        .join("\n");

      await resend.emails
        .send({
          from,
          to: notifyEmail,
          subject: `New Drawply waitlist signup (#${params.position}): ${params.email}`,
          html: `<pre style="font-family:monospace;font-size:13px;">${escapeHtml(details)}</pre>`,
          text: details,
        })
        .catch((err) => {
          console.error("Resend founder notification failed:", err);
        });
    }

    return { sent: true, id: data?.id };
  } catch (err) {
    console.error("Waitlist email error:", err);
    return {
      sent: false,
      reason: err instanceof Error ? err.message : "Email send failed",
    };
  }
}
