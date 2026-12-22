"use client";

import React, { useEffect, useRef } from "react";

interface TrailPoint {
    x: number;
    y: number;
    time: number;
    strength: number;
}

interface ReactiveDotGridProps {
    scale: number;
    translateX: number;
    translateY: number;
}

const TRAIL_DURATION_MS = 680;
const BASE_DOT_SPACING = 16;
const INFLUENCE_RADIUS = 96;
const MAX_TRAIL_POINTS = 72;
const MIN_POINT_DISTANCE = 5;
const INTERPOLATION_STEP = 16;
const BASE_DOT_RADIUS = 0.85;
const MAX_DOT_RADIUS_BOOST = 0.5;
const TWO_PI = Math.PI * 2;

const ReactiveDotGrid = ({ scale, translateX, translateY }: ReactiveDotGridProps) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const viewportRef = useRef({ scale, translateX, translateY });
    const trailRef = useRef<TrailPoint[]>([]);
    const lastPointerRef = useRef<{ x: number; y: number; time: number } | null>(null);
    const glowRef = useRef<{ x: number; y: number; active: boolean; alpha: number }>({
        x: 0,
        y: 0,
        active: false,
        alpha: 0,
    });
    const lastFrameRef = useRef<number | null>(null);
    const rafIdRef = useRef<number | null>(null);
    const sizeRef = useRef({ width: 0, height: 0, dpr: 1 });
    const requestDrawRef = useRef<(() => void) | null>(null);

    useEffect(() => {
        viewportRef.current = { scale, translateX, translateY };
        requestDrawRef.current?.();
    }, [scale, translateX, translateY]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const prefersReducedMotion =
            typeof window !== "undefined" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        const renderFrame = (now: number) => {
            const { width, height } = sizeRef.current;
            if (width === 0 || height === 0) {
                rafIdRef.current = null;
                return;
            }

            ctx.clearRect(0, 0, width, height);

            const { scale: currentScale, translateX: tx, translateY: ty } = viewportRef.current;
            let spacing = BASE_DOT_SPACING * currentScale;
            if (!Number.isFinite(spacing) || spacing <= 0) {
                rafIdRef.current = null;
                return;
            }
            while (spacing < 10) {
                spacing *= 2;
            }

            // Single source of truth for dot grid origin — zero offset between base and reactive dots
            const offsetX = ((tx % spacing) + spacing) % spacing;
            const offsetY = ((ty % spacing) + spacing) % spacing;

            const startBaseCol = -1;
            const endBaseCol = Math.ceil((width - offsetX) / spacing) + 1;
            const startBaseRow = -1;
            const endBaseRow = Math.ceil((height - offsetY) / spacing) + 1;

            // 0. Smooth purpleish radial glow following the cursor (exact Drawply indigo-violet palette)
            const glow = glowRef.current;
            const prevFrame = lastFrameRef.current ?? now;
            const dtSec = Math.min(0.05, Math.max(0.001, (now - prevFrame) / 1000));
            lastFrameRef.current = now;

            if (glow.active) {
                const last = lastPointerRef.current;
                if (last) {
                    const lerp = 1 - Math.exp(-12 * dtSec);
                    glow.x += (last.x - glow.x) * lerp;
                    glow.y += (last.y - glow.y) * lerp;
                }
                const idleMs = last ? now - last.time : TRAIL_DURATION_MS;
                const targetAlpha = idleMs < 140 ? 1 : Math.max(0, 1 - (idleMs - 140) / (TRAIL_DURATION_MS * 0.9));
                const alphaLerp = 1 - Math.exp(-8 * dtSec);
                glow.alpha += (targetAlpha - glow.alpha) * alphaLerp;
                if (glow.alpha < 0.005 && targetAlpha === 0) {
                    glow.alpha = 0;
                    glow.active = false;
                }
            }

            if (!prefersReducedMotion && glow.alpha > 0.005) {
                const glowRadius = INFLUENCE_RADIUS * 1.9;
                const g = ctx.createRadialGradient(glow.x, glow.y, 0, glow.x, glow.y, glowRadius);
                g.addColorStop(0, `rgba(99, 102, 241, ${(0.18 * glow.alpha).toFixed(3)})`);
                g.addColorStop(0.45, `rgba(113, 42, 226, ${(0.09 * glow.alpha).toFixed(3)})`);
                g.addColorStop(1, "rgba(113, 42, 226, 0)");
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(glow.x, glow.y, glowRadius, 0, TWO_PI);
                ctx.fill();
            }

            // 1. Draw subtle base dot grid in one batched path
            ctx.fillStyle = "rgba(195, 192, 255, 0.13)";
            ctx.beginPath();
            for (let row = startBaseRow; row <= endBaseRow; row++) {
                const y = offsetY + row * spacing;
                for (let col = startBaseCol; col <= endBaseCol; col++) {
                    const x = offsetX + col * spacing;
                    ctx.moveTo(x + BASE_DOT_RADIUS, y);
                    ctx.arc(x, y, BASE_DOT_RADIUS, 0, TWO_PI);
                }
            }
            ctx.fill();

            if (prefersReducedMotion) {
                rafIdRef.current = null;
                return;
            }

            // 2. Prune expired trail points
            const cutoff = now - TRAIL_DURATION_MS;
            const trail = trailRef.current;
            while (trail.length > 0 && trail[0].time < cutoff) {
                trail.shift();
            }

            if (trail.length === 0) {
                if (glow.alpha > 0.005) {
                    rafIdRef.current = window.requestAnimationFrame(renderFrame);
                } else {
                    lastFrameRef.current = null;
                    rafIdRef.current = null;
                }
                return;
            }

            // 3. Draw reactive white dots over the EXACT same (offsetX + col * spacing, offsetY + row * spacing) coordinates
            let minX = Infinity;
            let minY = Infinity;
            let maxX = -Infinity;
            let maxY = -Infinity;
            const count = trail.length;
            const radiiSq = new Float32Array(count);
            const decays = new Float32Array(count);

            for (let i = 0; i < count; i++) {
                const p = trail[i];
                const ageFrac = Math.min(1, Math.max(0, (now - p.time) / TRAIL_DURATION_MS));
                const life = 1 - ageFrac;
                const r = INFLUENCE_RADIUS * (0.7 + 0.3 * life);
                radiiSq[i] = r * r;
                decays[i] = Math.pow(life, 1.35) * p.strength;

                if (p.x - r < minX) minX = p.x - r;
                if (p.y - r < minY) minY = p.y - r;
                if (p.x + r > maxX) maxX = p.x + r;
                if (p.y + r > maxY) maxY = p.y + r;
            }

            const startCol = Math.max(startBaseCol, Math.floor((minX - offsetX) / spacing));
            const endCol = Math.min(endBaseCol, Math.ceil((maxX - offsetX) / spacing));
            const startRow = Math.max(startBaseRow, Math.floor((minY - offsetY) / spacing));
            const endRow = Math.min(endBaseRow, Math.ceil((maxY - offsetY) / spacing));

            for (let row = startRow; row <= endRow; row++) {
                const dotY = offsetY + row * spacing;
                for (let col = startCol; col <= endCol; col++) {
                    const dotX = offsetX + col * spacing;
                    let intensity = 0;

                    for (let i = 0; i < count; i++) {
                        const p = trail[i];
                        const dx = dotX - p.x;
                        const dy = dotY - p.y;
                        const distSq = dx * dx + dy * dy;
                        const rSq = radiiSq[i];
                        if (distSq >= rSq) continue;

                        const norm = 1 - distSq / rSq;
                        const contrib = norm * norm * decays[i];
                        if (contrib > intensity) intensity = contrib;
                    }

                    if (intensity < 0.02) continue;

                    const clamped = intensity > 1 ? 1 : intensity;
                    const alpha = clamped * 0.78;
                    const radius = BASE_DOT_RADIUS + clamped * MAX_DOT_RADIUS_BOOST;
                    // Blend from soft violet-indigo to crisp lavender-white at peak intensity
                    const rCol = Math.round(168 + clamped * 68);
                    const gCol = Math.round(156 + clamped * 72);
                    const bCol = 255;

                    ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${alpha.toFixed(3)})`;
                    ctx.beginPath();
                    ctx.arc(dotX, dotY, radius, 0, TWO_PI);
                    ctx.fill();
                }
            }

            rafIdRef.current = window.requestAnimationFrame(renderFrame);
        };

        const ensureLoop = () => {
            if (rafIdRef.current === null) {
                rafIdRef.current = window.requestAnimationFrame(renderFrame);
            }
        };

        requestDrawRef.current = ensureLoop;

        const resize = () => {
            const rect = canvas.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const width = Math.max(0, rect.width);
            const height = Math.max(0, rect.height);
            sizeRef.current = { width, height, dpr };
            canvas.width = Math.max(1, Math.floor(width * dpr));
            canvas.height = Math.max(1, Math.floor(height * dpr));
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            renderFrame(performance.now());
        };

        const resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(canvas);
        resize();

        const pushPoint = (x: number, y: number, time: number, strength: number) => {
            const trail = trailRef.current;
            trail.push({ x, y, time, strength });
            if (trail.length > MAX_TRAIL_POINTS) {
                trail.splice(0, trail.length - MAX_TRAIL_POINTS);
            }
        };

        const handlePointerMove = (e: PointerEvent) => {
            if (prefersReducedMotion) return;
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const now = performance.now();
            const prev = lastPointerRef.current;

            if (!prev) {
                lastPointerRef.current = { x, y, time: now };
                glowRef.current.x = x;
                glowRef.current.y = y;
                glowRef.current.active = true;
                pushPoint(x, y, now, 0.92);
                ensureLoop();
                return;
            }

            if (!glowRef.current.active) {
                glowRef.current.x = x;
                glowRef.current.y = y;
                glowRef.current.active = true;
            }

            const dx = x - prev.x;
            const dy = y - prev.y;
            const dist = Math.hypot(dx, dy);
            if (dist < MIN_POINT_DISTANCE) return;

            const dt = Math.max(8, now - prev.time);
            const speed = Math.min(1, dist / (dt * 0.8));
            const strength = 0.8 + speed * 0.2;

            if (dist > INTERPOLATION_STEP) {
                const steps = Math.min(10, Math.floor(dist / INTERPOLATION_STEP));
                for (let s = 1; s < steps; s++) {
                    const t = s / steps;
                    pushPoint(
                        prev.x + dx * t,
                        prev.y + dy * t,
                        prev.time + (now - prev.time) * t,
                        strength * 0.94
                    );
                }
            }

            pushPoint(x, y, now, strength);
            lastPointerRef.current = { x, y, time: now };
            ensureLoop();
        };

        const handlePointerLeave = () => {
            lastPointerRef.current = null;
        };

        window.addEventListener("pointermove", handlePointerMove, { passive: true });
        document.addEventListener("pointerleave", handlePointerLeave);
        window.addEventListener("blur", handlePointerLeave);

        return () => {
            requestDrawRef.current = null;
            resizeObserver.disconnect();
            window.removeEventListener("pointermove", handlePointerMove);
            document.removeEventListener("pointerleave", handlePointerLeave);
            window.removeEventListener("blur", handlePointerLeave);
            if (rafIdRef.current !== null) {
                window.cancelAnimationFrame(rafIdRef.current);
                rafIdRef.current = null;
            }
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full z-0"
        />
    );
};

export default ReactiveDotGrid;
