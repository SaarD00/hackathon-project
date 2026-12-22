"use client";

import React from "react";
import {
    Activity,
    Disc3,
    Layers,
    Palette,
    Radar,
    Radio,
    ShieldCheck,
    Sliders,
    Sparkles,
    Star,
    Target,
    Zap,
} from "lucide-react";
import DrawplyLogo from "@/components/landing/DrawplyLogo";
import type { Shape } from "@/redux/slice/shapes";

/**
 * Shared local visual boards matching the user's real Project 17 Drawply canvas
 * (kept outside src/flute/scenes so Flute discovery only sees valid scene pairs).
 */

export const PROJECT17_WIREFRAME_SHAPES: Shape[] = [
    {
        id: "p17-frame-1",
        type: "frame",
        frameNumber: 1,
        x: 0,
        y: 26,
        w: 360,
        h: 310,
        stroke: "rgba(255,255,255,0.16)",
        strokeWidth: 1,
        borderRadius: 16,
        fill: "#090A12",
        fillOpacity: 0.9,
        opacity: 1,
    },
    {
        id: "p17-nav",
        type: "rect",
        x: 24,
        y: 52,
        w: 312,
        h: 28,
        stroke: "#D4D2E2",
        strokeWidth: 1.2,
        borderRadius: 10,
        fill: "#FFFFFF",
        fillOpacity: 0.02,
        opacity: 0.85,
    },
    {
        id: "p17-main-box",
        type: "rect",
        x: 204,
        y: 98,
        w: 132,
        h: 132,
        stroke: "#E4E1EE",
        strokeWidth: 1.4,
        borderRadius: 12,
        fill: "#4F46E5",
        fillOpacity: 0.05,
        opacity: 0.95,
    },
    {
        id: "p17-main-label",
        type: "text",
        x: 224,
        y: 152,
        text: "main product",
        fontSize: 13,
        fontFamily: "Inter, sans-serif",
        fontWeight: 500,
        fontStyle: "normal",
        textAlign: "left",
        textDecoration: "none",
        lineHeight: 1.2,
        letterSpacing: 0,
        textTransform: "none",
        fill: "#E4E1EE",
        stroke: "transparent",
        strokeWidth: 0,
        opacity: 0.92,
    },
    // Sketchy copy marks on the left
    {
        id: "p17-copy-1",
        type: "freedraw",
        stroke: "#E4E1EE",
        strokeWidth: 1.6,
        opacity: 0.85,
        points: [
            { x: 34, y: 112 }, { x: 46, y: 105 }, { x: 64, y: 110 }, { x: 80, y: 103 }, { x: 96, y: 108 },
        ],
    },
    {
        id: "p17-copy-2",
        type: "freedraw",
        stroke: "#C3C0FF",
        strokeWidth: 1.4,
        opacity: 0.78,
        points: [
            { x: 114, y: 112 }, { x: 128, y: 106 }, { x: 146, y: 111 }, { x: 162, y: 108 },
        ],
    },
    {
        id: "p17-copy-3",
        type: "freedraw",
        stroke: "#E4E1EE",
        strokeWidth: 1.5,
        opacity: 0.82,
        points: [
            { x: 36, y: 140 }, { x: 56, y: 134 }, { x: 76, y: 141 }, { x: 94, y: 135 },
        ],
    },
    {
        id: "p17-copy-4",
        type: "freedraw",
        stroke: "#9A96B5",
        strokeWidth: 1.4,
        opacity: 0.75,
        points: [
            { x: 48, y: 168 }, { x: 72, y: 163 }, { x: 96, y: 169 }, { x: 118, y: 162 },
        ],
    },
    {
        id: "p17-pill-cta",
        type: "rect",
        x: 34,
        y: 192,
        w: 88,
        h: 22,
        stroke: "#C3C0FF",
        strokeWidth: 1.2,
        borderRadius: 11,
        fill: "#4F46E5",
        fillOpacity: 0.22,
        opacity: 0.9,
    },
    // Sweeping hand-drawn wave lines at bottom of Frame 1
    {
        id: "p17-wave-1",
        type: "freedraw",
        stroke: "#E4E1EE",
        strokeWidth: 1.6,
        opacity: 0.88,
        points: [
            { x: 26, y: 274 }, { x: 58, y: 256 }, { x: 94, y: 280 }, { x: 132, y: 258 },
            { x: 170, y: 278 }, { x: 210, y: 254 }, { x: 252, y: 282 }, { x: 294, y: 260 },
            { x: 332, y: 276 },
        ],
    },
    {
        id: "p17-wave-2",
        type: "freedraw",
        stroke: "#C3C0FF",
        strokeWidth: 1.3,
        opacity: 0.55,
        points: [
            { x: 26, y: 292 }, { x: 64, y: 272 }, { x: 108, y: 296 }, { x: 150, y: 272 },
            { x: 192, y: 294 }, { x: 238, y: 270 }, { x: 282, y: 296 }, { x: 332, y: 278 },
        ],
    },
];

export type ParticleTheme = "mono" | "mono-full" | "violet";

export function ParticleGeneratedCard({
    theme,
    sizeLabel,
    compact = false,
}: {
    theme: ParticleTheme;
    sizeLabel: string;
    compact?: boolean;
}) {
    const isViolet = theme === "violet";
    const isFull = theme === "mono-full" || theme === "violet";

    return (
        <div
            className="relative flex flex-col select-none"
            style={{ width: 320, height: compact ? 378 : 548 }}
        >
            {/* External Generated UI caption */}
            <div className="mb-2 flex items-center justify-between px-0.5 font-mono text-[10px] tracking-[0.06em]">
                <span className={isViolet ? "text-[#C3C0FF]" : "text-[#9A96B5]"}>GENERATED UI</span>
                <span className="text-[#6F6D82] tabular-nums">{sizeLabel}</span>
            </div>

            {/* Real-styled dark obsidian generated UI viewport */}
            <div
                className={`relative flex-1 overflow-hidden rounded-[12px] border flex flex-col justify-between ${
                    isViolet
                        ? "bg-[#0C0918] border-[#8B5CF6]/42 shadow-[0_32px_80px_-16px_rgba(0,0,0,0.95),0_0_52px_-18px_rgba(124,58,237,0.48),inset_0_1px_0_rgba(255,255,255,0.16)]"
                        : "bg-[#09090D] border-white/[0.14] shadow-[0_26px_68px_-16px_rgba(0,0,0,0.92),inset_0_1px_0_rgba(255,255,255,0.08)]"
                }`}
            >
                {isViolet && (
                    <>
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -top-12 -left-10 w-56 h-44 rounded-full bg-[#6366F1]/28 blur-3xl"
                        />
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute top-16 -right-10 w-44 h-44 rounded-full bg-[#A855F7]/24 blur-3xl"
                        />
                    </>
                )}

                <div className="relative z-10 p-3.5 space-y-3">
                    {/* Top mini nav */}
                    <div className="flex items-center justify-between pb-2 border-b border-white/[0.07]">
                        <div className="flex items-center gap-1.5">
                            <span
                                className={`w-2 h-2 rounded-full ${
                                    isViolet ? "bg-[#A78BFA] shadow-[0_0_8px_#A78BFA]" : "bg-white/80"
                                }`}
                            />
                            <span className="text-[8.5px] font-semibold tracking-[0.14em] text-[#F2F1FA]">
                                AURA<span className={isViolet ? "text-[#C084FC]" : "text-white/50"}>.IO</span>
                            </span>
                        </div>
                        <div className="flex items-center gap-2 text-[7px] text-[#9A96B5]">
                            <span>System</span>
                            <span>Catalog</span>
                            <span
                                className={`px-1.5 py-0.5 rounded ${
                                    isViolet ? "bg-[#6366F1]/40 text-white" : "bg-white/10 text-white"
                                }`}
                            >
                                Buy
                            </span>
                        </div>
                    </div>

                    {/* Hero split */}
                    <div className="grid grid-cols-[1.15fr_1fr] gap-2.5 items-stretch">
                        <div className="flex flex-col justify-between gap-2.5 pr-1">
                            <div>
                                <div
                                    className={`text-[18px] leading-[1.06] font-bold tracking-[-0.03em] ${
                                        isViolet
                                            ? "text-transparent bg-clip-text bg-gradient-to-br from-white via-[#E0E7FF] to-[#C084FC]"
                                            : "text-white"
                                    }`}
                                >
                                    Pure form.
                                    <br />
                                    Dynamic
                                    <br />
                                    particles.
                                </div>
                                <p className="mt-1.5 text-[7.5px] leading-[1.45] text-[#9D99B8]">
                                    Acoustic hardware sculpted with zero resonance and tactile glass precision.
                                </p>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <span
                                    className={`px-2.5 py-1 rounded text-[7.5px] font-semibold ${
                                        isViolet
                                            ? "bg-gradient-to-r from-[#6366F1] to-[#9333EA] text-white shadow-[0_4px_14px_-2px_rgba(99,102,241,0.65)]"
                                            : "bg-white text-[#09090D]"
                                    }`}
                                >
                                    Explore
                                </span>
                                <span className="px-2 py-1 rounded border border-white/[0.12] text-[7.5px] text-[#C7C4D8]">
                                    Specs
                                </span>
                            </div>
                        </div>

                        {/* Main product disc card */}
                        <div
                            className={`rounded-[9px] border p-2.5 flex flex-col items-center justify-center gap-2 ${
                                isViolet
                                    ? "bg-gradient-to-b from-[#1A1438]/90 to-[#0E0B22]/90 border-[#A5B4FC]/28"
                                    : "bg-white/[0.03] border-white/[0.1]"
                            }`}
                        >
                            <div
                                className={`relative w-16 h-16 rounded-full flex items-center justify-center ${
                                    isViolet
                                        ? "bg-[#150E2A] ring-1 ring-[#C084FC]/45 shadow-[0_0_24px_-4px_rgba(236,72,153,0.5)]"
                                        : "bg-[#111116] ring-1 ring-white/20"
                                }`}
                            >
                                <div
                                    className={`w-10 h-10 rounded-full border border-dashed flex items-center justify-center ${
                                        isViolet ? "border-[#A5B4FC]/45" : "border-white/20"
                                    }`}
                                >
                                    <Disc3
                                        className={`w-5 h-5 ${
                                            isViolet ? "text-[#F472B6]" : "text-white/90"
                                        }`}
                                    />
                                </div>
                            </div>
                            <div className="text-center">
                                <div className="text-[7.5px] font-medium text-[#E4E1EE]">main product</div>
                                <div className="text-[6.5px] font-mono text-[#7E7B94]">Series 04 · Matte</div>
                            </div>
                        </div>
                    </div>

                    {/* Specs row */}
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/[0.07]">
                        {[
                            { t: "0.02% THD", s: "Harmonic floor" },
                            { t: "18Hz – 42kHz", s: "Linear curve" },
                            { t: "CNC Alloy", s: "Unibody shell" },
                        ].map((item) => (
                            <div key={item.t}>
                                <div className={`text-[7.5px] font-semibold ${isViolet ? "text-[#E0E7FF]" : "text-white"}`}>
                                    {item.t}
                                </div>
                                <div className="text-[6px] text-[#7E7B94]">{item.s}</div>
                            </div>
                        ))}
                    </div>

                    {/* Extended Product Catalogue + Testimonials */}
                    {isFull && (
                        <>
                            <div className="pt-2 space-y-2 border-t border-white/[0.07]">
                                <div className="flex items-center justify-between">
                                    <span className="text-[8.5px] font-semibold text-[#F2F1FA]">
                                        Product Catalogue
                                    </span>
                                    <span className={`text-[6.5px] font-mono ${isViolet ? "text-[#C084FC]" : "text-[#9A96B5]"}`}>
                                        03 UNITS
                                    </span>
                                </div>
                                <div className="grid grid-cols-3 gap-1.5">
                                    {[
                                        { n: "Core One", p: "$420" },
                                        { n: "Pulse Mini", p: "$280" },
                                        { n: "Studio Pro", p: "$690" },
                                    ].map((prod, idx) => (
                                        <div
                                            key={prod.n}
                                            className={`rounded-[7px] border p-2 ${
                                                isViolet
                                                    ? "bg-[#171230]/80 border-[#A5B4FC]/18"
                                                    : "bg-white/[0.025] border-white/[0.08]"
                                            }`}
                                        >
                                            <div
                                                className={`h-8 rounded mb-1.5 flex items-center justify-center ${
                                                    isViolet
                                                        ? idx === 1
                                                            ? "bg-gradient-to-br from-[#6366F1]/35 to-[#EC4899]/25"
                                                            : "bg-gradient-to-br from-[#4F46E5]/30 to-[#7C3AED]/20"
                                                        : "bg-white/[0.05]"
                                                }`}
                                            >
                                                <Sparkles className={`w-3 h-3 ${isViolet ? "text-[#C3C0FF]" : "text-white/60"}`} />
                                            </div>
                                            <div className="text-[7px] font-medium text-[#E4E1EE]">{prod.n}</div>
                                            <div className={`text-[6.5px] font-mono ${isViolet ? "text-[#7BD0FF]" : "text-[#9A96B5]"}`}>
                                                {prod.p}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="pt-2 space-y-2 border-t border-white/[0.07]">
                                <div className="flex items-center justify-between">
                                    <span className="text-[8.5px] font-semibold text-[#F2F1FA]">
                                        Testimonials
                                    </span>
                                    <div className="flex gap-0.5">
                                        {Array.from({ length: 5 }).map((_, i) => (
                                            <Star
                                                key={i}
                                                className={`w-2 h-2 fill-current ${
                                                    isViolet ? "text-[#C084FC]" : "text-white/75"
                                                }`}
                                            />
                                        ))}
                                    </div>
                                </div>
                                <div className="grid grid-cols-3 gap-1.5">
                                    {[
                                        "Zero fatigue over 8h sessions.",
                                        "Bass feels surgically sculpted.",
                                        "Design belongs on a gallery wall.",
                                    ].map((quote) => (
                                        <div
                                            key={quote}
                                            className={`rounded-[6px] border p-1.5 text-[6px] leading-[1.35] text-[#C7C4D8] ${
                                                isViolet
                                                    ? "bg-[#14102A]/75 border-[#A5B4FC]/14"
                                                    : "bg-white/[0.02] border-white/[0.07]"
                                            }`}
                                        >
                                            &ldquo;{quote}&rdquo;
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </>
                    )}
                </div>

                {/* Bottom wave + CTA strip matching Frame 1 squiggles! */}
                <div className="relative mt-auto px-3 pb-3 pt-1">
                    <svg viewBox="0 0 280 28" className="w-full h-6 overflow-visible" fill="none" aria-hidden="true">
                        <path
                            d="M0 16 C 35 2, 70 28, 105 14 C 140 0, 175 26, 210 12 C 245 -2, 265 20, 280 14"
                            stroke={isViolet ? "#C084FC" : "#E4E1EE"}
                            strokeOpacity={isViolet ? "0.7" : "0.45"}
                            strokeWidth="1.2"
                        />
                        <path
                            d="M0 22 C 40 8, 82 28, 126 16 C 170 4, 214 28, 280 12"
                            stroke={isViolet ? "#38BDF8" : "#9A96B5"}
                            strokeOpacity={isViolet ? "0.45" : "0.25"}
                            strokeWidth="0.9"
                        />
                    </svg>
                    <div className="mt-1 flex items-center justify-between gap-2 rounded-full border border-white/[0.09] bg-black/40 px-2.5 py-1">
                        <span className="text-[6.5px] font-mono text-[#7E7B94]">Reserve founding batch</span>
                        <span
                            className={`px-2 py-0.5 rounded-full text-[6.5px] font-semibold ${
                                isViolet ? "bg-[#6366F1] text-white" : "bg-white text-[#09090D]"
                            }`}
                        >
                            Join
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}

export function OrbitalRadarCard({ width = 560, height = 380 }: { width?: number; height?: number }) {
    return (
        <div className="relative flex flex-col select-none" style={{ width, height }}>
            {/* Top label */}
            <div className="mb-2 flex items-center justify-between font-mono text-[10.5px] tracking-[0.04em]">
                <span className="text-[#C3C0FF]">Generated UI</span>
                <div className="flex items-center gap-2 text-[#7E7B94] tabular-nums">
                    <span>{width} × {height}</span>
                    <span className="px-2 py-0.5 rounded-full border border-[#A5B4FC]/22 bg-[#161430]/70 text-[#E0E7FF]">
                        Export
                    </span>
                </div>
            </div>

            {/* AETHER-01 dark telemetry console */}
            <div className="relative flex-1 overflow-hidden rounded-[14px] border border-[#38BDF8]/25 bg-gradient-to-br from-[#07111C] via-[#070B16] to-[#0A0817] shadow-[0_32px_90px_-18px_rgba(0,0,0,0.95),0_0_54px_-22px_rgba(56,189,248,0.38),inset_0_1px_0_rgba(255,255,255,0.16)] flex flex-col">
                {/* Ambient radar cyan & violet glow */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-10 left-1/3 w-64 h-64 rounded-full bg-[#38BDF8]/[0.11] blur-3xl"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-10 right-6 w-56 h-44 rounded-full bg-[#6366F1]/[0.18] blur-3xl"
                />

                {/* Telemetry Top Bar */}
                <div className="relative z-10 h-9 px-3.5 border-b border-white/[0.08] flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Radar className="w-3.5 h-3.5 text-[#7BD0FF]" />
                        <span className="font-mono text-[10px] font-semibold tracking-[0.14em] text-[#E4F2FF]">
                            AETHER-01
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-[#10B981]/18 text-[#6EE7B7] font-mono text-[8px]">
                            LIVE
                        </span>
                    </div>
                    <div className="flex items-center gap-3 font-mono text-[8.5px] text-[#8E9EB5]">
                        <span className="text-[#7BD0FF]">Overview</span>
                        <span>Vectors</span>
                        <span>Nodes</span>
                        <span>Logs</span>
                    </div>
                </div>

                {/* Main 3-column telemetry body */}
                <div className="relative z-10 flex-1 grid grid-cols-[124px_1fr_144px] gap-2.5 p-3 min-h-0">
                    {/* Left fleet list */}
                    <div className="rounded-[10px] border border-white/[0.07] bg-white/[0.02] p-2 space-y-1.5 flex flex-col">
                        <span className="font-mono text-[7.5px] tracking-[0.12em] text-[#7BD0FF]/80">
                            ACTIVE FLEET
                        </span>
                        {[
                            { id: "Valkyrie-01", st: "LOCKED", c: "text-[#7BD0FF]" },
                            { id: "Atlas-04", st: "SYNC", c: "text-[#6EE7B7]" },
                            { id: "Kestrel-02", st: "DRIFT", c: "text-[#C084FC]" },
                            { id: "Orion-09", st: "IDLE", c: "text-[#9A96B5]" },
                        ].map((unit, i) => (
                            <div
                                key={unit.id}
                                className={`rounded-[7px] px-2 py-1.5 border ${
                                    i === 0
                                        ? "bg-[#38BDF8]/12 border-[#38BDF8]/32"
                                        : "bg-white/[0.02] border-white/[0.05]"
                                }`}
                            >
                                <div className="text-[8.5px] font-medium text-[#E4E1EE]">{unit.id}</div>
                                <div className={`font-mono text-[6.5px] ${unit.c}`}>{unit.st}</div>
                            </div>
                        ))}
                    </div>

                    {/* Center orbital radar */}
                    <div className="relative rounded-[10px] border border-[#38BDF8]/18 bg-[#050A14]/70 p-2.5 flex flex-col items-center justify-center overflow-hidden">
                        <div className="w-full flex items-center justify-between mb-1">
                            <span className="font-mono text-[7.5px] tracking-[0.1em] text-[#C7D2FE]">
                                Orbital Vector Tracker
                            </span>
                            <Radio className="w-3 h-3 text-[#7BD0FF]" />
                        </div>

                        <svg viewBox="0 0 200 180" className="w-full max-w-[205px] h-auto" aria-hidden="true">
                            {/* Concentric radar rings */}
                            <circle cx="100" cy="90" r="76" fill="none" stroke="#38BDF8" strokeOpacity="0.14" strokeWidth="1" />
                            <circle cx="100" cy="90" r="54" fill="none" stroke="#38BDF8" strokeOpacity="0.2" strokeWidth="1" strokeDasharray="3 4" />
                            <circle cx="100" cy="90" r="32" fill="none" stroke="#818CF8" strokeOpacity="0.28" strokeWidth="1" />
                            {/* Crosshairs */}
                            <line x1="20" y1="90" x2="180" y2="90" stroke="#38BDF8" strokeOpacity="0.12" strokeWidth="0.8" />
                            <line x1="100" y1="12" x2="100" y2="168" stroke="#38BDF8" strokeOpacity="0.12" strokeWidth="0.8" />
                            {/* Sweep wedge */}
                            <path
                                d="M100 90 L100 14 A76 76 0 0 1 168 58 Z"
                                fill="#38BDF8"
                                fillOpacity="0.13"
                            />
                            {/* Orbit path */}
                            <ellipse
                                cx="100"
                                cy="90"
                                rx="68"
                                ry="30"
                                transform="rotate(-24 100 90)"
                                fill="none"
                                stroke="#A5B4FC"
                                strokeOpacity="0.48"
                                strokeWidth="1.2"
                            />
                            {/* Target nodes */}
                            <circle cx="144" cy="56" r="4" fill="#7BD0FF" />
                            <circle cx="144" cy="56" r="9" fill="none" stroke="#7BD0FF" strokeOpacity="0.4" />
                            <circle cx="66" cy="116" r="3.2" fill="#C084FC" />
                            <circle cx="100" cy="90" r="3.5" fill="#F2F1FA" />
                        </svg>

                        <div className="w-full flex items-center justify-between font-mono text-[7px] text-[#7E8FA8] mt-1">
                            <span>AZ 142.8°</span>
                            <span>EL +38.4°</span>
                            <span>412 km</span>
                        </div>
                    </div>

                    {/* Right unit telemetry inspector */}
                    <div className="rounded-[10px] border border-white/[0.08] bg-white/[0.025] p-2.5 flex flex-col justify-between gap-2">
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <span className="text-[9px] font-semibold text-[#F2F1FA]">Valkyrie-01</span>
                                <ShieldCheck className="w-3 h-3 text-[#6EE7B7]" />
                            </div>

                            <div className="grid grid-cols-2 gap-1.5">
                                <div className="rounded-[7px] bg-[#0B1222] border border-[#38BDF8]/20 p-1.5 text-center">
                                    <div className="font-mono text-[13px] font-bold text-[#7BD0FF]">78%</div>
                                    <div className="text-[6px] text-[#8E9EB5]">SIGNAL</div>
                                </div>
                                <div className="rounded-[7px] bg-[#140E28] border border-[#A5B4FC]/20 p-1.5 text-center">
                                    <div className="font-mono text-[13px] font-bold text-[#C3C0FF]">9.4</div>
                                    <div className="text-[6px] text-[#8E9EB5]">GAIN</div>
                                </div>
                            </div>

                            {/* Mini sliders */}
                            <div className="space-y-1.5 pt-1">
                                <div className="flex items-center justify-between text-[7px] text-[#9A96B5]">
                                    <span className="inline-flex items-center gap-1"><Sliders className="w-2.5 h-2.5" />Gain</span>
                                    <span className="font-mono text-[#E4E1EE]">72%</span>
                                </div>
                                <div className="h-1 rounded-full bg-white/[0.1] overflow-hidden">
                                    <div className="w-[72%] h-full rounded-full bg-gradient-to-r from-[#38BDF8] to-[#818CF8]" />
                                </div>
                                <div className="flex items-center justify-between text-[7px] text-[#9A96B5]">
                                    <span className="inline-flex items-center gap-1"><Zap className="w-2.5 h-2.5" />Thrust</span>
                                    <span className="font-mono text-[#E4E1EE]">48%</span>
                                </div>
                                <div className="h-1 rounded-full bg-white/[0.1] overflow-hidden">
                                    <div className="w-[48%] h-full rounded-full bg-gradient-to-r from-[#6366F1] to-[#C084FC]" />
                                </div>
                            </div>
                        </div>

                        {/* Mini waveform */}
                        <div className="rounded-[7px] border border-white/[0.06] bg-black/35 p-1.5">
                            <div className="flex items-center justify-between text-[6.5px] font-mono text-[#7E8FA8] mb-1">
                                <span className="inline-flex items-center gap-1"><Activity className="w-2.5 h-2.5 text-[#7BD0FF]" />Telemetry</span>
                                <Target className="w-2.5 h-2.5 text-[#C084FC]" />
                            </div>
                            <svg viewBox="0 0 120 22" className="w-full h-5" fill="none" aria-hidden="true">
                                <path
                                    d="M0 15 L14 14 L24 6 L34 18 L46 11 L58 13 L70 4 L82 15 L96 10 L108 12 L120 7"
                                    stroke="#7BD0FF"
                                    strokeWidth="1.4"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />
                            </svg>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export function Project17TopBar() {
    return (
        <div className="w-[1360px] flex items-center justify-between px-1 select-none">
            <div className="inline-flex items-center gap-2.5 h-9 pl-2 pr-3.5 rounded-full bg-[#11111A]/90 border border-white/[0.1] backdrop-blur-xl shadow-[0_12px_32px_-12px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.08)]">
                <DrawplyLogo className="w-5 h-5" />
                <span className="text-[13px] font-medium tracking-[-0.01em] text-[#E4E1EE]">
                    Project 17
                </span>
                <span className="w-2 h-2 rounded-full bg-[#7BD0FF] shadow-[0_0_8px_rgba(123,208,255,0.85)]" />
            </div>

            <div className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-b from-[#17152E]/70 via-[#0F0E1D]/76 to-[#090813]/84 border border-[#A5B4FC]/24 shadow-[0_12px_32px_-10px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.22)]">
                <Palette className="w-4 h-4 text-[#C3C0FF]" />
            </div>

            <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-gradient-to-r from-[#6366F1] to-[#7C3AED] text-[13px] font-medium text-white shadow-[0_8px_24px_-8px_rgba(99,102,241,0.75),inset_0_1px_0_rgba(255,255,255,0.25)]">
                    <Layers className="w-3.5 h-3.5" />
                    Export
                </span>
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#181824] border border-[#A5B4FC]/22 font-mono text-[11px] font-medium text-[#E4E1EE]">
                    SD
                </span>
            </div>
        </div>
    );
}
