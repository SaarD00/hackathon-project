"use client";

import React, { useState } from "react";
import Link from "next/link";
import WorkflowSection from "./WorkflowSection";
import TestimonialsSection from "./TestimonialsSection";
import FaqSection from "./FaqSection";
import WaitlistForm from "./WaitlistForm";
import { isWaitlistMode } from "@/lib/release-mode";

function handleSpotlightMove(e: React.MouseEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  e.currentTarget.style.setProperty("--mx", `${x}px`);
  e.currentTarget.style.setProperty("--my", `${y}px`);
}

export default function BentoSections() {
  const [copiedCode, setCopiedCode] = useState(false);

  const handleCopySnippet = () => {
    const snippet = `export function SubscriptionCard() {\n  return (\n    <div className="rounded-2xl bg-[#11111A] p-6 border border-white/10">\n      <span className="text-xs font-mono text-sky-300">PRO PLAN</span>\n      <p className="text-2xl font-semibold text-white mt-1">$49/mo</p>\n    </div>\n  );\n}`;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(snippet).catch(() => {});
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <>
      {/* EXPORT STACK LOGO STRIP */}
      <section className="max-w-[1160px] mx-auto px-4 sm:px-6 pb-16 sm:pb-24 pt-2">
        <p className="text-center font-dp-code text-[11px] leading-[16px] tracking-[0.14em] uppercase text-[#7C7E8C] mb-7">
          Export directly into your stack
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-10 sm:gap-x-14 gap-y-5">
          {/* React */}
          <div className="inline-flex items-center gap-2 text-white/45 hover:text-white/85 transition-colors duration-200 select-none">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
              <ellipse cx="12" cy="12" rx="10" ry="4.2" />
              <ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(60 12 12)" />
              <ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(120 12 12)" />
            </svg>
            <span className="font-dp-headline text-[15px] tracking-[-0.02em] font-semibold">React</span>
          </div>

          {/* Next.js */}
          <div className="inline-flex items-center gap-2 text-white/45 hover:text-white/85 transition-colors duration-200 select-none">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
              <circle cx="12" cy="12" r="9.5" />
              <path d="M9 15.5V8.5l7.5 9.5M15.5 8.5v4.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="font-dp-headline text-[15px] tracking-[-0.02em] font-semibold">Next.js</span>
          </div>

          {/* Tailwind */}
          <div className="inline-flex items-center gap-2 text-white/45 hover:text-white/85 transition-colors duration-200 select-none">
            <svg width="17" height="12" viewBox="0 0 24 15" fill="currentColor" aria-hidden="true">
              <path d="M12 0C8.8 0 6.8 1.6 6 4.8c1.2-1.6 2.6-2.2 4.2-1.8.9.2 1.6.9 2.3 1.6C13.6 5.8 14.9 7.2 18 7.2c3.2 0 5.2-1.6 6-4.8-1.2 1.6-2.6 2.2-4.2 1.8-.9-.2-1.6-.9-2.3-1.6C16.4 1.4 15.1 0 12 0ZM6 7.2C2.8 7.2.8 8.8 0 12c1.2-1.6 2.6-2.2 4.2-1.8.9.2 1.6.9 2.3 1.6C7.6 13 8.9 14.4 12 14.4c3.2 0 5.2-1.6 6-4.8-1.2 1.6-2.6 2.2-4.2 1.8-.9-.2-1.6-.9-2.3-1.6C10.4 8.6 9.1 7.2 6 7.2Z" />
            </svg>
            <span className="font-dp-headline text-[15px] tracking-[-0.02em] font-semibold">Tailwind</span>
          </div>

          {/* Cursor */}
          <div className="inline-flex items-center gap-2 text-white/45 hover:text-white/85 transition-colors duration-200 select-none">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M4 4l16 6.5-7.2 2.4L10.4 20 4 4z" fill="currentColor" fillOpacity="0.25" />
            </svg>
            <span className="font-dp-headline text-[15px] tracking-[-0.02em] font-semibold">Cursor</span>
          </div>

          {/* Vercel */}
          <div className="inline-flex items-center gap-2 text-white/45 hover:text-white/85 transition-colors duration-200 select-none">
            <svg width="15" height="13" viewBox="0 0 76 65" fill="currentColor" aria-hidden="true">
              <path d="M37.5274 0L75.0548 65H0L37.5274 0Z" />
            </svg>
            <span className="font-dp-headline text-[15px] tracking-[-0.02em] font-semibold">Vercel</span>
          </div>
        </div>
      </section>

      {/* LOWER DARK BAND */}
      <div className="lower-neutral-band relative">
        <div className="hairline-divider" aria-hidden="true" />

        {/* BENTO CAPABILITIES SECTION */}
        <section id="precision" className="max-w-[1160px] mx-auto px-4 sm:px-6 pt-20 sm:pt-28 pb-16 sm:pb-24">
          <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] font-dp-code text-[11px] tracking-[0.08em] uppercase text-[#A5B4FC] mb-4">
              Engineered for Craft
            </span>
            <h2 className="font-dp-headline text-[28px] leading-[34px] tracking-[-0.03em] sm:text-[36px] sm:leading-[42px] lg:text-[44px] lg:leading-[50px] font-semibold text-metallic text-balance">
              Unlike any canvas tool you&apos;ve used before
            </h2>
            <p className="font-dp-body text-[15px] leading-[24px] sm:text-[16px] sm:leading-[26px] text-[#8E92A4] text-pretty mt-4">
              Most tools stop at static mockups. Drawply pairs an unconstrained spatial surface with token-aware code synthesis—zero translation loss.
            </p>
          </div>

          {/* 6-col Asymmetric Bento Grid */}
          <div id="workflow" className="grid grid-cols-1 md:grid-cols-6 gap-4">
            {/* Tile 1: Wide Spatial Canvas */}
            <article
              onMouseMove={handleSpotlightMove}
              className="bento-card md:col-span-4 rounded-[20px] p-6 sm:p-8 flex flex-col justify-between gap-6 overflow-hidden"
            >
              {/* Visual Micro-UI: Spatial Alignment & Snap Guides */}
              <div className="relative rounded-[14px] bg-[#06070D] border border-white/[0.07] p-4 sm:p-5 canvas-dot-grid overflow-hidden min-h-[180px] flex items-center justify-center">
                {/* Subtle guide lines */}
                <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px border-l border-dashed border-[#6366F1]/40" aria-hidden="true" />
                <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px border-t border-dashed border-[#38BDF8]/30" aria-hidden="true" />

                <div className="relative z-10 w-full max-w-[380px] flex items-center justify-between gap-4">
                  {/* Left Wireframe Node */}
                  <div className="w-28 sm:w-32 rounded-[10px] bg-[#0E101B] border border-white/[0.09] p-3 flex flex-col gap-2">
                    <div className="h-2 w-12 rounded-full bg-white/15" />
                    <div className="h-9 rounded-[6px] border border-dashed border-white/15 bg-white/[0.02]" />
                    <div className="flex gap-1.5">
                      <div className="h-2.5 flex-1 rounded-[3px] bg-white/10" />
                      <div className="h-2.5 w-6 rounded-[3px] bg-[#4F46E5]/50" />
                    </div>
                  </div>

                  {/* Connector indicator */}
                  <div className="flex flex-col items-center gap-1 shrink-0">
                    <span className="px-2 py-0.5 rounded-full bg-[#4F46E5]/20 border border-[#818CF8]/40 font-dp-code text-[10px] text-[#C3C0FF]">
                      24px
                    </span>
                    <div className="w-8 sm:w-12 h-px bg-gradient-to-r from-white/10 via-[#7BD0FF]/70 to-white/10" />
                  </div>

                  {/* Right Selected Component */}
                  <div className="relative w-32 sm:w-36 rounded-[10px] bg-[#111322] border border-[#38BDF8]/60 p-3 shadow-[0_0_24px_-6px_rgba(56,189,248,0.3)]">
                    <span className="absolute -top-1 -left-1 w-2 h-2 bg-[#7BD0FF] rounded-[2px]" aria-hidden="true" />
                    <span className="absolute -top-1 -right-1 w-2 h-2 bg-[#7BD0FF] rounded-[2px]" aria-hidden="true" />
                    <span className="absolute -bottom-1 -left-1 w-2 h-2 bg-[#7BD0FF] rounded-[2px]" aria-hidden="true" />
                    <span className="absolute -bottom-1 -right-1 w-2 h-2 bg-[#7BD0FF] rounded-[2px]" aria-hidden="true" />
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-dp-code text-[10px] text-[#7BD0FF]">Card</span>
                      <span className="font-dp-code text-[9px] text-white/40">240×128</span>
                    </div>
                    <div className="h-2 w-16 rounded-full bg-white/80 mb-1.5" />
                    <div className="h-2 w-11 rounded-full bg-white/25 mb-3" />
                    <div className="h-5 rounded-[5px] bg-[#4F46E5] border border-white/15" />
                  </div>
                </div>
              </div>

              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-dp-title text-[17px] leading-[24px] tracking-[-0.015em] font-semibold text-white">
                    Unconstrained spatial canvas
                  </h3>
                  <p className="font-dp-body text-[14px] leading-[22px] text-[#8E92A4] mt-1.5 max-w-lg">
                    Sketch freely with zero rigid auto-layout nesting. Snap frames, draw wireframes, and arrange flows at 60fps across an infinite surface.
                  </p>
                </div>
                <span className="w-9 h-9 rounded-[10px] bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-[#A5B4FC] shrink-0">
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }} aria-hidden="true">
                    grid_view
                  </span>
                </span>
              </div>
            </article>

            {/* Tile 2: Token-Locked AI */}
            <article
              onMouseMove={handleSpotlightMove}
              className="bento-card md:col-span-2 rounded-[20px] p-6 sm:p-8 flex flex-col justify-between gap-6 overflow-hidden"
            >
              {/* Visual Micro-UI: Style Tokens */}
              <div className="rounded-[14px] bg-[#06070D] border border-white/[0.07] p-4 flex flex-col gap-2.5 min-h-[180px] justify-center">
                <div className="flex items-center justify-between px-2.5 py-2 rounded-[8px] bg-white/[0.03] border border-white/[0.06]">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-[#4F46E5] ring-2 ring-[#4F46E5]/30" />
                    <span className="font-dp-code text-[11px] text-[#E4E1EE]">primary</span>
                  </div>
                  <span className="font-dp-code text-[11px] text-[#7C7E8C]">#4F46E5</span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-2 rounded-[8px] bg-white/[0.03] border border-white/[0.06]">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-[#7BD0FF] ring-2 ring-[#7BD0FF]/30" />
                    <span className="font-dp-code text-[11px] text-[#E4E1EE]">accent</span>
                  </div>
                  <span className="font-dp-code text-[11px] text-[#7C7E8C]">#7BD0FF</span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-2 rounded-[8px] bg-white/[0.03] border border-white/[0.06]">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-[3px] border border-white/40" />
                    <span className="font-dp-code text-[11px] text-[#E4E1EE]">radius-md</span>
                  </div>
                  <span className="font-dp-code text-[11px] text-[#7C7E8C]">12px</span>
                </div>
              </div>

              <div>
                <h3 className="font-dp-title text-[17px] leading-[24px] tracking-[-0.015em] font-semibold text-white">
                  Design-token synthesis
                </h3>
                <p className="font-dp-body text-[14px] leading-[22px] text-[#8E92A4] mt-1.5">
                  Lock your Style Guide palette, spacing, and typography so every generated screen ships on-brand.
                </p>
              </div>
            </article>

            {/* Tile 3: Keyboard-First Speed */}
            <article
              onMouseMove={handleSpotlightMove}
              className="bento-card md:col-span-2 rounded-[20px] p-6 sm:p-8 flex flex-col justify-between gap-6 overflow-hidden"
            >
              {/* Visual Micro-UI: Tactile Keycaps */}
              <div className="rounded-[14px] bg-[#06070D] border border-white/[0.07] p-4 flex flex-col items-center justify-center gap-3 min-h-[168px]">
                <div className="flex items-center gap-2">
                  <kbd className="px-3 py-1.5 rounded-[8px] bg-[#141624] border border-white/[0.12] shadow-[0_3px_0_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.1)] font-dp-code text-[12px] text-[#E4E1EE]">
                    ⌘
                  </kbd>
                  <kbd className="px-3 py-1.5 rounded-[8px] bg-[#141624] border border-white/[0.12] shadow-[0_3px_0_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.1)] font-dp-code text-[12px] text-[#E4E1EE]">
                    K
                  </kbd>
                </div>
                <span className="font-dp-code text-[11px] text-[#7C7E8C]">Generate · Refine · Export</span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="px-2 py-0.5 rounded-[5px] bg-white/[0.04] border border-white/[0.08] font-dp-code text-[10px] text-[#918FA1]">
                    V Select
                  </span>
                  <span className="px-2 py-0.5 rounded-[5px] bg-white/[0.04] border border-white/[0.08] font-dp-code text-[10px] text-[#918FA1]">
                    F Frame
                  </span>
                  <span className="px-2 py-0.5 rounded-[5px] bg-white/[0.04] border border-white/[0.08] font-dp-code text-[10px] text-[#918FA1]">
                    ⌘E
                  </span>
                </div>
              </div>

              <div>
                <h3 className="font-dp-title text-[17px] leading-[24px] tracking-[-0.015em] font-semibold text-white">
                  Built for keyboard flow
                </h3>
                <p className="font-dp-body text-[14px] leading-[22px] text-[#8E92A4] mt-1.5">
                  Command-first shortcuts for switching tools, prompting 3.1 Pro, and exporting code without breaking stride.
                </p>
              </div>
            </article>

            {/* Tile 4: Wide Clean JSX Export */}
            <article
              onMouseMove={handleSpotlightMove}
              className="bento-card md:col-span-4 rounded-[20px] p-6 sm:p-8 flex flex-col justify-between gap-6 overflow-hidden"
            >
              {/* Visual Micro-UI: Interactive Code Output */}
              <div className="rounded-[14px] bg-[#06070D] border border-white/[0.07] overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/[0.06] bg-white/[0.02]">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#7BD0FF]" aria-hidden="true" />
                    <span className="font-dp-code text-[11px] text-[#C7C4D8]">dashboard_layout.tsx</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopySnippet}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] font-dp-code text-[11px] text-[#E4E1EE] transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 13 }} aria-hidden="true">
                      {copiedCode ? "check" : "content_copy"}
                    </span>
                    <span>{copiedCode ? "Copied" : "Copy JSX"}</span>
                  </button>
                </div>
                <pre className="p-4 font-dp-code text-[11.5px] leading-[19px] text-[#8E92A4] overflow-x-auto">
                  <code>
                    <span className="text-[#818CF8]">export function</span>{" "}
                    <span className="text-[#E4E1EE]">SubscriptionCard</span>() {"{\n"}
                    {"  "}
                    <span className="text-[#818CF8]">return</span> ({"\n"}
                    {"    "}&lt;<span className="text-[#7BD0FF]">div</span>{" "}
                    <span className="text-[#C3C0FF]">className</span>=
                    <span className="text-[#A5F3FC]">&quot;rounded-2xl bg-[#11111A] p-6 border border-white/10&quot;</span>&gt;{"\n"}
                    {"      "}&lt;<span className="text-[#7BD0FF]">span</span>{" "}
                    <span className="text-[#C3C0FF]">className</span>=
                    <span className="text-[#A5F3FC]">&quot;text-xs font-mono text-sky-300&quot;</span>&gt;PRO PLAN&lt;/
                    <span className="text-[#7BD0FF]">span</span>&gt;{"\n"}
                    {"    "}&lt;/<span className="text-[#7BD0FF]">div</span>&gt;{"\n"}
                    {"  "});{"\n"}
                    {"}"}
                  </code>
                </pre>
              </div>

              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-dp-title text-[17px] leading-[24px] tracking-[-0.015em] font-semibold text-white">
                    Zero lock-in, production React
                  </h3>
                  <p className="font-dp-body text-[14px] leading-[22px] text-[#8E92A4] mt-1.5 max-w-lg">
                    Export clean, readable JSX and Tailwind classes straight into your codebase—no proprietary runtime, no bloated wrapper divs.
                  </p>
                </div>
                <span className="w-9 h-9 rounded-[10px] bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-[#7BD0FF] shrink-0">
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }} aria-hidden="true">
                    code
                  </span>
                </span>
              </div>
            </article>
          </div>
        </section>

        <WorkflowSection />

        <TestimonialsSection />

        <FaqSection />

        {/* HORIZON FINAL CTA (2022 Linear-inspired light horizon) */}
        <section className="relative max-w-[1160px] mx-auto px-4 sm:px-6 pt-20 sm:pt-28 pb-20 sm:pb-24 text-center overflow-hidden">
          {/* Curved Horizon Glow */}
          <div className="pointer-events-none absolute top-8 left-1/2 -translate-x-1/2 w-[780px] h-[220px] hero-horizon-line opacity-65" aria-hidden="true" />
          <div className="pointer-events-none absolute top-8 left-1/2 -translate-x-1/2 w-[540px] h-px hero-horizon-rim opacity-80" aria-hidden="true" />

          <div className="relative z-10 max-w-2xl mx-auto flex flex-col items-center">
            <h2 className="font-dp-headline text-[30px] leading-[36px] tracking-[-0.03em] sm:text-[42px] sm:leading-[48px] font-semibold text-metallic text-balance">
              Built for the future of UI engineering.
            </h2>
            <p className="font-dp-body text-[15px] leading-[24px] sm:text-[16px] sm:leading-[26px] text-[#8E92A4] text-pretty mt-4 max-w-lg">
              {isWaitlistMode()
                ? "Reserve your spot for early access—we’re onboarding product teams and solo builders every week."
                : "Start your first project on the Drawply canvas in seconds—free for individuals and small product teams."}
            </p>
            {isWaitlistMode() ? (
              <div className="mt-8 w-full flex justify-center">
                <WaitlistForm source="footer" />
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mt-8 w-full sm:w-auto">
                <Link
                  href="/auth/sign-up"
                  className="dp-grad-pill focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7BD0FF] w-full sm:w-auto"
                >
                  <span className="w-full inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-[#090A18] hover:bg-[#11132A] text-white font-dp-label text-[14px] leading-[20px] font-medium transition-colors duration-[120ms] ease-out">
                    <span>Get Started</span>
                    <span className="material-symbols-outlined text-[#C3C0FF]" style={{ fontSize: 18 }} aria-hidden="true">
                      arrow_forward
                    </span>
                  </span>
                </Link>
                <a
                  href="#canvas-demo"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-white/[0.04] hover:bg-white/[0.08] text-[#E4E1EE] font-dp-label text-[14px] leading-[20px] font-medium border border-white/[0.1] transition-colors duration-[120ms] ease-out w-full sm:w-auto"
                >
                  <span>Explore Canvas</span>
                </a>
              </div>
            )}
          </div>
        </section>

        {/* MINIMAL FOOTER */}
        <footer className="max-w-[1160px] w-full mx-auto px-4 sm:px-6 py-8 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="font-dp-code text-[12px] text-[#7C7E8C]">Drawply © 2026</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-6">
            <a href="#canvas-demo" className="font-dp-label text-[13px] text-[#8E92A4] hover:text-white transition-colors">
              Workspace
            </a>
            <a href="#precision" className="font-dp-label text-[13px] text-[#8E92A4] hover:text-white transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="font-dp-label text-[13px] text-[#8E92A4] hover:text-white transition-colors">
              Workflow
            </a>
            <a href="#reviews" className="font-dp-label text-[13px] text-[#8E92A4] hover:text-white transition-colors">
              Reviews
            </a>
            <a href="#faq" className="font-dp-label text-[13px] text-[#8E92A4] hover:text-white transition-colors">
              FAQ
            </a>
          </div>
        </footer>
      </div>
    </>
  );
}
