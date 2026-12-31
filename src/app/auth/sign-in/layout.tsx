import type { Metadata } from "next";
import React from "react";
import { SITE_NAME } from "@/lib/seo";

const TITLE = "Sign In to Your Workspace";
const DESCRIPTION =
  "Sign in to Drawply to open your infinite AI design-to-code canvas, Style Guides, and exported React & Tailwind projects.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/auth/sign-in",
  },
  openGraph: {
    type: "website",
    url: "/auth/sign-in",
    siteName: SITE_NAME,
    title: `${TITLE} | ${SITE_NAME}`,
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} | ${SITE_NAME}`,
    description: DESCRIPTION,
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

export default function SignInLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
