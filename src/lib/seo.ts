export const SITE_NAME = "Drawply";
export const SITE_TAGLINE = "Infinite AI Canvas for Product Teams";
export const SITE_DEFAULT_TITLE =
  "Drawply — Infinite AI Canvas for Product Teams";
export const SITE_DESCRIPTION =
  "Sketch wireframes on an infinite AI canvas, annotate live interfaces, extract design systems, and export clean React, Tailwind, and HTML code in seconds.";

export const SITE_KEYWORDS = [
  "Drawply",
  "AI design to code",
  "infinite canvas",
  "wireframe to React",
  "wireframe to HTML",
  "Tailwind CSS generator",
  "AI UI builder",
  "design system generator",
  "product design tool",
  "Figma alternative",
  "vibe coding canvas",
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
