"use client"

import React, { useMemo, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"
import {
    Check,
    ChevronUp,
    Copy,
    Loader2,
    Plus,
    Upload,
    X,
} from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { MoodBoardImage, useMoodBoard, useStyleGuide } from "@/hooks/use-styles"
import { cn } from "@/lib/utils"

interface ColorSwatchItem {
    name: string
    hexColor: string
    description?: string
}

interface ColorSectionItem {
    title: string
    swatches: ColorSwatchItem[]
}

interface TypographyStyleItem {
    name: string
    fontFamily?: string
    fontSize?: string
    fontWeight?: string | number
    lineHeight?: string | number
    letterSpacing?: string
    description?: string
}

interface TypographySectionItem {
    title: string
    styles: TypographyStyleItem[]
}

type Props = {
    colorGuide?: Record<string, ColorSectionItem> | ColorSectionItem[] | null
    typoGraphyGuide?: TypographySectionItem[] | null
    guideImages?: MoodBoardImage[] | null
}

function clampPreviewFontSize(raw?: string): string {
    if (!raw) return "14px"
    const num = Number.parseFloat(raw)
    if (!Number.isFinite(num)) return "14px"
    const px = raw.trim().endsWith("rem") ? num * 16 : num
    const clamped = Math.max(12, Math.min(26, px))
    return `${clamped}px`
}

function extractSections(colorGuide: Props["colorGuide"]): ColorSectionItem[] {
    if (!colorGuide) return []
    const values = Array.isArray(colorGuide) ? colorGuide : Object.values(colorGuide)
    return values.filter(
        (sec): sec is ColorSectionItem =>
            Boolean(sec && Array.isArray(sec.swatches) && sec.swatches.length > 0)
    )
}

const DEFAULT_DOTS = ["#6366F1", "#A78BFA", "#7BD0FF"]

const StyleGuideMenu = ({ colorGuide, typoGraphyGuide, guideImages }: Props) => {
    const [open, setOpen] = useState(false)
    const [activeTab, setActiveTab] = useState<"colours" | "typography" | "moodboard">("colours")
    const [copiedHex, setCopiedHex] = useState<string | null>(null)

    const searchParams = useSearchParams()
    const projectId = searchParams.get("project") || ""
    const fileInputRef = useRef<HTMLInputElement | null>(null)

    const safeGuideImages = useMemo(() => (Array.isArray(guideImages) ? guideImages : []), [guideImages])
    const {
        images,
        removeImage,
        handlerDrag,
        handleDrop,
        hanndleFileInput,
        dragActive,
        canAddMore,
    } = useMoodBoard(safeGuideImages)

    const { handleGenerateStyleGuide, isGenerating, handleUploadClick } = useStyleGuide(
        projectId,
        images,
        fileInputRef
    )

    const colorSections = useMemo(() => extractSections(colorGuide), [colorGuide])
    const allSwatches = useMemo(
        () => colorSections.flatMap((s) => s.swatches),
        [colorSections]
    )

    const typographySections = useMemo(
        () => (Array.isArray(typoGraphyGuide) ? typoGraphyGuide.filter((s) => s?.styles?.length) : []),
        [typoGraphyGuide]
    )
    const allTypographyStyles = useMemo(
        () => typographySections.flatMap((s) => s.styles.map((style) => ({ ...style, sectionTitle: s.title }))),
        [typographySections]
    )

    const activeFontFamily = (
        allTypographyStyles[0]?.fontFamily?.split(",")[0] || "Inter"
    ).replace(/['"]/g, "")

    const triggerDots = useMemo(() => {
        const picked = allSwatches
            .map((s) => s.hexColor)
            .filter((hex) => /^#[0-9a-f]{3,8}$/i.test(hex))
            .slice(0, 3)
        return picked.length >= 3 ? picked : DEFAULT_DOTS
    }, [allSwatches])

    const handleCopyHex = async (hex: string) => {
        try {
            await navigator.clipboard.writeText(hex.toUpperCase())
            setCopiedHex(hex)
            window.setTimeout(() => {
                setCopiedHex((prev) => (prev === hex ? null : prev))
            }, 1200)
        } catch {
            // Clipboard unavailable
        }
    }

    const isUploading = images.some((img) => img.uploading)

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    aria-label="Open Style Guide"
                    className="relative overflow-hidden inline-flex h-11 items-center gap-2.5 rounded-full px-3.5 backdrop-blur-2xl backdrop-saturate-[180%] bg-gradient-to-b from-[#17152E]/58 via-[#0F0E1D]/64 to-[#090813]/74 border border-[#A5B4FC]/22 shadow-[0_20px_52px_-16px_rgba(0,0,0,0.85),0_0_32px_-14px_rgba(124,58,237,0.3),inset_0_1px_0_rgba(255,255,255,0.22),inset_0_-1px_0_rgba(139,92,246,0.14),inset_0_0_24px_-14px_rgba(139,92,246,0.3)] text-[#F2F1FA]/92 hover:text-white hover:border-[#C3C0FF]/36 hover:shadow-[0_22px_56px_-14px_rgba(0,0,0,0.9),0_0_36px_-10px_rgba(124,58,237,0.42),inset_0_1px_0_rgba(255,255,255,0.28)] transition-all duration-200 cursor-pointer select-none"
                >
                    <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-[#E0E7FF]/50 to-transparent"
                    />
                    <span className="relative z-10 flex items-center -space-x-1" aria-hidden="true">
                        {triggerDots.map((hex, i) => (
                            <span
                                key={`${hex}-${i}`}
                                className="w-3 h-3 rounded-full ring-[1.5px] ring-[#0F0E1D]/90"
                                style={{ backgroundColor: hex }}
                            />
                        ))}
                    </span>

                    <span className="relative z-10 text-[13px] font-medium tracking-[-0.01em] whitespace-nowrap">
                        Style Guide
                    </span>

                    <ChevronUp
                        className={cn(
                            "relative z-10 w-3.5 h-3.5 text-[#C7C4D8]/70 transition-transform duration-200",
                            open && "rotate-180"
                        )}
                    />
                </button>
            </PopoverTrigger>

            <PopoverContent
                align="start"
                sideOffset={14}
                className="relative w-[min(calc(100vw-2.5rem),460px)] p-0 overflow-hidden rounded-[20px] border border-[#A5B4FC]/24 bg-gradient-to-b from-[#17152E]/68 via-[#0F0E1D]/74 to-[#090813]/82 backdrop-blur-2xl backdrop-saturate-[180%] shadow-[0_28px_72px_-16px_rgba(0,0,0,0.92),0_0_46px_-16px_rgba(124,58,237,0.32),inset_0_1px_0_rgba(255,255,255,0.24),inset_0_-1px_0_rgba(139,92,246,0.14),inset_0_0_28px_-14px_rgba(139,92,246,0.28)] text-[#F2F1FA]"
            >
                {/* Optical liquid-glass top specular rim & subtle diagonal sheen */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-[#E0E7FF]/55 to-transparent"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.06] via-transparent to-[#6366F1]/[0.05]"
                />

                <Tabs
                    value={activeTab}
                    onValueChange={(v) => setActiveTab(v as "colours" | "typography" | "moodboard")}
                    className="relative z-10 w-full flex flex-col"
                >
                    {/* Minimal underline header */}
                    <div className="px-4.5 pt-3.5 border-b border-[#A5B4FC]/14 flex items-center justify-between gap-4">
                        <span className="text-[13px] font-medium tracking-[-0.01em] text-[#F2F1FA] pb-3">
                            Style Guide
                        </span>

                        <TabsList className="h-auto bg-transparent p-0 flex items-center gap-4">
                            <TabsTrigger
                                value="colours"
                                className="relative rounded-none bg-transparent px-0 pb-3 pt-0 text-[12px] font-medium text-[#9A97B0] data-[state=active]:bg-transparent data-[state=active]:text-[#F2F1FA] data-[state=active]:shadow-none hover:text-[#D8D4FF] after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:h-[1.5px] after:bg-[#A5B4FC] after:opacity-0 data-[state=active]:after:opacity-100 transition-colors cursor-pointer"
                            >
                                Colors
                            </TabsTrigger>
                            <TabsTrigger
                                value="typography"
                                className="relative rounded-none bg-transparent px-0 pb-3 pt-0 text-[12px] font-medium text-[#9A97B0] data-[state=active]:bg-transparent data-[state=active]:text-[#F2F1FA] data-[state=active]:shadow-none hover:text-[#D8D4FF] after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:h-[1.5px] after:bg-[#A5B4FC] after:opacity-0 data-[state=active]:after:opacity-100 transition-colors cursor-pointer"
                            >
                                Type
                            </TabsTrigger>
                            <TabsTrigger
                                value="moodboard"
                                className="relative rounded-none bg-transparent px-0 pb-3 pt-0 text-[12px] font-medium text-[#9A97B0] data-[state=active]:bg-transparent data-[state=active]:text-[#F2F1FA] data-[state=active]:shadow-none hover:text-[#D8D4FF] after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:h-[1.5px] after:bg-[#A5B4FC] after:opacity-0 data-[state=active]:after:opacity-100 transition-colors cursor-pointer"
                            >
                                Board
                            </TabsTrigger>
                        </TabsList>
                    </div>

                    {/* Body */}
                    <div className="max-h-[min(420px,calc(100vh-13rem))] overflow-y-auto overflow-x-hidden">
                        {/* ─── COLORS ─────────────────────────────────────── */}
                        <TabsContent value="colours" className="mt-0 p-4 space-y-5">
                            {colorSections.length === 0 ? (
                                <div className="py-10 px-4 text-center space-y-3">
                                    <p className="text-[13px] font-medium text-zinc-200">
                                        No colors yet
                                    </p>
                                    <p className="text-[12px] text-zinc-500 max-w-[260px] mx-auto leading-relaxed">
                                        Upload reference images in Board to extract your palette.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab("moodboard")}
                                        className="mt-1 inline-flex items-center rounded-lg bg-white/[0.08] hover:bg-white/[0.13] border border-white/[0.1] px-3 py-1.5 text-[12px] font-medium text-zinc-100 transition-colors cursor-pointer"
                                    >
                                        Open Board
                                    </button>
                                </div>
                            ) : (
                                <>
                                    {/* Clean glass palette bar */}
                                    <div className="flex h-7 w-full overflow-hidden rounded-[9px] border border-white/[0.12] shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]">
                                        {allSwatches.slice(0, 14).map((swatch, idx) => (
                                            <button
                                                key={`${swatch.hexColor}-${idx}`}
                                                type="button"
                                                onClick={() => void handleCopyHex(swatch.hexColor)}
                                                title={`${swatch.name} · ${swatch.hexColor}`}
                                                className="flex-1 h-full cursor-pointer transition-opacity hover:opacity-85"
                                                style={{ backgroundColor: swatch.hexColor }}
                                            />
                                        ))}
                                    </div>

                                    {colorSections.map((section, sIdx) => (
                                        <div key={`${section.title}-${sIdx}`} className="space-y-1.5">
                                            <h3 className="text-[11px] font-medium text-[#9A97B0] px-1">
                                                {section.title}
                                            </h3>
                                            <div className="divide-y divide-[#A5B4FC]/10 border-y border-[#A5B4FC]/10">
                                                {section.swatches.map((swatch, idx) => {
                                                    const isCopied = copiedHex === swatch.hexColor
                                                    return (
                                                        <button
                                                            key={`${swatch.name}-${idx}`}
                                                            type="button"
                                                            onClick={() => void handleCopyHex(swatch.hexColor)}
                                                            className="group w-full flex items-center justify-between gap-3 py-2.5 px-1.5 text-left hover:bg-[#8B5CF6]/[0.08] rounded-[6px] transition-colors cursor-pointer"
                                                        >
                                                            <div className="flex items-center gap-2.5 min-w-0">
                                                                <span
                                                                    className="w-6 h-6 shrink-0 rounded-[7px] border border-white/[0.16] shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]"
                                                                    style={{ backgroundColor: swatch.hexColor }}
                                                                />
                                                                <span className="text-[12.5px] text-[#F2F1FA]/92 truncate">
                                                                    {swatch.name}
                                                                </span>
                                                            </div>
                                                            <div className="flex items-center gap-1.5 shrink-0">
                                                                <span className="text-[11px] font-mono uppercase text-[#9A97B0] group-hover:text-[#E4E1EE] transition-colors">
                                                                    {isCopied ? "Copied" : swatch.hexColor}
                                                                </span>
                                                                {isCopied ? (
                                                                    <Check className="w-3 h-3 text-emerald-300" />
                                                                ) : (
                                                                    <Copy className="w-3 h-3 text-[#7E7B94] opacity-0 group-hover:opacity-100 transition-opacity" />
                                                                )}
                                                            </div>
                                                        </button>
                                                    )
                                                })}
                                            </div>
                                        </div>
                                    ))}
                                </>
                            )}
                        </TabsContent>

                        {/* ─── TYPOGRAPHY ─────────────────────────────────── */}
                        <TabsContent value="typography" className="mt-0 p-4 space-y-4">
                            {allTypographyStyles.length === 0 ? (
                                <div className="py-10 px-4 text-center space-y-3">
                                    <p className="text-[13px] font-medium text-zinc-200">
                                        No type styles yet
                                    </p>
                                    <p className="text-[12px] text-zinc-500 max-w-[260px] mx-auto leading-relaxed">
                                        Generate a style guide from your Board to load type scales.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab("moodboard")}
                                        className="mt-1 inline-flex items-center rounded-lg bg-white/[0.08] hover:bg-white/[0.13] border border-white/[0.1] px-3 py-1.5 text-[12px] font-medium text-zinc-100 transition-colors cursor-pointer"
                                    >
                                        Open Board
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <div className="flex items-baseline justify-between border-b border-[#A5B4FC]/14 pb-2.5">
                                        <span className="text-[15.5px] font-medium tracking-[-0.01em] text-[#F2F1FA]">
                                            {activeFontFamily}
                                        </span>
                                        <span className="text-[11px] font-mono text-[#9A97B0] tabular-nums">
                                            {allTypographyStyles.length} styles
                                        </span>
                                    </div>

                                    <div className="divide-y divide-[#A5B4FC]/10">
                                        {allTypographyStyles.map((style, idx) => (
                                            <div
                                                key={`${style.sectionTitle}-${style.name}-${idx}`}
                                                className="py-3 first:pt-1 last:pb-1 space-y-1"
                                            >
                                                <div className="flex items-center justify-between gap-2 text-[11px]">
                                                    <span className="font-medium text-[#C7C4D8]">
                                                        {style.name}
                                                    </span>
                                                    <span className="font-mono text-[#85829D] tabular-nums">
                                                        {style.fontSize || "16px"} / {style.fontWeight || "400"}
                                                        {style.lineHeight ? ` / ${style.lineHeight}` : ""}
                                                    </span>
                                                </div>
                                                <p
                                                    className="text-[#F2F1FA]/92 break-words leading-snug"
                                                    style={{
                                                        fontFamily: style.fontFamily,
                                                        fontSize: clampPreviewFontSize(style.fontSize),
                                                        fontWeight: style.fontWeight,
                                                        lineHeight: style.lineHeight,
                                                        letterSpacing: style.letterSpacing,
                                                    }}
                                                >
                                                    The quick brown fox jumps over the lazy dog
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </>
                            )}
                        </TabsContent>

                        {/* ─── MOOD BOARD ─────────────────────────────────── */}
                        <TabsContent value="moodboard" className="mt-0 p-4 space-y-3.5">
                            <div
                                onDragEnter={handlerDrag}
                                onDragLeave={handlerDrag}
                                onDragOver={handlerDrag}
                                onDrop={handleDrop}
                                className={cn(
                                    "rounded-lg border border-dashed transition-colors",
                                    dragActive
                                        ? "border-[#818CF8] bg-[#6366F1]/10"
                                        : "border-white/[0.12] bg-transparent",
                                    images.length > 0 ? "p-2.5" : "p-8"
                                )}
                            >
                                {images.length === 0 ? (
                                    <div className="text-center space-y-3">
                                        <p className="text-[13px] font-medium text-zinc-200">
                                            Drop reference images
                                        </p>
                                        <p className="text-[12px] text-zinc-500">
                                            Up to 10 images (PNG, JPG, WebP)
                                        </p>
                                        <button
                                            type="button"
                                            onClick={handleUploadClick}
                                            className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.1] px-3 py-1.5 text-[12px] font-medium text-zinc-100 transition-colors cursor-pointer"
                                        >
                                            <Upload className="w-3.5 h-3.5 text-zinc-400" />
                                            Upload
                                        </button>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-3 gap-2">
                                        {images.map((image) => (
                                            <div
                                                key={image.id}
                                                className="group relative aspect-[4/3] overflow-hidden rounded-md border border-white/[0.08] bg-zinc-950"
                                            >
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img
                                                    src={image.preview || image.url}
                                                    alt="Reference"
                                                    className="h-full w-full object-cover"
                                                />
                                                {image.uploading && (
                                                    <div className="absolute inset-0 flex items-center justify-center bg-black/55">
                                                        <Loader2 className="w-4 h-4 text-zinc-200 animate-spin" />
                                                    </div>
                                                )}
                                                <button
                                                    type="button"
                                                    aria-label="Remove image"
                                                    onClick={() => removeImage(image.id)}
                                                    className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded bg-black/75 text-zinc-300 opacity-0 group-hover:opacity-100 hover:text-white transition-opacity cursor-pointer"
                                                >
                                                    <X className="w-3 h-3" />
                                                </button>
                                            </div>
                                        ))}

                                        {canAddMore && (
                                            <button
                                                type="button"
                                                onClick={handleUploadClick}
                                                aria-label="Add reference image"
                                                className="aspect-[4/3] rounded-md border border-dashed border-white/[0.14] hover:border-white/[0.28] hover:bg-white/[0.03] flex items-center justify-center text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer"
                                            >
                                                <Plus className="w-4 h-4" />
                                            </button>
                                        )}
                                    </div>
                                )}

                                <input
                                    ref={fileInputRef}
                                    className="hidden"
                                    onChange={hanndleFileInput}
                                    multiple
                                    type="file"
                                    accept="image/*"
                                />
                            </div>

                            <button
                                type="button"
                                onClick={() => void handleGenerateStyleGuide()}
                                disabled={isGenerating || isUploading || images.length === 0}
                                className="w-full h-9.5 rounded-[12px] inline-flex items-center justify-center gap-2 bg-[#ECEAF7] hover:bg-white disabled:bg-white/[0.08] disabled:text-[#85829D] disabled:cursor-not-allowed text-[#0A0914] text-[12.5px] font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] transition-colors cursor-pointer"
                            >
                                {isGenerating ? (
                                    <>
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        Generating…
                                    </>
                                ) : (
                                    "Generate style guide"
                                )}
                            </button>
                        </TabsContent>
                    </div>

                    {/* Quiet glass footer */}
                    <div className="px-4.5 py-2.5 border-t border-[#A5B4FC]/12 bg-black/15 flex items-center justify-between text-[11px] text-[#9A97B0]">
                        <span>
                            {activeTab === "colours"
                                ? `${allSwatches.length} color tokens · click to copy`
                                : activeTab === "typography"
                                    ? "Sizes clamped for preview"
                                    : `${images.length} of 10 images`}
                        </span>
                    </div>
                </Tabs>
            </PopoverContent>
        </Popover>
    )
}

export default StyleGuideMenu
