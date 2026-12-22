import { strokeDashArrayFor } from "@/lib/color";
import { LineShape } from "@/redux/slice/shapes";

export const Line = ({ shape }: { shape: LineShape }) => {
  const { startX, startY, endX, endY } = shape;
  const pad = Math.max(5, shape.strokeWidth + 3);

  const minX = Math.min(startX, endX) - pad;
  const minY = Math.min(startY, endY) - pad;
  const maxX = Math.max(startX, endX) + pad;
  const maxY = Math.max(startY, endY) + pad;
  const width = maxX - minX;
  const height = maxY - minY;
  const dash = strokeDashArrayFor(shape.strokeStyle, shape.strokeWidth);

  return (
    <svg
      className="absolute pointer-events-none z-10"
      style={{
        left: minX,
        top: minY,
        width,
        height,
        opacity: shape.opacity ?? 1,
      }}
      aria-hidden
    >
      <line
        x1={startX - minX}
        y1={startY - minY}
        x2={endX - minX}
        y2={endY - minY}
        stroke={shape.stroke}
        strokeWidth={shape.strokeWidth}
        strokeDasharray={dash}
        strokeLinecap="round"
      />
    </svg>
  );
};
