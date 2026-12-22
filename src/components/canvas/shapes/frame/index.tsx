import { applyColorOpacity } from "@/lib/color";
import { FrameShape } from "@/redux/slice/shapes";

export const Frame = ({ shape }: { shape: FrameShape }) => {
  const hasCustomFill =
    Boolean(shape.fill) && shape.fill !== "rgba(255, 255, 255, 0.05)";
  const hasCustomStroke =
    Boolean(shape.stroke) &&
    shape.stroke !== "transparent" &&
    shape.strokeWidth > 0;
  const radius = shape.borderRadius ?? 14;

  return (
    <>
      <div
        className="absolute pointer-events-none backdrop-blur-xl shadow-[0_16px_44px_-18px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.06)]"
        style={{
          left: shape.x || 1,
          top: shape.y || 1,
          width: shape.w || 1,
          height: shape.h || 1,
          borderRadius: `${radius}px`,
          backgroundColor: hasCustomFill
            ? applyColorOpacity(shape.fill, shape.fillOpacity ?? 1)
            : applyColorOpacity("#0B0C14", shape.fillOpacity ?? 0.8),
          borderColor: hasCustomStroke ? shape.stroke : "rgba(255,255,255,0.11)",
          borderWidth: hasCustomStroke ? shape.strokeWidth : 1,
          borderStyle: shape.strokeStyle ?? "solid",
          opacity: shape.opacity ?? 1,
        }}
      >
        {/* Subtle inner dashed sketch frame matching reference */}
        <div
          className="absolute inset-3 border border-dashed border-white/[0.07]"
          style={{ borderRadius: `${Math.max(4, radius - 5)}px` }}
          aria-hidden="true"
        />
      </div>
      <div
        className="absolute pointer-events-none flex items-center justify-between whitespace-nowrap select-none"
        style={{
          left: shape.x,
          top: shape.y - 24,
          width: shape.w,
          fontSize: "11px",
          lineHeight: "1.2",
        }}
      >
        <span className="font-mono font-medium text-[#E4E1EE]/85">
          Frame {shape.frameNumber}
        </span>
        <span className="font-mono text-[#7C7E8C]">Sketch</span>
      </div>
    </>
  );
};
