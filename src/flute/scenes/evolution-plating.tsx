"use client";

import React, { useMemo } from "react";
import { Surface } from "@webprodigies/flute";
import ReduxProvider from "@/redux/provider";
import { useAppSelector } from "@/redux/store";
import ReactiveDotGrid from "@/components/canvas/reactive-dot-grid";
import ShapeRenderer from "@/components/canvas/shapes";
import ToolBarShapes from "@/components/canvas/toolbar/shapes";
import {
    ParticleGeneratedCard,
    PROJECT17_WIREFRAME_SHAPES,
} from "@/flute/components/project17-ui";

const STAGE_WIDTH = 1520;
const STAGE_HEIGHT = 980;

const STAGE_BACKDROP = (
    <div
        className="relative overflow-hidden bg-[#050509] rounded-[28px] border border-[#A5B4FC]/14 shadow-[0_40px_120px_-20px_rgba(0,0,0,0.95)]"
        style={{ width: STAGE_WIDTH, height: STAGE_HEIGHT }}
    >
        <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
                backgroundImage:
                    "radial-gradient(ellipse 56% 48% at 62% 48%, rgba(124, 58, 237, 0.16), rgba(79, 70, 229, 0.08) 44%, transparent 74%)",
            }}
        />
        <ReactiveDotGrid scale={1} translateX={0} translateY={0} />
    </div>
);

export default function EvolutionPlatingScene() {
    const outerProfile = useAppSelector((state) => state.profile);
    const preloadedState = useMemo(() => ({ profile: outerProfile }), [outerProfile]);

    const wireframeBoard = useMemo(
        () => (
            <div className="relative" style={{ width: 360, height: 344 }}>
                {PROJECT17_WIREFRAME_SHAPES.map((shape) => (
                    <ShapeRenderer key={shape.id} shape={shape} />
                ))}
            </div>
        ),
        []
    );

    return (
        <ReduxProvider preloadedState={preloadedState}>
            <Surface
                id="canvas-backdrop"
                transform={{ x: 0, y: 0, z: 0 }}
                style={{ position: "absolute", left: 0, top: 0, width: STAGE_WIDTH, height: STAGE_HEIGHT }}
            >
                {STAGE_BACKDROP}
            </Surface>

            <Surface
                id="rail-toolbar"
                transform={{ x: 22, y: 258, z: 100 }}
                style={{ position: "absolute", left: 0, top: 0, width: 58, height: 432 }}
            >
                <ToolBarShapes />
            </Surface>

            <Surface
                id="sketch-frame"
                transform={{ x: 70, y: 286, z: 38 }}
                style={{ position: "absolute", left: 0, top: 0, width: 360, height: 344 }}
            >
                {wireframeBoard}
            </Surface>

            <Surface
                id="gen-mono"
                transform={{ x: 456, y: 270, z: 72 }}
                style={{ position: "absolute", left: 0, top: 0, width: 320, height: 378 }}
            >
                <ParticleGeneratedCard theme="mono" sizeLabel="444 × 525" compact />
            </Surface>

            <Surface
                id="gen-full"
                transform={{ x: 798, y: 212, z: 116 }}
                style={{ position: "absolute", left: 0, top: 0, width: 320, height: 548 }}
            >
                <ParticleGeneratedCard theme="mono-full" sizeLabel="444 × 760" />
            </Surface>

            <Surface
                id="gen-violet"
                transform={{ x: 1138, y: 212, z: 170 }}
                style={{ position: "absolute", left: 0, top: 0, width: 320, height: 548 }}
            >
                <ParticleGeneratedCard theme="violet" sizeLabel="444 × 760" />
            </Surface>
        </ReduxProvider>
    );
}
