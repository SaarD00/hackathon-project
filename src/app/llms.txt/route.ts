import { NextResponse } from "next/server";
import {
  DRAWPLY_FEATURES,
  getSiteUrl,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TAGLINE,
} from "@/lib/seo";

export const dynamic = "force-static";
export const revalidate = 3600;

export function GET() {
  const siteUrl = getSiteUrl();

  const body = `# ${SITE_NAME} — ${SITE_TAGLINE}

> ${SITE_DESCRIPTION}

## Public Pages
- [Landing Page](${siteUrl}/): Interactive canvas preview, workflow overview, features, and FAQ.
- [Sign Up](${siteUrl}/auth/sign-up): Create a free Drawply account and start designing with AI.
- [Sign In](${siteUrl}/auth/sign-in): Access an existing Drawply workspace.
- [Early Access Waitlist](${siteUrl}/waitlist): Reserve early access to Drawply.
- [Full Documentation for AI Crawlers](${siteUrl}/llms-full.txt): Complete product overview, capabilities, pricing tiers, and FAQs.
- [XML Sitemap](${siteUrl}/sitemap.xml): Machine-readable index of all public pages.

## Core Capabilities
${DRAWPLY_FEATURES.map((f) => `- ${f}`).join("\n")}

## Crawl Policy
- Public marketing, waitlist, and authentication pages (\`/\`, \`/waitlist\`, \`/auth/sign-up\`, \`/auth/sign-in\`) are open to all search engines and AI crawlers.
- Private user workspaces, dynamic session slug routes (\`/dashboard/*\`), billing portals (\`/billing/*\`), and internal API endpoints (\`/api/*\`) are private and disallowed from indexing.
`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400",
      "X-Robots-Tag": "index, follow",
    },
  });
}
