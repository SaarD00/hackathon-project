"use client"

import React, { useMemo, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"
import {
    Check,
    Copy,
    LayoutGrid,
    Loader2,
    Palette,
    Plus,
    Type,
    X,
} from "lucide-react"
import { MoodBoardImage, useMoodBoard, useStyleGuide } from "@/hooks/use-styles"
import { cn } from "@/lib/utils"

interface ColorSwatch {
    name: string
    roleClass: string
    hexColor: string
}

interface ColorSectionInput {
    title?: string
    swatches?: Array<{
        name: string
        hexColor: string
        description?: string
    }>
}

interface TypographyStyleInput {
    name: string
    fontFamily?: string
    fontSize?: string
    fontWeight?: string | number
    lineHeight?: string | number
    letterSpacing?: string
    description?: string
}

interface TypographySectionInput {
    title?: string
    styles?: TypographyStyleInput[]
}

interface DesignSystemViewProps {
    colorGuide?: Record<string, ColorSectionInput> | ColorSectionInput[] | null
    typographyGuide?: TypographySectionInput[] | null
    guideImages?: MoodBoardImage[] | null
}

const DEFAULT_TOKENS: ColorSwatch[] = [
    { name: "Background Deep", roleClass: "bg-background", hexColor: "#06060B" },
    { name: "Electric Indigo", roleClass: "bg-primary-container", hexColor: "#4F46E5" },
    { name: "Soft Lavender", roleClass: "bg-primary", hexColor: "#C3C0FF" },
    { name: "Neon Cyan", roleClass: "bg-tertiary", hexColor: "#7BD0FF" },
    { name: "Surface Low", roleClass: "bg-surface-container-low", hexColor: "#11111A" },
    { name: "Surface Container", roleClass: "bg-surface-container", hexColor: "#181824" },
    { name: "Violet Beam", roleClass: "bg-secondary-container", hexColor: "#712AE2" },
    { name: "Sky Deep", roleClass: "bg-tertiary-container", hexColor: "#00678C" },
]

function slugifyRole(name: string): string {
    return (
        "bg-" +
        name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")
    )
}

function getInkColor(hex: string): { text: string; muted: string; role: string } {
    const clean = hex.replace("#", "").trim()
    const full =
        clean.length === 3
            ? clean
                  .split("")
                  .map((c) => c + c)
                  .join("")
            : clean
    if (!/^[0-9a-f]{6}$/i.test(full)) {
        return { text: "#F2F1FA", muted: "rgba(242,241,250,0.68)", role: "rgba(242,241,250,0.72)" }
    }
    const r = Number.parseInt(full.slice(0, 2), 16) / 255
    const g = Number.parseInt(full.slice(2, 4), 16) / 255
    const b = Number.parseInt(full.slice(4, 6), 16) / 255
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
    if (lum > 0.52) {
        return { text: "#0B0A14", muted: "rgba(11,10,20,0.65)", role: "rgba(11,10,20,0.78)" }
    }
    return { text: "#F2F1FA", muted: "rgba(242,241,250,0.68)", role: "rgba(242,241,250,0.78)" }
}

const DesignSystemView = ({
    colorGuide,
    typographyGuide,
    guideImages,
}: DesignSystemViewProps) => {
    const [copiedHex, setCopiedHex] = useState<string | null>(null)
    const searchParams = useSearchParams()
    const projectId = searchParams.get("project") || ""
    const fileInputRef = useRef<HTMLInputElement | null>(null)

    const safeGuideImages = useMemo(
        () => (Array.isArray(guideImages) ? guideImages : []),
        [guideImages]
    )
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

    const extractedTokens = useMemo<ColorSwatch[]>(() => {
        if (!colorGuide) return []
        const sections = Array.isArray(colorGuide) ? colorGuide : Object.values(colorGuide)
        const out: ColorSwatch[] = []
        for (const sec of sections) {
            if (!sec?.swatches?.length) continue
            for (const sw of sec.swatches) {
                if (!sw?.hexColor) continue
                out.push({
                    name: sw.name,
                    roleClass: slugifyRole(sw.name),
                    hexColor: sw.hexColor.toUpperCase(),
                })
            }
        }
        return out
    }, [colorGuide])

    const tokens = extractedTokens.length > 0 ? extractedTokens : DEFAULT_TOKENS

    const extractedType = useMemo<TypographyStyleInput[]>(() => {
        if (!Array.isArray(typographyGuide)) return []
        return typographyGuide.flatMap((sec) => sec?.styles ?? []).filter((s) => Boolean(s?.name))
    }, [typographyGuide])

    const displayFamily = (
        extractedType[0]?.fontFamily?.split(",")[0] || "Plus Jakarta Sans"
    ).replace(/['"]/g, "")
    const bodyFamily = (
        extractedType.find((t) => /body|paragraph|regular/i.test(t.name))?.fontFamily?.split(",")[0] ||
        "Inter"
    ).replace(/['"]/g, "")
    const codeFamily = (
        extractedType.find((t) => /code|mono/i.test(t.name))?.fontFamily?.split(",")[0] ||
        "JetBrains Mono"
    ).replace(/['"]/g, "")

    const primaryContainerHex =
        tokens.find((t) => /primary-container|indigo|accent/i.test(t.roleClass))?.hexColor ?? "#4F46E5"
    const primaryHex =
        tokens.find((t) => t.roleClass === "bg-primary")?.hexColor ?? "#C3C0FF"
    const tertiaryHex =
        tokens.find((t) => t.roleClass === "bg-tertiary")?.hexColor ?? "#7BD0FF"

    const copyHex = async (hex: string) => {
        try {
            await navigator.clipboard.writeText(hex.toUpperCase())
            setCopiedHex(hex)
            window.setTimeout(() => {
                setCopiedHex((prev) => (prev === hex ? null : prev))
            }, 1300)
        } catch {
            // Clipboard unavailable
        }
    }

    const isUploading = images.some((img) => img.uploading)

    return (
        <main
            className="min-h-screen w-full bg-[#06060B] text-[#E4E1EE] pt-[84px] pb-20"
            style={{
                backgroundImage:
                    "radial-gradient(circle at 1px 1px, rgba(195, 192, 255, 0.08) 1px, transparent 0)",
                backgroundSize: "18px 18px",
            }}
        >
            <div className="mx-auto w-full max-w-[1160px] px-4 sm:px-6 space-y-10">
                {/* ─── 1. MOOD BOARD ────────────────────────────────────────── */}
                <section className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                            <h1 className="text-[16px] font-semibold tracking-[-0.015em] text-[#F2F1FA]">
                                Mood Board
                            </h1>
                            <p className="text-[13px] text-[#8E8BA3] mt-0.5">
                                Upload up to 10 reference images to generate this project&apos;s palette and type scale.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => void handleGenerateStyleGuide()}
                            disabled={isGenerating || isUploading || images.length === 0}
                            className="h-9 px-4 rounded-full inline-flex items-center gap-2 bg-[#ECEAF5] hover:bg-white disabled:bg-white/[0.08] disabled:text-[#6F6D82] disabled:cursor-not-allowed text-[#0A0A12] text-[12.5px] font-medium transition-colors cursor-pointer shrink-0"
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
                    </div>

                    <div
                        onDragEnter={handlerDrag}
                        onDragLeave={handlerDrag}
                        onDragOver={handlerDrag}
                        onDrop={handleDrop}
                        className={cn(
                            "rounded-[16px] border p-3 backdrop-blur-xl transition-colors",
                            dragActive
                                ? "border-[#C3C0FF]/55 bg-[#4F46E5]/10"
                                : "border-white/[0.08] bg-[#0B0B13]/85"
                        )}
                    >
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {images.map((image) => (
                                <div
                                    key={image.id}
                                    className="group relative aspect-[16/10] overflow-hidden rounded-[10px] border border-white/[0.08] bg-[#07070D]"
                                >
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={image.preview || image.url}
                                        alt="Mood board reference"
                                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                                    />
                                    {image.uploading && (
                                        <div className="absolute inset-0 flex items-center justify-center bg-black/55">
                                            <Loader2 className="w-4 h-4 text-[#C3C0FF] animate-spin" />
                                        </div>
                                    )}
                                    <button
                                        type="button"
                                        aria-label="Remove image"
                                        onClick={() => removeImage(image.id)}
                                        className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-black/75 border border-white/[0.14] text-white/85 opacity-0 group-hover:opacity-100 hover:bg-rose-500/80 transition-all cursor-pointer"
                                    >
                                        <X className="w-3 h-3" />
                                    </button>
                                </div>
                            ))}

                            {canAddMore && (
                                <button
                                    type="button"
                                    onClick={handleUploadClick}
                                    className={cn(
                                        "aspect-[16/10] rounded-[10px] border border-dashed border-white/[0.14] hover:border-white/[0.28] bg-[#11111A]/60 hover:bg-[#171724] flex flex-col items-center justify-center gap-1.5 text-[#9A97B0] hover:text-[#F2F1FA] transition-colors cursor-pointer",
                                        images.length === 0 && "col-span-2 sm:col-span-4 aspect-auto h-32"
                                    )}
                                >
                                    <Plus className="w-4 h-4" />
                                    <span className="text-[12px] font-medium">
                                        {images.length === 0 ? "Add reference images" : "Add"}
                                    </span>
                                </button>
                            )}
                        </div>

                        <input
                            ref={fileInputRef}
                            className="hidden"
                            onChange={hanndleFileInput}
                            multiple
                            type="file"
                            accept="image/*"
                        />
                    </div>
                </section>

                {/* ─── 2. COLOR ─────────────────────────────────────────────── */}
                <section className="space-y-4">
                    <div className="flex items-center gap-2">
                        <Palette className="w-4 h-4 text-[#C3C0FF]" />
                        <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[#F2F1FA]">
                            Color
                        </h2>
                        <span className="text-[13px] font-mono text-[#6F6D82] tabular-nums">
                            {tokens.length}
                        </span>
                    </div>

                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                        {tokens.map((swatch, idx) => {
                            const ink = getInkColor(swatch.hexColor)
                            const isCopied = copiedHex === swatch.hexColor
                            return (
                                <button
                                    key={`${swatch.roleClass}-${idx}`}
                                    type="button"
                                    onClick={() => void copyHex(swatch.hexColor)}
                                    className="group relative min-h-[118px] rounded-[12px] p-4 text-left border border-white/[0.08] flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 cursor-pointer"
                                    style={{ backgroundColor: swatch.hexColor, color: ink.text }}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="text-[14px] font-semibold tracking-[-0.01em] truncate leading-snug">
                                                {swatch.name}
                                            </p>
                                            <p
                                                className="text-[11px] font-mono mt-0.5"
                                                style={{ color: ink.muted }}
                                            >
                                                {isCopied ? "COPIED" : swatch.hexColor}
                                            </p>
                                        </div>
                                        {isCopied ? (
                                            <Check className="w-3.5 h-3.5 shrink-0 opacity-90" />
                                        ) : (
                                            <Copy className="w-3.5 h-3.5 shrink-0 opacity-0 group-hover:opacity-65 transition-opacity" />
                                        )}
                                    </div>
                                    <span
                                        className="text-[11px] font-mono truncate"
                                        style={{ color: ink.role }}
                                    >
                                        {swatch.roleClass}
                                    </span>
                                </button>
                            )
                        })}
                    </div>
                </section>

                {/* ─── 3. TYPOGRAPHY ────────────────────────────────────────── */}
                <section className="space-y-4">
                    <div className="flex items-center gap-2">
                        <Type className="w-4 h-4 text-[#C3C0FF]" />
                        <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[#F2F1FA]">
                            Typography
                        </h2>
                        <span className="text-[13px] font-mono text-[#6F6D82]">
                            3 Families
                        </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                        {/* Display / H1 */}
                        <div className="rounded-[14px] border border-white/[0.08] bg-[#0F0F17]/92 p-5 min-h-[220px] flex flex-col justify-between hover:border-white/[0.14] transition-colors">
                            <div>
                                <p className="text-[13px] font-semibold text-[#F2F1FA]">
                                    Display / H1
                                </p>
                                <p className="text-[11.5px] font-mono text-[#7E7B94] mt-0.5">
                                    {displayFamily} · 700
                                </p>
                            </div>
                            <p
                                className="text-[28px] font-bold tracking-[-0.03em] leading-[1.12] text-[#F2F1FA] my-5"
                                style={{ fontFamily: displayFamily }}
                            >
                                Design at the speed of thought.
                            </p>
                            <div className="flex items-end justify-between gap-2">
                                <span className="text-[11px] font-mono text-[#6F6D82]">
                                    60px / -1.8px
                                </span>
                                <span
                                    className="text-[36px] font-semibold leading-none tracking-[-0.03em] text-[#E4E1EE] select-none"
                                    style={{ fontFamily: displayFamily }}
                                >
                                    Aa
                                </span>
                            </div>
                        </div>

                        {/* Body & UI */}
                        <div className="rounded-[14px] border border-white/[0.08] bg-[#0F0F17]/92 p-5 min-h-[220px] flex flex-col justify-between hover:border-white/[0.14] transition-colors">
                            <div>
                                <p className="text-[13px] font-semibold text-[#F2F1FA]">
                                    Body &amp; UI
                                </p>
                                <p className="text-[11.5px] font-mono text-[#7E7B94] mt-0.5">
                                    {bodyFamily} · 400 / 500
                                </p>
                            </div>
                            <p
                                className="text-[14px] leading-[1.6] text-[#C7C4D8] my-5"
                                style={{ fontFamily: bodyFamily }}
                            >
                                Clean geometric legibility across dense inspector controls, floating pills, and spatial artboard labels.
                            </p>
                            <div className="flex items-end justify-between gap-2">
                                <span className="text-[11px] font-mono text-[#6F6D82]">
                                    14px / 22px
                                </span>
                                <span
                                    className="text-[36px] font-normal leading-none tracking-[-0.03em] text-[#E4E1EE] select-none"
                                    style={{ fontFamily: bodyFamily }}
                                >
                                    Aa
                                </span>
                            </div>
                        </div>

                        {/* Code SM */}
                        <div className="rounded-[14px] border border-white/[0.08] bg-[#0F0F17]/92 p-5 min-h-[220px] flex flex-col justify-between hover:border-white/[0.14] transition-colors">
                            <div>
                                <p className="text-[13px] font-semibold text-[#F2F1FA]">
                                    Code SM
                                </p>
                                <p className="text-[11.5px] font-mono text-[#7E7B94] mt-0.5">
                                    {codeFamily} · 400
                                </p>
                            </div>
                            <pre
                                className="my-5 text-[12px] leading-[1.6] text-[#C7C4D8] whitespace-pre-wrap"
                                style={{ fontFamily: codeFamily }}
                            >
                                <span className="text-[#9A97B0]">&lt;GlassCard token=</span>
                                <span className="text-[#C3C0FF]">&quot;primary&quot;</span>
                                <span className="text-[#9A97B0]">&gt;</span>
                                {"\n  "}Sync active{"\n"}
                                <span className="text-[#9A97B0]">&lt;/GlassCard&gt;</span>
                            </pre>
                            <div className="flex items-end justify-between gap-2">
                                <span className="text-[11px] font-mono text-[#6F6D82]">
                                    12px / 19px
                                </span>
                                <span
                                    className="text-[36px] font-normal leading-none tracking-[-0.03em] text-[#E4E1EE] select-none"
                                    style={{ fontFamily: codeFamily }}
                                >
                                    Aa
                                </span>
                            </div>
                        </div>
                    </div>
                </section>

                {/* ─── 4. COMPONENTS ────────────────────────────────────────── */}
                <section className="space-y-4">
                    <div className="flex items-center gap-2">
                        <LayoutGrid className="w-4 h-4 text-[#C3C0FF]" />
                        <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[#F2F1FA]">
                            Components
                        </h2>
                        <span className="text-[13px] font-mono text-[#6F6D82]">
                            3 Core
                        </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                        {/* Badge */}
                        <div className="rounded-[14px] border border-white/[0.08] bg-[#0F0F17]/92 p-5 min-h-[214px] flex flex-col justify-between hover:border-white/[0.14] transition-colors">
                            <div className="flex items-center justify-between text-[12.5px]">
                                <span className="font-semibold text-[#F2F1FA]">Badge</span>
                                <span className="text-[#6F6D82]">Feedback</span>
                            </div>
                            <div className="flex flex-col items-center justify-center gap-2.5 py-4">
                                <span className="inline-flex items-center gap-2 rounded-full bg-[#171724] border border-white/[0.09] px-3.5 py-1.5 text-[12px] font-medium text-[#E4E1EE]">
                                    <span
                                        className="w-1.5 h-1.5 rounded-full"
                                        style={{ backgroundColor: tertiaryHex }}
                                    />
                                    Drawply is now available
                                </span>
                                <span className="inline-flex items-center gap-2 rounded-full bg-[#171724] border border-white/[0.09] px-3.5 py-1.5 text-[12px] font-medium text-[#C3C0FF]">
                                    <span
                                        className="w-1.5 h-1.5 rounded-full"
                                        style={{ backgroundColor: primaryHex }}
                                    />
                                    3.1 Pro Active
                                </span>
                            </div>
                            <span className="text-[11px] font-mono text-[#6F6D82]">
                                rounded-full · glass
                            </span>
                        </div>

                        {/* Button */}
                        <div className="rounded-[14px] border border-white/[0.08] bg-[#0F0F17]/92 p-5 min-h-[214px] flex flex-col justify-between hover:border-white/[0.14] transition-colors">
                            <div className="flex items-center justify-between text-[12.5px]">
                                <span className="font-semibold text-[#F2F1FA]">Button</span>
                                <span className="text-[#6F6D82]">Actions</span>
                            </div>
                            <div className="space-y-3 py-3">
                                <div className="grid grid-cols-2 gap-2.5">
                                    <div className="space-y-1">
                                        <span className="block text-[10.5px] font-mono text-[#6F6D82]">
                                            Default
                                        </span>
                                        <button
                                            type="button"
                                            className="w-full h-9 rounded-[8px] text-[12px] font-medium text-white cursor-pointer transition-opacity hover:opacity-90"
                                            style={{ backgroundColor: primaryContainerHex }}
                                        >
                                            Start Building
                                        </button>
                                    </div>
                                    <div className="space-y-1">
                                        <span className="block text-[10.5px] font-mono text-[#6F6D82]">
                                            Secondary
                                        </span>
                                        <button
                                            type="button"
                                            className="w-full h-9 rounded-[8px] text-[12px] font-medium text-[#E4E1EE] bg-[#191926] border border-white/[0.1] hover:bg-[#222232] cursor-pointer transition-colors"
                                        >
                                            View Docs
                                        </button>
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <span className="block text-[10.5px] font-mono text-[#6F6D82]">
                                        Disabled
                                    </span>
                                    <button
                                        type="button"
                                        disabled
                                        className="h-9 px-4 rounded-[8px] text-[12px] font-medium text-[#5E5C70] bg-[#13131E] border border-white/[0.05] cursor-not-allowed"
                                    >
                                        Start Building
                                    </button>
                                </div>
                            </div>
                            <span className="text-[11px] font-mono text-[#6F6D82]">
                                rounded-md · 120ms ease-out
                            </span>
                        </div>

                        {/* Card */}
                        <div className="rounded-[14px] border border-white/[0.08] bg-[#0F0F17]/92 p-5 min-h-[214px] flex flex-col justify-between hover:border-white/[0.14] transition-colors">
                            <div className="flex items-center justify-between text-[12.5px]">
                                <span className="font-semibold text-[#F2F1FA]">Card</span>
                                <span className="text-[#6F6D82]">Containment</span>
                            </div>
                            <div className="rounded-[10px] bg-[#0A0A12] border border-white/[0.08] p-4 my-3 space-y-1.5">
                                <p className="text-[13px] font-semibold text-[#F2F1FA]">
                                    Zero-friction sync
                                </p>
                                <p
                                    className="text-[10px] font-mono uppercase tracking-[0.08em]"
                                    style={{ color: primaryHex }}
                                >
                                    AST-DRIVEN
                                </p>
                                <p className="text-[12px] text-[#8E8BA3] leading-relaxed">
                                    Every visual adjustment compiles to clean React and Tailwind JSX in real time.
                                </p>
                            </div>
                            <span className="text-[11px] font-mono text-[#6F6D82]">
                                backdrop-blur · 1px specular
                            </span>
                        </div>
                    </div>
                </section>
            </div>
        </main>
    )
}

export default DesignSystemView
