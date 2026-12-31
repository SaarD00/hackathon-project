import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";

/**
 * Public XML sitemap for search engines and AI discovery bots.
 * Intentionally excludes `/dashboard`, dynamic workspace slug pages
 * (`/dashboard/[session]/*`), `/billing`, `/api`, and `/dev`.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const lastModified = new Date();
  const ogImage = `${siteUrl}/opengraph-image`;

  return [
    {
      url: `${siteUrl}/`,
      lastModified,
      changeFrequency: "daily",
      priority: 1.0,
      images: [ogImage],
    },
    {
      url: `${siteUrl}/auth/sign-up`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
      images: [ogImage],
    },
    {
      url: `${siteUrl}/waitlist`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.85,
      images: [ogImage],
    },
    {
      url: `${siteUrl}/auth/sign-in`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ];
}
