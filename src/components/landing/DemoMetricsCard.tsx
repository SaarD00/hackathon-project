"use client";

import React, { useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";

export type DemoViewTab = "sketch" | "ui" | "code";
export type DemoPreset = "glass" | "emerald" | "compact";

const BAR_DATA = [
  { day: "M", pct: 46 },
  { day: "T", pct: 64 },
  { day: "W", pct: 52 },
  { day: "T", pct: 78 },
  { day: "F", pct: 68 },
  { day: "S", pct: 96, active: true },
  { day: "S", pct: 74 },
];

interface DemoMetricsCardProps {
  activePresets: Record<DemoPreset, boolean>;
  isRefining: boolean;
}

export default function DemoMetricsCard({
  activePresets,
  isRefining,
}: DemoMetricsCardProps) {
  const [view, setView] = useState<DemoViewTab>("ui");
  const [copied, setCopied] = useState(false);

  const isGlass = activePresets.glass;
  const isEmerald = activePresets.emerald;
  const isCompact = activePresets.compact;

  const codeSnippet = useMemo(() => {
    const surfaceCls = isGlass
      ? "bg-white/[0.04] backdrop-blur-2xl border border-white/20"
      : "bg-[#0D0E18] border border-white/10";
    const padCls = isCompact ? "p-3 gap-2.5" : "p-4 gap-3.5";
    const barCls = isEmerald
      ? "from-emerald-500 to-teal-300"
      : "from-indigo-500 to-violet-400";
    const pillCls = isEmerald
      ? "bg-emerald-500/15 text-emerald-300"
      : "bg-indigo-500/15 text-indigo-300";

    if (isCompact) {
      return [
        `<section className="rounded-xl ${padCls} ${surfaceCls}">`,
        `  <header className="flex justify-between">`,
        `    <h3>Realtime Overview</h3>`,
        `    <span className="${pillCls}">Live</span>`,
        `  </header>`,
        `  <div className="grid grid-cols-2 gap-2">`,
        `    <Metric label="Active Users" value="12,480" delta="+18.4%" />`,
        `    <Metric label="Conversion" value="4.82%" delta="+0.9%" />`,
        `  </div>`,
        `  <div className="h-1.5 rounded-full bg-white/10">`,
        `    <div className="w-[74%] h-full bg-gradient-to-r ${barCls}" />`,
        `  </div>`,
        `</section>`,
      ].join("\n");
    }

    return [
      `<section className="rounded-xl ${padCls} ${surfaceCls}">`,
      `  <header className="flex justify-between">`,
      `    <h3>Realtime Overview</h3>`,
      `    <span className="${pillCls}">Live</span>`,
      `  </header>`,
      `  <div className="grid grid-cols-2 gap-2.5">`,
      `    <Metric label="Active Users" value="12,480" delta="+18.4%" />`,
      `    <Metric label="Conversion" value="4.82%" delta="+0.9%" />`,
      `  </div>`,
      `  <div className="flex items-end gap-1.5 h-16">`,
      `    {days.map(d => <Bar className="bg-gradient-to-t ${barCls}" />)}`,
      `  </div>`,
      `  <footer className="flex justify-between text-xs">`,
      `    <span>Updated 2s ago</span>`,
      `    <button>Export CSV</button>`,
      `  </footer>`,
      `</section>`,
    ].join("\n");
  }, [isGlass, isEmerald, isCompact]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeSnippet);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="canvas-3d-artboard relative rounded-[16px] bg-[#11111A]/95 border border-[#C3C0FF]/35 p-1 overflow-hidden">
      {/* Shimmer sweep while refining or subtle ambient shimmer */}
      <div
        className={`shimmer-card-overlay absolute inset-y-0 w-1/2 z-30 transition-opacity duration-200 ${
          isRefining ? "opacity-100" : "opacity-55"
        }`}
        aria-hidden="true"
      />

      {/* Selection Corner Handles */}
      <span className="absolute top-0 left-0 w-2 h-2 bg-[#7BD0FF] rounded-[4px] z-20" aria-hidden="true" />
      <span className="absolute top-0 right-0 w-2 h-2 bg-[#7BD0FF] rounded-[4px] z-20" aria-hidden="true" />
      <span className="absolute bottom-0 left-0 w-2 h-2 bg-[#7BD0FF] rounded-[4px] z-20" aria-hidden="true" />
      <span className="absolute bottom-0 right-0 w-2 h-2 bg-[#7BD0FF] rounded-[4px] z-20" aria-hidden="true" />

      {/* Inner Card Header: "Generated UI" + 3-tab segmented control (no duplicate Export button) */}
      <div className="relative z-10 flex items-center justify-between gap-2 px-3 sm:px-4 py-2 bg-[#050508]/50 rounded-t-[12px] border-b border-[#3D3D4E]/40">
        <span className="font-dp-label text-[13px] leading-[18px] font-medium text-[#E4E1EE]">
          Generated UI
        </span>

        <div
          role="tablist"
          aria-label="Preview mode"
          className="inline-flex items-center p-0.5 rounded-full bg-[#0A0B14] border border-white/[0.1]"
        >
          {(
            [
              { id: "sketch", label: "Sketch" },
              { id: "ui", label: "UI" },
              { id: "code", label: "Code" },
            ] as const
          ).map((tab) => {
            const active = view === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setView(tab.id)}
                className={`px-2.5 py-0.5 rounded-full font-dp-code text-[11px] font-medium transition-all duration-150 cursor-pointer ${
                  active
                    ? "bg-[#222238] text-white shadow-sm"
                    : "text-[#918FA1] hover:text-[#E4E1EE]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Content Area (~320-340px max) */}
      <div
        className={`relative z-10 rounded-b-[12px] p-3 sm:p-4 transition-all duration-300 ${
          isRefining ? "opacity-65 scale-[0.992]" : "opacity-100 scale-100"
        }`}
      >
        {/* 1. UI VIEW (default) */}
        {view === "ui" && (
          <div
            className={`relative rounded-[14px] flex flex-col transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isCompact ? "p-3 gap-2.5" : "p-4 gap-3.5"
            } ${
              isGlass
                ? "bg-gradient-to-b from-white/[0.08] via-white/[0.04] to-white/[0.02] backdrop-blur-2xl border border-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_12px_32px_-8px_rgba(99,102,241,0.28)]"
                : "bg-[#0C0D16] border border-white/[0.08]"
            }`}
          >
            {/* Header row */}
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-dp-headline text-[14.5px] font-semibold tracking-[-0.015em] text-[#F2F1FA]">
                Realtime Overview
              </h3>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-400/25 font-dp-code text-[10px] font-medium text-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
                Live
              </span>
            </div>

            {/* 2-Column KPI Grid */}
            <div className="grid grid-cols-2 gap-2.5">
              <div
                className={`rounded-[11px] transition-all duration-300 ${
                  isCompact ? "p-2.5" : "p-3"
                } ${
                  isGlass
                    ? "bg-white/[0.05] border border-white/[0.14]"
                    : "bg-[#131420] border border-white/[0.06]"
                }`}
              >
                <span className="block font-dp-code text-[10.5px] text-[#918FA1]">
                  Active Users
                </span>
                <div className="flex items-baseline justify-between gap-1.5 mt-1 flex-wrap">
                  <span className="font-dp-headline text-[18px] sm:text-[20px] font-semibold tracking-[-0.025em] text-white tabular-nums">
                    12,480
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full font-dp-code text-[10px] font-medium ${
                      isEmerald
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-indigo-500/18 text-indigo-300"
                    }`}
                  >
                    +18.4%
                  </span>
                </div>
              </div>

              <div
                className={`rounded-[11px] transition-all duration-300 ${
                  isCompact ? "p-2.5" : "p-3"
                } ${
                  isGlass
                    ? "bg-white/[0.05] border border-white/[0.14]"
                    : "bg-[#131420] border border-white/[0.06]"
                }`}
              >
                <span className="block font-dp-code text-[10.5px] text-[#918FA1]">
                  Conversion
                </span>
                <div className="flex items-baseline justify-between gap-1.5 mt-1 flex-wrap">
                  <span className="font-dp-headline text-[18px] sm:text-[20px] font-semibold tracking-[-0.025em] text-white tabular-nums">
                    4.82%
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full font-dp-code text-[10px] font-medium ${
                      isEmerald
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-indigo-500/18 text-indigo-300"
                    }`}
                  >
                    +0.9%
                  </span>
                </div>
              </div>
            </div>

            {/* 7-day bar chart (or single progress bar when Compact is active) */}
            {isCompact ? (
              <div className="space-y-1.5 pt-0.5">
                <div className="flex items-center justify-between text-[10px] font-dp-code text-[#918FA1]">
                  <span>7-day goal</span>
                  <span className="text-[#E4E1EE]">74%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-white/[0.08] overflow-hidden">
                  <div
                    className={`h-full w-[74%] rounded-full transition-all duration-500 ${
                      isEmerald
                        ? "bg-gradient-to-r from-emerald-500 to-teal-300"
                        : "bg-gradient-to-r from-indigo-500 via-violet-400 to-sky-300"
                    }`}
                  />
                </div>
              </div>
            ) : (
              <div className="pt-1">
                <div className="h-[68px] flex items-end gap-1.5">
                  {BAR_DATA.map((bar, idx) => (
                    <div key={idx} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                      <div
                        className={`w-full rounded-t-[5px] transition-all duration-500 ${
                          bar.active
                            ? isEmerald
                              ? "bg-gradient-to-t from-emerald-600 via-emerald-400 to-teal-200 shadow-[0_0_16px_-4px_rgba(52,211,153,0.65)]"
                              : "bg-gradient-to-t from-indigo-600 via-violet-400 to-sky-200 shadow-[0_0_16px_-4px_rgba(129,140,248,0.65)]"
                            : isEmerald
                              ? "bg-emerald-400/22"
                              : "bg-indigo-400/22"
                        }`}
                        style={{ height: `${bar.pct}%` }}
                      />
                      <span className="font-dp-code text-[9.5px] text-[#7E8196]">
                        {bar.day}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Footer row */}
            <div className="flex items-center justify-between pt-2 border-t border-white/[0.07]">
              <span className="font-dp-code text-[10.5px] text-[#7E8196]">
                Updated 2s ago
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] font-dp-code text-[10.5px] font-medium text-[#D8D6E6] transition-colors">
                Export CSV
              </span>
            </div>
          </div>
        )}

        {/* 2. SKETCH VIEW (dashed wireframe blueprint) */}
        {view === "sketch" && (
          <div className="rounded-[14px] p-4 border border-dashed border-white/25 bg-[#0A0B14]/70 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-3.5 w-28 rounded border border-dashed border-white/25 bg-white/[0.03]" />
                <span className="font-dp-code text-[9.5px] text-[#7E8196]">[Title]</span>
              </div>
              <span className="px-2 py-0.5 rounded-full border border-dashed border-white/25 font-dp-code text-[9.5px] text-[#918FA1]">
                [Live_Dot]
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-[10px] p-3 border border-dashed border-white/25 bg-white/[0.02] space-y-2">
                <span className="font-dp-code text-[9.5px] text-[#918FA1]">[KPI_1]</span>
                <div className="h-5 w-16 rounded border border-dashed border-white/20" />
              </div>
              <div className="rounded-[10px] p-3 border border-dashed border-white/25 bg-white/[0.02] space-y-2">
                <span className="font-dp-code text-[9.5px] text-[#918FA1]">[KPI_2]</span>
                <div className="h-5 w-14 rounded border border-dashed border-white/20" />
              </div>
            </div>

            <div className="rounded-[10px] p-3 border border-dashed border-white/25 bg-white/[0.02] space-y-2">
              <span className="font-dp-code text-[9.5px] text-[#918FA1]">[Chart_7d]</span>
              <div className="h-10 flex items-end gap-1.5">
                {BAR_DATA.map((b, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-t border border-dashed border-white/20 bg-white/[0.03]"
                    style={{ height: `${b.pct}%` }}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-dashed border-white/15">
              <span className="font-dp-code text-[9.5px] text-[#7E8196]">[Timestamp]</span>
              <span className="px-2 py-0.5 rounded-full border border-dashed border-white/25 font-dp-code text-[9.5px] text-[#918FA1]">
                [CSV_Btn]
              </span>
            </div>
          </div>
        )}

        {/* 3. CODE VIEW (compact copyable JSX snippet) */}
        {view === "code" && (
          <div className="relative rounded-[14px] bg-[#080912] border border-white/[0.09] overflow-hidden">
            <div className="flex items-center justify-between px-3 py-2 border-b border-white/[0.07] bg-white/[0.02]">
              <span className="font-dp-code text-[10.5px] text-[#918FA1]">
                MetricsCard.tsx
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] font-dp-code text-[10px] text-[#E4E1EE] transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-2.5 h-2.5 text-emerald-400" /> : <Copy className="w-2.5 h-2.5" />}
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
            </div>
            <pre className="p-3 text-[11px] leading-[17px] font-dp-code text-[#C7C4D8] overflow-x-auto whitespace-pre">
              {codeSnippet}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
