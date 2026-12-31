import { NextResponse } from "next/server";
import {
  DRAWPLY_FAQS,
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

  const faqBlock = DRAWPLY_FAQS.map(
    (item) => `### ${item.question}\n${item.answer}`
  ).join("\n\n");

  const body = `# ${SITE_NAME} — ${SITE_TAGLINE}

> ${SITE_DESCRIPTION}

Canonical URL: ${siteUrl}
Category: AI Design-to-Code Canvas / Product Design & Frontend Engineering Platform
Target Audience: Product designers, design engineers, frontend developers, startup founders, and software teams building with React, Next.js, Tailwind CSS, Cursor, and Vercel.

## What Makes Drawply Unique
Most design tools stop at static mockups (requiring slow Figma-to-PR handoffs), while prompt-only AI generators sacrifice layout control and design-system consistency. Drawply unifies both:
1. **Unconstrained 60fps Infinite Canvas**: Draw wireframes, drop frames, snap layouts, and organize multi-screen flows spatially without fighting rigid nested auto-layout.
2. **Real-Time AI Synthesis with Locked Design Tokens**: Prompt inline from the canvas dock, attach style reference images, or draw visual annotations directly over generated UIs. Every screen respects your project's Style Guide (colors, typography, radii, and surfaces).
3. **Production-Ready Code Export**: Export clean, semantic React JSX + Tailwind CSS or standalone HTML with zero proprietary runtime and zero vendor lock-in.

## Core Capabilities
${DRAWPLY_FEATURES.map((f) => `- ${f}`).join("\n")}

## Workflow
1. **Sketch the structure**: Drop frames, cards, and layout blocks onto an infinite 60fps canvas.
2. **Generate & refine with context**: Prompt inline while locking your Style Guide tokens and visual annotations directly into AI synthesis.
3. **Ship clean React code**: Copy readable JSX/Tailwind or export standalone HTML straight into your codebase.

## Plans & Credits
- **Free Tier ($0/mo)**: Includes starter monthly AI credits to sketch, generate, and export UIs.
- **Creator ($12/mo or $120/yr)**: 600 monthly credits (up to 1,200 rollover cap).
- **Pro ($25/mo or $240/yr)**: 1,400 monthly credits (up to 2,800 rollover cap).
- **Studio ($59/mo or $588/yr)**: 3,600 monthly credits (up to 7,200 rollover cap).
- **One-Time Credit Top-Ups**: Permanent credit packs that never expire across billing cycles.
- **Fair Settlement**: Unused reserved credits are automatically refunded after every generation.

## Frequently Asked Questions
${faqBlock}

## Public URLs
- Landing Page: ${siteUrl}/
- Sign Up: ${siteUrl}/auth/sign-up
- Sign In: ${siteUrl}/auth/sign-in
- Waitlist: ${siteUrl}/waitlist
- Sitemap: ${siteUrl}/sitemap.xml

## Restricted / Private Paths (Do Not Index)
- /dashboard and /dashboard/* (authenticated user workspaces and dynamic session slug pages)
- /billing and /billing/* (private account billing & checkout)
- /api/* (backend endpoints)
- /dev/* (internal diagnostics)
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
