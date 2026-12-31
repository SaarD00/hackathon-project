import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";

const PUBLIC_ALLOW_PATHS = [
  "/",
  "/waitlist",
  "/auth/sign-up",
  "/auth/sign-in",
  "/llms.txt",
  "/llms-full.txt",
];

/**
 * Blocks private workspace dashboards, dynamic workspace slug routes
 * (`/dashboard/[session]/...`), billing portals, internal APIs, and dev pages.
 */
const PRIVATE_DISALLOW_PATHS = [
  "/dashboard",
  "/dashboard/",
  "/dashboard/*",
  "/billing",
  "/billing/",
  "/billing/*",
  "/api/",
  "/dev/",
];

/**
 * Explicit AI search, LLM training/retrieval, and major search engine crawlers
 * allowed to scan all public marketing, waitlist, and sign-up pages.
 */
const AI_AND_SEARCH_BOTS = [
  "Googlebot",
  "Google-Extended",
  "GoogleOther",
  "Bingbot",
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-Web",
  "Claude-SearchBot",
  "anthropic-ai",
  "PerplexityBot",
  "Perplexity-User",
  "Applebot",
  "Applebot-Extended",
  "Meta-ExternalAgent",
  "Meta-ExternalFetcher",
  "CCBot",
  "Bytespider",
  "DuckAssistBot",
  "cohere-ai",
  "YouBot",
  "Diffbot",
  "Amazonbot",
];

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: PUBLIC_ALLOW_PATHS,
        disallow: PRIVATE_DISALLOW_PATHS,
      },
      ...AI_AND_SEARCH_BOTS.map((userAgent) => ({
        userAgent,
        allow: PUBLIC_ALLOW_PATHS,
        disallow: PRIVATE_DISALLOW_PATHS,
      })),
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
