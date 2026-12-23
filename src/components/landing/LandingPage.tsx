"use client";

import React, { useState } from "react";
import Link from "next/link";
import InfinityLoopSvg from "./InfinityLoopSvg";
import DrawplyLogo from "./DrawplyLogo";
import BentoSections from "./BentoSections";
import WaitlistForm from "./WaitlistForm";
import { isWaitlistMode } from "@/lib/release-mode";

const CANVAS_TOOLS = [
  { id: "select", label: "Select tool", icon: "arrow_selector_tool" },
  { id: "frame", label: "Frame tool", icon: "tag" },
  { id: "rect", label: "Rectangle tool", icon: "crop_square" },
  { id: "circle", label: "Circle tool", icon: "circle" },
  { id: "draw", label: "Draw tool", icon: "edit" },
  { id: "arrow", label: "Arrow tool", icon: "north_east" },
  { id: "text", label: "Text tool", icon: "title" },
] as const;

export default function LandingPage() {
  const waitlistMode = isWaitlistMode();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTool, setActiveTool] = useState<string>("select");
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [zoom, setZoom] = useState<number>(67);

  const focusWaitlistInput = () => {
    const el = document.getElementById("waitlist-hero-email") as HTMLInputElement | null;
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      window.setTimeout(() => el.focus({ preventScroll: true }), 260);
    }
  };

  const price = billingCycle === "monthly" ? 49 : 39;

  return (
    <div className="drawply-landing cosmic-bg min-h-screen flex flex-col text-[#E4E1EE] antialiased selection:bg-[#4F46E5] selection:text-white overflow-x-clip relative">
      {/* Subtle atmospheric grid & side color accents */}
      <div className="pointer-events-none fixed inset-0 iso-grid-bg" aria-hidden="true" />

      {/* Top Navigation */}
      <header className="sticky top-0 z-40 w-full border-b border-white/[0.05] bg-[#050509]/70 backdrop-blur-xl">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-4">
          {/* Brand */}
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7BD0FF] rounded-[10px] px-1 py-1 shrink-0"
          >
            <span className="w-8 h-8 flex items-center justify-center">
              <DrawplyLogo className="w-8 h-8" />
            </span>
            <span className="font-dp-title text-[16px] leading-[24px] tracking-[-0.02em] font-semibold text-white">
              Drawply
            </span>
          </Link>

          {/* Center Floating Pill Nav (2022 Reflect / Linear inspired) */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-0.5 px-1.5 py-1 rounded-full bg-white/[0.03] border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
          >
            <a
              href="#canvas-demo"
              className="px-3.5 py-1.5 rounded-full font-dp-label text-[13px] leading-[18px] font-medium text-white/90 hover:text-white hover:bg-white/[0.06] transition-colors duration-[120ms] ease-out"
            >
              Canvas
            </a>
            <a
              href="#precision"
              className="px-3.5 py-1.5 rounded-full font-dp-label text-[13px] leading-[18px] font-medium text-[#8E92A4] hover:text-white hover:bg-white/[0.06] transition-colors duration-[120ms] ease-out"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="px-3.5 py-1.5 rounded-full font-dp-label text-[13px] leading-[18px] font-medium text-[#8E92A4] hover:text-white hover:bg-white/[0.06] transition-colors duration-[120ms] ease-out"
            >
              Workflow
            </a>
            <a
              href="#reviews"
              className="px-3.5 py-1.5 rounded-full font-dp-label text-[13px] leading-[18px] font-medium text-[#8E92A4] hover:text-white hover:bg-white/[0.06] transition-colors duration-[120ms] ease-out"
            >
              Reviews
            </a>
          </nav>

          {/* Auth Actions + Mobile Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            {waitlistMode ? (
              <button
                type="button"
                onClick={focusWaitlistInput}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-[#C3C0FF]/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] text-white font-dp-label text-[13px] leading-[18px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7BD0FF] transition-colors duration-[120ms] ease-out whitespace-nowrap cursor-pointer"
              >
                <span>Join Waitlist</span>
              </button>
            ) : (
              <>
                <Link
                  href="/auth/sign-in"
                  className="px-3 py-1.5 rounded-full font-dp-label text-[13px] leading-[18px] font-medium text-[#A4A8B8] hover:text-white transition-colors duration-[120ms] ease-out whitespace-nowrap"
                >
                  Log in
                </Link>
                <Link
                  href="/auth/sign-up"
                  className="inline-flex items-center justify-center px-4 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.14] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] text-white font-dp-label text-[13px] leading-[18px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7BD0FF] transition-colors duration-[120ms] ease-out whitespace-nowrap"
                >
                  Sign up
                </Link>
              </>
            )}
            <button
              type="button"
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/[0.04] border border-white/[0.1] text-[#E4E1EE] hover:bg-white/[0.08] transition-colors duration-[120ms] ease-out"
            >
              <span className="material-symbols-outlined" style={{ fontSize: 18 }} aria-hidden="true">
                {mobileMenuOpen ? "close" : "menu"}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Dropdown Navigation */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile Primary"
          className="md:hidden fixed top-[72px] inset-x-4 z-40 p-2 rounded-[16px] bg-[#0B0C16]/95 border border-white/[0.1] backdrop-blur-xl shadow-2xl flex flex-col gap-1"
        >
          {[
            { label: "Canvas", href: "#canvas-demo" },
            { label: "Features", href: "#precision" },
            { label: "Workflow", href: "#how-it-works" },
            { label: "Reviews", href: "#reviews" },
          ].map((item) => (
            <a
              key={item.label}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className="px-3.5 py-2.5 rounded-[10px] font-dp-label text-[14px] leading-[20px] font-medium text-[#A4A8B8] hover:text-white hover:bg-white/[0.06] transition-colors duration-[120ms] ease-out"
            >
              {item.label}
            </a>
          ))}
        </nav>
      )}

      <main className="relative z-10 flex-1">
        {/* HERO SECTION */}
        <section className="relative max-w-[1160px] mx-auto px-4 sm:px-6 pt-12 sm:pt-16 pb-6 flex flex-col items-center text-center">
          {/* Release Pill with Animated Gradient Border */}
          <span role="status" className="dp-grad-pill mb-7">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#090A18]/95 text-[#E4E1EE]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#7BD0FF] animate-pulse" aria-hidden="true" />
              <span className="font-dp-code text-[12px] leading-[16px] tracking-[0.02em] font-medium text-[#E4E1EE]">
                {waitlistMode ? "Early Access · Waitlist Open" : "Drawply is now available"}
              </span>
            </span>
          </span>

          {/* Hero Headline with Continuous Glass Infinity SVG */}
          <h1 className="font-dp-display text-[34px] leading-[40px] tracking-[-0.035em] sm:text-[48px] sm:leading-[54px] lg:text-[64px] lg:leading-[70px] font-bold text-balance max-w-4xl flex flex-col items-center gap-1">
            <span className="inline-flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-4 gap-y-2">
              <span className="text-metallic">The</span>
              <span className="relative inline-flex items-center justify-center -mx-3 sm:-mx-4 lg:-mx-4">
                <InfinityLoopSvg />
              </span>
              <span className="text-metallic">canvas</span>
            </span>
            <span className="text-metallic-muted -mt-5 mb-5">for product teams.</span>
          </h1>

          {/* Hero Subtitle */}
          <p className="font-dp-body text-[15px] leading-[24px] sm:text-[18px] sm:leading-[28px] tracking-[-0.01em] font-normal text-[#8E92A4] text-pretty max-w-xl mt-1">
            Design visually, generate production-ready code instantly. Drawply bridges layout and React with zero friction.
          </p>

          {/* Hero CTAs */}
          {waitlistMode ? (
            <div id="waitlist" className="mt-8 w-full flex justify-center">
              <WaitlistForm source="hero" inputId="waitlist-hero-email" />
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-3.5 mt-8 w-full sm:w-auto">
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
                href="#how-it-works"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-white/[0.04] hover:bg-white/[0.08] text-[#E4E1EE] font-dp-label text-[14px] leading-[20px] font-medium border border-white/[0.1] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7BD0FF] transition-colors duration-[120ms] ease-out w-full sm:w-auto"
              >
                <span>View Documentation</span>
              </a>
            </div>
          )}
        </section>

        {/* 3D ANIMATED DRAWPLY APP SHOWCASE */}
        <section id="canvas-demo" className="relative max-w-[1160px] mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-14 sm:pb-20">
          {/* 2022 Linear-style Luminous Horizon Arc behind 3D Demo */}
          <div
            className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 w-[620px] sm:w-[920px] h-[220px] sm:h-[300px] hero-horizon-line opacity-80"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 w-[360px] sm:w-[680px] h-px hero-horizon-rim opacity-85"
            aria-hidden="true"
          />

          {/* 3D Perspective Stage */}
          <div className="canvas-stage relative z-10">
            {/* Rim-lit outer shell */}
            <div id="canvas-3d-shell" className="canvas-3d-shell relative rounded-[24px] rim-border-glow overflow-hidden">
              {/* Inner Drawply Workspace */}
              <div className="relative rounded-[24px] bg-[#050508]/80 canvas-dot-grid overflow-hidden min-h-[540px] sm:min-h-[600px] flex flex-col justify-between p-3.5 sm:p-4 lg:p-5">
                {/* Ambient blue-purple glow behind the Generated UI card */}
                <div
                  className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/4 -translate-y-1/2 w-72 sm:w-96 h-64 sm:h-80 rounded-full bg-[#4F46E5]/25 blur-3xl"
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute right-24 top-1/3 w-56 sm:w-72 h-52 sm:h-64 rounded-full bg-[#712AE2]/20 blur-3xl"
                  aria-hidden="true"
                />

                {/* App Top Bar (matching Drawply Project 15 header) */}
                <div className="relative z-20 flex items-center justify-between gap-2 sm:gap-4">
                  <div className="flex items-center gap-2 sm:gap-2.5">
                    <span className="w-8 h-8 rounded-[12px] bg-[#181824] border border-[#3D3D4E]/60 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[#7BD0FF]" style={{ fontSize: 16 }} aria-hidden="true">
                        draw
                      </span>
                    </span>
                    <span className="px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-[#11111A]/95 border border-[#3D3D4E]/60 font-dp-label text-[13px] sm:text-[14px] leading-[20px] font-medium text-[#E4E1EE] whitespace-nowrap">
                      Project 15
                    </span>
                  </div>

                  <div className="flex items-center gap-2 sm:gap-2.5">
                    <span
                      className="w-8 h-8 rounded-full bg-[#11111A]/95 border border-[#3D3D4E]/60 flex items-center justify-center text-[#C7C4D8] shrink-0"
                      aria-label="Cloud synced"
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 16 }} aria-hidden="true">
                        cloud_done
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-[#11111A]/95 border border-[#3D3D4E]/60 font-dp-label text-[13px] sm:text-[14px] leading-[20px] font-medium text-[#E4E1EE]">
                      <span className="material-symbols-outlined text-[#7BD0FF]" style={{ fontSize: 16 }} aria-hidden="true">
                        download
                      </span>
                      <span>Export</span>
                    </span>
                    <span className="w-8 h-8 rounded-full bg-[#4F46E5] border border-[#7BD0FF]/50 flex items-center justify-center font-dp-code text-[12px] leading-[16px] tracking-[0.3px] font-medium text-white shrink-0">
                      AK
                    </span>
                  </div>
                </div>

                {/* Middle Canvas Area: Left Tool Pill + Frame 2 Wireframe + 3D Generated UI Card */}
                <div className="relative z-10 flex items-center justify-center gap-6 lg:gap-8 my-5 sm:my-6 md:pl-14">
                  {/* Left Vertical Pill Toolbar */}
                  <div className="hidden md:flex absolute left-0 top-1/2 -translate-y-1/2 z-20 flex-col items-center gap-1.5 p-1.5 rounded-full bg-[#11111A]/95 border border-[#3D3D4E]/60">
                    {CANVAS_TOOLS.map((tool) => {
                      const isActive = activeTool === tool.id;
                      return (
                        <button
                          key={tool.id}
                          type="button"
                          aria-label={tool.label}
                          aria-pressed={isActive}
                          onClick={() => setActiveTool(tool.id)}
                          className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors duration-[120ms] ease-out ${isActive
                            ? "bg-[#4F46E5] text-white border border-[#7BD0FF]/40"
                            : "text-[#C7C4D8] hover:text-[#E4E1EE]"
                            }`}
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: 16 }} aria-hidden="true">
                            {tool.icon}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Left Low-Fi Wireframe Artboard ("Frame 2") */}
                  <div className="hidden lg:flex flex-col gap-2 w-60 shrink-0">
                    <span className="font-dp-code text-[12px] leading-[16px] tracking-[0.3px] font-medium text-[#918FA1]">
                      Frame 2
                    </span>
                    <div className="rounded-[16px] bg-[#11111A]/80 border border-[#3D3D4E]/50 p-4 flex flex-col gap-4">
                      {/* Wireframe 3-column sketch */}
                      <div className="grid grid-cols-4 gap-2 items-start">
                        <div className="h-16 rounded-[4px] border border-[#C7C4D8]/50" />
                        <div className="col-span-2 flex flex-col gap-1.5">
                          <div className="h-3 rounded-[4px] border border-[#C7C4D8]/50" />
                          <div className="h-12 rounded-[4px] border border-[#C7C4D8]/50" />
                        </div>
                        <div className="h-14 rounded-[4px] border border-[#C7C4D8]/50" />
                      </div>
                      {/* Wireframe bottom pills */}
                      <div className="flex items-center justify-between gap-2 pt-2">
                        <div className="w-10 h-3 rounded-[4px] border border-[#C7C4D8]/40" />
                        <div className="w-12 h-3 rounded-[4px] border border-[#C7C4D8]/40" />
                        <div className="w-10 h-3 rounded-[4px] border border-[#C7C4D8]/40" />
                      </div>
                    </div>
                  </div>

                  {/* Right Selected Generated UI Card (with 3D elevation + ONLY shimmer effect here) */}
                  <div className="relative w-full max-w-[540px]">
                    <div className="canvas-3d-artboard relative rounded-[16px] bg-[#11111A]/95 border-2 border-[#2563EB] p-1 overflow-hidden">
                      {/* Shimmer sweep strictly on the Generated UI card */}
                      <div className="shimmer-card-overlay absolute inset-y-0 w-1/2 z-30" aria-hidden="true" />

                      {/* Selection Corner Handles */}
                      <span className="absolute top-0 left-0 w-2 h-2 bg-[#7BD0FF] rounded-[4px] z-20" aria-hidden="true" />
                      <span className="absolute top-0 right-0 w-2 h-2 bg-[#7BD0FF] rounded-[4px] z-20" aria-hidden="true" />
                      <span className="absolute bottom-0 left-0 w-2 h-2 bg-[#7BD0FF] rounded-[4px] z-20" aria-hidden="true" />
                      <span className="absolute bottom-0 right-0 w-2 h-2 bg-[#7BD0FF] rounded-[4px] z-20" aria-hidden="true" />

                      {/* Generated UI Card Header */}
                      <div className="relative z-10 flex items-center justify-between px-3.5 sm:px-4 py-2.5 bg-[#050508]/40 rounded-t-[12px] border-b border-[#3D3D4E]/40">
                        <span className="font-dp-label text-[14px] leading-[20px] font-medium text-[#E4E1EE]">
                          Generated UI
                        </span>
                        <span className="px-3 py-1 rounded-[12px] bg-[#222232] border border-[#3D3D4E]/60 font-dp-code text-[12px] leading-[16px] tracking-[0.3px] font-medium text-[#E4E1EE]">
                          Export
                        </span>
                      </div>

                      {/* Generated UI Inner Subscription Preview */}
                      <div className="relative z-10 rounded-b-[12px] bg-[#181824]/20 p-3.5 sm:p-5 flex flex-col gap-4">
                        {/* Title & Billing Toggle */}
                        <div className="text-center flex flex-col items-center gap-2">
                          <h3 className="font-dp-headline text-[18px] sm:text-[20px] leading-[26px] sm:leading-[28px] tracking-[-0.3px] font-semibold text-[#E4E1EE]">
                            Complete Your Subscription
                          </h3>
                          <p className="font-dp-body text-[12px] leading-[16px] tracking-[0.3px] font-medium text-[#C7C4D8]">
                            Select your preferred billing cycle and review your order details.
                          </p>
                          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#050508] border border-[#3D3D4E]/50 mt-1">
                            <button
                              type="button"
                              onClick={() => setBillingCycle("monthly")}
                              className={`px-2.5 sm:px-3 py-0.5 rounded-full font-dp-code text-[11px] sm:text-[12px] leading-[16px] tracking-[0.3px] font-medium transition-colors duration-[120ms] ease-out ${billingCycle === "monthly"
                                ? "bg-[#4F46E5] text-white"
                                : "text-[#C7C4D8] hover:text-[#E4E1EE]"
                                }`}
                            >
                              Monthly
                            </button>
                            <button
                              type="button"
                              onClick={() => setBillingCycle("yearly")}
                              className={`px-2.5 sm:px-3 py-0.5 rounded-full font-dp-code text-[11px] sm:text-[12px] leading-[16px] tracking-[0.3px] font-medium transition-colors duration-[120ms] ease-out ${billingCycle === "yearly"
                                ? "bg-[#4F46E5] text-white"
                                : "text-[#C7C4D8] hover:text-[#E4E1EE]"
                                }`}
                            >
                              Yearly (Save 20%)
                            </button>
                          </div>
                        </div>

                        {/* 3-Column Checkout Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch">
                          {/* Included Features */}
                          <div className="sm:col-span-4 rounded-[12px] bg-[#11111A]/90 border border-[#3D3D4E]/40 p-3 flex flex-col gap-2">
                            <span className="font-dp-label text-[12px] leading-[16px] tracking-[0.3px] font-medium text-[#E4E1EE]">
                              Included Features
                            </span>
                            <ul className="flex flex-col gap-1.5 font-dp-body text-[12px] leading-[16px] tracking-[0.3px] font-medium text-[#C7C4D8]">
                              <li className="flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#7BD0FF] shrink-0" aria-hidden="true" />
                                <span>Unlimited Projects</span>
                              </li>
                              <li className="flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#7BD0FF] shrink-0" aria-hidden="true" />
                                <span>Live JSX Sync</span>
                              </li>
                              <li className="flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#D2BBFF] shrink-0" aria-hidden="true" />
                                <span>Priority Support</span>
                              </li>
                              <li className="flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#D2BBFF] shrink-0" aria-hidden="true" />
                                <span>Team Canvas</span>
                              </li>
                            </ul>
                          </div>

                          {/* Plan Summary + Payment Method */}
                          <div className="sm:col-span-4 rounded-[12px] bg-[#11111A]/90 border border-[#C3C0FF]/40 p-3 flex flex-col justify-between gap-2.5">
                            <div>
                              <span className="font-dp-code text-[12px] leading-[16px] tracking-[0.3px] font-medium text-[#7BD0FF]">
                                PRO PLAN
                              </span>
                              <div className="flex items-baseline gap-1 mt-0.5">
                                <span className="font-dp-headline text-[20px] leading-[28px] tracking-[-0.3px] font-semibold text-[#E4E1EE] tabular-nums">
                                  ${price}
                                </span>
                                <span className="font-dp-code text-[12px] leading-[16px] tracking-[0.3px] font-medium text-[#918FA1]">
                                  /mo
                                </span>
                              </div>
                            </div>
                            <div className="p-2 rounded-[4px] bg-[#050508]/80 border border-[#3D3D4E]/40">
                              <span className="block font-dp-code text-[12px] leading-[16px] tracking-[0.3px] font-medium text-[#918FA1]">
                                Payment Method
                              </span>
                              <span className="block font-dp-code text-[12px] leading-[16px] tracking-[0.3px] font-medium text-[#E4E1EE] mt-0.5">
                                Visa •••• 4242
                              </span>
                            </div>
                          </div>

                          {/* Order Summary + CTA */}
                          <div className="sm:col-span-4 rounded-[12px] bg-[#11111A]/90 border border-[#3D3D4E]/40 p-3 flex flex-col justify-between gap-2.5">
                            <div className="flex flex-col gap-1.5">
                              <span className="font-dp-label text-[12px] leading-[16px] tracking-[0.3px] font-medium text-[#E4E1EE]">
                                Order Summary
                              </span>
                              <div className="flex items-center justify-between font-dp-code text-[12px] leading-[16px] tracking-[0.3px] font-medium text-[#C7C4D8] tabular-nums">
                                <span>Subtotal</span>
                                <span>${price}</span>
                              </div>
                              <div className="flex items-center justify-between font-dp-code text-[12px] leading-[16px] tracking-[0.3px] font-medium text-[#E4E1EE] border-t border-[#3D3D4E]/40 pt-1.5 tabular-nums">
                                <span>Total</span>
                                <span className="text-[#7BD0FF]">${price}</span>
                              </div>
                            </div>
                            <button
                              type="button"
                              className="w-full py-1.5 px-3 rounded-[4px] bg-[#4F46E5] hover:bg-[#712AE2] text-white font-dp-label text-[12px] leading-[16px] tracking-[0.3px] font-medium border border-[#7BD0FF]/40 transition-colors duration-[120ms] ease-out"
                            >
                              Confirm &amp; Pay
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Floating Dock (Style Guide + Prompt Input + Zoom Controls) */}
                <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 pt-2">
                  {/* Style Guide Pill */}
                  <div className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#11111A]/95 border border-[#3D3D4E]/60 font-dp-label text-[14px] leading-[20px] font-medium text-[#E4E1EE]">
                    <span className="material-symbols-outlined text-[#D2BBFF]" style={{ fontSize: 16 }} aria-hidden="true">
                      rocket_launch
                    </span>
                    <span>Style Guide</span>
                    <span className="material-symbols-outlined text-[#918FA1]" style={{ fontSize: 16 }} aria-hidden="true">
                      expand_less
                    </span>
                  </div>

                  {/* Center Floating AI Prompt Bar */}
                  <div className="flex-1 max-w-md mx-auto rounded-[16px] bg-[#181824]/95 border border-[#3D3D4E]/70 px-4 py-2.5 flex flex-col gap-2">
                    <span className="font-dp-body text-[14px] leading-[22px] font-normal text-[#918FA1]">
                      How would you like to refine this design?
                    </span>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3 text-[#C7C4D8]">
                        <span className="material-symbols-outlined" style={{ fontSize: 16 }} aria-hidden="true">
                          add
                        </span>
                        <span className="font-dp-code text-[12px] leading-[16px] tracking-[0.3px] font-medium">/</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex items-center gap-1.5 font-dp-label text-[12px] leading-[16px] tracking-[0.3px] font-medium text-[#E4E1EE]">
                          <span
                            className="w-2.5 h-2.5 rounded-full bg-gradient-to-tr from-[#2563EB] via-[#38BDF8] to-[#8B5CF6]"
                            aria-hidden="true"
                          />
                          <span>3.1 Pro</span>
                        </span>
                        <span className="w-6 h-6 rounded-full bg-[#222232] border border-[#3D3D4E]/60 flex items-center justify-center text-[#E4E1EE]">
                          <span className="material-symbols-outlined" style={{ fontSize: 14 }} aria-hidden="true">
                            arrow_upward
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right Undo/Redo & Zoom Pills */}
                  <div className="hidden sm:flex items-center gap-2">
                    <div className="inline-flex items-center gap-2 px-3 py-2 rounded-full bg-[#11111A]/95 border border-[#3D3D4E]/60 text-[#C7C4D8]">
                      <span className="material-symbols-outlined" style={{ fontSize: 16 }} aria-hidden="true">
                        undo
                      </span>
                      <span className="material-symbols-outlined" style={{ fontSize: 16 }} aria-hidden="true">
                        redo
                      </span>
                    </div>
                    <div className="inline-flex items-center gap-2 px-3 py-2 rounded-full bg-[#11111A]/95 border border-[#3D3D4E]/60 font-dp-code text-[12px] leading-[16px] tracking-[0.3px] font-medium text-[#E4E1EE] tabular-nums">
                      <button
                        type="button"
                        aria-label="Zoom out"
                        onClick={() => setZoom((z) => Math.max(25, z - 5))}
                        className="text-[#918FA1] hover:text-[#E4E1EE] transition-colors flex items-center"
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: 15 }} aria-hidden="true">
                          zoom_out
                        </span>
                      </button>
                      <span>{zoom}%</span>
                      <button
                        type="button"
                        aria-label="Zoom in"
                        onClick={() => setZoom((z) => Math.min(200, z + 5))}
                        className="text-[#918FA1] hover:text-[#E4E1EE] transition-colors flex items-center"
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: 15 }} aria-hidden="true">
                          zoom_in
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <BentoSections />
      </main>
    </div>
  );
}

