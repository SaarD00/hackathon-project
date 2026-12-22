"use client";

import React, { useMemo } from "react";
import { Surface } from "@webprodigies/flute";
import { CircleHelp } from "lucide-react";
import ReduxProvider from "@/redux/provider";
import { useAppSelector } from "@/redux/store";
import type { Shape } from "@/redux/slice/shapes";
import ReactiveDotGrid from "@/components/canvas/reactive-dot-grid";
import ShapeRenderer from "@/components/canvas/shapes";
import History from "@/components/canvas/toolbar/history";
import Zoom from "@/components/canvas/toolbar/zoom";
import StyleGuideMenu from "@/components/canvas/toolbar/style-guide-menu";
import PromptWindow from "@/components/canvas/prompt-window";
import { Button } from "@/components/ui/button";
import { OrbitalRadarCard } from "@/flute/components/project17-ui";

const STAGE_WIDTH = 1400;
const STAGE_HEIGHT = 980;

const LEFT_FRAME_SHAPES: Shape[] = [
    {
        id: "km-f4",
        type: "frame",
        frameNumber: 4,
        x: 0,
        y: 26,
        w: 310,
        h: 356,
        stroke: "rgba(255,255,255,0.14)",
        strokeWidth: 1,
        borderRadius: 16,
        fill: "#090A12",
        fillOpacity: 0.78,
        opacity: 0.85,
    },
    {
        id: "km-f4-top",
        type: "rect",
        x: 20,
        y: 50,
        w: 270,
        h: 64,
        stroke: "#D4D2E2",
        strokeWidth: 1.1,
        borderRadius: 8,
        fill: "#FFFFFF",
        fillOpacity: 0.02,
        opacity: 0.72,
    },
    {
        id: "km-f4-l",
        type: "rect",
        x: 20,
        y: 132,
        w: 78,
        h: 222,
        stroke: "#9A96B5",
        strokeWidth: 1.1,
        borderRadius: 8,
        fill: "#FFFFFF",
        fillOpacity: 0.02,
        opacity: 0.68,
    },
    {
        id: "km-f4-m",
        type: "ellipse",
        x: 112,
        y: 196,
        w: 94,
        h: 94,
        stroke: "#7BD0FF",
        strokeWidth: 1.2,
        fill: "#38BDF8",
        fillOpacity: 0.06,
        opacity: 0.78,
    },
    {
        id: "km-f4-r",
        type: "rect",
        x: 218,
        y: 132,
        w: 72,
        h: 222,
        stroke: "#9A96B5",
        strokeWidth: 1.1,
        borderRadius: 8,
        fill: "#FFFFFF",
        fillOpacity: 0.02,
        opacity: 0.68,
    },
];

const RIGHT_SKETCH_SHAPES: Shape[] = [
    {
        id: "km-f5",
        type: "frame",
        frameNumber: 5,
        x: 0,
        y: 26,
        w: 296,
        h: 356,
        stroke: "rgba(255,255,255,0.14)",
        strokeWidth: 1,
        borderRadius: 16,
        fill: "#090A12",
        fillOpacity: 0.78,
        opacity: 0.88,
    },
    {
        id: "km-f5-box",
        type: "rect",
        x: 56,
        y: 66,
        w: 96,
        h: 96,
        stroke: "#E4E1EE",
        strokeWidth: 1.3,
        borderRadius: 10,
        fill: "#6366F1",
        fillOpacity: 0.08,
        opacity: 0.85,
    },
    {
        id: "km-f5-sig",
        type: "freedraw",
        stroke: "#F2F1FA",
        strokeWidth: 2.2,
        opacity: 0.9,
        points: [
            { x: 24, y: 312 }, { x: 64, y: 274 }, { x: 112, y: 212 },
            { x: 146, y: 196 }, { x: 120, y: 262 }, { x: 74, y: 332 },
            { x: 132, y: 302 }, { x: 206, y: 278 }, { x: 268, y: 274 },
        ],
    },
];

const DEMO_COLOR_GUIDE = [
    {
        title: "Drawply Telemetry",
        swatches: [
            { name: "Neon Cyan", hexColor: "#7BD0FF" },
            { name: "Electric Indigo", hexColor: "#6366F1" },
            { name: "Soft Lavender", hexColor: "#C3C0FF" },
        ],
    },
];

export default function KawaiiMicrozoomScene() {
    const outerProfile = useAppSelector((state) => state.profile);
    const preloadedState = useMemo(() => ({ profile: outerProfile }), [outerProfile]);

    const backdrop = useMemo(
        () => (
            <div
                className="relative overflow-hidden bg-[#050509] rounded-[28px] border border-[#38BDF8]/12 shadow-[0_40px_120px_-20px_rgba(0,0,0,0.95)]"
                style={{ width: STAGE_WIDTH, height: STAGE_HEIGHT }}
            >
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                        backgroundImage:
                            "radial-gradient(ellipse 48% 42% at 50% 48%, rgba(56, 189, 248, 0.14), rgba(99, 102, 241, 0.1) 44%, transparent 74%)",
                    }}
                />
                <ReactiveDotGrid scale={1} translateX={0} translateY={0} />
            </div>
        ),
        []
    );

    return (
        <ReduxProvider preloadedState={preloadedState}>
            <Surface
                id="radar-backdrop"
                transform={{ x: 0, y: 0, z: 0 }}
                style={{ position: "absolute", left: 0, top: 0, width: STAGE_WIDTH, height: STAGE_HEIGHT }}
            >
                {backdrop}
            </Surface>

            <Surface
                id="left-frame-ghost"
                transform={{ x: 36, y: 292, z: 18 }}
                style={{ position: "absolute", left: 0, top: 0, width: 310, height: 392 }}
            >
                <div className="relative" style={{ width: 310, height: 392 }}>
                    {LEFT_FRAME_SHAPES.map((shape) => (
                        <ShapeRenderer key={shape.id} shape={shape} />
                    ))}
                </div>
            </Surface>

            <Surface
                id="right-sketch"
                transform={{ x: 1054, y: 286, z: 22 }}
                style={{ position: "absolute", left: 0, top: 0, width: 296, height: 392 }}
            >
                <div className="relative" style={{ width: 296, height: 392 }}>
                    {RIGHT_SKETCH_SHAPES.map((shape) => (
                        <ShapeRenderer key={shape.id} shape={shape} />
                    ))}
                </div>
            </Surface>

            <Surface
                id="radar-ui"
                transform={{ x: 380, y: 236, z: 48 }}
                style={{ position: "absolute", left: 0, top: 0, width: 640, height: 432 }}
            >
                <OrbitalRadarCard width={640} height={432} />
            </Surface>

            <Surface
                id="radar-style"
                transform={{ x: 42, y: 846, z: 64 }}
                style={{ position: "absolute", left: 0, top: 0, width: 176, height: 44 }}
            >
                <StyleGuideMenu colorGuide={DEMO_COLOR_GUIDE} typoGraphyGuide={[]} guideImages={[]} />
            </Surface>

            <Surface
                id="radar-controls"
                transform={{ x: 1044, y: 844, z: 72 }}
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
                        className="relative overflow-hidden w-11 h-11 rounded-full backdrop-blur-2xl backdrop-saturate-[180%] bg-gradient-to-b from-[#17152E]/58 via-[#0F0E1D]/64 to-[#090813]/74 border border-[#A5B4FC]/22 text-[#C7C4D8]/85"
                    >
                        <CircleHelp className="relative z-10 w-[18px] h-[18px]" />
                    </Button>
                </div>
            </Surface>

            {/* Hero Kawaii Orb floating closest to the camera */}
            <Surface
                id="kawaii-orb"
                transform={{ x: 644, y: 604, z: 212, scale: 1.45 }}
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
