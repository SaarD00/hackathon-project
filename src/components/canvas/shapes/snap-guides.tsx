import React from "react";
import type { SnapGuide } from "@/lib/canvas-snap";

interface SnapGuidesOverlayProps {
  guides: SnapGuide[];
  viewportScale: number;
}

export const SnapGuidesOverlay: React.FC<SnapGuidesOverlayProps> = ({
  guides,
  viewportScale,
}) => {
  if (guides.length === 0) return null;

  const invScale = 1 / Math.max(0.25, viewportScale || 1);
  const strokePx = Math.max(1, 1.25 * invScale);

  return (
    <div className="pointer-events-none absolute top-0 left-0 z-30">
      {guides.map((guide, idx) => {
        const color =
          guide.kind === "center"
            ? "#C3C0FF"
            : guide.kind === "boundary"
              ? "#7BD0FF"
              : "#818CF8";
        const glow =
          guide.kind === "boundary"
            ? `0 0 ${8 * invScale}px rgba(123, 208, 255, 0.7)`
            : `0 0 ${8 * invScale}px rgba(129, 140, 248, 0.65)`;

        if (guide.orientation === "vertical") {
          return (
            <div
              key={`v-${idx}-${guide.position}`}
              className="absolute"
              style={{
                left: guide.position - strokePx / 2,
                top: guide.start,
                width: `${strokePx}px`,
                height: Math.max(1, guide.end - guide.start),
                backgroundColor: color,
                boxShadow: glow,
              }}
            />
          );
        }

        return (
          <div
            key={`h-${idx}-${guide.position}`}
            className="absolute"
            style={{
              left: guide.start,
              top: guide.position - strokePx / 2,
              width: Math.max(1, guide.end - guide.start),
              height: `${strokePx}px`,
              backgroundColor: color,
              boxShadow: glow,
            }}
          />
        );
      })}
    </div>
  );
};
