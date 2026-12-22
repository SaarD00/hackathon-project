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
import ToolBarShapes from "@/components/canvas/toolbar/shapes";
import History from "@/components/canvas/toolbar/history";
import Zoom from "@/components/canvas/toolbar/zoom";
import StyleGuideMenu from "@/components/canvas/toolbar/style-guide-menu";
import PromptWindow from "@/components/canvas/prompt-window";
import ChatHistory from "@/components/canvas/chat-history";
import { Button } from "@/components/ui/button";
import {
    OrbitalRadarCard,
    ParticleGeneratedCard,
    Project17TopBar,
    PROJECT17_WIREFRAME_SHAPES,
} from "@/flute/components/project17-ui";

const STAGE_WIDTH = 1400;
const STAGE_HEIGHT = 980;

const SIG_SHAPES: Shape[] = [
    {
        id: "fly-f5",
        type: "frame",
        frameNumber: 5,
        x: 0,
        y: 24,
        w: 238,
        h: 274,
        stroke: "rgba(255,255,255,0.14)",
        strokeWidth: 1,
        borderRadius: 14,
        fill: "#090A12",
        fillOpacity: 0.85,
        opacity: 1,
    },
    {
        id: "fly-f5-rect",
        type: "rect",
        x: 34,
        y: 54,
        w: 76,
        h: 76,
        stroke: "#E4E1EE",
        strokeWidth: 1.2,
        borderRadius: 8,
        fill: "#6366F1",
        fillOpacity: 0.08,
        opacity: 0.9,
    },
    {
        id: "fly-f5-sig",
        type: "freedraw",
        stroke: "#F2F1FA",
        strokeWidth: 2,
        opacity: 0.95,
        points: [
            { x: 18, y: 244 }, { x: 56, y: 212 }, { x: 98, y: 158 },
            { x: 122, y: 146 }, { x: 96, y: 206 }, { x: 54, y: 266 },
            { x: 112, y: 242 }, { x: 176, y: 220 }, { x: 220, y: 218 },
        ],
    },
];

const F4_SHAPES: Shape[] = [
    {
        id: "fly-f4",
        type: "frame",
        frameNumber: 4,
        x: 0,
        y: 24,
        w: 356,
        h: 274,
        stroke: "rgba(255,255,255,0.14)",
        strokeWidth: 1,
        borderRadius: 14,
        fill: "#090A12",
        fillOpacity: 0.82,
        opacity: 0.92,
    },
    {
        id: "fly-f4-h",
        type: "rect",
        x: 18,
        y: 44,
        w: 320,
        h: 56,
        stroke: "#D4D2E2",
        strokeWidth: 1.1,
        borderRadius: 8,
        fill: "#FFFFFF",
        fillOpacity: 0.02,
        opacity: 0.78,
    },
    {
        id: "fly-f4-c1",
        type: "rect",
        x: 18,
        y: 116,
        w: 96,
        h: 162,
        stroke: "#9A96B5",
        strokeWidth: 1.1,
        borderRadius: 8,
        fill: "#FFFFFF",
        fillOpacity: 0.02,
        opacity: 0.74,
    },
    {
        id: "fly-f4-c2",
        type: "ellipse",
        x: 132,
        y: 158,
        w: 88,
        h: 88,
        stroke: "#E4E1EE",
        strokeWidth: 1.2,
        fill: "#38BDF8",
        fillOpacity: 0.06,
        opacity: 0.82,
    },
    {
        id: "fly-f4-c3",
        type: "rect",
        x: 238,
        y: 116,
        w: 100,
        h: 162,
        stroke: "#9A96B5",
        strokeWidth: 1.1,
        borderRadius: 8,
        fill: "#FFFFFF",
        fillOpacity: 0.02,
        opacity: 0.74,
    },
];

const INITIAL_CHAT: ChatMessage[] = [
    {
        id: "fly-m1",
        role: "user",
        content: "Restyle Pure form with Drawply violet theme",
        timestamp: Date.now() - 90_000,
        model: "3.1 Pro",
        shapeLabel: "Generated UI",
    },
];

const DEMO_COLOR_GUIDE = [
    {
        title: "Project 17",
        swatches: [
            { name: "Electric Indigo", hexColor: "#6366F1" },
            { name: "Violet Beam", hexColor: "#A855F7" },
            { name: "Neon Cyan", hexColor: "#7BD0FF" },
        ],
    },
];

export default function FullCanvasFlyoverScene() {
    const outerProfile = useAppSelector((state) => state.profile);
    const preloadedState = useMemo(
        () => ({
            profile: outerProfile,
            chat: { messages: INITIAL_CHAT },
        }),
        [outerProfile]
    );

    const backdrop = useMemo(
        () => (
            <div
                className="relative overflow-hidden bg-[#050509] rounded-[28px] border border-[#A5B4FC]/14 shadow-[0_40px_120px_-20px_rgba(0,0,0,0.95)]"
                style={{ width: STAGE_WIDTH, height: STAGE_HEIGHT }}
            >
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                        backgroundImage:
                            "radial-gradient(ellipse 52% 42% at 50% 34%, rgba(124, 58, 237, 0.14), transparent 68%), radial-gradient(ellipse 46% 36% at 50% 78%, rgba(56, 189, 248, 0.11), transparent 70%)",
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
                id="p17-stage"
                transform={{ x: 0, y: 0, z: 0 }}
                style={{ position: "absolute", left: 0, top: 0, width: STAGE_WIDTH, height: STAGE_HEIGHT }}
            >
                {backdrop}
            </Surface>

            {/* Real top row scaled harmoniously for the monumental board */}
            <Surface
                id="p17-row-top"
                transform={{ x: 104, y: 98, z: 42 }}
                style={{ position: "absolute", left: 0, top: 0, width: 1210, height: 470 }}
            >
                <div className="flex items-start gap-5 origin-top-left" style={{ transform: "scale(0.84)" }}>
                    <div className="relative shrink-0 mt-10" style={{ width: 360, height: 344 }}>
                        {PROJECT17_WIREFRAME_SHAPES.map((shape) => (
                            <ShapeRenderer key={shape.id} shape={shape} />
                        ))}
                    </div>
                    <ParticleGeneratedCard theme="mono" sizeLabel="444 × 525" compact />
                    <ParticleGeneratedCard theme="mono-full" sizeLabel="444 × 760" />
                    <ParticleGeneratedCard theme="violet" sizeLabel="444 × 760" />
                </div>
            </Surface>

            {/* Real bottom row: Frame 4 -> AETHER-01 Orbital Radar -> Frame 5 Signature */}
            <Surface
                id="p17-row-bottom"
                transform={{ x: 108, y: 604, z: 86 }}
                style={{ position: "absolute", left: 0, top: 0, width: 1190, height: 318 }}
            >
                <div className="flex items-end gap-6">
                    <div className="relative shrink-0" style={{ width: 356, height: 300 }}>
                        {F4_SHAPES.map((shape) => (
                            <ShapeRenderer key={shape.id} shape={shape} />
                        ))}
                    </div>
                    <OrbitalRadarCard width={530} height={318} />
                    <div className="relative shrink-0" style={{ width: 238, height: 300 }}>
                        {SIG_SHAPES.map((shape) => (
                            <ShapeRenderer key={shape.id} shape={shape} />
                        ))}
                    </div>
                </div>
            </Surface>

            <Surface
                id="p17-topbar"
                transform={{ x: 20, y: 20, z: 96 }}
                style={{ position: "absolute", left: 0, top: 0, width: 1360, height: 40 }}
            >
                <Project17TopBar />
            </Surface>

            <Surface
                id="p17-toolbar"
                transform={{ x: 24, y: 240, z: 92 }}
                style={{ position: "absolute", left: 0, top: 0, width: 58, height: 432 }}
            >
                <ToolBarShapes />
            </Surface>

            <Surface
                id="p17-chat"
                transform={{ x: 1316, y: 78, z: 106 }}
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

            <Surface
                id="p17-style"
                transform={{ x: 24, y: 906, z: 84 }}
                style={{ position: "absolute", left: 0, top: 0, width: 176, height: 44 }}
            >
                <StyleGuideMenu colorGuide={DEMO_COLOR_GUIDE} typoGraphyGuide={[]} guideImages={[]} />
            </Surface>

            <Surface
                id="p17-controls"
                transform={{ x: 1062, y: 904, z: 94 }}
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

            <Surface
                id="p17-orb"
                transform={{ x: 644, y: 838, z: 152 }}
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
