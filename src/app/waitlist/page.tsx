import type { Metadata } from "next";
import React from "react";
import Link from "next/link";
import DrawplyLogo from "@/components/landing/DrawplyLogo";
import InfinityLoopSvg from "@/components/landing/InfinityLoopSvg";
import WaitlistForm from "@/components/landing/WaitlistForm";
import { isWaitlistMode } from "@/lib/release-mode";
import { SITE_NAME } from "@/lib/seo";
import "../landing.css";

export const metadata: Metadata = {
  title: "Join the Waitlist",
  description:
    "Reserve early access to Drawply — the infinite AI canvas for product teams to sketch wireframes and export clean React & HTML.",
  alternates: {
    canonical: "/waitlist",
  },
  openGraph: {
    type: "website",
    url: "/waitlist",
    siteName: SITE_NAME,
    title: "Join the Drawply Waitlist",
    description:
      "Reserve early access to Drawply — the infinite AI canvas for product teams.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Join the Drawply Waitlist",
    description:
      "Reserve early access to Drawply — the infinite AI canvas for product teams.",
  },
};

export default function WaitlistPage() {
  const waitlistOnly = isWaitlistMode();

  return (
    <div className="drawply-landing cosmic-bg min-h-screen flex flex-col text-[#E4E1EE] antialiased selection:bg-[#4F46E5] selection:text-white overflow-x-clip relative">
      <div className="pointer-events-none fixed inset-0 iso-grid-bg" aria-hidden="true" />

      {/* Header */}
      <header className="relative z-20 w-full border-b border-white/[0.05] bg-[#050509]/70 backdrop-blur-xl">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-[10px] px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7BD0FF]"
          >
            <span className="w-8 h-8 flex items-center justify-center">
              <DrawplyLogo className="w-8 h-8" />
            </span>
            <span className="font-dp-title text-[16px] leading-[24px] tracking-[-0.02em] font-semibold text-white">
              Drawply
            </span>
          </Link>

          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="px-3.5 py-1.5 rounded-full font-dp-label text-[13px] font-medium text-[#A4A8B8] hover:text-white transition-colors"
            >
              Overview
            </Link>
            {!waitlistOnly && (
              <Link
                href="/auth/sign-in"
                className="inline-flex items-center justify-center px-4 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.14] text-white font-dp-label text-[13px] font-medium transition-colors"
              >
                Log in
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main Centered Waitlist Card */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-16 text-center">
        <div
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[360px] rounded-full bg-gradient-to-tr from-[#4F46E5]/18 via-[#7C3AED]/14 to-[#38BDF8]/10 blur-3xl"
          aria-hidden="true"
        />

        <span role="status" className="dp-grad-pill mb-7 relative z-10">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#090A18]/95 text-[#E4E1EE]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#7BD0FF] animate-pulse" aria-hidden="true" />
            <span className="font-dp-code text-[12px] leading-[16px] tracking-[0.02em] font-medium text-[#E4E1EE]">
              Early Access · Private Beta
            </span>
          </span>
        </span>

        <h1 className="relative z-10 font-dp-display text-[32px] leading-[38px] tracking-[-0.035em] sm:text-[46px] sm:leading-[52px] font-bold text-balance max-w-2xl flex flex-col items-center gap-1">
          <span className="inline-flex flex-wrap items-center justify-center gap-x-3">
            <span className="text-metallic">Reserve your</span>
            <span className="relative inline-flex items-center justify-center -mx-3">
              <InfinityLoopSvg />
            </span>
          </span>
          <span className="text-metallic-muted -mt-4 mb-3">Drawply workspace.</span>
        </h1>

        <p className="relative z-10 font-dp-body text-[15px] leading-[24px] sm:text-[17px] sm:leading-[27px] text-[#8E92A4] max-w-lg mb-8">
          Sketch wireframes, annotate live UIs, and export clean React &amp; HTML in seconds. Join the waitlist for early access.
        </p>

        <div className="relative z-10 w-full flex justify-center">
          <WaitlistForm source="page" showExtras inputId="waitlist-page-email" />
        </div>
      </main>
    </div>
  );
}
