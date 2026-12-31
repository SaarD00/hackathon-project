import type { Metadata } from "next";
import React from "react";
import { SITE_NAME } from "@/lib/seo";

const TITLE = "Sign Up Free — AI Design-to-Code Canvas";
const DESCRIPTION =
  "Create your free Drawply account. Sketch wireframes on an infinite AI canvas, lock design system tokens, and export clean React, Tailwind CSS, and HTML in seconds.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/auth/sign-up",
  },
  openGraph: {
    type: "website",
    url: "/auth/sign-up",
    siteName: SITE_NAME,
    title: `${TITLE} | ${SITE_NAME}`,
    description: DESCRIPTION,
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: `${SITE_NAME} Sign Up`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} | ${SITE_NAME}`,
    description: DESCRIPTION,
    images: ["/twitter-image"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function SignUpLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
