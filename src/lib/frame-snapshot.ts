import { applyColorOpacity } from "@/lib/color";
import { FrameShape, Shape } from "@/redux/slice/shapes";

export const isShapeInsideFrame = (shape: Shape, frame: FrameShape): boolean => {
  const frameLeft = frame.x;
  const frameRight = frame.x + frame.w;
  const frameTop = frame.y;
  const frameBottom = frame.y + frame.h;

  switch (shape.type) {
    case "rect":
    case "ellipse":
    case "frame": {
      const centerX = shape.x + shape.w / 2;
      const centerY = shape.y + shape.h / 2;
      return (
        centerX >= frameLeft &&
        centerX <= frameRight &&
        centerY >= frameTop &&
        centerY <= frameBottom
      );
    }
    case "text":
      return (
        shape.x >= frameLeft &&
        shape.x <= frameRight &&
        shape.y >= frameTop &&
        shape.y <= frameBottom
      );
    case "freedraw":
      return (
        Array.isArray(shape.points) &&
        shape.points.some(
          (point) =>
            point.x >= frameLeft &&
            point.x <= frameRight &&
            point.y >= frameTop &&
            point.y <= frameBottom
        )
      );
    case "arrow":
    case "line": {
      const startInside =
        shape.startX >= frameLeft &&
        shape.startX <= frameRight &&
        shape.startY >= frameTop &&
        shape.startY <= frameBottom;
      const endInside =
        shape.endX >= frameLeft &&
        shape.endX <= frameRight &&
        shape.endY >= frameTop &&
        shape.endY <= frameBottom;
      return startInside || endInside;
    }
    default:
      return false;
  }
};

export const getShapesInsideFrame = (
  shapes: Shape[],
  frame: FrameShape
): Shape[] => {
  // Defensive guard against runtime anomalies
  if (!Array.isArray(shapes)) {
    console.error("getShapesInsideFrame received an invalid shapes array:", shapes);
    return [];
  }

  const shapesInFrame = shapes.filter(
    (shape) => shape && shape.id !== frame.id && isShapeInsideFrame(shape, frame)
  );

  console.log(`Frame ${frame.frameNumber} capture:`, {
    totalShapes: shapes.length,
    captured: shapesInFrame.length,
    capturedTypes: shapesInFrame.map((s) => s.type),
  });

  return shapesInFrame;
};

const renderShapeOnCanvas = (
  ctx: CanvasRenderingContext2D,
  shape: Shape,
  offsetX: number,
  offsetY: number
) => {
  ctx.save();
  
  // Set consistent default stroke and fallback styling configurations
  ctx.globalAlpha = Math.max(0, Math.min(1, shape.opacity ?? 1));
  ctx.strokeStyle = shape.stroke && shape.stroke !== "transparent" ? shape.stroke : "#000000";
  ctx.lineWidth = shape.strokeWidth || 2;
  if (shape.strokeStyle === "dashed") {
    ctx.setLineDash([Math.max(4, ctx.lineWidth * 3.5), Math.max(3, ctx.lineWidth * 2.2)]);
  } else if (shape.strokeStyle === "dotted") {
    ctx.setLineDash([Math.max(1, ctx.lineWidth * 0.5), Math.max(3, ctx.lineWidth * 2.4)]);
  } else {
    ctx.setLineDash([]);
  }

  switch (shape.type) {
    case "frame":
    case "rect":
    case "ellipse": {
      const relativeX = shape.x - offsetX;
      const relativeY = shape.y - offsetY;

      if (shape.type === "rect" || shape.type === "frame") {
        const borderRadius = shape.borderRadius ?? (shape.type === "frame" ? 14 : 8);
        ctx.beginPath();
        ctx.roundRect(relativeX, relativeY, shape.w, shape.h, Math.min(borderRadius, shape.w / 2, shape.h / 2));
        if (shape.fill && shape.fill !== "transparent") {
          ctx.fillStyle = applyColorOpacity(shape.fill, shape.fillOpacity ?? 1);
          ctx.fill();
        }
        if (shape.strokeWidth > 0 && shape.stroke !== "transparent") {
          ctx.stroke();
        }
      } else if (shape.type === "ellipse") {
        ctx.beginPath();
        ctx.ellipse(
          relativeX + shape.w / 2,
          relativeY + shape.h / 2,
          shape.w / 2,
          shape.h / 2,
          0,
          0,
          2 * Math.PI
        );
        if (shape.fill && shape.fill !== "transparent") {
          ctx.fillStyle = applyColorOpacity(shape.fill, shape.fillOpacity ?? 1);
          ctx.fill();
        }
        if (shape.strokeWidth > 0 && shape.stroke !== "transparent") {
          ctx.stroke();
        }
      }
      break;
    }

    case "text": {
      ctx.fillStyle = shape.stroke && shape.stroke !== "transparent" ? shape.stroke : "#000000";
      ctx.font = `${shape.fontSize || 16}px ${shape.fontFamily || "Inter, sans-serif"}`;
      ctx.textBaseline = "top";
      const textX = shape.x - offsetX;
      const textY = shape.y - offsetY;
      const padding = 4;
      ctx.fillText(shape.text, textX + padding, textY + padding);
      break;
    }

    case "freedraw":
      if (Array.isArray(shape.points) && shape.points.length > 1) {
        ctx.beginPath();
        ctx.moveTo(shape.points[0].x - offsetX, shape.points[0].y - offsetY);
        for (let i = 1; i < shape.points.length; i++) {
          ctx.lineTo(shape.points[i].x - offsetX, shape.points[i].y - offsetY);
        }
        ctx.stroke();
      }
      break;

    case "arrow": {
      const headLength = 10;
      const angle = Math.atan2(shape.endY - shape.startY, shape.endX - shape.startX);
      ctx.beginPath();
      ctx.moveTo(shape.startX - offsetX, shape.startY - offsetY);
      ctx.lineTo(shape.endX - offsetX, shape.endY - offsetY);
      ctx.stroke();
      
      // Use stroke color to fill the arrowhead completely
      ctx.fillStyle = shape.stroke && shape.stroke !== "transparent" ? shape.stroke : "#000000";
      ctx.beginPath();
      ctx.moveTo(shape.endX - offsetX, shape.endY - offsetY);
      ctx.lineTo(
        shape.endX - offsetX - headLength * Math.cos(angle - Math.PI / 6),
        shape.endY - offsetY - headLength * Math.sin(angle - Math.PI / 6)
      );
      ctx.lineTo(
        shape.endX - offsetX - headLength * Math.cos(angle + Math.PI / 6),
        shape.endY - offsetY - headLength * Math.sin(angle + Math.PI / 6)
      );
      ctx.closePath();
      ctx.fill();
      break;
    }

    case "line":
      ctx.beginPath();
      ctx.moveTo(shape.startX - offsetX, shape.startY - offsetY);
      ctx.lineTo(shape.endX - offsetX, shape.endY - offsetY);
      ctx.stroke();
      break;
  }

  ctx.restore();
};

export const generateFrameSnapshot = async (
  shape: FrameShape,
  allShapes: Shape[]
): Promise<Blob> => {
  // FIX: Swapped arguments here to correctly match (shapes, frame) signature
  const shapesIn = getShapesInsideFrame(allShapes, shape);

  const canvas = document.createElement("canvas");
  canvas.width = shape.w;
  canvas.height = shape.h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not create canvas context");

  // Optional styling choice: set background bounds
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, shape.w, shape.h);
  ctx.clip();

  shapesIn.forEach((s) => {
    renderShapeOnCanvas(ctx, s, shape.x, shape.y);
  });

  ctx.restore();
  console.log("All inside frame elements rendered onto snapshot instance.");

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error("Failed to generate frame snapshot file output"));
        }
      },
      "image/png",
      1.0
    );
  });
};

export const downloadBlob = (blob: Blob, filename: string): void => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

interface BoundsRect {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

const ANNOTATION_TYPES = new Set([
  "rect",
  "ellipse",
  "freedraw",
  "arrow",
  "line",
  "text",
]);

function getShapeBBox(shape: Shape): { minX: number; minY: number; maxX: number; maxY: number } | null {
  switch (shape.type) {
    case "rect":
    case "ellipse":
    case "frame":
    case "generatedui":
      return {
        minX: shape.x,
        minY: shape.y,
        maxX: shape.x + shape.w,
        maxY: shape.y + shape.h,
      };
    case "text": {
      const approxW = Math.max(40, (shape.text?.length || 1) * ((shape.fontSize || 16) * 0.55));
      const approxH = Math.max(20, (shape.fontSize || 16) * 1.4);
      return {
        minX: shape.x,
        minY: shape.y,
        maxX: shape.x + approxW,
        maxY: shape.y + approxH,
      };
    }
    case "freedraw": {
      if (!Array.isArray(shape.points) || shape.points.length === 0) return null;
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const p of shape.points) {
        if (p.x < minX) minX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
      }
      return { minX, minY, maxX, maxY };
    }
    case "arrow":
    case "line":
      return {
        minX: Math.min(shape.startX, shape.endX),
        minY: Math.min(shape.startY, shape.endY),
        maxX: Math.max(shape.startX, shape.endX),
        maxY: Math.max(shape.startY, shape.endY),
      };
    default:
      return null;
  }
}

function describeRegion(normX: number, normY: number): string {
  const row = normY < 0.33 ? "Top" : normY > 0.66 ? "Bottom" : "Middle";
  const col = normX < 0.33 ? "Left" : normX > 0.66 ? "Right" : "Center";
  if (row === "Middle" && col === "Center") return "Center";
  return `${row}-${col}`;
}

function isDarkColor(color?: string): boolean {
  if (!color || color === "transparent") return true;
  const clean = color.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean.split("").map((c) => c + c).join("")
      : clean;
  if (!/^[0-9a-f]{6}$/i.test(full)) return false;
  const r = Number.parseInt(full.slice(0, 2), 16);
  const g = Number.parseInt(full.slice(2, 4), 16);
  const b = Number.parseInt(full.slice(4, 6), 16);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 60;
}

/**
 * Returns drawing/annotation shapes that overlap a target bounds rect
 * (used for detecting circles, arrows, boxes, and text notes drawn over a Generated UI card).
 */
export const getAnnotationsOverBounds = (
  shapes: Shape[],
  target: BoundsRect
): Shape[] => {
  if (!Array.isArray(shapes)) return [];
  const tRight = target.x + target.w;
  const tBottom = target.y + target.h;

  return shapes.filter((shape) => {
    if (!shape || shape.id === target.id || !ANNOTATION_TYPES.has(shape.type)) {
      return false;
    }
    const bbox = getShapeBBox(shape);
    if (!bbox) return false;
    return (
      bbox.maxX >= target.x &&
      bbox.minX <= tRight &&
      bbox.maxY >= target.y &&
      bbox.minY <= tBottom
    );
  });
};

export interface AnnotationSnapshotResult {
  blob: Blob;
  count: number;
  summary: string;
}

/**
 * Generates a high-contrast spatial annotation map image + structured region summary
 * for any shapes/notes drawn over a Generated UI card.
 * Returns null if there are no annotations (zero extra image tokens spent).
 */
export const generateAnnotationSnapshot = async (
  target: BoundsRect,
  allShapes: Shape[]
): Promise<AnnotationSnapshotResult | null> => {
  const annotations = getAnnotationsOverBounds(allShapes, target);
  if (annotations.length === 0) return null;

  const width = Math.max(1, Math.round(target.w));
  const height = Math.max(1, Math.round(target.h));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // High-contrast blueprint canvas representing the Generated UI card bounds
  ctx.fillStyle = "#0E1019";
  ctx.fillRect(0, 0, width, height);

  // Subtle 3x3 spatial reference grid so vision model maps strokes accurately to layout zones
  ctx.save();
  ctx.strokeStyle = "rgba(195, 192, 255, 0.22)";
  ctx.lineWidth = 1;
  ctx.setLineDash([6, 6]);
  for (const frac of [1 / 3, 2 / 3]) {
    ctx.beginPath();
    ctx.moveTo(width * frac, 0);
    ctx.lineTo(width * frac, height);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, height * frac);
    ctx.lineTo(width, height * frac);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.strokeStyle = "rgba(195, 192, 255, 0.45)";
  ctx.strokeRect(1, 1, width - 2, height - 2);

  // Zone labels
  const labelSize = Math.max(10, Math.min(14, Math.round(Math.min(width, height) * 0.032)));
  ctx.font = `500 ${labelSize}px Inter, sans-serif`;
  ctx.fillStyle = "rgba(195, 192, 255, 0.42)";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const zones = [
    ["Top-Left", 1 / 6, 1 / 6],
    ["Top-Center", 0.5, 1 / 6],
    ["Top-Right", 5 / 6, 1 / 6],
    ["Middle-Left", 1 / 6, 0.5],
    ["Center", 0.5, 0.5],
    ["Middle-Right", 5 / 6, 0.5],
    ["Bottom-Left", 1 / 6, 5 / 6],
    ["Bottom-Center", 0.5, 5 / 6],
    ["Bottom-Right", 5 / 6, 5 / 6],
  ] as const;
  for (const [label, fx, fy] of zones) {
    ctx.fillText(label, width * fx, height * fy);
  }
  ctx.restore();

  // Render annotations cleanly inside the clipped bounds, boosting dark strokes to bright violet/white
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, width, height);
  ctx.clip();

  const summaryLines: string[] = [];

  annotations.forEach((s, idx) => {
    const bbox = getShapeBBox(s);
    const boostedStroke = isDarkColor(s.stroke) ? "#F43F5E" : s.stroke;
    const drawShape: Shape = {
      ...s,
      stroke: boostedStroke,
      strokeWidth: Math.max(3, (s.strokeWidth || 2) + 1),
    } as Shape;

    renderShapeOnCanvas(ctx, drawShape, target.x, target.y);

    if (bbox) {
      const x1 = Math.max(0, Math.min(100, Math.round(((bbox.minX - target.x) / width) * 100)));
      const y1 = Math.max(0, Math.min(100, Math.round(((bbox.minY - target.y) / height) * 100)));
      const x2 = Math.max(0, Math.min(100, Math.round(((bbox.maxX - target.x) / width) * 100)));
      const y2 = Math.max(0, Math.min(100, Math.round(((bbox.maxY - target.y) / height) * 100)));
      const cx = (bbox.minX + bbox.maxX) / 2;
      const cy = (bbox.minY + bbox.maxY) / 2;
      const region = describeRegion((cx - target.x) / width, (cy - target.y) / height);

      if (s.type === "text") {
        summaryLines.push(
          `${idx + 1}. text annotation "${s.text}" in ${region} (x: ${x1}%-${x2}%, y: ${y1}%-${y2}%)`
        );
      } else if (s.type === "arrow" || s.type === "line") {
        const fromReg = describeRegion((s.startX - target.x) / width, (s.startY - target.y) / height);
        const toReg = describeRegion((s.endX - target.x) / width, (s.endY - target.y) / height);
        summaryLines.push(
          `${idx + 1}. ${s.type} from ${fromReg} to ${toReg} (x: ${x1}%-${x2}%, y: ${y1}%-${y2}%)`
        );
      } else {
        summaryLines.push(
          `${idx + 1}. ${s.type} marking ${region} (x: ${x1}%-${x2}%, y: ${y1}%-${y2}%)`
        );
      }
    }
  });

  ctx.restore();

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error("Failed to generate annotation snapshot."));
      },
      "image/png",
      0.95
    );
  });

  return {
    blob,
    count: annotations.length,
    summary: summaryLines.join("\n"),
  };
};