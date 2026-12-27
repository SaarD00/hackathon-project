"use client";
import { useCanvas, ExportDesign } from "@/hooks/use-canvas";
import React from "react";
import TextSideBar from "./text-bar";
import { cn } from "@/lib/utils";
import ShapeRenderer from "./shapes";
import { RectanglePreview } from "./shapes/rectangle/preview";
import { ArrowPreview } from "./shapes/arrow/preview";
import { ElipsePreview } from "./shapes/elipse/preview";
import { LinePreview } from "./shapes/line/preview";
import { FramePreview } from "./shapes/frame/preview";
import { FreeDrawStrokePreview } from "./shapes/stroke/preview";
import { SelectionOverlay } from "./shapes/selection";
import { SnapGuidesOverlay } from "./shapes/snap-guides";
import ReactiveDotGrid from "./reactive-dot-grid";

const InfiniteCanvas = () => {
    const {
        viewport,
        shapes,
        currentTool,
        selectedShapes,
        onPointerDown,
        onPointerMove,
        onPointerUp,
        onPointerCancel,
        onPointerLeave,
        hoveredShapeId,
        snapGuides,
        attachCanvasRef,
        getDraftShape,
        getFreeDrawPoints,
        isSidebarOpen,
    } = useCanvas();

    const draftShape = getDraftShape()
    const freeDrawPoints = getFreeDrawPoints()
    return (
        <div className="relative bg-[#050509] w-screen h-screen overflow-hidden">
            {/* Soft atmospheric radial indigo-violet center glow */}
            <div
                className="pointer-events-none fixed inset-0 z-0"
                style={{
                    backgroundImage:
                        "radial-gradient(ellipse 52% 44% at 52% 48%, rgba(79, 70, 229, 0.14), rgba(113, 42, 226, 0.06) 46%, transparent 75%)",
                }}
                aria-hidden="true"
            />
            <TextSideBar isOpen={isSidebarOpen} />

            <div
                ref={attachCanvasRef}
                role="application"
                aria-label="drawing canvas"
                className={cn(
                    "relative w-screen h-screen overflow-hidden select-none z-0",
                    {
                        "cursor-grabbing": viewport.mode === "panning",
                        "cursor-grab": viewport.mode === "shiftPanning",
                        "cursor-crosshair": currentTool !== "select" && viewport.mode === "idle",
                        "cursor-default": currentTool === "select" && viewport.mode === "idle",
                    }
                )}
                style={{
                    touchAction: "none",
                }}
                onPointerDown={onPointerDown}
                onPointerCancel={onPointerCancel}
                onPointerLeave={onPointerLeave}
                onContextMenu={(e) => e.preventDefault()}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                draggable={false}
            >
                {/* Interactive Stitch-style proximity & trail white dot grid */}
                <ReactiveDotGrid
                    scale={viewport.scale}
                    translateX={viewport.translate.x}
                    translateY={viewport.translate.y}
                />
                <div
                    className="absolute origin-top-left pointer-events-none z-10"
                    style={{
                        transform: `translate3d(${viewport.translate.x}px, ${viewport.translate.y}px, 0) scale(${viewport.scale})`,
                        transformOrigin: '0 0',
                        willChange: 'transform',
                    }}
                >
                    {shapes.map((shape) => (
                        <div
                            key={shape.id}
                            data-shape-id={shape.id}
                            className="absolute top-0 left-0 pointer-events-none"
                        >
                            <ShapeRenderer
                                shape={shape}
                                exportDesign={ExportDesign}
                            />
                        </div>
                    ))}

                    {shapes.map((shape) => (
                        <div
                            key={`selection-${shape.id}`}
                            data-overlay-id={shape.id}
                            className="absolute top-0 left-0 pointer-events-none"
                        >
                            <SelectionOverlay
                                shape={shape}
                                isSelected={!!selectedShapes[shape.id]}
                                isHovered={hoveredShapeId === shape.id}
                                isEraser={currentTool === "eraser"}
                                viewportScale={viewport.scale}
                            />
                        </div>
                    ))}

                    <SnapGuidesOverlay
                        guides={snapGuides}
                        viewportScale={viewport.scale}
                    />

                    {draftShape && draftShape.type === "rect" && (
                        <RectanglePreview startWorld={draftShape.startWorld} currentWorld={draftShape.currentWorld} />
                    )}
                    {draftShape && draftShape.type === "arrow" && (
                        <ArrowPreview currentWorld={draftShape.currentWorld} startWorld={draftShape.startWorld} />
                    )}
                    {draftShape && draftShape.type === "ellipse" && (
                        <ElipsePreview currentWorld={draftShape.currentWorld} startWorld={draftShape.startWorld} />
                    )}
                    {draftShape && draftShape.type === "line" && (
                        <LinePreview currentWorld={draftShape.currentWorld} startWorld={draftShape.startWorld} />
                    )}
                    {draftShape && draftShape.type === "frame" && (
                        <FramePreview currentWorld={draftShape.currentWorld} startWorld={draftShape.startWorld} />
                    )}
                    {currentTool === 'freedraw' && (freeDrawPoints?.length ?? 0) > 1 && (
                        <FreeDrawStrokePreview points={freeDrawPoints ?? []} />
                    )}
                </div>
            </div>
        </div>
    );
};

export default InfiniteCanvas;
