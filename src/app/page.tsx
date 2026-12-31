import type { Metadata } from "next";
import "../app/landing.css";
import LandingPage from "@/components/landing/LandingPage";
import {
  DRAWPLY_FAQS,
  DRAWPLY_FEATURES,
  getSiteUrl,
  SITE_DEFAULT_TITLE,
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_NAME,
} from "@/lib/seo";

export const metadata: Metadata = {
  title: SITE_DEFAULT_TITLE,
  description: SITE_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName: SITE_NAME,
    title: SITE_DEFAULT_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: SITE_DEFAULT_TITLE,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_DEFAULT_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/twitter-image"],
  },
};

export default function Home() {
  const siteUrl = getSiteUrl();

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: SITE_NAME,
        url: siteUrl,
        description: SITE_DESCRIPTION,
        logo: {
          "@type": "ImageObject",
          url: `${siteUrl}/icon.svg`,
        },
        knowsAbout: [
          "AI UI Design",
          "Wireframe to React Code Generation",
          "Tailwind CSS Code Export",
          "Design Systems",
          "Infinite Canvas Software",
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        name: SITE_NAME,
        url: siteUrl,
        description: SITE_DESCRIPTION,
        inLanguage: "en-US",
        publisher: {
          "@id": `${siteUrl}/#organization`,
        },
      },
      {
        "@type": "WebPage",
        "@id": `${siteUrl}/#webpage`,
        url: siteUrl,
        name: SITE_DEFAULT_TITLE,
        description: SITE_DESCRIPTION,
        inLanguage: "en-US",
        isPartOf: {
          "@id": `${siteUrl}/#website`,
        },
        about: {
          "@id": `${siteUrl}/#software`,
        },
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: `${siteUrl}/opengraph-image`,
          width: 1200,
          height: 630,
        },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${siteUrl}/#software`,
        name: SITE_NAME,
        url: siteUrl,
        applicationCategory: "DesignApplication",
        applicationSubCategory: "AI Design-to-Code Canvas",
        operatingSystem: "Web, macOS, Windows, Linux",
        browserRequirements: "Requires JavaScript. Modern Chromium, Safari, or Firefox browser.",
        description: SITE_DESCRIPTION,
        screenshot: `${siteUrl}/opengraph-image`,
        featureList: DRAWPLY_FEATURES,
        publisher: {
          "@id": `${siteUrl}/#organization`,
        },
        offers: {
          "@type": "AggregateOffer",
          lowPrice: "0",
          highPrice: "59",
          priceCurrency: "USD",
          offerCount: 4,
          offers: [
            {
              "@type": "Offer",
              name: "Free",
              price: "0",
              priceCurrency: "USD",
              availability: "https://schema.org/InStock",
            },
            {
              "@type": "Offer",
              name: "Creator",
              price: "12",
              priceCurrency: "USD",
              availability: "https://schema.org/InStock",
            },
            {
              "@type": "Offer",
              name: "Pro",
              price: "25",
              priceCurrency: "USD",
              availability: "https://schema.org/InStock",
            },
            {
              "@type": "Offer",
              name: "Studio",
              price: "59",
              priceCurrency: "USD",
              availability: "https://schema.org/InStock",
            },
          ],
        },
      },
      {
        "@type": "HowTo",
        "@id": `${siteUrl}/#howto`,
        name: "How to turn wireframes into clean React & Tailwind code with Drawply",
        description:
          "Go from a rough canvas sketch to production React, Tailwind CSS, and HTML in three steps.",
        step: [
          {
            "@type": "HowToStep",
            position: 1,
            name: "Sketch the structure",
            text: "Drop frames, cards, and layout blocks onto Drawply's infinite 60fps spatial canvas with snap guides.",
          },
          {
            "@type": "HowToStep",
            position: 2,
            name: "Generate and refine with context",
            text: "Prompt inline from the canvas dock, annotate directly on UIs, or upload style references while locking your Style Guide tokens.",
          },
          {
            "@type": "HowToStep",
            position: 3,
            name: "Export clean React and HTML",
            text: "Copy semantic React + Tailwind CSS JSX or download standalone HTML with zero proprietary runtime.",
          },
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${siteUrl}/#faq`,
        mainEntity: DRAWPLY_FAQS.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${siteUrl}/#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: SITE_NAME,
            item: siteUrl,
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LandingPage />
    </>
  );
}
