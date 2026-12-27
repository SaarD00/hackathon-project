import { Button } from "@/components/ui/button";
import { buildStandaloneHtmlDoc } from "@/lib/export-html";
import { GeneratedUIShape, updateShape } from "@/redux/slice/shapes";
import { useAppDispatch } from "@/redux/store";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { LiveRenderStage } from "./live-render-stage";

type Props = {
    shape: GeneratedUIShape
    toggleChat?: (generatedUIId: string) => void
    generateWorkflow?: (generatedUIId: string) => void
    exportDesign?: (generatedUIId: string, htmlContent: string) => void
};

const DESIGN_WIDTH = 1280;

const buildPreviewDoc = (bodyHtml: string, shapeId: string): string => {
    return buildStandaloneHtmlDoc({
        title: "Generated UI Preview",
        content: bodyHtml,
        isPreview: true,
        shapeId,
        designWidth: DESIGN_WIDTH,
    });
};

const GeneratedUi = ({
    shape,
    exportDesign,
}: Props) => {
    const dispatch = useAppDispatch();
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [iframeHeight, setIframeHeight] = useState<number>(0);
    const [iframeReady, setIframeReady] = useState<boolean>(false);

    const scaleFactor = shape.w / DESIGN_WIDTH;

    // Build the srcdoc only when final HTML/TSX content lands
    const srcdoc = useMemo(() => {
        if (!shape.uiSpecData) return '';
        return buildPreviewDoc(shape.uiSpecData, shape.id);
    }, [shape.uiSpecData, shape.id]);

    // Reset ready state when a fresh generation starts
    useEffect(() => {
        if (!shape.uiSpecData || shape.isStreaming) {
            setIframeReady(false);
        }
    }, [shape.uiSpecData, shape.isStreaming]);

    // Listen for height reports from the iframe
    useEffect(() => {
        const handler = (e: MessageEvent) => {
            if (e.data?.type === 'iframe-height' && e.data.shapeId === shape.id) {
                const rawHeight = e.data.height as number;
                setIframeHeight(rawHeight);
                setIframeReady(true);

                // Update shape height in Redux for canvas hit-testing
                const scaledHeight = rawHeight * scaleFactor;
                const totalHeight = scaledHeight + 56; // header + padding
                if (Math.abs(totalHeight - shape.h) > 10) {
                    dispatch(
                        updateShape({
                            id: shape.id,
                            patch: { h: totalHeight },
                        })
                    );
                }
            }
        };
        window.addEventListener('message', handler);
        return () => window.removeEventListener('message', handler);
    }, [shape.id, shape.h, scaleFactor, dispatch]);

    const handlExportDesign = () => {
        if (!shape.uiSpecData) {
            console.warn("No UI Data to export")
            return
        }
        exportDesign?.(shape.id, shape.uiSpecData)
    }

    const scaledHeight = iframeHeight > 0 ? iframeHeight * scaleFactor : Math.max(420, shape.h);
    const showLiveStage = Boolean(shape.isStreaming) || !shape.uiSpecData || !iframeReady;

    return (
        <div
            ref={containerRef}
            className="absolute flex flex-col pointer-events-none"
            style={{
                left: shape.x,
                top: shape.y,
                width: shape.w,
                height: "auto",
            }}
        >
            {/* External label row above card matching canvas reference */}
            <div className="absolute -top-8 left-0 right-0 flex items-center justify-between gap-2 whitespace-nowrap">
                <div className="flex items-center gap-2">
                    <span className="font-mono text-[12px] font-medium text-[#C3C0FF]">
                        Generated UI
                    </span>
                    {shape.isStreaming && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#4F46E5]/20 border border-[#C3C0FF]/30 font-mono text-[10px] text-[#E0E7FF]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#7BD0FF] animate-pulse" />
                            Live
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-2.5">
                    <span className="font-mono text-[11px] text-[#7C7E8C] tabular-nums">
                        {Math.round(shape.w)} × {Math.round(shape.h)}
                    </span>
                    <Button
                        size="sm"
                        variant="outline"
                        onClick={handlExportDesign}
                        disabled={!shape.uiSpecData || Boolean(shape.isStreaming)}
                        className="h-6 px-2.5 rounded-full bg-[#181824]/95 hover:bg-[#222232] border border-white/[0.12] text-[#E4E1EE] text-[11px] font-medium"
                        style={{ pointerEvents: "auto" }}
                    >
                        Export
                    </Button>
                </div>
            </div>

            <div className="relative p-1.5 bg-[#0A0B14]/95 w-full rounded-[16px] border border-white/[0.14] shadow-[0_24px_64px_-16px_rgba(0,0,0,0.95),0_0_48px_-16px_rgba(79,70,229,0.28),inset_0_1px_0_rgba(195,192,255,0.14)] overflow-hidden transition-shadow duration-500">
                {/* Live interactive iframe mounts as soon as final code arrives, fading in smoothly once rendered */}
                {shape.uiSpecData && !shape.isStreaming && (
                    <div
                        className="overflow-hidden rounded-[12px] transition-[opacity,transform,filter] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                        style={{
                            height: `${scaledHeight}px`,
                            opacity: iframeReady ? 1 : 0,
                            transform: iframeReady ? "scale(1)" : "scale(0.992)",
                            filter: iframeReady ? "blur(0px)" : "blur(4px)",
                        }}
                    >
                        <iframe
                            srcDoc={srcdoc}
                            sandbox="allow-scripts"
                            style={{
                                width: `${DESIGN_WIDTH}px`,
                                height: iframeHeight > 0 ? `${iframeHeight}px` : '900px',
                                border: 'none',
                                transformOrigin: 'top left',
                                transform: `scale(${scaleFactor})`,
                                display: 'block',
                            }}
                            title="Generated UI Preview"
                        />
                    </div>
                )}

                {/* Stitch-style live materializing blueprint stays visible while streaming & cross-fades out smoothly */}
                {showLiveStage && (
                    <div
                        className={`${
                            shape.uiSpecData && !shape.isStreaming
                                ? "absolute inset-1.5 z-10 pointer-events-none"
                                : "relative"
                        } transition-opacity duration-300`}
                        style={{
                            opacity: shape.uiSpecData && !shape.isStreaming && iframeReady ? 0 : 1,
                        }}
                    >
                        <LiveRenderStage
                            streamCode={shape.streamCode}
                            streamStage={shape.streamStage}
                            streamModel={shape.streamModel}
                            streamThought={shape.streamThought}
                            height={Math.max(420, Math.min(620, shape.h))}
                        />
                    </div>
                )}
            </div>
        </div>
    );
};

export default GeneratedUi;
