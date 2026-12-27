import type { Shape } from "@/redux/slice/shapes";

export interface RectBounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SnapGuide {
  orientation: "vertical" | "horizontal";
  position: number;
  start: number;
  end: number;
  kind: "edge" | "center" | "boundary";
}

export function getShapeRectBounds(shape: Shape): RectBounds | null {
  switch (shape.type) {
    case "frame":
    case "rect":
    case "ellipse":
    case "generatedui":
      return { x: shape.x, y: shape.y, w: shape.w, h: shape.h };
    case "text": {
      const w = Math.max(shape.text.length * (shape.fontSize * 0.6), 100) + 8;
      const h = shape.fontSize * 1.2 + 4;
      return { x: shape.x, y: shape.y, w, h };
    }
    case "arrow":
    case "line": {
      const minX = Math.min(shape.startX, shape.endX);
      const maxX = Math.max(shape.startX, shape.endX);
      const minY = Math.min(shape.startY, shape.endY);
      const maxY = Math.max(shape.startY, shape.endY);
      return {
        x: minX,
        y: minY,
        w: Math.max(1, maxX - minX),
        h: Math.max(1, maxY - minY),
      };
    }
    case "freedraw": {
      if (shape.points.length === 0) return null;
      let minX = Infinity,
        maxX = -Infinity,
        minY = Infinity,
        maxY = -Infinity;
      for (const p of shape.points) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
      return {
        x: minX,
        y: minY,
        w: Math.max(1, maxX - minX),
        h: Math.max(1, maxY - minY),
      };
    }
    default:
      return null;
  }
}

export function getGroupUnionBounds(boundsList: RectBounds[]): RectBounds | null {
  if (boundsList.length === 0) return null;
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  for (const b of boundsList) {
    if (b.x < minX) minX = b.x;
    if (b.y < minY) minY = b.y;
    if (b.x + b.w > maxX) maxX = b.x + b.w;
    if (b.y + b.h > maxY) maxY = b.y + b.h;
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

function getSnapThreshold(viewportScale: number): number {
  const safeScale = Math.max(0.25, viewportScale || 1);
  return Math.min(12, Math.max(3.5, 6 / safeScale));
}

interface AxisTarget {
  value: number;
  spanStart: number;
  spanEnd: number;
  kind: "edge" | "center" | "boundary";
}

function collectAxisTargets(
  otherShapes: Shape[],
  activeBounds: RectBounds
): { xTargets: AxisTarget[]; yTargets: AxisTarget[] } {
  const xTargets: AxisTarget[] = [];
  const yTargets: AxisTarget[] = [];
  const activeCx = activeBounds.x + activeBounds.w / 2;
  const activeCy = activeBounds.y + activeBounds.h / 2;

  for (const s of otherShapes) {
    const b = getShapeRectBounds(s);
    if (!b) continue;

    const isContainer = s.type === "frame" || s.type === "generatedui";
    const isInsideContainer =
      isContainer &&
      activeCx >= b.x - 24 &&
      activeCx <= b.x + b.w + 24 &&
      activeCy >= b.y - 24 &&
      activeCy <= b.y + b.h + 24;

    const edgeKind: "edge" | "boundary" = isContainer ? "boundary" : "edge";

    // Left, Center, Right
    xTargets.push(
      { value: b.x, spanStart: b.y, spanEnd: b.y + b.h, kind: edgeKind },
      { value: b.x + b.w / 2, spanStart: b.y, spanEnd: b.y + b.h, kind: "center" },
      { value: b.x + b.w, spanStart: b.y, spanEnd: b.y + b.h, kind: edgeKind }
    );

    // Top, Center, Bottom
    yTargets.push(
      { value: b.y, spanStart: b.x, spanEnd: b.x + b.w, kind: edgeKind },
      { value: b.y + b.h / 2, spanStart: b.x, spanEnd: b.x + b.w, kind: "center" },
      { value: b.y + b.h, spanStart: b.x, spanEnd: b.x + b.w, kind: edgeKind }
    );

    // Crisp inner margin guides (16px padding) when working inside a frame / UI container
    if (isInsideContainer && b.w > 80 && b.h > 80) {
      const pad = 16;
      xTargets.push(
        { value: b.x + pad, spanStart: b.y + pad, spanEnd: b.y + b.h - pad, kind: "boundary" },
        { value: b.x + b.w - pad, spanStart: b.y + pad, spanEnd: b.y + b.h - pad, kind: "boundary" }
      );
      yTargets.push(
        { value: b.y + pad, spanStart: b.x + pad, spanEnd: b.x + b.w - pad, kind: "boundary" },
        { value: b.y + b.h - pad, spanStart: b.x + pad, spanEnd: b.x + b.w - pad, kind: "boundary" }
      );
    }
  }

  return { xTargets, yTargets };
}

/**
 * Figma / Excalidraw-style edge & center snapping during drag.
 * Returns the snapped (dx, dy) delta and visual alignment guides.
 */
export function computeDragSnap(params: {
  initialBounds: RectBounds;
  rawDx: number;
  rawDy: number;
  otherShapes: Shape[];
  viewportScale: number;
  disableSnap?: boolean;
}): { dx: number; dy: number; guides: SnapGuide[] } {
  const { initialBounds, rawDx, rawDy, otherShapes, viewportScale, disableSnap } = params;
  if (disableSnap || otherShapes.length === 0) {
    return { dx: rawDx, dy: rawDy, guides: [] };
  }

  const threshold = getSnapThreshold(viewportScale);
  const moved: RectBounds = {
    x: initialBounds.x + rawDx,
    y: initialBounds.y + rawDy,
    w: initialBounds.w,
    h: initialBounds.h,
  };

  const { xTargets, yTargets } = collectAxisTargets(otherShapes, moved);

  const movingXEdges = [moved.x, moved.x + moved.w / 2, moved.x + moved.w];
  const movingYEdges = [moved.y, moved.y + moved.h / 2, moved.y + moved.h];

  let bestXDiff = Infinity;
  let bestXTarget: AxisTarget | null = null;

  for (const edge of movingXEdges) {
    for (const t of xTargets) {
      const diff = t.value - edge;
      if (Math.abs(diff) <= threshold && Math.abs(diff) < Math.abs(bestXDiff)) {
        bestXDiff = diff;
        bestXTarget = t;
      }
    }
  }

  let bestYDiff = Infinity;
  let bestYTarget: AxisTarget | null = null;

  for (const edge of movingYEdges) {
    for (const t of yTargets) {
      const diff = t.value - edge;
      if (Math.abs(diff) <= threshold && Math.abs(diff) < Math.abs(bestYDiff)) {
        bestYDiff = diff;
        bestYTarget = t;
      }
    }
  }

  const snappedDx = bestXTarget ? rawDx + bestXDiff : rawDx;
  const snappedDy = bestYTarget ? rawDy + bestYDiff : rawDy;
  const finalBounds: RectBounds = {
    x: initialBounds.x + snappedDx,
    y: initialBounds.y + snappedDy,
    w: initialBounds.w,
    h: initialBounds.h,
  };

  const guides: SnapGuide[] = [];
  if (bestXTarget) {
    guides.push({
      orientation: "vertical",
      position: bestXTarget.value,
      start: Math.min(finalBounds.y, bestXTarget.spanStart) - 10,
      end: Math.max(finalBounds.y + finalBounds.h, bestXTarget.spanEnd) + 10,
      kind: bestXTarget.kind,
    });
  }
  if (bestYTarget) {
    guides.push({
      orientation: "horizontal",
      position: bestYTarget.value,
      start: Math.min(finalBounds.x, bestYTarget.spanStart) - 10,
      end: Math.max(finalBounds.x + finalBounds.w, bestYTarget.spanEnd) + 10,
      kind: bestYTarget.kind,
    });
  }

  return { dx: snappedDx, dy: snappedDy, guides };
}

/**
 * Figma / Excalidraw-style edge locking + auto-size matching during resize.
 * Snaps the active dragged corner edges to nearby boundaries, sibling edges,
 * or matching sibling widths/heights.
 */
export function computeResizeSnap(params: {
  bounds: RectBounds;
  corner: string;
  otherShapes: Shape[];
  viewportScale: number;
  disableSnap?: boolean;
}): { bounds: RectBounds; guides: SnapGuide[] } {
  const { bounds, corner, otherShapes, viewportScale, disableSnap } = params;
  if (disableSnap || otherShapes.length === 0) {
    return { bounds, guides: [] };
  }

  const threshold = getSnapThreshold(viewportScale);
  const next: RectBounds = { ...bounds };
  const { xTargets, yTargets } = collectAxisTargets(otherShapes, next);
  const guides: SnapGuide[] = [];

  const movesLeft = corner.includes("w");
  const movesRight = corner.includes("e");
  const movesTop = corner.includes("n");
  const movesBottom = corner.includes("s");

  // 1. Horizontal edge lock (left or right)
  let xSnapped = false;
  if (movesLeft) {
    let best: { diff: number; target: AxisTarget } | null = null;
    for (const t of xTargets) {
      const diff = t.value - next.x;
      if (Math.abs(diff) <= threshold && (!best || Math.abs(diff) < Math.abs(best.diff))) {
        best = { diff, target: t };
      }
    }
    if (best && next.w - best.diff >= 10) {
      next.x = best.target.value;
      next.w = next.w - best.diff;
      xSnapped = true;
      guides.push({
        orientation: "vertical",
        position: best.target.value,
        start: Math.min(next.y, best.target.spanStart) - 10,
        end: Math.max(next.y + next.h, best.target.spanEnd) + 10,
        kind: best.target.kind,
      });
    }
  } else if (movesRight) {
    const rightEdge = next.x + next.w;
    let best: { diff: number; target: AxisTarget } | null = null;
    for (const t of xTargets) {
      const diff = t.value - rightEdge;
      if (Math.abs(diff) <= threshold && (!best || Math.abs(diff) < Math.abs(best.diff))) {
        best = { diff, target: t };
      }
    }
    if (best && next.w + best.diff >= 10) {
      next.w = next.w + best.diff;
      xSnapped = true;
      guides.push({
        orientation: "vertical",
        position: best.target.value,
        start: Math.min(next.y, best.target.spanStart) - 10,
        end: Math.max(next.y + next.h, best.target.spanEnd) + 10,
        kind: best.target.kind,
      });
    }
  }

  // 2. Vertical edge lock (top or bottom)
  let ySnapped = false;
  if (movesTop) {
    let best: { diff: number; target: AxisTarget } | null = null;
    for (const t of yTargets) {
      const diff = t.value - next.y;
      if (Math.abs(diff) <= threshold && (!best || Math.abs(diff) < Math.abs(best.diff))) {
        best = { diff, target: t };
      }
    }
    if (best && next.h - best.diff >= 10) {
      next.y = best.target.value;
      next.h = next.h - best.diff;
      ySnapped = true;
      guides.push({
        orientation: "horizontal",
        position: best.target.value,
        start: Math.min(next.x, best.target.spanStart) - 10,
        end: Math.max(next.x + next.w, best.target.spanEnd) + 10,
        kind: best.target.kind,
      });
    }
  } else if (movesBottom) {
    const bottomEdge = next.y + next.h;
    let best: { diff: number; target: AxisTarget } | null = null;
    for (const t of yTargets) {
      const diff = t.value - bottomEdge;
      if (Math.abs(diff) <= threshold && (!best || Math.abs(diff) < Math.abs(best.diff))) {
        best = { diff, target: t };
      }
    }
    if (best && next.h + best.diff >= 10) {
      next.h = next.h + best.diff;
      ySnapped = true;
      guides.push({
        orientation: "horizontal",
        position: best.target.value,
        start: Math.min(next.x, best.target.spanStart) - 10,
        end: Math.max(next.x + next.w, best.target.spanEnd) + 10,
        kind: best.target.kind,
      });
    }
  }

  // 3. Auto-size matching: lock width/height to a sibling's exact dimensions if not edge-locked
  if (!xSnapped || !ySnapped) {
    for (const s of otherShapes) {
      if (s.type === "frame" || s.type === "generatedui") continue;
      const b = getShapeRectBounds(s);
      if (!b) continue;
      if (!xSnapped && Math.abs(next.w - b.w) <= threshold) {
        const delta = b.w - next.w;
        if (movesLeft) next.x -= delta;
        next.w = b.w;
        xSnapped = true;
      }
      if (!ySnapped && Math.abs(next.h - b.h) <= threshold) {
        const delta = b.h - next.h;
        if (movesTop) next.y -= delta;
        next.h = b.h;
        ySnapped = true;
      }
      if (xSnapped && ySnapped) break;
    }
  }

  return { bounds: next, guides };
}
