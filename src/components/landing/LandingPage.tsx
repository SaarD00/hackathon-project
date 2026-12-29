"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import InfinityLoopSvg from "./InfinityLoopSvg";
import DrawplyLogo from "./DrawplyLogo";
import BentoSections from "./BentoSections";
import WaitlistForm, { OPEN_WAITLIST_MODAL_EVENT } from "./WaitlistForm";
import DemoMetricsCard, { type DemoPreset } from "./DemoMetricsCard";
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
  const [isScrolled, setIsScrolled] = useState(false);
  const [pastHeroForm, setPastHeroForm] = useState(false);
  const [activeTool, setActiveTool] = useState<string>("select");
  const [zoom, setZoom] = useState<number>(67);
  const [activePresets, setActivePresets] = useState<Record<DemoPreset, boolean>>({
    glass: false,
    emerald: false,
    compact: false,
  });
  const [isRefining, setIsRefining] = useState(false);

  const togglePreset = (preset: DemoPreset) => {
    setIsRefining(true);
    setActivePresets((prev) => ({ ...prev, [preset]: !prev[preset] }));
    window.setTimeout(() => setIsRefining(false), 300);
  };

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY >= 32);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const heroWaitlistEl = document.getElementById("waitlist");
    let observer: IntersectionObserver | null = null;
    if (heroWaitlistEl && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        ([entry]) => {
          setPastHeroForm(!entry.isIntersecting && entry.boundingClientRect.top < 80);
        },
        { threshold: 0 }
      );
      observer.observe(heroWaitlistEl);
    }

    return () => {
      window.removeEventListener("scroll", onScroll);
      observer?.disconnect();
    };
  }, []);

  const focusWaitlistInput = () => {
    setMobileMenuOpen(false);
    const el = document.getElementById("waitlist-hero-email") as HTMLInputElement | null;
    if (el) {
      el.focus({ preventScroll: true });
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    window.dispatchEvent(new CustomEvent(OPEN_WAITLIST_MODAL_EVENT));
  };

  return (
    <div className="drawply-landing cosmic-bg min-h-screen flex flex-col text-[#E4E1EE] antialiased selection:bg-[#4F46E5] selection:text-white overflow-x-clip relative">
      {/* Subtle atmospheric grid & side color accents */}
      <div className="pointer-events-none fixed inset-0 iso-grid-bg" aria-hidden="true" />

      {/* Top-edge gradient scrim behind floating mobile navbar to prevent peek-through */}
      <div
        aria-hidden="true"
        className={`md:hidden pointer-events-none fixed inset-x-0 top-0 z-40 h-16 bg-gradient-to-b from-[#07070b] via-[#07070b]/75 to-transparent transition-opacity duration-300 ${
          isScrolled ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Mobile Top Navigation — collapses into a sleek minimalist liquid-glass pill on scroll */}
      <header className="md:hidden fixed top-0 left-0 right-0 z-50 pointer-events-none">
        <nav
          aria-label="Mobile Header"
          className={`pointer-events-auto relative overflow-hidden flex items-center justify-between transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${isScrolled
              ? "mx-auto mt-3 w-[calc(100%-2rem)] max-w-[360px] rounded-full px-2.5 py-1.5 bg-[#0B0C14]/70 backdrop-blur-2xl backdrop-saturate-150 border border-white/[0.11] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_14px_36px_-10px_rgba(0,0,0,0.8)]"
              : "w-full px-4 py-4 rounded-none bg-transparent border border-transparent"
            }`}
        >
          {/* Subtle top specular hairline (scrolled state only) */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent transition-opacity duration-300 ${isScrolled ? "opacity-100" : "opacity-0"
              }`}
          />

          {/* Left: Drawply icon + smoothly collapsing wordmark */}
          <Link
            href="/"
            className="relative z-10 inline-flex items-center group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7BD0FF] rounded-full px-1 py-0.5 shrink-0"
          >
            <span className="w-7 h-7 flex items-center justify-center shrink-0">
              <DrawplyLogo className="w-7 h-7" />
            </span>
            <span
              className={`font-dp-title text-[15.5px] leading-[22px] tracking-[-0.02em] font-semibold text-[#F2F1FA] whitespace-nowrap overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${isScrolled ? "max-w-0 opacity-0 ml-0" : "max-w-[110px] opacity-100 ml-1.5"
                }`}
            >
              Drawply
            </span>
          </Link>

          {/* Right: Sticky Join Waitlist pill (after hero form) + minimal hamburger */}
          <div className="relative z-10 flex items-center gap-1.5 shrink-0">
            {waitlistMode && (
              <div
                className={`overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${pastHeroForm
                    ? "max-w-[130px] opacity-100"
                    : "max-w-0 opacity-0 pointer-events-none"
                  }`}
              >
                <button
                  type="button"
                  tabIndex={pastHeroForm ? 0 : -1}
                  onClick={focusWaitlistInput}
                  className="inline-flex items-center justify-center h-8 px-3.5 rounded-full bg-[#ECEAF6] hover:bg-white text-[#08080F] text-[12px] font-medium tracking-[-0.01em] active:scale-95 transition-all whitespace-nowrap cursor-pointer"
                >
                  Join Waitlist
                </button>
              </div>
            )}

            <button
              type="button"
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex items-center justify-center w-8 h-8 rounded-full text-[#C7C4D8] hover:text-white hover:bg-white/[0.08] active:scale-95 transition-all duration-150 cursor-pointer"
            >
              <span className="material-symbols-outlined" style={{ fontSize: 19 }} aria-hidden="true">
                {mobileMenuOpen ? "close" : "menu"}
              </span>
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile spacer to prevent fixed header overlapping top hero */}
      <div className="h-16 md:hidden" aria-hidden="true" />

      {/* Desktop Top Navigation (unchanged) */}
      <header className="hidden md:block sticky top-0 z-50 w-full border-b border-white/[0.05] bg-[#050509]/70 backdrop-blur-xl">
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
            className="flex items-center gap-0.5 px-1.5 py-1 rounded-full bg-white/[0.03] border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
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

          {/* Auth Actions */}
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
          </div>
        </div>
      </header>

      {/* Mobile Menu Backdrop (smooth fade, tap outside to close) */}
      <div
        aria-hidden="true"
        onClick={() => setMobileMenuOpen(false)}
        className={`md:hidden fixed inset-0 z-40 bg-[#04040A]/40 backdrop-blur-[2px] transition-opacity duration-250 ease-out ${
          mobileMenuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      />

      {/* Mobile Dropdown Navigation (always mounted for smooth open & close animation) */}
      <nav
        aria-label="Mobile Primary"
        aria-hidden={!mobileMenuOpen}
        className={`md:hidden fixed z-50 p-2 rounded-[20px] bg-[#0B0C14]/92 border border-white/[0.11] backdrop-blur-2xl shadow-[0_24px_60px_-14px_rgba(0,0,0,0.92),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col gap-0.5 origin-top transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isScrolled
            ? "top-[64px] inset-x-4 max-w-[360px] mx-auto"
            : "top-[66px] inset-x-4"
        } ${
          mobileMenuOpen
            ? "opacity-100 translate-y-0 scale-100 pointer-events-auto"
            : "opacity-0 -translate-y-2 scale-[0.96] pointer-events-none"
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"
        />
        {[
          { label: "Canvas", href: "#canvas-demo" },
          { label: "Features", href: "#precision" },
          { label: "Workflow", href: "#how-it-works" },
          { label: "Reviews", href: "#reviews" },
        ].map((item, idx) => (
          <a
            key={item.label}
            href={item.href}
            tabIndex={mobileMenuOpen ? 0 : -1}
            onClick={() => setMobileMenuOpen(false)}
            style={{
              transitionDelay: mobileMenuOpen ? `${idx * 35}ms` : "0ms",
            }}
            className={`px-3.5 py-2.5 rounded-[12px] font-dp-label text-[14px] leading-[20px] font-medium text-[#B8B6C8] hover:text-white hover:bg-white/[0.06] active:scale-[0.98] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              mobileMenuOpen ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-1"
            }`}
          >
            {item.label}
          </a>
        ))}
        {!waitlistMode && (
          <div className="mt-1.5 pt-2 border-t border-white/[0.08] flex items-center gap-2 px-1">
            <Link
              href="/auth/sign-in"
              tabIndex={mobileMenuOpen ? 0 : -1}
              onClick={() => setMobileMenuOpen(false)}
              className="flex-1 text-center py-2 rounded-full bg-white/[0.05] text-[13px] font-medium text-[#C7C4D8] active:scale-95 transition-transform"
            >
              Log in
            </Link>
            <Link
              href="/auth/sign-up"
              tabIndex={mobileMenuOpen ? 0 : -1}
              onClick={() => setMobileMenuOpen(false)}
              className="flex-1 text-center py-2 rounded-full bg-[#ECEAF6] text-[#08080F] text-[13px] font-semibold active:scale-95 transition-transform"
            >
              Sign up
            </Link>
          </div>
        )}
      </nav>

      <main className="relative z-10 flex-1">
        {/* HERO SECTION */}
        <section className="relative max-w-[1160px] mx-auto px-4 sm:px-6 pt-12 sm:pt-16 pb-2 sm:pb-4 flex flex-col items-center text-center">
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
            Design on an infinite canvas and export clean React + Tailwind in one click.
          </p>

          {/* Hero CTAs */}
          {waitlistMode ? (
            <div id="waitlist" className="mt-6 w-full flex justify-center">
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
        <section id="canvas-demo" className="relative max-w-[1160px] mx-auto px-4 sm:px-6 pt-5 sm:pt-10 pb-14 sm:pb-20">
          {/* Seamless soft radial indigo glow behind the mockup (no hard border seam) */}
          <div
            className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 w-[560px] sm:w-[960px] h-[300px] sm:h-[400px] rounded-full blur-3xl opacity-80"
            style={{
              background:
                "radial-gradient(ellipse 68% 58% at 50% 42%, rgba(99, 102, 241, 0.22), rgba(139, 92, 246, 0.1) 48%, transparent 78%)",
            }}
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

                  {/* Right Selected Generated UI Card (interactive Sketch / UI / Code SaaS Metrics Card) */}
                  <div className="relative w-full max-w-[460px]">
                    <DemoMetricsCard
                      activePresets={activePresets}
                      isRefining={isRefining}
                    />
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

                  {/* Center Floating AI Prompt Bar with Interactive Preset Chips */}
                  <div className="flex-1 max-w-md mx-auto rounded-[16px] bg-[#181824]/95 border border-[#3D3D4E]/70 px-3.5 py-2.5 flex flex-col gap-2">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                      {(
                        [
                          { id: "glass", label: "Glassmorphic" },
                          { id: "emerald", label: "Emerald Theme" },
                          { id: "compact", label: "Compact" },
                        ] as const
                      ).map((chip) => {
                        const active = activePresets[chip.id];
                        return (
                          <button
                            key={chip.id}
                            type="button"
                            onClick={() => togglePreset(chip.id)}
                            className={`shrink-0 px-2.5 py-1 rounded-full font-dp-code text-[10.5px] font-medium border transition-all duration-150 cursor-pointer active:scale-95 ${
                              active
                                ? chip.id === "emerald"
                                  ? "bg-emerald-500/20 border-emerald-400/45 text-emerald-200"
                                  : "bg-[#6366F1]/25 border-[#C3C0FF]/45 text-white"
                                : "bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.1] text-[#B8B6C8]"
                            }`}
                          >
                            {chip.label}
                          </button>
                        );
                      })}
                    </div>
                    <span className="font-dp-body text-[13.5px] leading-[20px] font-normal text-[#918FA1]">
                      {isRefining ? "Applying refinement…" : "How would you like to refine this design?"}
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

