"use client"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { applyColorOpacity, normalizeHex } from "@/lib/color"
import { cn } from "@/lib/utils"
import {
    commitHistory,
    deleteSelected,
    Shape,
    StrokeStyle,
    TextShape,
    updateShape,
    updateShapes,
} from "@/redux/slice/shapes"
import { useAppDispatch, useAppSelector } from "@/redux/store"
import {
    AlignCenter,
    AlignLeft,
    AlignRight,
    ArrowUpRight,
    Bold,
    Circle,
    Eye,
    EyeOff,
    Hash,
    Italic,
    Minus,
    Pencil,
    Plus,
    Square,
    Strikethrough,
    Trash2,
    Type,
    Underline,
} from "lucide-react"
import React, { memo, useCallback, useEffect, useMemo, useState } from "react"

interface Props {
    isOpen: boolean
}

const FONT_FAMILIES = [
    "Inter",
    "Plus Jakarta Sans",
    "JetBrains Mono",
    "Roboto",
    "Poppins",
    "Montserrat",
    "Open Sans",
    "Lato",
    "Playfair Display",
    "Merriweather",
    "Fira Code",
    "Georgia",
]

const QUICK_SWATCHES = [
    "#E4E1EE",
    "#0B0C14",
    "#1F202D",
    "#4F46E5",
    "#C3C0FF",
    "#7BD0FF",
    "#712AE2",
    "#FFB4AB",
]

const RADIUS_PRESETS = [0, 8, 16, 28]
const OPACITY_PRESETS = [
    { label: "10%", value: 0.1 },
    { label: "25%", value: 0.25 },
    { label: "50%", value: 0.5 },
    { label: "100%", value: 1 },
]

const STROKE_STYLES: Array<{ id: StrokeStyle; label: string }> = [
    { id: "solid", label: "Solid" },
    { id: "dashed", label: "Dash" },
    { id: "dotted", label: "Dot" },
]

function isValidHex(val: string): boolean {
    return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(val.trim())
}

function getHeaderMeta(shapes: Shape[]): { label: string; Icon: React.ElementType } {
    if (shapes.length === 0) return { label: "Properties", Icon: Square }
    if (shapes.length > 1) return { label: `${shapes.length} selected`, Icon: Square }
    const s = shapes[0]
    switch (s.type) {
        case "rect":
            return { label: "Rectangle", Icon: Square }
        case "ellipse":
            return { label: "Ellipse", Icon: Circle }
        case "frame":
            return { label: `Frame ${s.frameNumber}`, Icon: Hash }
        case "arrow":
            return { label: "Arrow", Icon: ArrowUpRight }
        case "line":
            return { label: "Line", Icon: Minus }
        case "freedraw":
            return { label: "Stroke", Icon: Pencil }
        case "text":
            return { label: "Text", Icon: Type }
        default:
            return { label: "Layer", Icon: Square }
    }
}

interface ColorRowProps {
    label: string
    color: string
    onColorChange: (hex: string, commit?: boolean) => void
    onCommit: () => void
    showSwatches?: boolean
}

const ColorInputRow = memo(({ label, color, onColorChange, onCommit, showSwatches = false }: ColorRowProps) => {
    const normalized = normalizeHex(color, "#e4e1ee")
    const [draft, setDraft] = useState(normalized.toUpperCase())

    useEffect(() => {
        setDraft(normalized.toUpperCase())
    }, [normalized])

    return (
        <div className="space-y-3">
            <div className="flex items-center gap-2.5">
                <label
                    className="relative w-8 h-8 shrink-0 rounded-full border border-[#A5B4FC]/28 shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_2px_10px_rgba(0,0,0,0.45)] cursor-pointer overflow-hidden transition-transform hover:scale-105"
                    title={`Pick ${label.toLowerCase()} color`}
                    style={{
                        backgroundImage:
                            "linear-gradient(45deg, #27273a 25%, transparent 25%), linear-gradient(-45deg, #27273a 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #27273a 75%), linear-gradient(-45deg, transparent 75%, #27273a 75%)",
                        backgroundSize: "8px 8px",
                        backgroundPosition: "0 0, 0 4px, 4px -4px, -4px 0",
                    }}
                >
                    <span
                        className="absolute inset-0 pointer-events-none"
                        style={{ backgroundColor: color || "transparent" }}
                    />
                    <input
                        type="color"
                        value={normalized}
                        onChange={(e) => onColorChange(e.target.value, false)}
                        onBlur={onCommit}
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                </label>

                <input
                    type="text"
                    value={draft}
                    onChange={(e) => {
                        const v = e.target.value
                        setDraft(v)
                        if (isValidHex(v)) {
                            onColorChange(v, false)
                        }
                    }}
                    onBlur={() => {
                        if (isValidHex(draft)) {
                            onColorChange(draft, true)
                        } else {
                            setDraft(normalized.toUpperCase())
                        }
                    }}
                    onKeyDown={(e) => {
                        e.stopPropagation()
                        if (e.key === "Enter" && isValidHex(draft)) {
                            onColorChange(draft, true)
                        }
                    }}
                    aria-label={`${label} hex color`}
                    className="flex-1 min-w-0 h-10 px-4 rounded-full bg-[#121126]/65 border border-[#A5B4FC]/14 hover:border-[#A5B4FC]/28 focus:border-[#C3C0FF]/45 focus:bg-[#191734]/75 outline-none text-[12px] font-mono uppercase tracking-[0.02em] text-[#F2F1FA] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-colors"
                />
            </div>

            {showSwatches && (
                <div className="flex items-center justify-between gap-1 px-0.5">
                    {QUICK_SWATCHES.map((hex) => {
                        const active = normalized === hex.toLowerCase()
                        return (
                            <button
                                key={hex}
                                type="button"
                                aria-label={`Set ${label.toLowerCase()} to ${hex}`}
                                title={hex}
                                onClick={() => onColorChange(hex, true)}
                                className={cn(
                                    "w-[22px] h-[22px] rounded-full border transition-transform hover:scale-110 cursor-pointer",
                                    active
                                        ? "border-[#E0E7FF] ring-2 ring-[#C3C0FF]/85 ring-offset-2 ring-offset-[#121124]"
                                        : "border-white/[0.16]"
                                )}
                                style={{ backgroundColor: hex }}
                            />
                        )
                    })}
                </div>
            )}
        </div>
    )
})
ColorInputRow.displayName = "ColorInputRow"

const SectionLabel = ({
    children,
    action,
    className,
}: {
    children: React.ReactNode
    action?: React.ReactNode
    className?: string
}) => (
    <div className={cn("flex items-center justify-between gap-2", className)}>
        <span className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-[#9A96B5]">
            {children}
        </span>
        {action}
    </div>
)

const NumericField = ({
    label,
    value,
    onChange,
    onCommit,
    min,
}: {
    label: string
    value: number
    onChange: (n: number) => void
    onCommit: () => void
    min?: number
}) => {
    const [draft, setDraft] = useState(String(Math.round(value)))

    useEffect(() => {
        setDraft(String(Math.round(value)))
    }, [value])

    return (
        <label className="flex items-center h-9 rounded-full bg-[#121126]/65 border border-[#A5B4FC]/14 hover:border-[#A5B4FC]/28 focus-within:border-[#C3C0FF]/45 focus-within:bg-[#191734]/75 px-3.5 gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-colors">
            <span className="text-[10.5px] font-mono text-[#8E8AA8] select-none">{label}</span>
            <input
                type="number"
                value={draft}
                min={min}
                onChange={(e) => {
                    const v = e.target.value
                    setDraft(v)
                    const num = Number.parseFloat(v)
                    if (Number.isFinite(num)) {
                        onChange(min !== undefined ? Math.max(min, num) : num)
                    }
                }}
                onBlur={() => {
                    const num = Number.parseFloat(draft)
                    if (Number.isFinite(num)) {
                        onChange(min !== undefined ? Math.max(min, num) : num)
                        onCommit()
                    } else {
                        setDraft(String(Math.round(value)))
                    }
                }}
                onKeyDown={(e) => {
                    e.stopPropagation()
                    if (e.key === "Enter") {
                        ;(e.target as HTMLInputElement).blur()
                    }
                }}
                className="w-full min-w-0 bg-transparent outline-none text-[12px] font-mono font-medium tabular-nums text-[#F4F3FA] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
        </label>
    )
}

const TextSideBar = ({ isOpen }: Props) => {
    const dispatch = useAppDispatch()
    const selectedMap = useAppSelector((state) => state.shapes.selected)
    const entities = useAppSelector((state) => state.shapes.shapes.entities)

    const liveSelectedList = useMemo<Shape[]>(() => {
        const ids = Object.keys(selectedMap)
        const list: Shape[] = []
        for (const id of ids) {
            const s = entities[id]
            if (s && s.type !== "generatedui" && s.type !== "frame") list.push(s)
        }
        return list
    }, [selectedMap, entities])

    const liveSelectedIds = useMemo(() => liveSelectedList.map((s) => s.id), [liveSelectedList])
    const visible = isOpen && liveSelectedList.length > 0

    // Keep the last rendered selection mounted during the exit slide so content
    // never flashes blank while gliding back off-screen to the right.
    const [cachedList, setCachedList] = useState<Shape[]>(liveSelectedList)
    useEffect(() => {
        if (liveSelectedList.length > 0) {
            setCachedList(liveSelectedList)
        }
    }, [liveSelectedList])

    const selectedList = liveSelectedList.length > 0 ? liveSelectedList : cachedList
    const selectedIds = liveSelectedIds
    const primary = selectedList[0]
    const isSingle = selectedList.length === 1

    const hasBoxGeom = selectedList.some(
        (s) => s.type === "rect" || s.type === "ellipse" || s.type === "frame"
    )
    const hasRadius = selectedList.some(
        (s) => s.type === "rect" || s.type === "frame" || s.type === "text"
    )
    const hasFill = selectedList.some(
        (s) =>
            s.type === "rect" ||
            s.type === "ellipse" ||
            s.type === "frame" ||
            s.type === "freedraw"
    )
    const hasStroke = selectedList.some((s) => s.type !== "text")
    const textShape = selectedList.find((s): s is TextShape => s.type === "text")

    const patchSelected = useCallback(
        (patch: Partial<Shape>, commit = false) => {
            if (selectedIds.length === 0) return
            if (selectedIds.length === 1) {
                // Uses existing updateShape reducer for single-selection edits
                // (also survives HMR without requiring a full store reload)
                dispatch(updateShape({ id: selectedIds[0], patch }))
            } else {
                dispatch(updateShapes({ ids: selectedIds, patch }))
            }
            if (commit) {
                dispatch(commitHistory())
            }
        },
        [dispatch, selectedIds]
    )

    const handleCommit = useCallback(() => {
        dispatch(commitHistory())
    }, [dispatch])

    const handleDelete = useCallback(() => {
        dispatch(deleteSelected())
        dispatch(commitHistory())
    }, [dispatch])

    const { label: headerLabel, Icon: HeaderIcon } = useMemo(
        () => getHeaderMeta(selectedList),
        [selectedList]
    )

    const currentOpacity = primary?.opacity ?? 1
    const currentFill =
        primary?.type === "frame"
            ? primary.fill === "rgba(255, 255, 255, 0.05)"
                ? "#0B0C14"
                : primary.fill
            : primary?.fill
    const fillEnabled = Boolean(currentFill && currentFill !== "transparent")
    const currentFillOpacity =
        primary?.fillOpacity ?? (primary?.type === "frame" && !fillEnabled ? 0.8 : 1)

    const strokeEnabled = Boolean(
        primary?.stroke && primary.stroke !== "transparent" && (primary.strokeWidth ?? 0) > 0
    )
    const currentStroke = strokeEnabled ? primary!.stroke : "#E4E1EE"
    const currentStrokeWidth = primary?.strokeWidth ?? 2
    const currentStrokeStyle: StrokeStyle = primary?.strokeStyle ?? "solid"
    const currentRadius =
        primary?.borderRadius ??
        (primary?.type === "frame" ? 14 : primary?.type === "rect" ? 8 : 4)

    const maxRadius =
        isSingle && (primary?.type === "rect" || primary?.type === "frame")
            ? Math.max(28, Math.round(Math.min(primary.w, primary.h) / 2))
            : 64

    const textBgEnabled = Boolean(textShape?.background && textShape.background !== "transparent")

    return (
        <aside
            aria-label="Shape properties"
            aria-hidden={!visible}
            onPointerDown={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
            style={{
                transform: visible
                    ? "translate3d(0px, 0px, 0px) scale(1)"
                    : "translate3d(calc(100% + 28px), 0px, 0px) scale(0.98)",
                transition: visible
                    ? "transform 300ms cubic-bezier(0.32, 0.72, 0, 1), opacity 220ms cubic-bezier(0.25, 0.1, 0.25, 1)"
                    : "transform 220ms cubic-bezier(0.32, 0, 0.67, 0), opacity 160ms cubic-bezier(0.32, 0, 0.67, 0)",
            }}
            className={cn(
                "fixed right-5 top-[148px] w-[276px] max-h-[calc(100vh-222px)] flex flex-col overflow-hidden rounded-[24px] border border-[#A5B4FC]/24 bg-gradient-to-b from-[#17152E]/62 via-[#0F0E1D]/68 to-[#090813]/78 backdrop-blur-2xl backdrop-saturate-[180%] shadow-[0_26px_68px_-16px_rgba(0,0,0,0.9),0_0_44px_-14px_rgba(124,58,237,0.3),inset_0_1px_0_rgba(255,255,255,0.22),inset_0_-1px_0_rgba(139,92,246,0.14),inset_0_0_28px_-14px_rgba(139,92,246,0.34)] z-50 will-change-transform [&_[data-slot=slider-track]]:h-[3px] [&_[data-slot=slider-track]]:bg-white/[0.11] [&_[data-slot=slider-range]]:bg-gradient-to-r [&_[data-slot=slider-range]]:from-[#6366F1] [&_[data-slot=slider-range]]:to-[#C3C0FF] [&_[data-slot=slider-thumb]]:size-3.5 [&_[data-slot=slider-thumb]]:border [&_[data-slot=slider-thumb]]:border-[#E0E7FF]/80 [&_[data-slot=slider-thumb]]:bg-[#F4F3FF] [&_[data-slot=slider-thumb]]:shadow-[0_0_10px_rgba(165,180,252,0.5),0_1px_4px_rgba(0,0,0,0.75)] [&_[data-slot=slider-thumb]]:hover:ring-[#A5B4FC]/35 [&_[data-slot=slider-thumb]]:focus-visible:ring-[#A5B4FC]/45",
                visible
                    ? "opacity-100 pointer-events-auto"
                    : "opacity-0 pointer-events-none"
            )}
        >
            {/* Liquid-glass top specular edge highlight */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-[#E0E7FF]/45 to-transparent"
            />
            {/* Subtle internal purple/indigo glass refraction */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden"
            >
                <div className="absolute -top-12 -right-10 w-44 h-36 rounded-full bg-[#8B5CF6]/[0.16] blur-2xl" />
                <div className="absolute top-1/2 -left-14 w-36 h-36 rounded-full bg-[#6366F1]/[0.11] blur-2xl" />
                <div className="absolute -bottom-12 -right-8 w-40 h-32 rounded-full bg-[#7C3AED]/[0.13] blur-2xl" />
            </div>

            {/* Header */}
            <div className="relative z-10 px-4 pt-3 pb-2 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#6366F1]/22 border border-[#A5B4FC]/28 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_2px_10px_rgba(99,102,241,0.2)]">
                        <HeaderIcon className="w-3.5 h-3.5 text-[#D8D4FF]" />
                    </span>
                    <span className="text-[15px] font-semibold tracking-[-0.015em] text-[#F2F1FA] truncate">
                        {headerLabel}
                    </span>
                </div>
                <button
                    type="button"
                    onClick={handleDelete}
                    title="Delete selected"
                    aria-label="Delete selected shape"
                    className="w-7 h-7 rounded-full flex items-center justify-center text-[#9A97B0] hover:text-rose-300 hover:bg-rose-500/14 transition-colors cursor-pointer"
                >
                    <Trash2 className="w-3.5 h-3.5" />
                </button>
            </div>

            {/* Scrollable sections (scrollbar hidden cleanly, no harsh dividers) */}
            <div className="relative z-10 flex-1 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden px-4 pb-3.5 space-y-3.5">
                {/* ─── LAYER / LAYOUT ─────────────────────────────────────── */}
                <div className="space-y-3">
                    {isSingle &&
                        hasBoxGeom &&
                        primary &&
                        (primary.type === "rect" ||
                            primary.type === "ellipse" ||
                            primary.type === "frame") && (
                            <div className="space-y-2">
                                <SectionLabel>Layout</SectionLabel>
                                <div className="grid grid-cols-2 gap-2">
                                    <NumericField
                                        label="X"
                                        value={primary.x}
                                        onChange={(x) => patchSelected({ x }, false)}
                                        onCommit={handleCommit}
                                    />
                                    <NumericField
                                        label="Y"
                                        value={primary.y}
                                        onChange={(y) => patchSelected({ y }, false)}
                                        onCommit={handleCommit}
                                    />
                                    <NumericField
                                        label="W"
                                        value={primary.w}
                                        min={8}
                                        onChange={(w) => patchSelected({ w }, false)}
                                        onCommit={handleCommit}
                                    />
                                    <NumericField
                                        label="H"
                                        value={primary.h}
                                        min={8}
                                        onChange={(h) => patchSelected({ h }, false)}
                                        onCommit={handleCommit}
                                    />
                                </div>
                            </div>
                        )}

                    <div className="space-y-2">
                        <div className="flex items-center justify-between text-[12px]">
                            <span className="font-medium text-[#C9C6DE]">Opacity</span>
                            <span className="font-mono font-semibold tabular-nums text-[#F2F1FA]">
                                {Math.round(currentOpacity * 100)}%
                            </span>
                        </div>
                        <Slider
                            value={[Math.round(currentOpacity * 100)]}
                            min={5}
                            max={100}
                            step={1}
                            onValueChange={([v]) => patchSelected({ opacity: v / 100 }, false)}
                            onValueCommit={handleCommit}
                            className="cursor-pointer py-1"
                        />
                    </div>
                </div>

                {/* ─── CORNER RADIUS ──────────────────────────────────────── */}
                {hasRadius && (
                    <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                            <SectionLabel>Corners</SectionLabel>
                            <span className="text-[12px] font-mono font-semibold tabular-nums text-[#F2F1FA]">
                                {Math.round(currentRadius)}px
                            </span>
                        </div>
                        <Slider
                            value={[Math.min(maxRadius, Math.round(currentRadius))]}
                            min={0}
                            max={maxRadius}
                            step={1}
                            onValueChange={([v]) => patchSelected({ borderRadius: v }, false)}
                            onValueCommit={handleCommit}
                            className="cursor-pointer py-1"
                        />
                        <div className="grid grid-cols-5 items-center rounded-full bg-[#0D0C1B]/65 border border-[#A5B4FC]/14 p-1 gap-0.5">
                            {RADIUS_PRESETS.map((r) => (
                                <button
                                    key={r}
                                    type="button"
                                    onClick={() => patchSelected({ borderRadius: r }, true)}
                                    className={cn(
                                        "h-7 rounded-full text-[11px] font-mono transition-all cursor-pointer border",
                                        Math.round(currentRadius) === r
                                            ? "bg-gradient-to-b from-[#6366F1]/32 to-[#4F46E5]/20 border-[#C3C0FF]/36 text-white font-semibold shadow-[0_2px_10px_rgba(0,0,0,0.45),0_0_14px_-4px_rgba(129,140,248,0.4),inset_0_1px_0_rgba(255,255,255,0.22)]"
                                            : "border-transparent text-[#9D99B8] hover:text-[#F2F1FA]"
                                    )}
                                >
                                    {r}
                                </button>
                            ))}
                            <button
                                type="button"
                                onClick={() => patchSelected({ borderRadius: maxRadius }, true)}
                                className={cn(
                                    "h-7 rounded-full text-[11px] font-medium transition-all cursor-pointer border",
                                    Math.round(currentRadius) >= maxRadius
                                        ? "bg-gradient-to-b from-[#6366F1]/32 to-[#4F46E5]/20 border-[#C3C0FF]/36 text-white font-semibold shadow-[0_2px_10px_rgba(0,0,0,0.45),0_0_14px_-4px_rgba(129,140,248,0.4),inset_0_1px_0_rgba(255,255,255,0.22)]"
                                        : "border-transparent text-[#9D99B8] hover:text-[#F2F1FA]"
                                )}
                            >
                                Pill
                            </button>
                        </div>
                    </div>
                )}

                {/* ─── FILL / BACKGROUND ──────────────────────────────────── */}
                {hasFill && (
                    <div className="space-y-2.5">
                        <SectionLabel
                            action={
                                <button
                                    type="button"
                                    onClick={() =>
                                        patchSelected(
                                            fillEnabled
                                                ? { fill: null }
                                                : { fill: "#4F46E5", fillOpacity: 0.25 },
                                            true
                                        )
                                    }
                                    title={fillEnabled ? "Remove fill" : "Add fill"}
                                    aria-label={fillEnabled ? "Remove fill" : "Add fill"}
                                    className="w-6 h-6 rounded-full flex items-center justify-center text-[#9A96B5] hover:text-white hover:bg-[#A5B4FC]/14 transition-colors cursor-pointer"
                                >
                                    {fillEnabled ? (
                                        <EyeOff className="w-3.5 h-3.5" />
                                    ) : (
                                        <Plus className="w-3.5 h-3.5" />
                                    )}
                                </button>
                            }
                        >
                            Fill
                        </SectionLabel>

                        {fillEnabled ? (
                            <>
                                <ColorInputRow
                                    label="Fill"
                                    color={applyColorOpacity(currentFill, currentFillOpacity)}
                                    onColorChange={(hex, commit) =>
                                        patchSelected({ fill: hex }, Boolean(commit))
                                    }
                                    onCommit={handleCommit}
                                    showSwatches
                                />

                                <div className="space-y-2 pt-0.5">
                                    <div className="flex items-center justify-between text-[12px]">
                                        <span className="font-medium text-[#C9C6DE]">Fill opacity</span>
                                        <span className="font-mono font-semibold tabular-nums text-[#F2F1FA]">
                                            {Math.round(currentFillOpacity * 100)}%
                                        </span>
                                    </div>
                                    <Slider
                                        value={[Math.round(currentFillOpacity * 100)]}
                                        min={0}
                                        max={100}
                                        step={1}
                                        onValueChange={([v]) =>
                                            patchSelected({ fillOpacity: v / 100 }, false)
                                        }
                                        onValueCommit={handleCommit}
                                        className="cursor-pointer py-1"
                                    />
                                    <div className="grid grid-cols-4 items-center rounded-full bg-[#0D0C1B]/65 border border-[#A5B4FC]/14 p-1 gap-0.5">
                                        {OPACITY_PRESETS.map((p) => (
                                            <button
                                                key={p.label}
                                                type="button"
                                                onClick={() =>
                                                    patchSelected({ fillOpacity: p.value }, true)
                                                }
                                                className={cn(
                                                    "h-6.5 rounded-full text-[10.5px] font-mono border transition-all cursor-pointer",
                                                    Math.abs(currentFillOpacity - p.value) < 0.02
                                                        ? "bg-gradient-to-b from-[#6366F1]/32 to-[#4F46E5]/20 border-[#C3C0FF]/36 text-white font-semibold shadow-[0_2px_10px_rgba(0,0,0,0.45),0_0_14px_-4px_rgba(129,140,248,0.4),inset_0_1px_0_rgba(255,255,255,0.22)]"
                                                        : "border-transparent text-[#9D99B8] hover:text-[#F2F1FA]"
                                                )}
                                            >
                                                {p.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </>
                        ) : (
                            <button
                                type="button"
                                onClick={() =>
                                    patchSelected({ fill: "#4F46E5", fillOpacity: 0.2 }, true)
                                }
                                className="w-full h-10 rounded-full border border-[#A5B4FC]/18 hover:border-[#C3C0FF]/38 bg-[#161430]/55 hover:bg-[#6366F1]/18 text-[12px] font-medium text-[#D6D3EA] hover:text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] transition-colors cursor-pointer"
                            >
                                + Add solid or glass fill
                            </button>
                        )}
                    </div>
                )}

                {/* ─── STROKE / BORDER ────────────────────────────────────── */}
                {hasStroke && (
                    <div className="space-y-3">
                        <SectionLabel
                            action={
                                <button
                                    type="button"
                                    onClick={() =>
                                        patchSelected(
                                            strokeEnabled
                                                ? { strokeWidth: 0, stroke: "transparent" }
                                                : { strokeWidth: 2, stroke: "#E4E1EE" },
                                            true
                                        )
                                    }
                                    title={strokeEnabled ? "Hide stroke" : "Show stroke"}
                                    aria-label={strokeEnabled ? "Hide stroke" : "Show stroke"}
                                    className="w-6 h-6 rounded-full flex items-center justify-center text-[#9A96B5] hover:text-white hover:bg-[#A5B4FC]/14 transition-colors cursor-pointer"
                                >
                                    {strokeEnabled ? (
                                        <Eye className="w-3.5 h-3.5" />
                                    ) : (
                                        <Plus className="w-3.5 h-3.5" />
                                    )}
                                </button>
                            }
                        >
                            Stroke
                        </SectionLabel>

                        {strokeEnabled ? (
                            <>
                                <ColorInputRow
                                    label="Stroke"
                                    color={currentStroke}
                                    onColorChange={(hex, commit) =>
                                        patchSelected({ stroke: hex }, Boolean(commit))
                                    }
                                    onCommit={handleCommit}
                                    showSwatches
                                />

                                <div className="space-y-2 pt-0.5">
                                    <div className="flex items-center justify-between text-[12px]">
                                        <span className="font-medium text-[#C9C6DE]">Width</span>
                                        <span className="font-mono font-semibold tabular-nums text-[#F2F1FA]">
                                            {currentStrokeWidth}px
                                        </span>
                                    </div>
                                    <Slider
                                        value={[currentStrokeWidth]}
                                        min={1}
                                        max={12}
                                        step={1}
                                        onValueChange={([v]) =>
                                            patchSelected({ strokeWidth: v }, false)
                                        }
                                        onValueCommit={handleCommit}
                                        className="cursor-pointer py-1"
                                    />
                                </div>

                                <div className="grid grid-cols-3 gap-0.5 p-1 rounded-full bg-[#0D0C1B]/65 border border-[#A5B4FC]/14">
                                    {STROKE_STYLES.map((st) => (
                                        <button
                                            key={st.id}
                                            type="button"
                                            onClick={() =>
                                                patchSelected({ strokeStyle: st.id }, true)
                                            }
                                            className={cn(
                                                "h-7 rounded-full text-[11px] font-medium transition-all cursor-pointer border",
                                                currentStrokeStyle === st.id
                                                    ? "bg-gradient-to-b from-[#6366F1]/32 to-[#4F46E5]/20 border-[#C3C0FF]/36 text-white font-semibold shadow-[0_2px_10px_rgba(0,0,0,0.45),0_0_14px_-4px_rgba(129,140,248,0.4),inset_0_1px_0_rgba(255,255,255,0.22)]"
                                                    : "border-transparent text-[#9D99B8] hover:text-[#F2F1FA]"
                                            )}
                                        >
                                            {st.label}
                                        </button>
                                    ))}
                                </div>
                            </>
                        ) : (
                            <button
                                type="button"
                                onClick={() =>
                                    patchSelected({ strokeWidth: 2, stroke: "#E4E1EE" }, true)
                                }
                                className="w-full h-10 rounded-full border border-[#A5B4FC]/18 hover:border-[#C3C0FF]/38 bg-[#161430]/55 hover:bg-[#6366F1]/18 text-[12px] font-medium text-[#D6D3EA] hover:text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] transition-colors cursor-pointer"
                            >
                                + Add border stroke
                            </button>
                        )}
                    </div>
                )}

                {/* ─── TYPOGRAPHY (TEXT SHAPES) ───────────────────────────── */}
                {textShape && (
                    <>
                        <div className="space-y-3">
                            <SectionLabel>Typography</SectionLabel>

                            <Select
                                value={textShape.fontFamily.split(",")[0].replace(/['"]/g, "")}
                                onValueChange={(v) =>
                                    patchSelected({ fontFamily: v }, true)
                                }
                            >
                                <SelectTrigger className="bg-[#121126]/65 border-[#A5B4FC]/14 hover:border-[#A5B4FC]/28 w-full text-[#F2F1FA] text-[12px] h-9 px-3.5 rounded-full focus:ring-0">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="bg-[#111022]/95 backdrop-blur-xl border-[#A5B4FC]/22 rounded-[16px]">
                                    {FONT_FAMILIES.map((font) => (
                                        <SelectItem
                                            key={font}
                                            value={font}
                                            className="text-[#E4E1EE] text-[12px] focus:bg-[#6366F1]/22 rounded-[10px]"
                                        >
                                            <span style={{ fontFamily: font }}>{font}</span>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            <ColorInputRow
                                label="Text"
                                color={textShape.fill || "#E4E1EE"}
                                onColorChange={(hex, commit) =>
                                    patchSelected({ fill: hex }, Boolean(commit))
                                }
                                onCommit={handleCommit}
                                showSwatches
                            />

                            <div className="space-y-2">
                                <div className="flex items-center justify-between text-[12px]">
                                    <span className="font-medium text-[#C9C6DE]">Size</span>
                                    <span className="font-mono font-semibold tabular-nums text-[#F2F1FA]">
                                        {textShape.fontSize}px
                                    </span>
                                </div>
                                <Slider
                                    value={[textShape.fontSize]}
                                    min={8}
                                    max={120}
                                    step={1}
                                    onValueChange={([v]) =>
                                        patchSelected({ fontSize: v }, false)
                                    }
                                    onValueCommit={handleCommit}
                                    className="cursor-pointer py-1"
                                />
                            </div>

                            <div className="space-y-2">
                                <div className="flex items-center justify-between text-[12px]">
                                    <span className="font-medium text-[#C9C6DE]">Weight</span>
                                    <span className="font-mono font-semibold tabular-nums text-[#F2F1FA]">
                                        {textShape.fontWeight}
                                    </span>
                                </div>
                                <Slider
                                    value={[textShape.fontWeight]}
                                    min={100}
                                    max={900}
                                    step={100}
                                    onValueChange={([v]) =>
                                        patchSelected({ fontWeight: v }, false)
                                    }
                                    onValueCommit={handleCommit}
                                    className="cursor-pointer py-1"
                                />
                            </div>

                            <div className="flex items-center justify-between gap-2">
                                <div className="flex gap-0.5 bg-[#0D0C1B]/65 p-1 rounded-full border border-[#A5B4FC]/14">
                                    {[
                                        {
                                            Icon: Bold,
                                            active: textShape.fontWeight >= 600,
                                            label: "Bold",
                                            toggle: () =>
                                                patchSelected(
                                                    { fontWeight: textShape.fontWeight >= 600 ? 400 : 700 },
                                                    true
                                                ),
                                        },
                                        {
                                            Icon: Italic,
                                            active: textShape.fontStyle === "italic",
                                            label: "Italic",
                                            toggle: () =>
                                                patchSelected(
                                                    {
                                                        fontStyle:
                                                            textShape.fontStyle === "italic"
                                                                ? "normal"
                                                                : "italic",
                                                    },
                                                    true
                                                ),
                                        },
                                        {
                                            Icon: Underline,
                                            active: textShape.textDecoration === "underline",
                                            label: "Underline",
                                            toggle: () =>
                                                patchSelected(
                                                    {
                                                        textDecoration:
                                                            textShape.textDecoration === "underline"
                                                                ? "none"
                                                                : "underline",
                                                    },
                                                    true
                                                ),
                                        },
                                        {
                                            Icon: Strikethrough,
                                            active: textShape.textDecoration === "line-through",
                                            label: "Strikethrough",
                                            toggle: () =>
                                                patchSelected(
                                                    {
                                                        textDecoration:
                                                            textShape.textDecoration === "line-through"
                                                                ? "none"
                                                                : "line-through",
                                                    },
                                                    true
                                                ),
                                        },
                                    ].map(({ Icon, active, label, toggle }) => (
                                        <button
                                            key={label}
                                            type="button"
                                            aria-label={label}
                                            onClick={toggle}
                                            className={cn(
                                                "w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer border",
                                                active
                                                    ? "bg-gradient-to-b from-[#6366F1]/32 to-[#4F46E5]/20 border-[#C3C0FF]/36 text-white shadow-[0_2px_10px_rgba(0,0,0,0.45),0_0_14px_-4px_rgba(129,140,248,0.4),inset_0_1px_0_rgba(255,255,255,0.22)]"
                                                    : "border-transparent text-[#9D99B8] hover:text-[#F2F1FA]"
                                            )}
                                        >
                                            <Icon className="w-3.5 h-3.5" />
                                        </button>
                                    ))}
                                </div>

                                <div className="flex gap-0.5 bg-[#0D0C1B]/65 p-1 rounded-full border border-[#A5B4FC]/14">
                                    {(
                                        [
                                            { id: "left", Icon: AlignLeft },
                                            { id: "center", Icon: AlignCenter },
                                            { id: "right", Icon: AlignRight },
                                        ] as const
                                    ).map(({ id, Icon }) => (
                                        <button
                                            key={id}
                                            type="button"
                                            aria-label={`Align ${id}`}
                                            onClick={() => patchSelected({ textAlign: id }, true)}
                                            className={cn(
                                                "w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer border",
                                                textShape.textAlign === id
                                                    ? "bg-gradient-to-b from-[#6366F1]/32 to-[#4F46E5]/20 border-[#C3C0FF]/36 text-white shadow-[0_2px_10px_rgba(0,0,0,0.45),0_0_14px_-4px_rgba(129,140,248,0.4),inset_0_1px_0_rgba(255,255,255,0.22)]"
                                                    : "border-transparent text-[#9D99B8] hover:text-[#F2F1FA]"
                                            )}
                                        >
                                            <Icon className="w-3.5 h-3.5" />
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Optional Boxy Background for Text */}
                        <div className="space-y-3">
                            <SectionLabel
                                action={
                                    <button
                                        type="button"
                                        onClick={() =>
                                            patchSelected(
                                                textBgEnabled
                                                    ? { background: null }
                                                    : {
                                                          background: "#181824",
                                                          backgroundOpacity: 0.8,
                                                          borderRadius: 6,
                                                      },
                                                true
                                            )
                                        }
                                        className="w-6 h-6 rounded-full flex items-center justify-center text-[#9A96B5] hover:text-white hover:bg-[#A5B4FC]/14 cursor-pointer"
                                        aria-label={textBgEnabled ? "Remove text background" : "Add text background"}
                                    >
                                        {textBgEnabled ? (
                                            <EyeOff className="w-3.5 h-3.5" />
                                        ) : (
                                            <Plus className="w-3.5 h-3.5" />
                                        )}
                                    </button>
                                }
                            >
                                Text Background
                            </SectionLabel>

                            {textBgEnabled ? (
                                <>
                                    <ColorInputRow
                                        label="Background"
                                        color={textShape.background || "#181824"}
                                        onColorChange={(hex, commit) =>
                                            patchSelected({ background: hex }, Boolean(commit))
                                        }
                                        onCommit={handleCommit}
                                    />
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between text-[12px]">
                                            <span className="font-medium text-[#C9C6DE]">Bg opacity</span>
                                            <span className="font-mono font-semibold tabular-nums text-[#F2F1FA]">
                                                {Math.round((textShape.backgroundOpacity ?? 1) * 100)}%
                                            </span>
                                        </div>
                                        <Slider
                                            value={[Math.round((textShape.backgroundOpacity ?? 1) * 100)]}
                                            min={0}
                                            max={100}
                                            step={1}
                                            onValueChange={([v]) =>
                                                patchSelected({ backgroundOpacity: v / 100 }, false)
                                            }
                                            onValueCommit={handleCommit}
                                            className="cursor-pointer py-1"
                                        />
                                    </div>
                                </>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() =>
                                        patchSelected(
                                            {
                                                background: "#181824",
                                                backgroundOpacity: 0.8,
                                                borderRadius: 6,
                                            },
                                            true
                                        )
                                    }
                                    className="w-full h-10 rounded-full border border-[#A5B4FC]/18 hover:border-[#C3C0FF]/38 bg-[#161430]/55 hover:bg-[#6366F1]/18 text-[12px] font-medium text-[#D6D3EA] hover:text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] transition-colors cursor-pointer"
                                >
                                    + Add text background
                                </button>
                            )}
                        </div>
                    </>
                )}
            </div>
        </aside>
    )
}

export default memo(TextSideBar)
