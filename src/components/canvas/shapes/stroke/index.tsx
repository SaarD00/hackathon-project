import { applyColorOpacity, strokeDashArrayFor } from "@/lib/color";
import { polylineBox } from "@/lib/utils";
import { FreeDrawShape } from "@/redux/slice/shapes";

export const Stroke = ({ shape }: { shape: FreeDrawShape }) => {
  const { points, strokeWidth, stroke, fill } = shape;
  if (points.length < 2) return null;

  const { minX, minY, width, height } = polylineBox(points);
  const pad = Math.max(4, strokeWidth);
  const dash = strokeDashArrayFor(shape.strokeStyle, strokeWidth);

  const dPts = points
    .map((p) => `${p.x - minX + pad},${p.y - minY + pad}`)
    .join(" ");

  return (
    <svg
      className="absolute pointer-events-none"
      style={{
        left: minX - pad,
        top: minY - pad,
        width: width + pad * 2,
        height: height + pad * 2,
        opacity: shape.opacity ?? 1,
      }}
      aria-hidden
    >
      <polyline
        points={dPts}
        fill={fill ? applyColorOpacity(fill, shape.fillOpacity ?? 1) : "none"}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeDasharray={dash}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
