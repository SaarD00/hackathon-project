"use client";

import React, { useState } from "react";

interface WorkflowStage {
  index: string;
  tag: string;
  title: string;
  description: string;
  badge: string;
  accent: string;
}

const STAGES: WorkflowStage[] = [
  {
    index: "01",
    tag: "Canvas",
    title: "Sketch the structure",
    description:
      "Drop frames, cards, and layout blocks onto an infinite 60fps canvas. Explore ideas at thought speed without fighting rigid nested auto-layout.",
    badge: "Frame 2 • 4px snap grid",
    accent: "#7BD0FF",
  },
  {
    index: "02",
    tag: "3.1 Pro",
    title: "Generate & refine with context",
    description:
      "Prompt inline from the bottom dock while locking your Style Guide palette, typography, and spacing tokens directly into synthesis.",
    badge: "Style Guide • Tokens locked",
    accent: "#C3C0FF",
  },
  {
    index: "03",
    tag: "Export",
    title: "Ship clean React code",
    description:
      "Copy readable JSX or download the complete Tailwind component bundle—zero proprietary wrappers, ready to commit to your repo.",
    badge: "SubscriptionCard.tsx • 0 runtime",
    accent: "#D2BBFF",
  },
];

export default function WorkflowSection() {
  const [active, setActive] = useState(0);
  const current = STAGES[active];

  return (
    <section id="how-it-works" className="max-w-[1160px] mx-auto px-4 sm:px-6 py-16 sm:py-24">
      <div className="hairline-divider mb-16 sm:mb-20" aria-hidden="true" />

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 sm:mb-14">
        <div className="max-w-xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] font-dp-code text-[11px] tracking-[0.08em] uppercase text-[#7BD0FF] mb-4">
            Workflow
          </span>
          <h2 className="font-dp-headline text-[28px] leading-[34px] tracking-[-0.03em] sm:text-[36px] sm:leading-[42px] lg:text-[42px] lg:leading-[48px] font-semibold text-metallic text-balance">
            From rough wireframe to shipped component
          </h2>
        </div>
        <p className="font-dp-body text-[15px] leading-[23px] text-[#8E92A4] text-pretty max-w-md">
          Click through each stage to see how Drawply turns loose canvas sketches into production React without handoff friction.
        </p>
      </div>

      {/* 2-Pane Linear-Inspired Interactive Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Left Interactive Rail */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          {STAGES.map((stage, idx) => {
            const isActive = idx === active;
            return (
              <button
                key={stage.index}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActive(idx)}
                className={`group relative text-left rounded-[16px] p-5 transition-all duration-200 cursor-pointer border ${
                  isActive
                    ? "bg-white/[0.045] border-white/[0.14] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_12px_32px_-12px_rgba(0,0,0,0.75)]"
                    : "bg-white/[0.012] border-white/[0.05] hover:bg-white/[0.028] hover:border-white/[0.1]"
                }`}
              >
                {/* Left luminous active indicator */}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 top-4 bottom-4 w-[2.5px] rounded-full transition-opacity duration-200 ${
                    isActive ? "opacity-100" : "opacity-0"
                  }`}
                  style={{
                    background: `linear-gradient(180deg, ${stage.accent}, #4F46E5)`,
                  }}
                />

                <div className="flex items-center justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`font-dp-code text-[11px] px-2 py-0.5 rounded-[6px] border ${
                        isActive
                          ? "bg-[#4F46E5]/20 border-[#818CF8]/45 text-white"
                          : "bg-white/[0.03] border-white/[0.08] text-[#7C7E8C]"
                      }`}
                    >
                      {stage.index}
                    </span>
                    <span className="font-dp-code text-[11px] text-[#7C7E8C]">{stage.tag}</span>
                  </div>
                  <span
                    className={`material-symbols-outlined transition-transform duration-200 ${
                      isActive ? "text-[#C3C0FF] translate-x-0.5" : "text-white/25 group-hover:text-white/50"
                    }`}
                    style={{ fontSize: 16 }}
                    aria-hidden="true"
                  >
                    arrow_forward
                  </span>
                </div>

                <h3
                  className={`font-dp-title text-[16px] leading-[22px] tracking-[-0.015em] font-semibold ${
                    isActive ? "text-white" : "text-[#C7C4D8] group-hover:text-white"
                  }`}
                >
                  {stage.title}
                </h3>
                <p className="font-dp-body text-[13.5px] leading-[21px] text-[#8E92A4] mt-1.5">
                  {stage.description}
                </p>

                {isActive && (
                  <div className="mt-3.5 pt-3 border-t border-white/[0.06] flex items-center gap-2">
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: stage.accent }}
                      aria-hidden="true"
                    />
                    <span className="font-dp-code text-[11px] text-[#C7C4D8]">{stage.badge}</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Right Hardware Stage Viewport */}
        <div className="lg:col-span-7 relative rounded-[20px] border border-white/[0.09] bg-[#07080F] shadow-[0_28px_84px_-24px_rgba(0,0,0,0.95),0_0_52px_-20px_rgba(79,70,229,0.28),inset_0_1px_0_rgba(255,255,255,0.08)] overflow-hidden flex flex-col min-h-[340px] sm:min-h-[390px]">
          {/* Subtle top ambient glow matching active stage */}
          <div
            className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-48 rounded-full blur-3xl opacity-25 transition-colors duration-300"
            style={{ backgroundColor: current.accent }}
            aria-hidden="true"
          />

          {/* Stage Header Chrome */}
          <div className="relative z-10 flex items-center justify-between px-4 sm:px-5 py-3 border-b border-white/[0.06] bg-white/[0.02]">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-white/10" aria-hidden="true" />
              <span className="w-2.5 h-2.5 rounded-full bg-white/10" aria-hidden="true" />
              <span className="w-2.5 h-2.5 rounded-full bg-white/10" aria-hidden="true" />
              <span className="ml-2 font-dp-code text-[11px] text-[#8E92A4]">
                Stage {current.index} — {current.tag}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {STAGES.map((s, idx) => (
                <button
                  key={s.index}
                  type="button"
                  aria-label={`Switch to stage ${s.index}`}
                  onClick={() => setActive(idx)}
                  className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                    idx === active ? "w-5 bg-[#7BD0FF]" : "w-1.5 bg-white/15 hover:bg-white/30"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Stage Canvas Content */}
          <div className="relative z-10 flex-1 p-5 sm:p-7 flex items-center justify-center canvas-dot-grid">
            {active === 0 && (
              <div className="w-full max-w-[440px] relative">
                {/* Alignment crosshairs */}
                <div className="pointer-events-none absolute inset-y-0 left-1/2 border-l border-dashed border-[#7BD0FF]/25" aria-hidden="true" />
                <div className="flex items-center justify-between mb-2">
                  <span className="font-dp-code text-[11px] text-[#7BD0FF]">Frame 2</span>
                  <span className="font-dp-code text-[10px] text-[#7C7E8C]">540 × 320 · Snap 4px</span>
                </div>
                <div className="relative rounded-[14px] border border-[#38BDF8]/50 bg-[#0B0D18]/90 p-5 shadow-[0_0_30px_-10px_rgba(56,189,248,0.25)]">
                  <span className="absolute -top-1 -left-1 w-2 h-2 bg-[#7BD0FF] rounded-[2px]" aria-hidden="true" />
                  <span className="absolute -top-1 -right-1 w-2 h-2 bg-[#7BD0FF] rounded-[2px]" aria-hidden="true" />
                  <span className="absolute -bottom-1 -left-1 w-2 h-2 bg-[#7BD0FF] rounded-[2px]" aria-hidden="true" />
                  <span className="absolute -bottom-1 -right-1 w-2 h-2 bg-[#7BD0FF] rounded-[2px]" aria-hidden="true" />

                  <div className="flex flex-col items-center gap-2 mb-5">
                    <div className="h-3 w-40 rounded-[4px] border border-white/25 bg-white/[0.04]" />
                    <div className="h-2 w-56 rounded-[4px] border border-white/15" />
                    <div className="h-5 w-28 rounded-full border border-[#818CF8]/40 bg-[#4F46E5]/15 mt-1" />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="h-24 rounded-[8px] border border-dashed border-white/20 bg-white/[0.02] p-2.5 flex flex-col justify-between">
                      <div className="h-2 w-12 rounded bg-white/15" />
                      <div className="space-y-1.5">
                        <div className="h-1.5 w-full rounded bg-white/10" />
                        <div className="h-1.5 w-4/5 rounded bg-white/10" />
                      </div>
                    </div>
                    <div className="h-24 rounded-[8px] border border-[#7BD0FF]/45 bg-[#7BD0FF]/[0.04] p-2.5 flex flex-col justify-between">
                      <div className="h-2 w-10 rounded bg-[#7BD0FF]/40" />
                      <div className="h-5 w-14 rounded bg-white/15" />
                      <div className="h-3 w-full rounded bg-white/10" />
                    </div>
                    <div className="h-24 rounded-[8px] border border-dashed border-white/20 bg-white/[0.02] p-2.5 flex flex-col justify-between">
                      <div className="h-2 w-12 rounded bg-white/15" />
                      <div className="h-6 w-full rounded-[4px] bg-[#4F46E5]/30 border border-[#818CF8]/30" />
                    </div>
                  </div>
                </div>
                <div className="mt-3 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#111322] border border-white/[0.1] font-dp-code text-[10px] text-[#C7C4D8]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#7BD0FF]" />
                  <span>Gap locked: 12px · Columns: 3</span>
                </div>
              </div>
            )}

            {active === 1 && (
              <div className="w-full max-w-[440px] flex flex-col gap-4">
                {/* Active Token Chips */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-[12px] bg-[#0D0F1D] border border-white/[0.08]">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-tr from-[#2563EB] via-[#38BDF8] to-[#8B5CF6]" />
                    <span className="font-dp-code text-[11px] text-white">3.1 Pro</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-[5px] bg-white/[0.04] border border-white/[0.08] font-dp-code text-[10px] text-[#C3C0FF]">
                      #4F46E5
                    </span>
                    <span className="px-2 py-0.5 rounded-[5px] bg-white/[0.04] border border-white/[0.08] font-dp-code text-[10px] text-[#7BD0FF]">
                      #7BD0FF
                    </span>
                    <span className="px-2 py-0.5 rounded-[5px] bg-white/[0.04] border border-white/[0.08] font-dp-code text-[10px] text-[#918FA1]">
                      radius-md
                    </span>
                  </div>
                </div>

                {/* Synthesized Preview Card */}
                <div className="relative rounded-[14px] border border-[#818CF8]/45 bg-[#0F1120] p-4 overflow-hidden shadow-[0_0_36px_-10px_rgba(99,102,241,0.35)]">
                  <div className="shimmer-card-overlay absolute inset-y-0 w-1/2 z-20" aria-hidden="true" />
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <span className="font-dp-code text-[10px] text-[#7BD0FF]">PRO PLAN</span>
                      <p className="font-dp-headline text-[18px] font-semibold text-white">$49<span className="text-[12px] text-[#8E92A4] font-normal">/mo</span></p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-[#4F46E5] text-white font-dp-label text-[11px]">
                      Active Tokens
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-2.5 rounded-[8px] bg-white/[0.03] border border-white/[0.07]">
                      <span className="font-dp-code text-[10px] text-[#8E92A4] block">Features</span>
                      <span className="font-dp-label text-[12px] text-white mt-0.5 block">Live JSX Sync</span>
                    </div>
                    <div className="p-2.5 rounded-[8px] bg-white/[0.03] border border-white/[0.07]">
                      <span className="font-dp-code text-[10px] text-[#8E92A4] block">Checkout</span>
                      <span className="font-dp-label text-[12px] text-[#7BD0FF] mt-0.5 block">Confirm &amp; Pay</span>
                    </div>
                  </div>
                </div>

                {/* Prompt Bar */}
                <div className="rounded-[12px] bg-[#0D0F1D] border border-[#818CF8]/30 px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <span className="font-dp-code text-[11.5px] text-[#C7C4D8] truncate">
                    &ldquo;Apply obsidian surface &amp; yearly billing toggle&rdquo;
                  </span>
                  <span className="w-6 h-6 rounded-full bg-[#4F46E5] flex items-center justify-center text-white shrink-0">
                    <span className="material-symbols-outlined" style={{ fontSize: 13 }} aria-hidden="true">
                      arrow_upward
                    </span>
                  </span>
                </div>
              </div>
            )}

            {active === 2 && (
              <div className="w-full max-w-[460px] rounded-[14px] border border-white/[0.08] bg-[#06070D] overflow-hidden shadow-2xl">
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/[0.06] bg-white/[0.02]">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[#D2BBFF]" style={{ fontSize: 15 }} aria-hidden="true">
                      terminal
                    </span>
                    <span className="font-dp-code text-[11px] text-[#E4E1EE]">src/components/SubscriptionCard.tsx</span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-400/30 font-dp-code text-[10px] text-emerald-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    Ready
                  </span>
                </div>
                <pre className="p-4 font-dp-code text-[11.5px] leading-[20px] text-[#8E92A4] overflow-x-auto">
                  <code>
                    <span className="text-[#C084FC]">export function</span>{" "}
                    <span className="text-white">SubscriptionCard</span>() {"{\n"}
                    {"  "}
                    <span className="text-[#818CF8]">return</span> ({"\n"}
                    {"    "}&lt;<span className="text-[#7BD0FF]">section</span>{" "}
                    <span className="text-[#C3C0FF]">className</span>=
                    <span className="text-[#A5F3FC]">&quot;rounded-2xl bg-[#11111A] p-5 border border-white/10&quot;</span>&gt;{"\n"}
                    {"      "}&lt;<span className="text-[#7BD0FF]">h3</span>{" "}
                    <span className="text-[#C3C0FF]">className</span>=
                    <span className="text-[#A5F3FC]">&quot;text-lg font-semibold text-white&quot;</span>&gt;{"\n"}
                    {"        "}Complete Your Subscription{"\n"}
                    {"      "}&lt;/<span className="text-[#7BD0FF]">h3</span>&gt;{"\n"}
                    {"      "}&lt;<span className="text-[#7BD0FF]">CheckoutGrid</span>{" "}
                    <span className="text-[#C3C0FF]">plan</span>=
                    <span className="text-[#A5F3FC]">&quot;pro&quot;</span>{" "}
                    <span className="text-[#C3C0FF]">price</span>=&#123;49&#125; /&gt;{"\n"}
                    {"    "}&lt;/<span className="text-[#7BD0FF]">section</span>&gt;{"\n"}
                    {"  "});{"\n"}
                    {"}"}
                  </code>
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
