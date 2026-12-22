import { applyColorOpacity } from "@/lib/color";
import { RectShape } from "@/redux/slice/shapes";

export const Rectangle = ({ shape }: { shape: RectShape }) => (
  <div
    className="absolute pointer-events-none"
    style={{
      left: shape.x,
      top: shape.y,
      width: shape.w,
      height: shape.h,
      borderColor: shape.stroke,
      borderWidth: shape.strokeWidth,
      borderStyle: shape.strokeStyle ?? "solid",
      backgroundColor: applyColorOpacity(shape.fill, shape.fillOpacity ?? 1),
      borderRadius: `${shape.borderRadius ?? 8}px`,
      opacity: shape.opacity ?? 1,
    }}
  />
);
