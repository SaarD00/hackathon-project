import { applyColorOpacity } from "@/lib/color";
import { EllipseShape } from "@/redux/slice/shapes";

export const Elipse = ({ shape }: { shape: EllipseShape }) => (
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
      borderRadius: "50%",
      opacity: shape.opacity ?? 1,
    }}
  />
);
