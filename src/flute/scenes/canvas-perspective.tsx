"use client";

import React, { useMemo } from "react";
import { Surface } from "@webprodigies/flute";
import { CircleHelp } from "lucide-react";
import ReduxProvider from "@/redux/provider";
import { useAppSelector } from "@/redux/store";
import type { Shape } from "@/redux/slice/shapes";
import type { ChatMessage } from "@/redux/slice/chat";
import ReactiveDotGrid from "@/components/canvas/reactive-dot-grid";
import ShapeRenderer from "@/components/canvas/shapes";
import { SelectionOverlay } from "@/components/canvas/shapes/selection";
import ToolBarShapes from "@/components/canvas/toolbar/shapes";
import History from "@/components/canvas/toolbar/history";
import Zoom from "@/components/canvas/toolbar/zoom";
import StyleGuideMenu from "@/components/canvas/toolbar/style-guide-menu";
import TextSideBar from "@/components/canvas/text-bar";
import PromptWindow from "@/components/canvas/prompt-window";
import ChatHistory from "@/components/canvas/chat-history";
import DrawplyLogo from "@/components/landing/DrawplyLogo";
import { Button } from "@/components/ui/button";

const STAGE_WIDTH = 1400;
const STAGE_HEIGHT = 980;

const SCENE_SHAPES: Shape[] = [
    // Left wireframe container (real Frame component)
    {
        id: "frame-1",
        type: "frame",
        frameNumber: 1,
        x: 158,
        y: 298,
        w: 368,
        h: 320,
        stroke: "rgba(255,255,255,0.13)",
        strokeWidth: 1,
        borderRadius: 16,
        fill: "#0B0C14",
        fillOpacity: 0.82,
        opacity: 1,
    },
    // Wireframe inside Frame 1
    {
        id: "wf-avatar",
        type: "ellipse",
        x: 192,
        y: 336,
        w: 34,
        h: 34,
        stroke: "#C3C0FF",
        strokeWidth: 1.5,
        fill: "#4F46E5",
        fillOpacity: 0.24,
        opacity: 0.95,
    },
    {
        id: "wf-title-bar",
        type: "rect",
        x: 242,
        y: 340,
        w: 168,
        h: 12,
        stroke: "#E4E1EE",
        strokeWidth: 1.2,
        borderRadius: 6,
        fill: "#E4E1EE",
        fillOpacity: 0.14,
        opacity: 0.9,
    },
    {
        id: "wf-sub-bar",
        type: "rect",
        x: 242,
        y: 360,
        w: 112,
        h: 8,
        stroke: "#9A96B5",
        strokeWidth: 1,
        borderRadius: 4,
        fill: "#A5B4FC",
        fillOpacity: 0.1,
        opacity: 0.75,
    },
    {
        id: "wf-divider",
        type: "line",
        startX: 192,
        startY: 398,
        endX: 492,
        endY: 398,
        stroke: "#A5B4FC",
        strokeWidth: 1,
        strokeStyle: "dashed",
        opacity: 0.35,
    },
    {
        id: "wf-card-1",
        type: "rect",
        x: 192,
        y: 422,
        w: 140,
        h: 86,
        stroke: "#A5B4FC",
        strokeWidth: 1.2,
        borderRadius: 12,
        fill: "#161430",
        fillOpacity: 0.62,
        opacity: 0.92,
    },
    {
        id: "wf-card-2",
        type: "rect",
        x: 348,
        y: 422,
        w: 144,
        h: 86,
        stroke: "#7BD0FF",
        strokeWidth: 1.2,
        borderRadius: 12,
        fill: "#161430",
        fillOpacity: 0.48,
        opacity: 0.88,
    },
    {
        id: "wf-cta",
        type: "rect",
        x: 192,
        y: 534,
        w: 300,
        h: 48,
        stroke: "#818CF8",
        strokeWidth: 1.4,
        borderRadius: 24,
        fill: "#4F46E5",
        fillOpacity: 0.34,
        opacity: 0.98,
    },
    {
        id: "wf-cta-label",
        type: "text",
        x: 294,
        y: 547,
        text: "Generate UI",
        fontSize: 14,
        fontFamily: "Inter, sans-serif",
        fontWeight: 600,
        fontStyle: "normal",
        textAlign: "left",
        textDecoration: "none",
        lineHeight: 1.2,
        letterSpacing: 0,
        textTransform: "none",
        fill: "#F2F1FA",
        stroke: "transparent",
        strokeWidth: 0,
        opacity: 0.95,
    },
    // Connector arrow from Frame 1 to the selected hero card
    {
        id: "flow-arrow",
        type: "arrow",
        startX: 542,
        startY: 458,
        endX: 642,
        endY: 458,
        stroke: "#A5B4FC",
        strokeWidth: 2,
        strokeStyle: "solid",
        opacity: 0.88,
    },
    {
        id: "flow-tag",
        type: "text",
        x: 560,
        y: 428,
        text: "3.1 Pro",
        fontSize: 12,
        fontFamily: "JetBrains Mono, monospace",
        fontWeight: 500,
        fontStyle: "normal",
        textAlign: "center",
        textDecoration: "none",
        lineHeight: 1.2,
        letterSpacing: 0.4,
        textTransform: "none",
        fill: "#C3C0FF",
        background: "#17152E",
        backgroundOpacity: 0.85,
        borderRadius: 12,
        stroke: "#A5B4FC",
        strokeWidth: 1,
        opacity: 1,
    },
    // Selected hero Rectangle card — drives live values in the real TextSideBar!
    {
        id: "hero-card",
        type: "rect",
        x: 658,
        y: 306,
        w: 368,
        h: 304,
        stroke: "#C3C0FF",
        strokeWidth: 2,
        strokeStyle: "solid",
        borderRadius: 24,
        fill: "#4F46E5",
        fillOpacity: 0.22,
        opacity: 1,
    },
    {
        id: "hero-title",
        type: "text",
        x: 694,
        y: 344,
        text: "Pro Workspace",
        fontSize: 22,
        fontFamily: "Plus Jakarta Sans, sans-serif",
        fontWeight: 700,
        fontStyle: "normal",
        textAlign: "left",
        textDecoration: "none",
        lineHeight: 1.2,
        letterSpacing: -0.4,
        textTransform: "none",
        fill: "#F4F3FF",
        stroke: "transparent",
        strokeWidth: 0,
        opacity: 1,
    },
    {
        id: "hero-price",
        type: "text",
        x: 918,
        y: 346,
        text: "$29/mo",
        fontSize: 13,
        fontFamily: "JetBrains Mono, monospace",
        fontWeight: 500,
        fontStyle: "normal",
        textAlign: "center",
        textDecoration: "none",
        lineHeight: 1.2,
        letterSpacing: 0.2,
        textTransform: "none",
        fill: "#E0E7FF",
        background: "#6366F1",
        backgroundOpacity: 0.42,
        borderRadius: 14,
        stroke: "#A5B4FC",
        strokeWidth: 1,
        opacity: 1,
    },
    {
        id: "hero-desc",
        type: "text",
        x: 694,
        y: 386,
        text: "Unlimited canvases & React export",
        fontSize: 13.5,
        fontFamily: "Inter, sans-serif",
        fontWeight: 400,
        fontStyle: "normal",
        textAlign: "left",
        textDecoration: "none",
        lineHeight: 1.4,
        letterSpacing: 0,
        textTransform: "none",
        fill: "#C7C4D8",
        stroke: "transparent",
        strokeWidth: 0,
        opacity: 0.9,
    },
    {
        id: "hero-line",
        type: "line",
        startX: 694,
        startY: 428,
        endX: 988,
        endY: 428,
        stroke: "#A5B4FC",
        strokeWidth: 1,
        strokeStyle: "solid",
        opacity: 0.22,
    },
    {
        id: "hero-check-1",
        type: "ellipse",
        x: 694,
        y: 454,
        w: 14,
        h: 14,
        stroke: "#7BD0FF",
        strokeWidth: 1.5,
        fill: "#7BD0FF",
        fillOpacity: 0.25,
        opacity: 1,
    },
    {
        id: "hero-item-1",
        type: "text",
        x: 720,
        y: 449,
        text: "Real-time Tailwind & TSX sync",
        fontSize: 13,
        fontFamily: "Inter, sans-serif",
        fontWeight: 400,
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
    {
        id: "hero-check-2",
        type: "ellipse",
        x: 694,
        y: 486,
        w: 14,
        h: 14,
        stroke: "#C3C0FF",
        strokeWidth: 1.5,
        fill: "#C3C0FF",
        fillOpacity: 0.25,
        opacity: 1,
    },
    {
        id: "hero-item-2",
        type: "text",
        x: 720,
        y: 481,
        text: "Custom liquid-glass design tokens",
        fontSize: 13,
        fontFamily: "Inter, sans-serif",
        fontWeight: 400,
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
    {
        id: "hero-btn",
        type: "rect",
        x: 694,
        y: 526,
        w: 294,
        h: 46,
        stroke: "#C3C0FF",
        strokeWidth: 1.2,
        borderRadius: 23,
        fill: "#6366F1",
        fillOpacity: 0.88,
        opacity: 1,
    },
    {
        id: "hero-btn-label",
        type: "text",
        x: 792,
        y: 538,
        text: "Upgrade Plan",
        fontSize: 14,
        fontFamily: "Inter, sans-serif",
        fontWeight: 600,
        fontStyle: "normal",
        textAlign: "center",
        textDecoration: "none",
        lineHeight: 1.2,
        letterSpacing: 0,
        textTransform: "none",
        fill: "#FFFFFF",
        stroke: "transparent",
        strokeWidth: 0,
        opacity: 1,
    },
    // Subtle external card header metadata
    {
        id: "hero-caption",
        type: "text",
        x: 654,
        y: 274,
        text: "SubscriptionCard",
        fontSize: 12,
        fontFamily: "JetBrains Mono, monospace",
        fontWeight: 500,
        fontStyle: "normal",
        textAlign: "left",
        textDecoration: "none",
        lineHeight: 1.2,
        letterSpacing: 0,
        textTransform: "none",
        fill: "#C3C0FF",
        stroke: "transparent",
        strokeWidth: 0,
        opacity: 0.95,
    },
    {
        id: "hero-size",
        type: "text",
        x: 944,
        y: 275,
        text: "368 × 304",
        fontSize: 11,
        fontFamily: "JetBrains Mono, monospace",
        fontWeight: 400,
        fontStyle: "normal",
        textAlign: "right",
        textDecoration: "none",
        lineHeight: 1.2,
        letterSpacing: 0,
        textTransform: "none",
        fill: "#7C7E8C",
        stroke: "transparent",
        strokeWidth: 0,
        opacity: 0.9,
    },
];

const INITIAL_CHAT: ChatMessage[] = [
    {
        id: "msg-1",
        role: "user",
        content: "Turn Frame 1 into a liquid-glass pricing card",
        timestamp: Date.now() - 120_000,
        model: "3.1 Pro",
        shapeId: "frame-1",
        shapeLabel: "Frame 1",
    },
    {
        id: "msg-2",
        role: "assistant",
        content: "Created UI variation from Frame 1.",
        timestamp: Date.now() - 102_000,
        model: "3.1 Pro",
        shapeId: "hero-card",
        shapeLabel: "SubscriptionCard",
        status: "done",
    },
];

const DEMO_ENTITIES = SCENE_SHAPES.reduce<Record<string, Shape>>((acc, shape) => {
    acc[shape.id] = shape;
    return acc;
}, {});

const DEMO_IDS = SCENE_SHAPES.map((s) => s.id);

const DEMO_COLOR_GUIDE = [
    {
        title: "Drawply Core",
        swatches: [
            { name: "Electric Indigo", hexColor: "#6366F1" },
            { name: "Soft Lavender", hexColor: "#C3C0FF" },
            { name: "Neon Cyan", hexColor: "#7BD0FF" },
        ],
    },
];

const CanvasStageContent = React.memo(function CanvasStageContent() {
    const selectedMap = useAppSelector((state) => state.shapes.selected);

    return (
        <div
            className="relative overflow-hidden bg-[#050509] select-none rounded-[28px] border border-[#A5B4FC]/14 shadow-[0_40px_120px_-20px_rgba(0,0,0,0.95)]"
            style={{ width: STAGE_WIDTH, height: STAGE_HEIGHT }}
        >
            {/* Drawply radial indigo-violet ambient glow */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                    backgroundImage:
                        "radial-gradient(ellipse 52% 44% at 52% 48%, rgba(79, 70, 229, 0.16), rgba(113, 42, 226, 0.08) 46%, transparent 75%)",
                }}
            />
            {/* Real interactive Stitch-style dot grid */}
            <ReactiveDotGrid scale={1} translateX={0} translateY={0} />

            {/* Subtle card ambient bloom behind the selected hero card */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute rounded-[32px] bg-[#6366F1]/[0.16] blur-3xl"
                style={{ left: 640, top: 296, width: 404, height: 324 }}
            />

            {/* Real Drawply ShapeRenderer instances */}
            <div className="absolute inset-0 z-10 pointer-events-none">
                {SCENE_SHAPES.map((shape) => (
                    <ShapeRenderer key={shape.id} shape={shape} />
                ))}
                {SCENE_SHAPES.map((shape) => (
                    <SelectionOverlay
                        key={`sel-${shape.id}`}
                        shape={shape}
                        isSelected={Boolean(selectedMap[shape.id])}
                    />
                ))}
            </div>
        </div>
    );
});

export default function CanvasPerspectiveScene() {
    const outerProfile = useAppSelector((state) => state.profile);

    const preloadedState = useMemo(
        () => ({
            profile: outerProfile,
            shapes: {
                tool: "select" as const,
                shapes: {
                    ids: DEMO_IDS,
                    entities: DEMO_ENTITIES,
                },
                selected: { "hero-card": true as const },
                frameCounter: 1,
                past: [
                    {
                        shapes: { ids: DEMO_IDS.slice(0, 4), entities: DEMO_ENTITIES },
                        selected: {},
                        frameCounter: 1,
                    },
                ],
                future: [],
                lastSavedShapes: null,
            },
            chat: {
                messages: INITIAL_CHAT,
            },
        }),
        [outerProfile]
    );

    const stage = useMemo(() => <CanvasStageContent />, []);

    const brandPill = useMemo(
        () => (
            <div className="inline-flex items-center gap-2.5 h-9 pl-2 pr-3.5 rounded-full bg-[#11111A]/90 border border-white/[0.1] backdrop-blur-xl shadow-[0_12px_32px_-12px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.08)]">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full">
                    <DrawplyLogo className="w-5 h-5" />
                </span>
                <span className="text-[13px] font-medium tracking-[-0.01em] text-[#E4E1EE] whitespace-nowrap">
                    Drawply Studio
                </span>
                <span className="w-2 h-2 rounded-full bg-[#7BD0FF] shadow-[0_0_8px_rgba(123,208,255,0.8)]" />
            </div>
        ),
        []
    );

    return (
        <ReduxProvider preloadedState={preloadedState}>
            {/* Primary canvas plane (z: 0) */}
            <Surface
                id="canvas-stage"
                transform={{ x: 0, y: 0, z: 0 }}
                style={{ position: "absolute", left: 0, top: 0, width: STAGE_WIDTH, height: STAGE_HEIGHT }}
            >
                {stage}
            </Surface>

            {/* Brand / project status pill (top left) */}
            <Surface
                id="floating-brand"
                transform={{ x: 28, y: 24, z: 52 }}
                style={{ position: "absolute", left: 0, top: 0, width: 176, height: 36 }}
            >
                {brandPill}
            </Surface>

            {/* Real vertical liquid-glass toolbar (left rail) */}
            <Surface
                id="floating-toolbar"
                transform={{ x: 26, y: 240, z: 68 }}
                style={{ position: "absolute", left: 0, top: 0, width: 58, height: 432 }}
            >
                <ToolBarShapes />
            </Surface>

            {/* Real Style Guide menu trigger (bottom left) */}
            <Surface
                id="floating-style"
                transform={{ x: 28, y: 908, z: 62 }}
                style={{ position: "absolute", left: 0, top: 0, width: 176, height: 44 }}
            >
                <StyleGuideMenu colorGuide={DEMO_COLOR_GUIDE} typoGraphyGuide={[]} guideImages={[]} />
            </Surface>

            {/* Real Undo/Redo + Zoom + Help pills (bottom right) */}
            <Surface
                id="floating-controls"
                transform={{ x: 1068, y: 906, z: 74 }}
                style={{ position: "absolute", left: 0, top: 0, width: 312, height: 44 }}
            >
                <div className="flex items-center gap-2.5">
                    <History />
                    <Zoom />
                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Help"
                        title="Help"
                        className="relative overflow-hidden w-11 h-11 rounded-full backdrop-blur-2xl backdrop-saturate-[180%] bg-gradient-to-b from-[#17152E]/58 via-[#0F0E1D]/64 to-[#090813]/74 border border-[#A5B4FC]/22 shadow-[0_20px_52px_-16px_rgba(0,0,0,0.85),0_0_34px_-14px_rgba(124,58,237,0.32),inset_0_1px_0_rgba(255,255,255,0.22),inset_0_-1px_0_rgba(139,92,246,0.14),inset_0_0_24px_-14px_rgba(139,92,246,0.32)] text-[#C7C4D8]/85"
                    >
                        <CircleHelp className="relative z-10 w-[18px] h-[18px]" />
                    </Button>
                </div>
            </Surface>

            {/* Real compact Chat History pill (top right, re-anchored inside its tight Surface box) */}
            <Surface
                id="floating-chat"
                transform={{ x: 1304, y: 88, z: 96 }}
                style={{ position: "absolute", left: 0, top: 0, width: 64, height: 38 }}
            >
                <div
                    className="relative"
                    style={{
                        width: 64,
                        height: 38,
                        transform: "translate(20px, -92px)",
                    }}
                >
                    <ChatHistory />
                </div>
            </Surface>

            {/* Real liquid-glass Rectangle Properties Inspector (hero foreground right) */}
            <Surface
                id="floating-inspector"
                transform={{ x: 1094, y: 152, z: 120 }}
                style={{ position: "absolute", left: 0, top: 0, width: 276, height: 740 }}
            >
                <div
                    className="relative"
                    style={{
                        width: 276,
                        height: 740,
                        transform: "translate(20px, -148px)",
                    }}
                >
                    <TextSideBar isOpen />
                </div>
            </Surface>

            {/* Real Drawply AI Companion Orb with kawaii doodle arc eyes (foreground bottom center) */}
            <Surface
                id="floating-prompt"
                transform={{ x: 644, y: 848, z: 112 }}
                style={{ position: "absolute", left: 0, top: 0, width: 112, height: 112 }}
            >
                <div
                    className="relative"
                    style={{
                        width: 112,
                        height: 112,
                        transform: "translate(0px, 6px)",
                    }}
                >
                    <PromptWindow />
                </div>
            </Surface>
        </ReduxProvider>
    );
}
