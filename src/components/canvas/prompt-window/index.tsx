"use client"
import React, { useState, useEffect, useRef } from 'react'
import { Plus, Mic, ArrowUp, ChevronDown, Loader2, Check, Layers, Sparkles, X, ImagePlus } from 'lucide-react'
import { useSearchParams } from 'next/navigation'
import { useMutation } from 'convex/react'
import { nanoid } from '@reduxjs/toolkit'
import { api } from '../../../../convex/_generated/api'
import { Id } from '../../../../convex/_generated/dataModel'
import { useCanvas, useFrame } from '@/hooks/use-canvas'
import { getAnnotationsOverBounds } from '@/lib/frame-snapshot'
import { useAppDispatch } from '@/redux/store'
import { addChatMessage, updateChatMessage, ChatModel } from '@/redux/slice/chat'

const PromptWindow = () => {
    const dispatch = useAppDispatch()
    const searchParams = useSearchParams()
    const projectId = searchParams.get('project')
    const addMessageMutation = useMutation(api.chat.addMessage)
    const updateMessageMutation = useMutation(api.chat.updateMessage)
    const { selectedShapes, shapes } = useCanvas()
    const [inputValue, setInputValue] = useState('')
    const [selectedModel, setSelectedModel] = useState<ChatModel>('3.1 Pro')
    const [isDropdownOpen, setIsDropdownOpen] = useState(false)
    const [manualExpand, setManualExpand] = useState(false)
    const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0 })
    const [eyeMood, setEyeMood] = useState<'happy' | 'open' | 'blink'>('happy')
    const [refImages, setRefImages] = useState<Array<{ id: string; file: File; url: string }>>([])
    const [isDraggingRef, setIsDraggingRef] = useState(false)

    const containerRef = useRef<HTMLDivElement>(null)
    const dropdownRef = useRef<HTMLDivElement>(null)
    const dropdownMenuRef = useRef<HTMLDivElement>(null)
    const inputRef = useRef<HTMLInputElement>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)

    const MAX_REF_IMAGES = 4

    const addReferenceFiles = (files: FileList | File[]) => {
        const list = Array.from(files).filter((f) =>
            /^image\/(png|jpeg|webp)$/i.test(f.type)
        )
        if (list.length === 0) return
        setRefImages((prev) => {
            const remaining = Math.max(0, MAX_REF_IMAGES - prev.length)
            if (remaining === 0) return prev
            const additions = list.slice(0, remaining).map((file) => ({
                id: nanoid(),
                file,
                url: URL.createObjectURL(file),
            }))
            return [...prev, ...additions]
        })
    }

    const removeReferenceImage = (id: string) => {
        setRefImages((prev) => {
            const target = prev.find((item) => item.id === id)
            if (target) URL.revokeObjectURL(target.url)
            return prev.filter((item) => item.id !== id)
        })
    }

    // Cleanup object URLs on unmount
    const refImagesRef = useRef(refImages)
    refImagesRef.current = refImages
    useEffect(() => {
        return () => {
            refImagesRef.current.forEach((item) => URL.revokeObjectURL(item.url))
        }
    }, [])

    const selectedIds = Object.keys(selectedShapes)
    const selectedShape = selectedIds.length === 1 ? shapes.find(s => s.id === selectedIds[0]) : undefined
    const isFrameSelected = selectedShape?.type === "frame"
    const isGeneratedUISelected = selectedShape?.type === "generatedui"
    const isPromptable = isFrameSelected || isGeneratedUISelected
    const hasAnySelection = selectedIds.length > 0
    const annotationCount = isGeneratedUISelected && selectedShape
        ? getAnnotationsOverBounds(shapes, selectedShape).length
        : 0

    const { handleGenerateDesign, isGenerating } = useFrame(isPromptable ? selectedShape : undefined)

    const canSubmit = isPromptable && !isGenerating && (Boolean(inputValue.trim()) || annotationCount > 0 || refImages.length > 0)

    const isExpanded = isPromptable || manualExpand || isGenerating

    const shapeLabel = isFrameSelected && selectedShape
        ? `Frame ${'frameNumber' in selectedShape ? selectedShape.frameNumber : ''}`.trim()
        : isGeneratedUISelected
            ? 'Generated UI'
            : ''

    // Reset manual peek whenever selection changes
    useEffect(() => {
        if (isPromptable) {
            setManualExpand(false)
        }
    }, [isPromptable])

    // Focus input nicely when a frame/UI is selected
    useEffect(() => {
        if (isPromptable && inputRef.current) {
            const id = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 260)
            return () => window.clearTimeout(id)
        }
    }, [isPromptable, selectedShape?.id])

    // Close dropdown or manually peeked prompt on outside click / Escape
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as Node
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(target) &&
                (!dropdownMenuRef.current || !dropdownMenuRef.current.contains(target))
            ) {
                setIsDropdownOpen(false)
            }
            if (manualExpand && !isPromptable && !isGenerating && containerRef.current && !containerRef.current.contains(target)) {
                setManualExpand(false)
            }
        }
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setIsDropdownOpen(false)
                if (!isPromptable && !isGenerating) {
                    setManualExpand(false)
                }
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        document.addEventListener('keydown', handleKeyDown)
        return () => {
            document.removeEventListener('mousedown', handleClickOutside)
            document.removeEventListener('keydown', handleKeyDown)
        }
    }, [manualExpand, isPromptable, isGenerating])

    // Subtle cursor-tracking eye movement when collapsed
    useEffect(() => {
        if (isExpanded) return
        const handleMove = (e: PointerEvent) => {
            const el = containerRef.current
            if (!el) return
            const rect = el.getBoundingClientRect()
            const cx = rect.left + rect.width / 2
            const cy = rect.top + rect.height / 2
            const dx = e.clientX - cx
            const dy = e.clientY - cy
            const dist = Math.hypot(dx, dy) || 1
            const reach = Math.min(1, dist / 260)
            setEyeOffset({
                x: (dx / dist) * 3.6 * reach,
                y: (dy / dist) * 2.4 * reach,
            })
        }
        window.addEventListener('pointermove', handleMove, { passive: true })
        return () => window.removeEventListener('pointermove', handleMove)
    }, [isExpanded])

    // Occasional kawaii cycle: happy arcs -> open sparkling eyes -> cute blink(s) -> happy arcs
    useEffect(() => {
        if (isExpanded) {
            setEyeMood('happy')
            return
        }
        if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setEyeMood('happy')
            return
        }

        let cancelled = false
        const timers: number[] = []
        const after = (ms: number, fn: () => void) => {
            const id = window.setTimeout(() => {
                if (!cancelled) fn()
            }, ms)
            timers.push(id)
        }

        const runCycle = () => {
            // Wait calmly in happy arc doodle state
            const idleMs = 3600 + Math.random() * 2600
            after(idleMs, () => {
                // Open wide into cute sparkling eyes
                setEyeMood('open')
                const openHoldMs = 1100 + Math.random() * 650
                after(openHoldMs, () => {
                    // First cute blink
                    setEyeMood('blink')
                    after(130, () => {
                        setEyeMood('open')
                        const doDoubleBlink = Math.random() < 0.45
                        if (doDoubleBlink) {
                            after(210, () => {
                                setEyeMood('blink')
                                after(120, () => {
                                    setEyeMood('open')
                                    after(420, () => {
                                        setEyeMood('happy')
                                        runCycle()
                                    })
                                })
                            })
                        } else {
                            after(480, () => {
                                setEyeMood('happy')
                                runCycle()
                            })
                        }
                    })
                })
            })
        }

        runCycle()

        return () => {
            cancelled = true
            timers.forEach((id) => window.clearTimeout(id))
        }
    }, [isExpanded])

    const handleSubmit = async () => {
        const rawPrompt = inputValue.trim()
        const promptText = rawPrompt || (refImages.length > 0
            ? 'Use the frame for layout and apply the style, colors, and component aesthetics from the attached reference image(s).'
            : annotationCount > 0
                ? 'Apply the visual annotations drawn over this UI.'
                : '')
        if (!isPromptable || !promptText || isGenerating || !selectedShape) return

        const attachedFiles = refImages.map((r) => r.file)
        refImages.forEach((r) => URL.revokeObjectURL(r.url))
        setRefImages([])
        setInputValue('')
        setIsDropdownOpen(false)

        const userMsgId = nanoid()
        const assistantMsgId = nanoid()
        const activeModel = selectedModel
        const targetLabel = shapeLabel || 'Canvas Element'
        const now = Date.now()
        const pendingContent = isFrameSelected
            ? `Generating UI from ${targetLabel}…`
            : 'Refining design variation…'

        let convexAssistantId: Id<'chat_messages'> | null = null

        if (projectId) {
            try {
                const convexProjectId = projectId as Id<'projects'>
                await addMessageMutation({
                    projectId: convexProjectId,
                    role: 'user',
                    content: promptText,
                    timestamp: now,
                    model: activeModel,
                    shapeId: selectedShape.id,
                    shapeLabel: targetLabel,
                })
                convexAssistantId = await addMessageMutation({
                    projectId: convexProjectId,
                    role: 'assistant',
                    content: pendingContent,
                    timestamp: now + 1,
                    model: activeModel,
                    shapeId: selectedShape.id,
                    shapeLabel: targetLabel,
                    status: 'pending',
                })
            } catch (err) {
                console.error('Failed to persist chat message to Convex:', err)
                // Fallback to local Redux state so the prompt UX never breaks
                dispatch(addChatMessage({
                    id: userMsgId,
                    role: 'user',
                    content: promptText,
                    timestamp: now,
                    model: activeModel,
                    shapeId: selectedShape.id,
                    shapeLabel: targetLabel,
                }))
                dispatch(addChatMessage({
                    id: assistantMsgId,
                    role: 'assistant',
                    content: pendingContent,
                    timestamp: now + 1,
                    model: activeModel,
                    shapeId: selectedShape.id,
                    shapeLabel: targetLabel,
                    status: 'pending',
                }))
            }
        } else {
            dispatch(addChatMessage({
                id: userMsgId,
                role: 'user',
                content: promptText,
                timestamp: now,
                model: activeModel,
                shapeId: selectedShape.id,
                shapeLabel: targetLabel,
            }))
            dispatch(addChatMessage({
                id: assistantMsgId,
                role: 'assistant',
                content: pendingContent,
                timestamp: now + 1,
                model: activeModel,
                shapeId: selectedShape.id,
                shapeLabel: targetLabel,
                status: 'pending',
            }))
        }

        try {
            const generatedId = await handleGenerateDesign(promptText, attachedFiles)
            const doneContent = isFrameSelected
                ? `Created UI variation from ${targetLabel}.`
                : 'Updated design variation ready on canvas.'
            const targetShapeId = typeof generatedId === 'string' && generatedId ? generatedId : selectedShape.id

            if (convexAssistantId) {
                await updateMessageMutation({
                    messageId: convexAssistantId,
                    content: doneContent,
                    status: 'done',
                    shapeId: targetShapeId,
                    shapeLabel: 'Generated UI',
                }).catch((err) => console.error('Failed to update chat message in Convex:', err))
            } else {
                dispatch(updateChatMessage({
                    id: assistantMsgId,
                    patch: {
                        content: doneContent,
                        status: 'done',
                        shapeId: targetShapeId,
                        shapeLabel: 'Generated UI',
                    },
                }))
            }
        } catch (err) {
            const detail = err instanceof Error ? err.message : ''
            const errorContent = detail
                ? `Generation failed: ${detail.slice(0, 220)}`
                : 'Generation failed. Please check your prompt and try again.'
            if (convexAssistantId) {
                await updateMessageMutation({
                    messageId: convexAssistantId,
                    content: errorContent,
                    status: 'error',
                }).catch((err) => console.error('Failed to update error chat message in Convex:', err))
            } else {
                dispatch(updateChatMessage({
                    id: assistantMsgId,
                    patch: {
                        content: errorContent,
                        status: 'error',
                    },
                }))
            }
        }
    }

    const handleExpandFromOrb = () => {
        if (!isExpanded) {
            setManualExpand(true)
            window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 260)
        }
    }

    return (
        <div
            ref={containerRef}
            data-prompt-window
            className="fixed bottom-6 sm:bottom-8 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center group"
        >
            {/* Hover tooltip when collapsed */}
            {!isExpanded && (
                <div
                    role="tooltip"
                    className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-1 text-[11.5px] font-medium tracking-[-0.01em] text-[#E4E1EE]/90 bg-[#121024]/82 backdrop-blur-xl border border-[#A5B4FC]/22 shadow-[0_10px_28px_-10px_rgba(0,0,0,0.85),0_0_20px_-8px_rgba(124,58,237,0.45)] opacity-0 translate-y-1.5 transition-all duration-250 ease-out group-hover:opacity-100 group-hover:translate-y-0"
                >
                    {hasAnySelection ? 'Select a frame to prompt' : 'Drawply AI · Click to peek'}
                </div>
            )}

            {/* Outer morphing shell (keeps model dropdown unclipped outside inner glass) */}
            <div className="relative">
                {/* Soft breathing aura beneath the collapsed orb */}
                <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute -inset-2 rounded-[26px] bg-gradient-to-tr from-[#6366F1]/25 via-[#8B5CF6]/20 to-[#C084FC]/18 blur-xl transition-opacity duration-500 ${
                        isExpanded ? 'opacity-0' : 'opacity-75 dp-ai-breathe'
                    }`}
                />

                {/* Morphing liquid-glass body */}
                <div
                    onClick={!isExpanded ? handleExpandFromOrb : undefined}
                    role={!isExpanded ? 'button' : undefined}
                    tabIndex={!isExpanded ? 0 : undefined}
                    aria-label={!isExpanded ? 'Open prompt bar' : undefined}
                    onKeyDown={!isExpanded ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            handleExpandFromOrb()
                        }
                    } : undefined}
                    className={`relative overflow-hidden backdrop-blur-2xl backdrop-saturate-[180%] border transition-[width,height,border-radius,border-color,box-shadow,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] bg-gradient-to-b from-[#17152E]/62 via-[#0F0E1D]/68 to-[#090813]/78 ${
                        isExpanded
                            ? `w-[min(calc(100vw-2rem),560px)] ${refImages.length > 0 ? 'h-[164px]' : 'h-[108px]'} rounded-[20px] border-[#A5B4FC]/30 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.88),0_0_46px_-12px_rgba(124,58,237,0.38),inset_0_1px_0_rgba(255,255,255,0.22),inset_0_-1px_0_rgba(139,92,246,0.16),inset_0_0_30px_-14px_rgba(139,92,246,0.38)] focus-within:border-[#C3C0FF]/48 focus-within:shadow-[0_28px_72px_-14px_rgba(0,0,0,0.92),0_0_56px_-10px_rgba(124,58,237,0.48),inset_0_1px_0_rgba(255,255,255,0.28),inset_0_0_34px_-12px_rgba(139,92,246,0.44)]`
                            : 'w-[60px] h-[60px] rounded-[20px] cursor-pointer border-[#A5B4FC]/28 shadow-[0_20px_48px_-14px_rgba(0,0,0,0.88),0_0_34px_-10px_rgba(124,58,237,0.38),inset_0_1px_0_rgba(255,255,255,0.26),inset_0_-1px_0_rgba(139,92,246,0.18),inset_0_0_24px_-10px_rgba(139,92,246,0.36)] hover:scale-[1.06] hover:border-[#C3C0FF]/45 hover:shadow-[0_22px_54px_-12px_rgba(0,0,0,0.92),0_0_42px_-8px_rgba(139,92,246,0.52),inset_0_1px_0_rgba(255,255,255,0.32),inset_0_0_28px_-8px_rgba(139,92,246,0.46)] active:scale-[0.97]'
                    }`}
                >
                    {/* Liquid-glass top specular edge highlight */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-3.5 top-0 h-px bg-gradient-to-r from-transparent via-[#E0E7FF]/50 to-transparent"
                    />
                    {/* Subtle internal purple/indigo glass refraction */}
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[20px]">
                        <div className="absolute -top-10 -left-8 w-40 h-24 rounded-full bg-[#8B5CF6]/[0.16] blur-2xl" />
                        <div className="absolute -bottom-12 -right-8 w-40 h-24 rounded-full bg-[#6366F1]/[0.14] blur-2xl" />
                    </div>

                    {/* COLLAPSED COMPANION FACE (inspired by user's squircle mascot, styled in Drawply lavender glass) */}
                    <div
                        aria-hidden={isExpanded}
                        className={`absolute inset-0 flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                            isExpanded
                                ? 'opacity-0 scale-75 pointer-events-none'
                                : 'opacity-100 scale-100 delay-150'
                        }`}
                    >
                        <div className="dp-ai-float relative flex items-center justify-center">
                            {/* Soft violet halo right behind the squircle head */}
                            <div
                                aria-hidden="true"
                                className="absolute -inset-1.5 rounded-[16px] bg-[#8B5CF6]/35 blur-md"
                            />
                            {/* Pillowy Drawply lavender-pearl face */}
                            <div className="relative w-[34px] h-[25px] rounded-[12.5px] bg-gradient-to-b from-[#F5F3FF] via-[#E6E0FF] to-[#B8AAFA] shadow-[0_3px_14px_-2px_rgba(139,92,246,0.7),inset_0_-2.5px_4px_rgba(79,70,229,0.34),inset_0_1.5px_2px_rgba(255,255,255,0.95)] flex items-center justify-center overflow-hidden">
                                {/* Subtle face glossy highlight */}
                                <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute top-[2px] left-[5px] right-[8px] h-[5px] rounded-full bg-white/55 blur-[1.5px]"
                                />
                                {/* Expressive cursor-tracking kawaii eyes (happy arcs <-> open sparkling eyes + blink) */}
                                <div
                                    className="relative flex items-center justify-center transition-transform duration-150 ease-out"
                                    style={{
                                        transform: `translate(${eyeOffset.x.toFixed(2)}px, ${eyeOffset.y.toFixed(2)}px)`,
                                    }}
                                >
                                    {/* Subtle rosy blush when eyes pop open */}
                                    <span
                                        aria-hidden="true"
                                        className={`pointer-events-none absolute -left-[3px] top-[7px] w-[5px] h-[3px] rounded-full bg-[#E879F9]/35 blur-[1.2px] transition-opacity duration-200 ${
                                            eyeMood === 'open' ? 'opacity-100' : 'opacity-0'
                                        }`}
                                    />
                                    <span
                                        aria-hidden="true"
                                        className={`pointer-events-none absolute -right-[3px] top-[7px] w-[5px] h-[3px] rounded-full bg-[#E879F9]/35 blur-[1.2px] transition-opacity duration-200 ${
                                            eyeMood === 'open' ? 'opacity-100' : 'opacity-0'
                                        }`}
                                    />

                                    <svg
                                        viewBox="0 0 20 8"
                                        width="20"
                                        height="8"
                                        fill="none"
                                        aria-hidden="true"
                                        className="overflow-visible"
                                    >
                                        {/* Cute resting happy arc doodle eyes */}
                                        <g
                                            className={`origin-center transition-all duration-150 ease-out ${
                                                eyeMood === 'happy'
                                                    ? 'opacity-100 scale-100'
                                                    : 'opacity-0 scale-y-50'
                                            }`}
                                        >
                                            <path
                                                d="M 2 5.8 Q 4.8 1.5 7.6 5.8"
                                                stroke="#15102E"
                                                strokeWidth="2.1"
                                                strokeLinecap="round"
                                            />
                                            <path
                                                d="M 12.4 5.8 Q 15.2 1.5 18 5.8"
                                                stroke="#15102E"
                                                strokeWidth="2.1"
                                                strokeLinecap="round"
                                            />
                                        </g>

                                        {/* Cute open sparkling kawaii eyes */}
                                        <g
                                            className={`origin-center transition-all duration-150 ease-out ${
                                                eyeMood === 'open'
                                                    ? 'opacity-100 scale-100'
                                                    : 'opacity-0 scale-y-10'
                                            }`}
                                        >
                                            <ellipse cx="4.8" cy="4.2" rx="2.4" ry="2.8" fill="#15102E" />
                                            <circle cx="5.6" cy="3.1" r="0.85" fill="#FFFFFF" opacity="0.92" />
                                            <circle cx="4.1" cy="5.0" r="0.4" fill="#E9D5FF" opacity="0.75" />

                                            <ellipse cx="15.2" cy="4.2" rx="2.4" ry="2.8" fill="#15102E" />
                                            <circle cx="16.0" cy="3.1" r="0.85" fill="#FFFFFF" opacity="0.92" />
                                            <circle cx="14.5" cy="5.0" r="0.4" fill="#E9D5FF" opacity="0.75" />
                                        </g>

                                        {/* Quick blink squash lines */}
                                        <g
                                            className={`origin-center transition-opacity duration-75 ${
                                                eyeMood === 'blink' ? 'opacity-100' : 'opacity-0'
                                            }`}
                                        >
                                            <line
                                                x1="2.3"
                                                y1="4.4"
                                                x2="7.3"
                                                y2="4.4"
                                                stroke="#15102E"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                            />
                                            <line
                                                x1="12.7"
                                                y1="4.4"
                                                x2="17.7"
                                                y2="4.4"
                                                stroke="#15102E"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                            />
                                        </g>
                                    </svg>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* EXPANDED 2-ROW PROMPT BAR */}
                    <div
                        onDragOver={(e) => {
                            if (!isPromptable || isGenerating) return
                            e.preventDefault()
                            setIsDraggingRef(true)
                        }}
                        onDragLeave={() => setIsDraggingRef(false)}
                        onDrop={(e) => {
                            e.preventDefault()
                            setIsDraggingRef(false)
                            if (!isPromptable || isGenerating) return
                            if (e.dataTransfer?.files?.length) {
                                addReferenceFiles(e.dataTransfer.files)
                            }
                        }}
                        className={`relative z-10 w-[min(calc(100vw-2rem),560px)] flex flex-col justify-between transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                            refImages.length > 0 ? 'min-h-[158px]' : 'h-[108px]'
                        } ${
                            isDraggingRef ? 'ring-1 ring-[#7BD0FF]/60 bg-[#6366F1]/10 rounded-[24px]' : ''
                        } ${
                            isExpanded
                                ? 'opacity-100 translate-y-0 scale-100 delay-100 pointer-events-auto'
                                : 'opacity-0 translate-y-2 scale-95 pointer-events-none'
                        }`}
                    >
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            multiple
                            className="hidden"
                            onChange={(e) => {
                                if (e.target.files?.length) {
                                    addReferenceFiles(e.target.files)
                                    e.target.value = ''
                                }
                            }}
                        />

                        {/* Reference image strip */}
                        {refImages.length > 0 && (
                            <div className="px-4 pt-3 pb-0 flex items-center gap-2 overflow-x-auto">
                                {refImages.map((img, idx) => (
                                    <div
                                        key={img.id}
                                        className="relative group/ref shrink-0 w-11 h-11 rounded-[10px] overflow-hidden border border-[#C3C0FF]/30 bg-[#0D0D18] shadow-sm"
                                        title={`Style reference ${idx + 1}: ${img.file.name}`}
                                    >
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={img.url}
                                            alt={`Reference ${idx + 1}`}
                                            className="w-full h-full object-cover"
                                        />
                                        <button
                                            type="button"
                                            aria-label={`Remove reference image ${idx + 1}`}
                                            onClick={() => removeReferenceImage(img.id)}
                                            className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/75 hover:bg-black text-white flex items-center justify-center opacity-0 group-hover/ref:opacity-100 transition-opacity cursor-pointer"
                                        >
                                            <X className="w-2.5 h-2.5" />
                                        </button>
                                    </div>
                                ))}
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#7BD0FF]/12 border border-[#7BD0FF]/25 text-[10px] font-mono text-[#7BD0FF] whitespace-nowrap shrink-0">
                                    <ImagePlus className="w-2.5 h-2.5" />
                                    Style ref
                                </span>
                            </div>
                        )}

                        {/* Top row: full-width prompt input */}
                        <div className="px-4 pt-3.5 pb-1.5">
                            <input
                                ref={inputRef}
                                type="text"
                                value={inputValue}
                                onChange={(e) => setInputValue(e.target.value)}
                                onPaste={(e) => {
                                    const files = e.clipboardData?.files
                                    if (files && files.length > 0) {
                                        const hasImage = Array.from(files).some((f) =>
                                            /^image\/(png|jpeg|webp)$/i.test(f.type)
                                        )
                                        if (hasImage) {
                                            e.preventDefault()
                                            addReferenceFiles(files)
                                        }
                                    }
                                }}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        void handleSubmit()
                                    }
                                }}
                                placeholder={
                                    isFrameSelected
                                        ? refImages.length > 0
                                            ? `Describe layout tweaks — style will match ref image${refImages.length > 1 ? 's' : ''}…`
                                            : `Describe what to generate from ${shapeLabel || 'this frame'}…`
                                        : isGeneratedUISelected
                                            ? annotationCount > 0
                                                ? `Add notes for ${annotationCount} drawn mark${annotationCount === 1 ? '' : 's'}, or press Enter…`
                                                : 'How would you like to refine this design?'
                                            : 'Select a frame on canvas to start prompting…'
                                }
                                className="w-full bg-transparent text-[#F2F1FA] placeholder:text-[#918FA1]/80 outline-none text-[15px] leading-[22px] tracking-[-0.01em] disabled:cursor-not-allowed"
                                disabled={!isPromptable || isGenerating}
                            />
                        </div>

                        {/* Bottom row: left (+, /, active context chip), right (model selector, mic, send) */}
                        <div className="px-3 pb-3 pt-1 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1 min-w-0">
                                <button
                                    type="button"
                                    aria-label="Add style reference image"
                                    title={`Attach style reference image (up to ${MAX_REF_IMAGES}) — or paste / drag & drop`}
                                    disabled={!isPromptable || isGenerating || refImages.length >= MAX_REF_IMAGES}
                                    onClick={() => fileInputRef.current?.click()}
                                    className="w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-[#C7C4D8]/85 hover:text-white hover:bg-[#8B5CF6]/18 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                >
                                    <Plus className="w-[17px] h-[17px]" />
                                </button>
                                <button
                                    type="button"
                                    aria-label="Commands"
                                    className="w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-[#C7C4D8]/55 hover:text-[#E4E1EE] hover:bg-[#8B5CF6]/15 text-[16px] font-medium transition-colors cursor-pointer"
                                >
                                    /
                                </button>

                                {isPromptable && (
                                    <span className="ml-1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#6366F1]/18 border border-[#A5B4FC]/24 text-[11.5px] font-medium text-[#D8D4FF] whitespace-nowrap truncate max-w-[190px]">
                                        {isFrameSelected ? (
                                            <Layers className="w-3 h-3 shrink-0 text-[#A5B4FC]" />
                                        ) : (
                                            <Sparkles className="w-3 h-3 shrink-0 text-[#C4B5FD]" />
                                        )}
                                        {shapeLabel}
                                        {annotationCount > 0 && (
                                            <span className="text-[10.5px] font-mono text-[#7BD0FF]">
                                                · {annotationCount} {annotationCount === 1 ? 'mark' : 'marks'}
                                            </span>
                                        )}
                                    </span>
                                )}
                            </div>

                            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                                {/* Model selector trigger */}
                                <div ref={dropdownRef} className="relative">
                                    <button
                                        type="button"
                                        onClick={() => isPromptable && !isGenerating && setIsDropdownOpen(!isDropdownOpen)}
                                        className={`inline-flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-full border border-transparent select-none transition-colors ${
                                            isPromptable && !isGenerating
                                                ? 'hover:bg-white/[0.08] hover:border-[#A5B4FC]/25 cursor-pointer'
                                                : 'opacity-65 cursor-not-allowed'
                                        }`}
                                    >
                                        <span
                                            className={`w-4 h-4 rounded-full bg-gradient-to-tr shadow-[0_0_10px_-1px_rgba(139,92,246,0.55)] ${
                                                selectedModel === '3.1 Pro'
                                                    ? 'from-[#6366F1] via-[#93C5FD] to-[#FDBA74]'
                                                    : 'from-[#8B5CF6] to-[#F472B6]'
                                            }`}
                                        />
                                        <span className="text-[#F2F1FA]/95 text-[13.5px] font-medium whitespace-nowrap">
                                            {selectedModel}
                                        </span>
                                        <ChevronDown
                                            className={`w-3.5 h-3.5 text-[#C7C4D8]/70 transition-transform duration-200 ${
                                                isDropdownOpen ? 'rotate-180' : ''
                                            }`}
                                        />
                                    </button>
                                </div>

                                <button
                                    type="button"
                                    aria-label="Voice input"
                                    className="w-8 h-8 rounded-full flex items-center justify-center text-[#C7C4D8]/80 hover:text-white hover:bg-[#8B5CF6]/18 transition-colors cursor-pointer"
                                >
                                    <Mic className="w-[16px] h-[16px]" />
                                </button>

                                <button
                                    type="button"
                                    aria-label="Submit prompt"
                                    onClick={() => void handleSubmit()}
                                    disabled={!canSubmit}
                                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer disabled:cursor-not-allowed ${
                                        canSubmit
                                            ? 'bg-[#6366F1]/85 hover:bg-[#4F46E5] text-white shadow-[0_0_16px_-2px_rgba(124,58,237,0.65),inset_0_1px_0_rgba(255,255,255,0.28)]'
                                            : 'text-[#C7C4D8]/70 hover:text-white hover:bg-white/[0.08] disabled:opacity-55'
                                    }`}
                                >
                                    {isGenerating ? (
                                        <Loader2 className="w-4 h-4 animate-spin text-[#C3C0FF]" />
                                    ) : (
                                        <ArrowUp className="w-[16px] h-[16px]" />
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Model dropdown rendered outside overflow-hidden morph shell so it is never clipped */}
                {isExpanded && isDropdownOpen && (
                    <div
                        ref={dropdownMenuRef}
                        data-prompt-window
                        className="absolute bottom-full right-[68px] sm:right-[74px] mb-2.5 w-44 rounded-[14px] bg-[#121024]/88 backdrop-blur-2xl backdrop-saturate-[180%] border border-[#A5B4FC]/28 shadow-[0_20px_48px_-14px_rgba(0,0,0,0.9),0_0_28px_-10px_rgba(124,58,237,0.38),inset_0_1px_0_rgba(255,255,255,0.18)] overflow-hidden p-1 z-[60]"
                    >
                        <button
                            type="button"
                            onClick={() => {
                                setSelectedModel('3.1 Pro')
                                setIsDropdownOpen(false)
                            }}
                            className={`w-full flex items-center justify-between px-3 py-2 text-[13px] rounded-[10px] cursor-pointer transition-colors ${
                                selectedModel === '3.1 Pro'
                                    ? 'bg-[#6366F1]/22 text-white'
                                    : 'text-[#C7C4D8] hover:bg-white/[0.07] hover:text-white'
                            }`}
                        >
                            <div className="flex items-center gap-2">
                                <span className="w-3 h-3 rounded-full bg-gradient-to-tr from-[#6366F1] via-[#93C5FD] to-[#FDBA74]" />
                                <span>3.1 Pro</span>
                            </div>
                            {selectedModel === '3.1 Pro' && <Check className="w-3.5 h-3.5 text-[#C3C0FF]" />}
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setSelectedModel('3 Flash')
                                setIsDropdownOpen(false)
                            }}
                            className={`w-full flex items-center justify-between px-3 py-2 text-[13px] rounded-[10px] cursor-pointer transition-colors mt-0.5 ${
                                selectedModel === '3 Flash'
                                    ? 'bg-[#8B5CF6]/22 text-white'
                                    : 'text-[#C7C4D8] hover:bg-white/[0.07] hover:text-white'
                            }`}
                        >
                            <div className="flex items-center gap-2">
                                <span className="w-3 h-3 rounded-full bg-gradient-to-tr from-[#8B5CF6] to-[#F472B6]" />
                                <span>3 Flash</span>
                            </div>
                            {selectedModel === '3 Flash' && <Check className="w-3.5 h-3.5 text-[#D2BBFF]" />}
                        </button>
                    </div>
                )}
            </div>
        </div>
    )
}

export default PromptWindow
