export const SITE_NAME = "Drawply";
export const SITE_TAGLINE = "Infinite AI Canvas for Product Teams";
export const SITE_DEFAULT_TITLE =
  "Drawply — AI Canvas to Sketch UI & Export Clean React + Tailwind Code";
export const SITE_DESCRIPTION =
  "Drawply is an infinite AI design-to-code canvas for product teams. Sketch wireframes, annotate live UIs, lock design system tokens, and export clean React, Next.js, Tailwind CSS, and HTML in seconds.";

export const SITE_KEYWORDS = [
  "Drawply",
  "AI design to code",
  "AI UI canvas",
  "infinite AI canvas",
  "wireframe to React",
  "wireframe to Tailwind CSS",
  "wireframe to HTML",
  "sketch to React code",
  "AI UI builder",
  "AI UI generator",
  "design system generator",
  "visual UI annotation AI",
  "Figma to React alternative",
  "Next.js UI generator",
  "product design tool",
  "frontend engineering canvas",
  "vibe coding canvas",
];

export interface SeoFaqItem {
  question: string;
  answer: string;
}

export const DRAWPLY_FAQS: SeoFaqItem[] = [
  {
    question: "What is Drawply and how does it work?",
    answer:
      "Drawply is an infinite 60fps AI canvas built for product designers and frontend engineers. You sketch wireframes or layout frames on the canvas, lock your brand's colors and typography in the Style Guide, and generate live interactive UIs that export directly to clean React, Tailwind CSS, and HTML.",
  },
  {
    question: "How is Drawply different from Figma, v0, or traditional AI UI builders?",
    answer:
      "Traditional design tools stop at static mockups, while prompt-only AI builders lose spatial control. Drawply combines an unconstrained spatial canvas with visual annotations, reference-image synthesis, and locked design tokens so every generated screen matches your layout and ships as production-ready code.",
  },
  {
    question: "What code formats can I export from Drawply?",
    answer:
      "Drawply exports clean, semantic React JSX with Tailwind CSS utility classes as well as standalone HTML—with zero proprietary runtime, zero vendor lock-in, and no bloated wrapper divs. You can drop exported components straight into Next.js, React, Cursor, or Vercel projects.",
  },
  {
    question: "Can I annotate generated UIs or upload visual references?",
    answer:
      "Yes. You can draw directly over any generated UI on the canvas to highlight layout or component changes, or attach reference images in the prompt dock. Drawply uses your frame for structure and your references and Style Guide for styling.",
  },
  {
    question: "Does Drawply keep multiple screens consistent with my design system?",
    answer:
      "Yes. Drawply automatically extracts and syncs your Style Guide—colors, typography, radii, and surface tokens—and passes existing screens as context when you generate new frames, keeping multi-screen product flows visually cohesive.",
  },
  {
    question: "Is Drawply free to try and do I own the exported code?",
    answer:
      "Yes. You can sign up for free with included monthly AI credits, and upgrade to Creator, Pro, or Studio plans as your team scales. You retain 100% ownership and commercial rights to every component and design you export.",
  },
];

export const DRAWPLY_FEATURES = [
  "Infinite 60fps spatial canvas with snap guides and grouped frame movement",
  "Wireframe-to-React, Tailwind CSS, and standalone HTML code generation",
  "Real-time streaming UI rendering as components are synthesized",
  "Visual annotation workflow — draw directly on generated UIs to request edits",
  "Automatic Style Guide extraction and locked design-token synthesis",
  "Multi-image style reference uploads for brand-consistent UI generation",
  "Zero-runtime clean JSX export ready for Next.js, React, Cursor, and Vercel",
];

/**
 * Resolves the canonical public origin for metadata, sitemaps, robots.txt, and Open Graph URLs.
 * Prefers `NEXT_PUBLIC_APP_URL`, then Vercel production/preview URLs, falling back to production domain.
 */
export function getSiteUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
  ];

  for (const raw of candidates) {
    const trimmed = raw?.trim().replace(/\/+$/, "");
    if (!trimmed) continue;
    try {
      const parsed = new URL(
        trimmed.startsWith("http://") || trimmed.startsWith("https://")
          ? trimmed
          : `https://${trimmed}`
      );
      return parsed.origin;
    } catch {
      continue;
    }
  }

  return "https://drawply.app";
}

export function getSiteMetadataBase(): URL {
  return new URL(getSiteUrl());
}
