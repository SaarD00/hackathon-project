"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Code2, Layers, Sparkles } from "lucide-react";

interface LiveSection {
  id: string;
  kind:
    | "nav"
    | "hero"
    | "stats"
    | "grid"
    | "chart"
    | "table"
    | "form"
    | "footer";
  label: string;
  previewText?: string;
  count?: number;
}

interface ParsedBlueprint {
  sections: LiveSection[];
  headings: string[];
  buttons: string[];
  accentColors: string[];
  estimatedTokens: number;
  lineCount: number;
  hasHeader: boolean;
  hasFooter: boolean;
}

const HEX_COLOR_RE = /#[0-9a-fA-F]{6}\b/g;

function cleanText(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, " ")
    .replace(/\{[^}]*\}/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Lightweight progressive parser that extracts visual layout cues, real copy,
 * and color tokens from partially streamed React/TSX or HTML in real time.
 */
function parseStreamingBlueprint(code: string): ParsedBlueprint {
  const safe = code || "";
  const estimatedTokens = Math.max(0, Math.round(safe.length / 3.8));
  const lineCount = safe ? safe.split("\n").length : 0;

  // Extract unique accent colors from the stream (skip pure black/white)
  const rawHex = safe.match(HEX_COLOR_RE) ?? [];
  const accentColors: string[] = [];
  for (const hex of rawHex) {
    const upper = hex.toUpperCase();
    if (
      upper === "#000000" ||
      upper === "#FFFFFF" ||
      upper === "#0A0A0A" ||
      upper === "#06060B" ||
      upper === "#050509"
    ) {
      continue;
    }
    if (!accentColors.includes(upper)) {
      accentColors.push(upper);
      if (accentColors.length >= 4) break;
    }
  }

  // Extract real headings streamed so far
  const headings: string[] = [];
  const headingMatches = safe.matchAll(/<h[1-3][^>]*>([^<{]{2,80})/gi);
  for (const m of headingMatches) {
    const txt = cleanText(m[1]);
    if (txt.length >= 2 && !headings.includes(txt)) {
      headings.push(txt);
      if (headings.length >= 4) break;
    }
  }

  // Extract real button labels streamed so far
  const buttons: string[] = [];
  const buttonMatches = safe.matchAll(/<(?:button|Button)[^>]*>([^<{]{2,36})/gi);
  for (const m of buttonMatches) {
    const txt = cleanText(m[1]);
    if (txt.length >= 2 && !buttons.includes(txt)) {
      buttons.push(txt);
      if (buttons.length >= 4) break;
    }
  }

  const lower = safe.toLowerCase();
  const sections: LiveSection[] = [];

  const hasHeader = /<header|<nav|navbar/i.test(safe);
  if (hasHeader) {
    sections.push({
      id: "nav",
      kind: "nav",
      label: "Navigation",
      previewText: headings[0] ? undefined : "Brand · Links · Actions",
    });
  }

  const hasHero =
    /<h1|hero|min-h-\[|text-(?:4|5|6|7)xl/i.test(safe);
  if (hasHero) {
    sections.push({
      id: "hero",
      kind: "hero",
      label: "Hero",
      previewText: headings[0] || "Composing headline & primary CTA…",
    });
  }

  const gridMatches = (safe.match(/grid-cols-(?:2|3|4)/gi) ?? []).length;
  const hasStats = /kpi|metric|revenue|growth|users|\+?\d+%|\$\d/i.test(lower);
  if (hasStats) {
    sections.push({
      id: "stats",
      kind: "stats",
      label: "Metrics",
      count: Math.min(4, Math.max(3, gridMatches + 2)),
    });
  }

  const hasChart = /<svg|<canvas|chart|sparkline|recharts|polyline|lineargradient/i.test(lower);
  if (hasChart) {
    sections.push({
      id: "chart",
      kind: "chart",
      label: "Data Visual",
    });
  }

  const hasTable = /<table|<thead|<tbody|datatable/i.test(lower);
  if (hasTable) {
    sections.push({
      id: "table",
      kind: "table",
      label: "Data Table",
    });
  }

  const hasForm = /<form|<input|<textarea|sign.?in|sign.?up|login/i.test(lower);
  if (hasForm) {
    sections.push({
      id: "form",
      kind: "form",
      label: "Interactive Form",
    });
  }

  if (gridMatches > 0 || /<card|<article|rounded-(?:xl|2xl)/i.test(lower)) {
    sections.push({
      id: "grid",
      kind: "grid",
      label: "Feature Grid",
      previewText: headings[1],
      count: Math.min(4, Math.max(2, gridMatches >= 2 ? 3 : 2)),
    });
  }

  const hasFooter = /<footer/i.test(safe);
  if (hasFooter) {
    sections.push({
      id: "footer",
      kind: "footer",
      label: "Footer",
    });
  }

  return {
    sections,
    headings,
    buttons,
    accentColors,
    estimatedTokens,
    lineCount,
    hasHeader,
    hasFooter,
  };
}

const STAGE_FALLBACK_LABELS: Record<string, string> = {
  triage: "Analyzing wireframe & intent…",
  spec: "Extracting layout structure…",
  building: "Rendering UI in real time…",
  validating: "Validating TypeScript & polish…",
  escalating: "Refining layout & syntax…",
};

interface LiveRenderStageProps {
  streamCode?: string;
  streamStage?: string;
  streamModel?: string;
  streamThought?: string;
  height?: number;
}

export const LiveRenderStage: React.FC<LiveRenderStageProps> = ({
  streamCode = "",
  streamStage = "building",
  streamModel,
  streamThought,
  height = 540,
}) => {
  const [showCode, setShowCode] = useState(false);
  const codeEndRef = useRef<HTMLPreElement | null>(null);

  const blueprint = useMemo(
    () => parseStreamingBlueprint(streamCode),
    [streamCode]
  );

  const primaryAccent = blueprint.accentColors[0] ?? "#6366F1";
  const secondaryAccent = blueprint.accentColors[1] ?? "#7BD0FF";
  const stageLabel =
    STAGE_FALLBACK_LABELS[streamStage] ?? "Generating design…";

  useEffect(() => {
    if (showCode && codeEndRef.current) {
      codeEndRef.current.scrollTop = codeEndRef.current.scrollHeight;
    }
  }, [streamCode, showCode]);

  const codeTail = useMemo(() => {
    if (!streamCode) return "// Waiting for first tokens from Gemini…";
    const lines = streamCode.split("\n");
    return lines.slice(-26).join("\n");
  }, [streamCode]);

  return (
    <div
      className="relative w-full rounded-[12px] overflow-hidden bg-[#090A12] select-none flex flex-col"
      style={{
        minHeight: `${Math.max(360, Math.min(height, 640))}px`,
      }}
    >
      {/* Inline keyframes scoped cleanly for silky-smooth Stitch scanline & materialization */}
      <style>{`
        @keyframes dpStitchScan {
          0% { transform: translateX(-100%); opacity: 0; }
          18% { opacity: 0.9; }
          82% { opacity: 0.9; }
          100% { transform: translateX(220%); opacity: 0; }
        }
        @keyframes dpStitchShimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        @keyframes dpStitchReveal {
          from { opacity: 0; transform: translateY(10px) scale(0.985); filter: blur(4px); }
          to { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
        }
        .dp-stitch-shimmer {
          background: linear-gradient(90deg, rgba(255,255,255,0.03) 25%, rgba(195,192,255,0.11) 50%, rgba(255,255,255,0.03) 75%);
          background-size: 200% 100%;
          animation: dpStitchShimmer 1.9s ease-in-out infinite;
        }
        .dp-stitch-reveal {
          animation: dpStitchReveal 420ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
      `}</style>

      {/* Subtle ambient glow using the colors actually streaming from the model */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[90%] h-[220px] rounded-full blur-3xl opacity-35 transition-colors duration-700"
        style={{
          background: `radial-gradient(ellipse at center, ${primaryAccent}66, ${secondaryAccent}22 55%, transparent 78%)`,
        }}
      />

      {/* Top traveling aurora scanline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] overflow-hidden z-20"
      >
        <div
          className="h-full w-1/2 rounded-full"
          style={{
            background: `linear-gradient(90deg, transparent, ${primaryAccent}, #C3C0FF, ${secondaryAccent}, transparent)`,
            animation: "dpStitchScan 2.2s cubic-bezier(0.4, 0, 0.2, 1) infinite",
          }}
        />
      </div>

      {/* Subtle architectural dot backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "radial-gradient(rgba(195,192,255,0.14) 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
      />

      {/* Materializing UI Wireframe / Blueprint Area */}
      <div className="relative z-10 flex-1 p-5 sm:p-6 pb-16 flex flex-col gap-3.5 overflow-hidden">
        {blueprint.sections.length === 0 ? (
          /* Initial breathing canvas while triage/first tokens arrive */
          <div className="flex-1 flex flex-col justify-between gap-4 py-2">
            <div className="flex items-center justify-between">
              <div className="h-3.5 w-24 rounded-full dp-stitch-shimmer" />
              <div className="flex gap-2">
                <div className="h-3 w-12 rounded-full dp-stitch-shimmer" />
                <div className="h-3 w-12 rounded-full dp-stitch-shimmer" />
                <div className="h-6 w-16 rounded-full dp-stitch-shimmer" />
              </div>
            </div>

            <div className="my-auto flex flex-col items-center text-center gap-3 px-4">
              <div
                className="w-10 h-10 rounded-2xl flex items-center justify-center border border-white/[0.12] shadow-lg"
                style={{
                  background: `linear-gradient(135deg, ${primaryAccent}33, ${secondaryAccent}22)`,
                }}
              >
                <Sparkles className="w-4.5 h-4.5 text-[#E0E7FF] animate-pulse" />
              </div>
              <p className="text-[13px] font-medium text-[#E4E1EE] tracking-[-0.01em]">
                {stageLabel}
              </p>
              {streamThought ? (
                <p className="text-[11px] font-mono text-[#918FA1] max-w-[280px] line-clamp-2">
                  {streamThought}
                </p>
              ) : (
                <div className="flex flex-col items-center gap-2 mt-1 w-full max-w-[260px]">
                  <div className="h-3 w-full rounded-full dp-stitch-shimmer" />
                  <div className="h-3 w-3/4 rounded-full dp-stitch-shimmer" />
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-16 rounded-[12px] border border-white/[0.06] dp-stitch-shimmer"
                  style={{ animationDelay: `${i * 180}ms` }}
                />
              ))}
            </div>
          </div>
        ) : (
          /* Live Materializing Sections as they stream from Gemini */
          blueprint.sections.map((section, idx) => (
            <div
              key={section.id}
              className="dp-stitch-reveal rounded-[12px] border border-white/[0.08] bg-[#101220]/70 backdrop-blur-md p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
              style={{ animationDelay: `${Math.min(idx * 55, 220)}ms` }}
            >
              {section.kind === "nav" && (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-4 h-4 rounded-md shrink-0"
                      style={{
                        background: `linear-gradient(135deg, ${primaryAccent}, ${secondaryAccent})`,
                      }}
                    />
                    <div className="h-2.5 w-16 rounded-full bg-white/[0.16]" />
                  </div>
                  <div className="hidden sm:flex items-center gap-2">
                    <div className="h-2 w-9 rounded-full bg-white/[0.08]" />
                    <div className="h-2 w-9 rounded-full bg-white/[0.08]" />
                    <div className="h-2 w-9 rounded-full bg-white/[0.08]" />
                  </div>
                  <div
                    className="h-5 px-2.5 rounded-full flex items-center text-[9.5px] font-medium text-white/90"
                    style={{ backgroundColor: `${primaryAccent}55` }}
                  >
                    {blueprint.buttons[0]?.slice(0, 12) || "Action"}
                  </div>
                </div>
              )}

              {section.kind === "hero" && (
                <div className="space-y-2.5 py-1">
                  <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/[0.05] border border-white/[0.08] text-[9px] font-mono uppercase tracking-[0.06em] text-[#C3C0FF]">
                    <span className="w-1 h-1 rounded-full bg-[#7BD0FF]" />
                    Hero
                  </div>
                  <p className="text-[15px] leading-[20px] font-semibold tracking-[-0.02em] text-[#F2F1FA] line-clamp-2">
                    {section.previewText}
                  </p>
                  <div className="h-2 w-4/5 rounded-full bg-white/[0.08]" />
                  <div className="flex items-center gap-2 pt-1">
                    {blueprint.buttons.length > 0 ? (
                      blueprint.buttons.slice(0, 2).map((btn, bi) => (
                        <span
                          key={btn}
                          className="h-6 px-3 rounded-full inline-flex items-center text-[10px] font-medium border"
                          style={
                            bi === 0
                              ? {
                                  backgroundColor: `${primaryAccent}CC`,
                                  borderColor: `${primaryAccent}`,
                                  color: "#FFFFFF",
                                }
                              : {
                                  backgroundColor: "rgba(255,255,255,0.05)",
                                  borderColor: "rgba(255,255,255,0.12)",
                                  color: "#E4E1EE",
                                }
                          }
                        >
                          {btn}
                        </span>
                      ))
                    ) : (
                      <>
                        <div className="h-6 w-20 rounded-full dp-stitch-shimmer" />
                        <div className="h-6 w-16 rounded-full bg-white/[0.06]" />
                      </>
                    )}
                  </div>
                </div>
              )}

              {section.kind === "stats" && (
                <div className="grid grid-cols-3 gap-2">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="rounded-lg bg-white/[0.03] border border-white/[0.06] p-2.5 space-y-1.5"
                    >
                      <div className="h-2 w-10 rounded-full bg-white/[0.09]" />
                      <div
                        className="h-4 w-12 rounded-md dp-stitch-shimmer"
                        style={{ animationDelay: `${i * 120}ms` }}
                      />
                    </div>
                  ))}
                </div>
              )}

              {section.kind === "chart" && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-[#918FA1]">
                      Visualization
                    </span>
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: secondaryAccent }}
                    />
                  </div>
                  <div className="h-14 flex items-end gap-1.5 pt-2">
                    {[38, 62, 48, 78, 56, 92, 70, 84].map((pct, i) => (
                      <div
                        key={i}
                        className="flex-1 rounded-t-sm transition-all duration-500"
                        style={{
                          height: `${pct}%`,
                          background: `linear-gradient(to top, ${primaryAccent}44, ${secondaryAccent}AA)`,
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {section.kind === "table" && (
                <div className="space-y-1.5">
                  <div className="h-2.5 w-full rounded bg-white/[0.08]" />
                  {[0, 1, 2].map((r) => (
                    <div
                      key={r}
                      className="flex items-center gap-2 py-1 border-t border-white/[0.05]"
                    >
                      <div className="h-2 w-1/4 rounded-full bg-white/[0.1]" />
                      <div className="h-2 w-1/3 rounded-full dp-stitch-shimmer" />
                      <div className="h-2 w-1/5 ml-auto rounded-full bg-white/[0.07]" />
                    </div>
                  ))}
                </div>
              )}

              {section.kind === "form" && (
                <div className="space-y-2">
                  <div className="h-7 w-full rounded-lg bg-white/[0.04] border border-white/[0.08]" />
                  <div className="h-7 w-full rounded-lg bg-white/[0.04] border border-white/[0.08]" />
                  <div
                    className="h-7 w-28 rounded-full"
                    style={{ backgroundColor: `${primaryAccent}99` }}
                  />
                </div>
              )}

              {section.kind === "grid" && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-[10px] font-mono text-[#918FA1]">
                    <Layers className="w-3 h-3 text-[#C3C0FF]" />
                    <span>{section.previewText || "Components & Cards"}</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {Array.from({ length: section.count ?? 3 }).map((_, i) => (
                      <div
                        key={i}
                        className="rounded-lg bg-white/[0.03] border border-white/[0.06] p-2.5 space-y-2"
                      >
                        <div className="h-2.5 w-2/3 rounded-full bg-white/[0.12]" />
                        <div className="h-2 w-full rounded-full dp-stitch-shimmer" />
                        <div className="h-2 w-4/5 rounded-full bg-white/[0.06]" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {section.kind === "footer" && (
                <div className="flex items-center justify-between py-0.5">
                  <div className="h-2 w-20 rounded-full bg-white/[0.08]" />
                  <div className="flex gap-2">
                    <div className="h-2 w-8 rounded-full bg-white/[0.06]" />
                    <div className="h-2 w-8 rounded-full bg-white/[0.06]" />
                  </div>
                </div>
              )}
            </div>
          ))
        )}

        {/* Extracted live palette swatches */}
        {blueprint.accentColors.length > 0 && (
          <div className="dp-stitch-reveal flex items-center gap-1.5 pt-1">
            {blueprint.accentColors.map((hex) => (
              <span
                key={hex}
                className="w-3.5 h-3.5 rounded-full border border-white/20 shadow-sm"
                style={{ backgroundColor: hex }}
                title={hex}
              />
            ))}
            <span className="ml-1 text-[10px] font-mono text-[#918FA1]">
              {blueprint.lineCount} lines streamed
            </span>
          </div>
        )}
      </div>

      {/* Optional live code peek overlay */}
      {showCode && (
        <div
          className="absolute inset-x-3 bottom-13 top-12 z-20 rounded-[12px] bg-[#070811]/95 border border-white/[0.12] backdrop-blur-xl flex flex-col overflow-hidden shadow-2xl"
          style={{ pointerEvents: "auto" }}
        >
          <div className="flex items-center justify-between px-3 py-2 border-b border-white/[0.07] text-[10.5px] font-mono text-[#918FA1]">
            <span>{streamModel || "live-stream.tsx"}</span>
            <span>{blueprint.estimatedTokens.toLocaleString()} tok</span>
          </div>
          <pre
            ref={codeEndRef}
            className="flex-1 p-3 text-[10.5px] leading-[16px] font-mono text-[#C7C4D8] overflow-auto whitespace-pre-wrap break-words"
          >
            {codeTail}
            <span className="inline-block w-1.5 h-3.5 ml-0.5 align-middle bg-[#7BD0FF] animate-pulse" />
          </pre>
        </div>
      )}

      {/* Sleek floating bottom status bar */}
      <div
        className="absolute inset-x-3 bottom-3 z-30 h-9 px-3 rounded-full bg-[#11111C]/90 border border-white/[0.1] backdrop-blur-2xl shadow-[0_12px_32px_-8px_rgba(0,0,0,0.85)] flex items-center justify-between gap-2"
        style={{ pointerEvents: "auto" }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="relative flex h-2 w-2 shrink-0">
            <span
              className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
              style={{ backgroundColor: secondaryAccent }}
            />
            <span
              className="relative inline-flex rounded-full h-2 w-2"
              style={{ backgroundColor: "#C3C0FF" }}
            />
          </span>
          <span className="text-[11.5px] font-medium text-[#E4E1EE] truncate">
            {stageLabel}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {blueprint.estimatedTokens > 0 && (
            <span className="hidden sm:inline font-mono text-[10.5px] text-[#918FA1] tabular-nums">
              {blueprint.estimatedTokens.toLocaleString()} tok
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowCode((v) => !v)}
            className={`inline-flex items-center gap-1 h-6 px-2 rounded-full text-[10.5px] font-medium border transition-colors cursor-pointer ${
              showCode
                ? "bg-[#6366F1]/30 border-[#C3C0FF]/45 text-white"
                : "bg-white/[0.05] hover:bg-white/[0.1] border-white/[0.1] text-[#C7C4D8]"
            }`}
          >
            <Code2 className="w-3 h-3" />
            <span>{showCode ? "UI" : "Code"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
