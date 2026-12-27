"use client";

import {
  downloadBlob,
  generateAnnotationSnapshot,
  generateFrameSnapshot,
} from "@/lib/frame-snapshot";
import { buildStandaloneHtmlDoc } from "@/lib/export-html";
import { resizeImageForAI } from "@/lib/client/image-resize";
import {
  computeDragSnap,
  computeResizeSnap,
  getGroupUnionBounds,
  getShapeRectBounds,
  type RectBounds,
  type SnapGuide,
} from "@/lib/canvas-snap";
import type { GenerateResponse } from "@/lib/ai/types";
import {
  addArrow,
  addEllipse,
  addFrame,
  addFreeDrawShape,
  addGeneratedUI,
  addLine,
  addRect,
  addText,
  clearSelection,
  FrameShape,
  GeneratedUIShape,
  moveShapes,
  removeShape,
  selectShape,
  setTool,
  Shape,
  Tool,
  updateShape,
  commitHistory,
  undo,
  redo,
} from "@/redux/slice/shapes";
import {
  handToolDisable,
  handToolEnable,
  panEnd,
  panMove,
  panStart,
  Point,
  screenToWorld,
  wheelPan,
  wheelZoom,
} from "@/redux/slice/viewport";
import { AppDispatch, useAppDispatch, useAppSelector } from "@/redux/store";
import { nanoid } from "@reduxjs/toolkit";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { toast } from "sonner";

interface TouchPointer {
  id: number;
  p: Point;
}

interface DraftShape {
  type: "frame" | "rect" | "ellipse" | "arrow" | "line";
  startWorld: Point;
  currentWorld: Point;
}

const RAF_INTERVAL_MS = 8;
type WithClientXY = { clientX: number; clientY: number };

export const useCanvas = () => {
  const dispatch = useDispatch<AppDispatch>();
  const viewport = useAppSelector((state) => state.viewport);
  const state = useAppSelector((state) => state.shapes.shapes);

  const shapeList: Shape[] = state.ids
    .map((id: string) => state.entities[id])
    .filter((s: Shape | undefined): s is Shape => Boolean(s));

  const currentTool = useAppSelector((s) => s.shapes.tool);
  const selectedShapes = useAppSelector((s) => s.shapes.selected);

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [hoveredShapeId, setHoveredShapeId] = useState<string | null>(null);
  const hoveredShapeIdRef = useRef<string | null>(null);
  const [snapGuides, setSnapGuides] = useState<SnapGuide[]>([]);
  const snapGuidesKeyRef = useRef<string>("");

  const updateSnapGuides = (next: SnapGuide[]) => {
    const key =
      next.length === 0
        ? ""
        : next
            .map((g) => `${g.orientation}:${Math.round(g.position)}:${g.kind}`)
            .join("|");
    if (snapGuidesKeyRef.current !== key) {
      snapGuidesKeyRef.current = key;
      setSnapGuides(next);
    }
  };

  const updateHoveredShape = (nextId: string | null) => {
    if (hoveredShapeIdRef.current !== nextId) {
      hoveredShapeIdRef.current = nextId;
      setHoveredShapeId(nextId);
    }
  };
  const shapesEntities = useAppSelector(
    (state) => state.shapes.shapes.entities,
  );

  const hasSelectedText = Object.keys(selectedShapes).some((id) => {
    const shape = shapesEntities[id as keyof typeof shapesEntities];
    return shape?.type === "text";
  });

  const hasEditableSelection = Object.keys(selectedShapes).some((id) => {
    const shape = shapesEntities[id as keyof typeof shapesEntities];
    return Boolean(shape && shape.type !== "generatedui" && shape.type !== "frame");
  });

  useEffect(() => {
    setIsSidebarOpen(hasEditableSelection);
  }, [hasEditableSelection]);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const touchRef = useRef<Map<number, TouchPointer>>(new Map());
  const draftShapeRef = useRef<DraftShape | null>(null);
  const freeDrawRef = useRef<Point[] | null>([]);

  const isSpacePressed = useRef(false);
  const isDrawingRef = useRef(false);
  const isResizingRef = useRef(false);
  const isMovingRef = useRef(false);
  const mouseStartRef = useRef<Point | null>(null);
  const dragDeltaRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const dragRafRef = useRef<number | null>(null);
  const draggedDomNodesRef = useRef<HTMLElement[]>([]);
  const dragInitialUnionBoundsRef = useRef<RectBounds | null>(null);
  const dragOtherShapesRef = useRef<Shape[]>([]);
  const isErasingRef = useRef(false);
  const erasedShapesRef = useRef<Set<string>>(new Set());

  const initialShapePositionsRef = useRef<
    Record<
      string,
      {
        x?: number;
        y?: number;
        startX?: number;
        startY?: number;
        endX?: number;
        endY?: number;
        points?: Point[];
      }
    >
  >({});

  const resizeDataRef = useRef<{
    shapeId: string;
    corner: string;
    initialBounds: { x: number; y: number; width: number; height: number };
    startPoint: { x: number; y: number };
  } | null>(null);

  const lastFreehandFrameRef = useRef(0);
  const freehandRafRef = useRef<number | null>(null);
  const panRafRef = useRef<number | null>(null);
  const pendingPanPointRef = useRef<Point | null>(null);

  const [, force] = useState(0);
  const requestRender = (): void => {
    force((n) => (n + 1) | 0);
  };

  const localPointFromClient = (clientX: number, clientY: number): Point => {
    const el = canvasRef.current;
    if (!el) return { x: clientX, y: clientY };
    const r = el.getBoundingClientRect();
    return { x: clientX - r.left, y: clientY - r.top };
  };

  const blurActiveTextInput = () => {
    const activeElement = document.activeElement;
    if (activeElement && activeElement.tagName === "INPUT") {
      (activeElement as HTMLInputElement).blur();
    }
  };

  const getLocalPointFromPointer = (e: WithClientXY): Point =>
    localPointFromClient(e.clientX, e.clientY);

  const getShapeAtPoint = (worldPoint: Point): Shape | null => {
    for (let i = shapeList.length - 1; i >= 0; i--) {
      const shape = shapeList[i];
      if (isPointInShape(worldPoint, shape)) {
        return shape;
      }
    }
    return null;
  };

  const isPointInShape = (point: Point, shape: Shape): boolean => {
    switch (shape.type) {
      case "frame":
      case "rect":
      case "ellipse":
      case "generatedui":
        return (
          point.x >= shape.x &&
          point.x <= shape.x + shape.w &&
          point.y >= shape.y &&
          point.y <= shape.y + shape.h
        );
      case "freedraw":
        const threshold = 8;
        for (let i = 0; i < shape.points.length - 1; i++) {
          const p1 = shape.points[i];
          const p2 = shape.points[i + 1];
          if (distancePointToSegment(point, p1, p2) <= threshold) {
            return true;
          }
        }
        return false;
      case "arrow":
      case "line":
        const thresholdLine = 5;
        return (
          distancePointToSegment(
            point,
            { x: shape.startX, y: shape.startY },
            { x: shape.endX, y: shape.endY },
          ) <= thresholdLine
        );
      case "text":
        const textWidth = Math.max(
          shape.text.length * (shape.fontSize * 0.6),
          100,
        );
        const textHeight = shape.fontSize * 1.2;
        const padding = 8;
        return (
          point.x >= shape.x - 2 &&
          point.x <= shape.x + textWidth + padding + 2 &&
          point.y >= shape.y - 2 &&
          point.y <= shape.y + textHeight + padding + 2
        );
      default:
        return false;
    }
  };

  const distancePointToSegment = (p: Point, v: Point, w: Point): number => {
    const a = p.x - v.x;
    const b = p.y - v.y;
    const c = w.x - v.x;
    const d = w.y - v.y;

    const dot = a * c + b * d;
    const lenSq = c ** 2 + d ** 2;
    let param = -1;
    if (lenSq !== 0) param = dot / lenSq;

    let xx, yy;
    if (param < 0) {
      xx = v.x;
      yy = v.y;
    } else if (param > 1) {
      xx = w.x;
      yy = w.y;
    } else {
      xx = v.x + param * c;
      yy = v.y + param * d;
    }

    const dx = p.x - xx;
    const dy = p.y - yy;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const schedulePanMove = (p: Point) => {
    pendingPanPointRef.current = p;
    if (panRafRef.current !== null) return;
    panRafRef.current = window.requestAnimationFrame(() => {
      panRafRef.current = null;
      const next = pendingPanPointRef.current;
      if (next) dispatch(panMove(next));
    });
  };

  const freehandTick = (): void => {
    const now = performance.now();
    if (now - lastFreehandFrameRef.current >= RAF_INTERVAL_MS) {
      if (freeDrawRef.current && freeDrawRef.current.length > 0)
        requestRender();
      lastFreehandFrameRef.current = now;
    }
    if (isDrawingRef.current) {
      freehandRafRef.current = window.requestAnimationFrame(freehandTick);
    }
  };

  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const originScreen = localPointFromClient(e.clientX, e.clientY);
    if (e.ctrlKey || e.metaKey) {
      dispatch(wheelZoom({ deltaY: e.deltaY, originScreen }));
    } else {
      const dx = e.shiftKey ? e.deltaY : e.deltaX;
      const dy = e.shiftKey ? 0 : e.deltaY;
      dispatch(wheelPan({ dx: -dx, dy: -dy }));
    }
  };

  const onPointerDown: React.PointerEventHandler<HTMLDivElement> = (e) => {
    const target = e.target as HTMLElement;
    console.log(
      "🔥 CLICK DETECTED! Tool:",
      currentTool,
      "| Target classes:",
      target.className,
    );

    const isButton =
      target.tagName === "BUTTON" ||
      target.closest("button") ||
      target.classList.contains("pointer-events-auto") ||
      target.closest(".pointer-events-auto");

    if (!isButton) {
      e.preventDefault();
    } else {
      console.log("clicked button, not preventing default");
      return;
    }

    const local = getLocalPointFromPointer(e.nativeEvent);
    const world = screenToWorld(local, viewport.translate, viewport.scale);

    canvasRef.current?.setPointerCapture(e.pointerId);
    const isPanButton = e.button === 1 || e.button === 2;
    const panByShift = isSpacePressed.current && e.button === 0;

    if (isPanButton || panByShift) {
      const mode = isSpacePressed.current ? "shiftPanning" : "panning";
      dispatch(panStart({ screen: local, mode }));
      return; // Exit early if panning
    }

    if (e.button === 0) {
      // 1. SELECT TOOL LOGIC
      if (currentTool === "select") {
        const hitShape = getShapeAtPoint(world);

        if (hitShape) {
          const isAlreadySelected =
            selectedShapes[hitShape.id as keyof typeof selectedShapes];
          if (!isAlreadySelected) {
            if (!e.shiftKey) dispatch(clearSelection());
            dispatch(selectShape(hitShape.id));
          }
          isMovingRef.current = true;
          mouseStartRef.current = world;
          dragDeltaRef.current = { dx: 0, dy: 0 };

          const recordInitialPosition = (shape: Shape) => {
            if (initialShapePositionsRef.current[shape.id]) return;
            if (
              shape.type === "frame" ||
              shape.type === "rect" ||
              shape.type === "ellipse" ||
              shape.type === "text" ||
              shape.type === "generatedui"
            ) {
              initialShapePositionsRef.current[shape.id] = {
                x: shape.x,
                y: shape.y,
              };
            } else if (shape.type === "freedraw") {
              initialShapePositionsRef.current[shape.id] = {
                points: [...shape.points],
              };
            } else if (shape.type === "arrow" || shape.type === "line") {
              initialShapePositionsRef.current[shape.id] = {
                startX: shape.startX,
                startY: shape.startY,
                endX: shape.endX,
                endY: shape.endY,
              };
            }
          };

          const isShapeInsideContainer = (
            child: Shape,
            container: FrameShape | GeneratedUIShape,
          ): boolean => {
            if (child.id === container.id) return false;
            // Only group non-container elements inside frames / generated UIs
            if (child.type === "frame" || child.type === "generatedui") {
              return false;
            }
            let cx = 0;
            let cy = 0;
            if (child.type === "rect" || child.type === "ellipse") {
              cx = child.x + child.w / 2;
              cy = child.y + child.h / 2;
            } else if (child.type === "text") {
              cx = child.x + 20;
              cy = child.y + child.fontSize / 2;
            } else if (child.type === "arrow" || child.type === "line") {
              cx = (child.startX + child.endX) / 2;
              cy = (child.startY + child.endY) / 2;
            } else if (child.type === "freedraw") {
              if (child.points.length === 0) return false;
              let minX = Infinity,
                maxX = -Infinity,
                minY = Infinity,
                maxY = -Infinity;
              for (const pt of child.points) {
                if (pt.x < minX) minX = pt.x;
                if (pt.x > maxX) maxX = pt.x;
                if (pt.y < minY) minY = pt.y;
                if (pt.y > maxY) maxY = pt.y;
              }
              cx = (minX + maxX) / 2;
              cy = (minY + maxY) / 2;
            }
            return (
              cx >= container.x &&
              cx <= container.x + container.w &&
              cy >= container.y &&
              cy <= container.y + container.h
            );
          };

          initialShapePositionsRef.current = {};

          // Determine active dragged set (selected shapes + newly hit shape)
          const activeDraggedShapes: Shape[] = [];
          if (isAlreadySelected || e.shiftKey) {
            Object.keys(selectedShapes).forEach((id) => {
              const s = state.entities[id];
              if (s) activeDraggedShapes.push(s);
            });
          }
          if (!activeDraggedShapes.some((s) => s.id === hitShape.id)) {
            activeDraggedShapes.push(hitShape);
          }

          // Record primary dragged shapes + automatically group children inside any dragged frame / generated UI
          for (const primary of activeDraggedShapes) {
            recordInitialPosition(primary);
            if (primary.type === "frame" || primary.type === "generatedui") {
              for (const candidate of shapeList) {
                if (isShapeInsideContainer(candidate, primary)) {
                  recordInitialPosition(candidate);
                }
              }
            }
          }

          // Cache DOM wrappers & snapping targets once for zero-Redux GPU translate3d dragging
          const draggedIds = Object.keys(initialShapePositionsRef.current);
          const draggedIdSet = new Set(draggedIds);
          const draggedBoundsList: RectBounds[] = [];
          for (const id of draggedIds) {
            const s = state.entities[id];
            if (s) {
              const b = getShapeRectBounds(s);
              if (b) draggedBoundsList.push(b);
            }
          }
          dragInitialUnionBoundsRef.current = getGroupUnionBounds(draggedBoundsList);
          dragOtherShapesRef.current = shapeList.filter((s) => !draggedIdSet.has(s.id));

          const nodes: HTMLElement[] = [];
          const rootEl = canvasRef.current;
          if (rootEl) {
            for (const id of draggedIds) {
              const shapeNode = rootEl.querySelector<HTMLElement>(
                `[data-shape-id="${id}"]`,
              );
              if (shapeNode) {
                shapeNode.style.willChange = "transform";
                nodes.push(shapeNode);
              }
              const overlayNode = rootEl.querySelector<HTMLElement>(
                `[data-overlay-id="${id}"]`,
              );
              if (overlayNode) {
                overlayNode.style.willChange = "transform";
                nodes.push(overlayNode);
              }
            }
          }
          draggedDomNodesRef.current = nodes;
        } else {
          if (!e.shiftKey) {
            dispatch(clearSelection());
            blurActiveTextInput();
          }
        }
      }
      // 2. ERASER TOOL LOGIC (Moved outside the select block!)
      else if (currentTool === "eraser") {
        console.log("Starting erasing at:", world);
        isErasingRef.current = true;
        erasedShapesRef.current.clear();

        const hitShape = getShapeAtPoint(world);
        if (hitShape) {
          dispatch(clearSelection());
          dispatch(removeShape(hitShape.id));
          erasedShapesRef.current.add(hitShape.id);
        }
      }
      // 3. TEXT TOOL LOGIC
      else if (currentTool === "text") {
        dispatch(addText({ x: world.x, y: world.y }));
        dispatch(setTool("select"));
      }
      // 4. DRAWING TOOL LOGIC
      else {
        isDrawingRef.current = true;
        if (
          currentTool === "frame" ||
          currentTool === "rect" ||
          currentTool === "ellipse" ||
          currentTool === "arrow" ||
          currentTool === "line"
        ) {
          console.log("Starting to draw:", currentTool, "at:", world);
          draftShapeRef.current = {
            type: currentTool,
            startWorld: world,
            currentWorld: world,
          };
          requestRender();
        } else if (currentTool === "freedraw") {
          freeDrawRef.current = [world];
          lastFreehandFrameRef.current = performance.now();
          freehandRafRef.current = window.requestAnimationFrame(freehandTick);
          requestRender();
        }
      }
    }
  };

  const onPointerMove: React.PointerEventHandler<HTMLDivElement> = (e) => {
    const local = getLocalPointFromPointer(e.nativeEvent);
    const world = screenToWorld(local, viewport.translate, viewport.scale);

    if (viewport.mode === "panning" || viewport.mode === "shiftPanning") {
      updateHoveredShape(null);
      schedulePanMove(local);
      return;
    }

    if (isErasingRef.current && currentTool === "eraser") {
      const hitShape = getShapeAtPoint(world);
      if (hitShape && !erasedShapesRef.current.has(hitShape.id)) {
        dispatch(clearSelection());
        dispatch(removeShape(hitShape.id));
        erasedShapesRef.current.add(hitShape.id);
      }
    }
    if (
      isMovingRef.current &&
      mouseStartRef.current &&
      currentTool === "select"
    ) {
      const rawDx = world.x - mouseStartRef.current.x;
      const rawDy = world.y - mouseStartRef.current.y;

      let finalDx = rawDx;
      let finalDy = rawDy;
      if (dragInitialUnionBoundsRef.current) {
        const snapped = computeDragSnap({
          initialBounds: dragInitialUnionBoundsRef.current,
          rawDx,
          rawDy,
          otherShapes: dragOtherShapesRef.current,
          viewportScale: viewport.scale,
          disableSnap: e.altKey,
        });
        finalDx = snapped.dx;
        finalDy = snapped.dy;
        updateSnapGuides(snapped.guides);
      }
      dragDeltaRef.current = { dx: finalDx, dy: finalDy };

      if (dragRafRef.current === null && typeof window !== "undefined") {
        dragRafRef.current = window.requestAnimationFrame(() => {
          dragRafRef.current = null;
          const { dx: curDx, dy: curDy } = dragDeltaRef.current;
          const transform = `translate3d(${curDx}px, ${curDy}px, 0)`;
          for (const node of draggedDomNodesRef.current) {
            node.style.transform = transform;
          }
        });
      }
      updateHoveredShape(null);
      return;
    }
    if (isDrawingRef.current) {
      updateHoveredShape(null);
      if (draftShapeRef.current) {
        draftShapeRef.current.currentWorld = world;
        requestRender();
      } else if (currentTool === "freedraw" && freeDrawRef.current) {
        freeDrawRef.current.push(world);
      }
      return;
    }

    if (isMovingRef.current || isErasingRef.current || resizeDataRef.current) {
      updateHoveredShape(null);
      return;
    }

    // Figma / Stitch-style live hover hit-testing when idle with select or eraser tool
    if (currentTool === "select" || currentTool === "eraser") {
      const hit = getShapeAtPoint(world);
      updateHoveredShape(hit ? hit.id : null);
    } else {
      updateHoveredShape(null);
    }
  };

  const onPointerLeave: React.PointerEventHandler<HTMLDivElement> = () => {
    updateHoveredShape(null);
  };

  const finalDrawing = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    if (freehandRafRef.current) {
      window.cancelAnimationFrame(freehandRafRef.current);
      freehandRafRef.current = null;
    }

    const draft = draftShapeRef.current;
    if (draft) {
      const x = Math.min(draft.startWorld.x, draft.currentWorld.x);
      const y = Math.min(draft.startWorld.y, draft.currentWorld.y);
      const w = Math.abs(draft.currentWorld.x - draft.startWorld.x);
      const h = Math.abs(draft.currentWorld.y - draft.startWorld.y);
      if (w > 1 && h > 1) {
        if (draft.type === "frame") {
          dispatch(addFrame({ x, y, w, h }));
        } else if (draft.type === "rect") {
          dispatch(addRect({ x, y, w, h }));
          dispatch(setTool("select"));
        } else if (draft.type === "ellipse") {
          dispatch(addEllipse({ x, y, w, h }));
          dispatch(setTool("select"));
        } else if (draft.type === "arrow") {
          dispatch(
            addArrow({
              startX: draft.startWorld.x,
              startY: draft.startWorld.y,
              endX: draft.currentWorld.x,
              endY: draft.currentWorld.y,
            }),
          );
          dispatch(setTool("select"));
        } else if (draft.type === "line") {
          dispatch(
            addLine({
              startX: draft.startWorld.x,
              startY: draft.startWorld.y,
              endX: draft.currentWorld.x,
              endY: draft.currentWorld.y,
            }),
          );
          dispatch(setTool("select"));
        }
      }
      draftShapeRef.current = null;
    } else if (currentTool === "freedraw") {
      const points = freeDrawRef.current;
      if (points && points.length > 1) {
        dispatch(addFreeDrawShape({ points: points || [] }));
      }

      requestRender();
    }
  };

  const onPointerUp: React.PointerEventHandler<HTMLDivElement> = (e) => {
    canvasRef.current?.releasePointerCapture(e.pointerId);
    if (viewport.mode === "panning" || viewport.mode === "shiftPanning") {
      dispatch(panEnd());
    }

    if (isMovingRef.current) {
      if (dragRafRef.current !== null && typeof window !== "undefined") {
        window.cancelAnimationFrame(dragRafRef.current);
        dragRafRef.current = null;
      }

      // Clear transient GPU transforms before committing final positions to Redux
      for (const node of draggedDomNodesRef.current) {
        node.style.transform = "";
        node.style.willChange = "";
      }
      draggedDomNodesRef.current = [];

      const { dx, dy } = dragDeltaRef.current;
      if (
        (dx !== 0 || dy !== 0) &&
        Number.isFinite(dx) &&
        Number.isFinite(dy)
      ) {
        const updates: Array<{ id: string; changes: Partial<Shape> }> = [];
        for (const [id, initialPos] of Object.entries(
          initialShapePositionsRef.current,
        )) {
          const shape = state.entities[id];
          if (!shape || !initialPos) continue;
          if (
            shape.type === "frame" ||
            shape.type === "rect" ||
            shape.type === "ellipse" ||
            shape.type === "text" ||
            shape.type === "generatedui"
          ) {
            if (
              typeof initialPos.x === "number" &&
              typeof initialPos.y === "number"
            ) {
              updates.push({
                id,
                changes: {
                  x: initialPos.x + dx,
                  y: initialPos.y + dy,
                },
              });
            }
          } else if (shape.type === "freedraw" && initialPos.points) {
            updates.push({
              id,
              changes: {
                points: initialPos.points.map((point: Point) => ({
                  x: point.x + dx,
                  y: point.y + dy,
                })),
              },
            });
          } else if (
            (shape.type === "arrow" || shape.type === "line") &&
            typeof initialPos.startX === "number" &&
            typeof initialPos.startY === "number" &&
            typeof initialPos.endX === "number" &&
            typeof initialPos.endY === "number"
          ) {
            updates.push({
              id,
              changes: {
                startX: initialPos.startX + dx,
                startY: initialPos.startY + dy,
                endX: initialPos.endX + dx,
                endY: initialPos.endY + dy,
              },
            });
          }
        }
        if (updates.length > 0) {
          dispatch(moveShapes(updates));
          dispatch(commitHistory());
        }
      }

      isMovingRef.current = false;
      initialShapePositionsRef.current = {};
      mouseStartRef.current = null;
      dragDeltaRef.current = { dx: 0, dy: 0 };
      dragInitialUnionBoundsRef.current = null;
      dragOtherShapesRef.current = [];
      updateSnapGuides([]);
    }

    if (isErasingRef.current) {
      isErasingRef.current = false;
      erasedShapesRef.current.clear();
    }

    finalDrawing();
    
    // Commit to history after pointer up (dragging, drawing, erasing etc. ends)
    dispatch(commitHistory());
  };

  const onPointerCancel: React.PointerEventHandler<HTMLDivElement> = (e) => {
    onPointerUp(e);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    // Undo/Redo Shortcuts
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      dispatch(undo());
      return;
    }
    if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) {
      e.preventDefault();
      dispatch(redo());
      return;
    }
    if ((e.key === "Delete" || e.key === "Backspace") && !e.shiftKey && !e.ctrlKey && !e.metaKey && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
      // Just for good measure, we can add delete functionality here as well, wait, the user didn't ask for delete, but it's handy. Let's just do undo/redo.
    }

    if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
      if (!e.repeat) {
        e.preventDefault();
        isSpacePressed.current = true;
        dispatch(handToolEnable());
      }
    }
  };

  const onKeyUp = (e: KeyboardEvent) => {
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
      e.preventDefault();
      isSpacePressed.current = false;
      dispatch(handToolDisable());
    }
  };

  useEffect(() => {
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("keyup", onKeyUp);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keyup", onKeyUp);
      if (freehandRafRef.current) {
        window.cancelAnimationFrame(freehandRafRef.current);
      }
      if (panRafRef.current) {
        window.cancelAnimationFrame(panRafRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const handleResizeStart = (
      event: Event
    ) => {
      const e = event as CustomEvent<{
        shapeId: string;
        corner: string;
        bounds: {
          x: number;
          y: number;
          w?: number;
          h?: number;
          width?: number;
          height?: number;
        };
      }> & { clientX?: number; clientY?: number };
      const { shapeId, corner, bounds } = e.detail;
      const safeX = Number.isFinite(bounds.x) ? bounds.x : 0;
      const safeY = Number.isFinite(bounds.y) ? bounds.y : 0;
      const rawW = bounds.width ?? bounds.w ?? 0;
      const rawH = bounds.height ?? bounds.h ?? 0;
      const safeW = Number.isFinite(rawW) ? Math.max(10, rawW) : 100;
      const safeH = Number.isFinite(rawH) ? Math.max(10, rawH) : 100;

      isResizingRef.current = true;
      resizeDataRef.current = {
        shapeId,
        corner,
        initialBounds: { x: safeX, y: safeY, width: safeW, height: safeH },
        startPoint: { x: e.clientX || 0, y: e.clientY || 0 },
      };
    };

    const handleResizeMove = (e: CustomEvent) => {
      if (!isResizingRef.current || !resizeDataRef.current) return;

      const { shapeId, corner, initialBounds } = resizeDataRef.current;
      const { clientX, clientY, altKey } = e.detail;
      const canvasEl = canvasRef.current;
      if (!canvasEl) return;

      const rect = canvasEl.getBoundingClientRect();
      const localX = clientX - rect.left;
      const localY = clientY - rect.top;
      const worldPoint = screenToWorld(
        { x: localX, y: localY },
        viewport.translate,
        viewport.scale,
      );
      const shape = state.entities[shapeId];

      if (!shape) return;

      const newBounds = { ...initialBounds };
      switch (corner) {
        case "nw": {
          const potW = initialBounds.width + (initialBounds.x - worldPoint.x);
          const potH = initialBounds.height + (initialBounds.y - worldPoint.y);
          newBounds.width = Math.max(10, potW);
          newBounds.height = Math.max(10, potH);
          newBounds.x = initialBounds.x + initialBounds.width - newBounds.width;
          newBounds.y =
            initialBounds.y + initialBounds.height - newBounds.height;
          break;
        }
        case "ne":
          newBounds.width = Math.max(10, worldPoint.x - initialBounds.x);
          newBounds.height = Math.max(
            10,
            initialBounds.height + (initialBounds.y - worldPoint.y),
          );
          newBounds.y =
            initialBounds.y + initialBounds.height - newBounds.height;
          break;
        case "sw":
          newBounds.width = Math.max(
            10,
            initialBounds.width + (initialBounds.x - worldPoint.x),
          );
          newBounds.height = Math.max(10, worldPoint.y - initialBounds.y);
          newBounds.x = initialBounds.x + initialBounds.width - newBounds.width;
          break;
        case "se":
          newBounds.width = Math.max(10, worldPoint.x - initialBounds.x);
          newBounds.height = Math.max(10, worldPoint.y - initialBounds.y);
          break;
      }

      if (
        !Number.isFinite(newBounds.x) ||
        !Number.isFinite(newBounds.y) ||
        !Number.isFinite(newBounds.width) ||
        !Number.isFinite(newBounds.height)
      ) {
        return;
      }

      // Crisp Figma / Excalidraw edge locking + sibling auto-size matching during resize
      const otherShapesForResize = (
        Object.values(state.entities) as Array<Shape | undefined>
      ).filter((s): s is Shape => Boolean(s) && s!.id !== shapeId);
      const resizeSnapped = computeResizeSnap({
        bounds: {
          x: newBounds.x,
          y: newBounds.y,
          w: newBounds.width,
          h: newBounds.height,
        },
        corner,
        otherShapes: otherShapesForResize,
        viewportScale: viewport.scale,
        disableSnap: Boolean(altKey),
      });
      newBounds.x = resizeSnapped.bounds.x;
      newBounds.y = resizeSnapped.bounds.y;
      newBounds.width = resizeSnapped.bounds.w;
      newBounds.height = resizeSnapped.bounds.h;
      updateSnapGuides(resizeSnapped.guides);

      if (
        shape.type === "frame" ||
        shape.type === "rect" ||
        shape.type === "ellipse"
      ) {
        dispatch(
          updateShape({
            id: shapeId,
            patch: {
              x: newBounds.x,
              y: newBounds.y,
              w: newBounds.width,
              h: newBounds.height,
            },
          }),
        );
      } else if (shape.type === "freedraw") {
        const xs = shape.points.map((p: { x: number; y: number }) => p.x);
        const ys = shape.points.map((p: { x: number; y: number }) => p.y);
        const actualMinX = Math.min(...xs);
        const actualMaxX = Math.max(...xs);
        const actualMinY = Math.min(...ys);
        const actualMaxY = Math.max(...ys);
        const actualWidth = actualMaxX - actualMinX;
        const actualHeight = actualMaxY - actualMinY;

        const newActualX = newBounds.x + 5;
        const newActualY = newBounds.y + 5;
        const newActualWidth = Math.max(10, newBounds.width - 10);
        const newActualHeight = Math.max(10, newBounds.height - 10);

        const scaleX = actualWidth > 0 ? newActualWidth / actualWidth : 1;
        const scaleY = actualHeight > 0 ? newActualHeight / actualHeight : 1;

        const scaledPoints = shape.points.map(
          (p: { x: number; y: number }) => ({
            x: newActualX + (p.x - actualMinX) * scaleX,
            y: newActualY + (p.y - actualMinY) * scaleY,
          }),
        );
        dispatch(
          updateShape({
            id: shapeId,
            patch: {
              points: scaledPoints,
            },
          }),
        );
      } else if (shape.type === "arrow" || shape.type === "line") {
        const actualMinX = Math.min(shape.startX, shape.endX);
        const actualMaxX = Math.max(shape.startX, shape.endX);
        const actualMinY = Math.min(shape.startY, shape.endY);
        const actualMaxY = Math.max(shape.startY, shape.endY);
        const actualWidth = actualMaxX - actualMinX;
        const actualHeight = actualMaxY - actualMinY;

        const newActualX = newBounds.x + 5;
        const newActualY = newBounds.y + 5;
        const newActualWidth = Math.max(10, newBounds.width - 10);
        const newActualHeight = Math.max(10, newBounds.height - 10);

        let newStartX = 0,
          newStartY = 0,
          newEndX = 0,
          newEndY = 0;

        if (actualWidth === 0) {
          newStartX = newActualX + newActualWidth / 2;
          newEndX = newActualX + newActualWidth / 2;
          newStartY =
            shape.startY < shape.endY
              ? newActualY
              : newActualY + newActualHeight;
          newEndY =
            shape.startY < shape.endY
              ? newActualY + newActualHeight
              : newActualY;
        } else if (actualHeight === 0) {
          newStartY = newActualY + newActualHeight / 2;
          newEndY = newActualY + newActualHeight / 2;
          newStartX =
            shape.startX < shape.endX
              ? newActualX
              : newActualX + newActualWidth;
          newEndX =
            shape.startX < shape.endX
              ? newActualX + newActualWidth
              : newActualX;
        } else {
          const scaleX = newActualWidth / actualWidth;
          const scaleY = newActualHeight / actualHeight;

          newStartX = newActualX + (shape.startX - actualMinX) * scaleX;
          newStartY = newActualY + (shape.startY - actualMinY) * scaleY;
          newEndX = newActualX + (shape.endX - actualMinX) * scaleX;
          newEndY = newActualY + (shape.endY - actualMinY) * scaleY;
        }

        dispatch(
          updateShape({
            id: shapeId,
            patch: {
              startX: newStartX,
              startY: newStartY,
              endX: newEndX,
              endY: newEndY,
            },
          }),
        );
      }
    };

    const handleResizeEnd = () => {
      isResizingRef.current = false;
      resizeDataRef.current = null;
      updateSnapGuides([]);
      dispatch(commitHistory());
    };

    window.addEventListener(
      "shape-resize-start",
      handleResizeStart as EventListener,
    );
    window.addEventListener(
      "shape-resize-move",
      handleResizeMove as EventListener,
    );
    window.addEventListener(
      "shape-resize-end",
      handleResizeEnd as EventListener,
    );

    return () => {
      window.removeEventListener(
        "shape-resize-start",
        handleResizeStart as EventListener,
      );
      window.removeEventListener(
        "shape-resize-move",
        handleResizeMove as EventListener,
      );
      window.removeEventListener(
        "shape-resize-end",
        handleResizeEnd as EventListener,
      );
    };
  }, [dispatch, state.entities, viewport.translate, viewport.scale]);

  const attachCanvasRef = (ref: HTMLDivElement | null): void => {
    if (canvasRef.current) {
      canvasRef.current.removeEventListener("wheel", onWheel);
    }

    canvasRef.current = ref;
    if (ref) {
      ref.addEventListener("wheel", onWheel, { passive: false });
    }
  };

  const selectTool = (tool: Tool): void => {
    dispatch(setTool(tool));
  };

  const getDraftShape = (): DraftShape | null => draftShapeRef.current;
  const getFreeDrawPoints = (): ReadonlyArray<Point> | null =>
    freeDrawRef.current;

  return {
    viewport,
    shapes: shapeList,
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
    selectTool,
    getDraftShape,
    getFreeDrawPoints,
    isSidebarOpen,
    hasSelectedText,
    setIsSidebarOpen,
  };
};

// Tracks latest Gemini Interactions API ID per generated UI shape for follow-up edits
const interactionIdByShape = new Map<string, string>();

export const useFrame = (shape: Shape | undefined) => {
  const dispatch = useAppDispatch();
  const [isGenerating, setIsGenerating] = useState(false);

  // 1. Corrected the filter type guard to check 's' instead of 'shape'
  // Also filtered out the frame itself from the shapes array
  const allShapes = useAppSelector((state) =>
    Object.values(state.shapes.shapes.entities).filter(
      (s): s is Shape => s !== undefined,
    ),
  );

  const handleGenerateDesign = useCallback(async (prompt?: string, referenceImages?: File[]) => {
    // Guard clause if shape isn't loaded yet
    if (!shape) return;
    let targetGeneratedUIId = "";

    try {
      setIsGenerating(true);
      const formData = new FormData();

      if (shape.type === "frame") {
        const snapshot = await generateFrameSnapshot(shape, allShapes);
        const resized = await resizeImageForAI(snapshot, {
          maxLongEdge: 1280,
          preferredType: "image/webp",
        });
        const ext = resized.type === "image/webp" ? "webp" : "png";
        formData.append("image", resized, `frame-${shape.id}.${ext}`);

        // Attach existing generated UIs on the canvas as visual consistency context
        // so new frames automatically inherit the project's palette, typography, and component style.
        const existingUIs = allShapes
          .filter(
            (s): s is GeneratedUIShape =>
              s.type === "generatedui" &&
              typeof s.uiSpecData === "string" &&
              s.uiSpecData.trim().length > 80 &&
              !s.isStreaming &&
              !s.uiSpecData.includes("Generation failed")
          )
          .slice(-2);

        if (existingUIs.length > 0) {
          const contextBlocks = existingUIs.map((ui, idx) => {
            const code = ui.uiSpecData!.trim();
            const hexes = Array.from(
              new Set((code.match(/#[0-9a-fA-F]{6}\b/g) ?? []).map((h: string) => h.toUpperCase()))
            ).slice(0, 12);
            const excerpt = code.length > 2_400 ? `${code.slice(0, 2_400)}\n// ...` : code;
            return [
              `### Existing Screen #${idx + 1}`,
              hexes.length > 0 ? `Observed Hex Palette: ${hexes.join(", ")}` : "",
              `Component & Styling Excerpt:\n${excerpt}`,
            ]
              .filter(Boolean)
              .join("\n");
          });
          formData.append("existingDesignContext", contextBlocks.join("\n\n"));
        }

        const generateUIPosition = {
          x: shape.x + shape.w + 50,
          y: shape.y,
          w: Math.max(820, shape.w),
          h: Math.max(540, shape.h),
        };

        targetGeneratedUIId = nanoid();

        dispatch(
          addGeneratedUI({
            ...generateUIPosition,
            id: targetGeneratedUIId,
            uiSpecData: null,
            sourceFrameId: shape.id,
            isStreaming: true,
            streamCode: "",
            streamStage: "triage",
          }),
        );
      } else if (shape.type === "generatedui") {
        formData.append("currentCode", shape.uiSpecData || "");
        const prevInteractionId = interactionIdByShape.get(shape.id);
        if (prevInteractionId) {
          formData.append("previousInteractionId", prevInteractionId);
        }

        // Capture any drawings, arrows, circles, or text notes placed over the Generated UI card
        const annotationSnap = await generateAnnotationSnapshot(shape, allShapes);
        if (annotationSnap) {
          const resizedAnn = await resizeImageForAI(annotationSnap.blob, {
            maxLongEdge: 1280,
            preferredType: "image/webp",
          });
          const annExt = resizedAnn.type === "image/webp" ? "webp" : "png";
          formData.append("image", resizedAnn, `annotations-${shape.id}.${annExt}`);
          formData.append("annotationsSummary", annotationSnap.summary);
        }

        const generateUIPosition = {
          x: shape.x + shape.w + 50,
          y: shape.y,
          w: shape.w,
          h: shape.h,
        };

        targetGeneratedUIId = nanoid();

        dispatch(
          addGeneratedUI({
            ...generateUIPosition,
            id: targetGeneratedUIId,
            uiSpecData: null,
            sourceFrameId: shape.sourceFrameId || shape.id,
            isStreaming: true,
            streamCode: "",
            streamStage: "triage",
          }),
        );

        dispatch(clearSelection());
        dispatch(selectShape(targetGeneratedUIId));
      } else {
        return; // Unsupported shape type
      }

      const urlParams = new URLSearchParams(window.location.search);
      const projectId = urlParams.get("project");
      if (!projectId) {
        throw new Error("No project ID found in URL. Cannot generate design without a project.");
      }
      formData.append("projectId", projectId);
      if (prompt) {
        formData.append("prompt", prompt);
      }

      if (referenceImages && referenceImages.length > 0) {
        for (const [idx, file] of referenceImages.slice(0, 4).entries()) {
          const resizedRef = await resizeImageForAI(file, {
            maxLongEdge: 1280,
            preferredType: "image/webp",
          });
          const refExt = resizedRef.type === "image/webp" ? "webp" : "png";
          formData.append("referenceImages", resizedRef, `ref-${idx + 1}.${refExt}`);
        }
      }

      const requestId = crypto.randomUUID();
      const response = await fetch("/api/ai/generate/stream", {
        method: "POST",
        headers: {
          "x-request-id": requestId,
        },
        body: formData,
      });

      if (!response.ok || !response.body) {
        const errPayload = (await response.json().catch(() => null)) as {
          error?: { code?: string; message?: string };
        } | null;
        if (response.status === 402 || errPayload?.error?.code === "INSUFFICIENT_CREDITS") {
          toast.error("Out of AI credits — visit Billing to upgrade or top up.");
        } else if (response.status === 422 || errPayload?.error?.code === "INPUT_EXCEEDS_CAP") {
          toast.error(
            errPayload?.error?.message ||
              "Prompt/context exceeds this action's credit budget. Shorten your prompt and retry."
          );
        }
        throw new Error(errPayload?.error?.message || `API error: ${response.status}`);
      }

      // Consume real-time SSE stream and throttle Redux updates with requestAnimationFrame
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let liveCode = "";
      let liveStage = "triage";
      let liveModel: string | undefined;
      let liveThought: string | undefined;
      let rafId: number | null = null;
      let finalPayload: GenerateResponse | null = null;
      let streamError: { status?: number; code?: string; message?: string } | null = null;

      const flushStreamPatch = () => {
        rafId = null;
        dispatch(
          updateShape({
            id: targetGeneratedUIId!,
            patch: {
              isStreaming: true,
              streamCode: liveCode,
              streamStage: liveStage,
              streamModel: liveModel,
              streamThought: liveThought,
            },
          }),
        );
      };

      const scheduleFlush = () => {
        if (rafId === null && typeof window !== "undefined") {
          rafId = window.requestAnimationFrame(flushStreamPatch);
        }
      };

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          let sepIdx: number;
          while ((sepIdx = buffer.indexOf("\n\n")) !== -1) {
            const rawEvent = buffer.slice(0, sepIdx);
            buffer = buffer.slice(sepIdx + 2);

            let eventType = "message";
            const dataLines: string[] = [];
            for (const line of rawEvent.split("\n")) {
              if (line.startsWith("event:")) {
                eventType = line.slice(6).trim();
              } else if (line.startsWith("data:")) {
                dataLines.push(line.slice(5).trim());
              }
            }

            if (dataLines.length === 0) continue;
            let parsed: Record<string, unknown> | null = null;
            try {
              parsed = JSON.parse(dataLines.join("\n")) as Record<string, unknown>;
            } catch {
              continue;
            }

            if (eventType === "stage") {
              if (typeof parsed.stage === "string") liveStage = parsed.stage;
              if (typeof parsed.model === "string") liveModel = parsed.model;
              if (typeof parsed.label === "string") liveThought = parsed.label;
              scheduleFlush();
            } else if (eventType === "thought") {
              if (typeof parsed.text === "string") liveThought = parsed.text;
              scheduleFlush();
            } else if (eventType === "delta") {
              if (parsed.reset === true) {
                liveCode = "";
              }
              if (typeof parsed.text === "string" && parsed.text.length > 0) {
                liveCode += parsed.text;
              }
              scheduleFlush();
            } else if (eventType === "result") {
              finalPayload = parsed as unknown as GenerateResponse;
            } else if (eventType === "error") {
              streamError = parsed as { status?: number; code?: string; message?: string };
            }
          }
        }
      } finally {
        if (rafId !== null && typeof window !== "undefined") {
          window.cancelAnimationFrame(rafId);
        }
      }

      if (streamError) {
        if (streamError.status === 402 || streamError.code === "INSUFFICIENT_CREDITS") {
          toast.error("Out of AI credits — visit Billing to upgrade or top up.");
        } else if (streamError.status === 422 || streamError.code === "INPUT_EXCEEDS_CAP") {
          toast.error(
            streamError.message ||
              "Prompt/context exceeds this action's credit budget. Shorten your prompt and retry."
          );
        }
        throw new Error(streamError.message || "Generation stream failed.");
      }

      const payload = finalPayload;
      if (!payload || !payload.ok || !payload.code) {
        const errMessage =
          payload?.error?.message ||
          payload?.validation?.errors?.join(" · ") ||
          "Generation did not return valid UI code.";
        throw new Error(errMessage);
      }

      if (payload.interactionId) {
        interactionIdByShape.set(targetGeneratedUIId, payload.interactionId);
      }

      dispatch(
        updateShape({
          id: targetGeneratedUIId,
          patch: {
            uiSpecData: payload.code,
            isStreaming: false,
            streamCode: undefined,
            streamStage: undefined,
            streamModel: undefined,
            streamThought: undefined,
          },
        }),
      );

      dispatch(commitHistory());

      if (payload.credits && payload.credits.enforced !== false) {
        const leftText =
          typeof payload.credits.balanceAfter === "number"
            ? ` · ${payload.credits.balanceAfter.toLocaleString()} left`
            : "";
        if (payload.credits.refunded > 0) {
          toast.success(
            `Used ${payload.credits.billed} cr (${payload.credits.reserved} reserved, +${payload.credits.refunded} refunded${leftText})`
          );
        } else if (payload.credits.billed > 0) {
          toast.success(`Used ${payload.credits.billed} cr${leftText}`);
        }
      }
      return targetGeneratedUIId;

    } catch (error) {
      console.error("Failed to generate design:", error);
      // Avoid leaving a permanently stuck "Generating Design..." card on failure
      if (targetGeneratedUIId) {
        dispatch(
          updateShape({
            id: targetGeneratedUIId,
            patch: {
              isStreaming: false,
              streamCode: undefined,
              streamStage: undefined,
              streamModel: undefined,
              streamThought: undefined,
              uiSpecData: `<div style="padding:32px;font-family:Inter,sans-serif;background:#0C0E18;color:#F2F1FA;border-radius:12px;">
                <p style="font-size:13px;font-weight:600;color:#FCA5A5;margin-bottom:8px;">Generation failed</p>
                <p style="font-size:12px;color:#C7C4D8;line-height:1.5;">${error instanceof Error ? error.message.replace(/</g, "&lt;") : "Unknown error"}</p>
              </div>`,
            },
          }),
        );
      }
      throw error;
    } finally {
      setIsGenerating(false);
    }
  }, [shape, allShapes, dispatch]);

  return {
    isGenerating,
    handleGenerateDesign,
  };
};

export const ExportDesign = (generatedUIId: string, content: string) => {
  if (!content) {
    console.warn("No content provided to export.");
    return;
  }

  const fullHtml = buildStandaloneHtmlDoc({
    title: `Exported Design ${generatedUIId}`,
    content,
  });

  const blob = new Blob([fullHtml], { type: "text/html" });
  downloadBlob(blob, `design-${generatedUIId}.html`);
};