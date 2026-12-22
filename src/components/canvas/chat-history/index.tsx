"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import {
    MessageSquare,
    ChevronDown,
    ChevronRight,
    Sparkles,
    Layers,
    ArrowUpRight,
    Trash2,
    Loader2,
    AlertCircle,
} from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { useCanvas } from "@/hooks/use-canvas";
import { clearChatMessages, setChatMessages, ChatMessage } from "@/redux/slice/chat";
import { clearSelection, selectShape } from "@/redux/slice/shapes";

const formatTime = (ts: number) => {
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 45) return "Just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const ChatHistory = () => {
    const dispatch = useAppDispatch();
    const searchParams = useSearchParams();
    const projectId = searchParams.get("project");
    const reduxMessages = useAppSelector(
        (state) => ((state.chat as { messages?: ChatMessage[] } | undefined)?.messages ?? [])
    );
    const convexMessages = useQuery(
        api.chat.getMessages,
        projectId ? { projectId: projectId as Id<"projects"> } : "skip"
    );
    const clearMessagesMutation = useMutation(api.chat.clearMessages);
    const { selectedShapes, shapes } = useCanvas();

    const messages: ChatMessage[] = useMemo(() => {
        if (convexMessages !== undefined) {
            return convexMessages.map((m) => ({
                id: m._id,
                role: m.role,
                content: m.content,
                timestamp: m.timestamp,
                model: m.model,
                shapeId: m.shapeId,
                shapeLabel: m.shapeLabel,
                status: m.status,
            }));
        }
        return reduxMessages;
    }, [convexMessages, reduxMessages]);

    // Mirror Convex messages into Redux so any other slice consumer stays in sync
    useEffect(() => {
        if (convexMessages !== undefined) {
            dispatch(
                setChatMessages(
                    convexMessages.map((m) => ({
                        id: m._id,
                        role: m.role,
                        content: m.content,
                        timestamp: m.timestamp,
                        model: m.model,
                        shapeId: m.shapeId,
                        shapeLabel: m.shapeLabel,
                        status: m.status,
                    }))
                )
            );
        }
    }, [convexMessages, dispatch]);

    const selectedIds = Object.keys(selectedShapes);
    const selectedShape =
        selectedIds.length === 1 ? shapes.find((s) => s.id === selectedIds[0]) : undefined;
    const isPromptableSelected =
        selectedShape?.type === "frame" || selectedShape?.type === "generatedui";

    // Closed by default: only opens when user clicks the Chat History pill
    const [isOpen, setIsOpen] = useState(false);
    const panelRef = useRef<HTMLElement | null>(null);
    const listEndRef = useRef<HTMLDivElement | null>(null);

    const isCompact = !isOpen;

    const userPromptCount = messages.filter((m) => m.role === "user").length;
    const hasPending = messages.some((m) => m.status === "pending");

    // Close when tapping anywhere outside (except inside Chat History or Prompt Window)
    useEffect(() => {
        if (!isOpen) return;

        const handlePointerDown = (event: PointerEvent) => {
            const target = event.target as HTMLElement | null;
            if (!target) return;
            if (panelRef.current?.contains(target)) return;
            if (target.closest("[data-prompt-window]")) return;
            setIsOpen(false);
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setIsOpen(false);
            }
        };

        document.addEventListener("pointerdown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpen]);

    // Auto-scroll to latest message when opened or new messages arrive
    useEffect(() => {
        if (isOpen && listEndRef.current) {
            listEndRef.current.scrollIntoView({ behavior: "smooth", block: "end" });
        }
    }, [messages.length, isOpen]);

    // Only appear after at least 1 prompt/change has been triggered
    if (messages.length === 0) return null;

    const handleJumpToShape = (shapeId?: string) => {
        if (!shapeId) return;
        const exists = shapes.some((s) => s.id === shapeId);
        if (!exists) return;
        dispatch(clearSelection());
        dispatch(selectShape(shapeId));
    };

    const toggleCompact = () => {
        setIsOpen((prev) => !prev);
    };

    return (
        <aside
            ref={panelRef}
            aria-label="Chat history"
            className="dp-chat-enter fixed top-[92px] right-5 z-40 pointer-events-auto"
        >
            <div
                className={`relative overflow-hidden backdrop-blur-2xl backdrop-saturate-[180%] bg-gradient-to-b from-[#17152E]/62 via-[#0F0E1D]/68 to-[#090813]/78 border transition-[width,border-radius,border-color,box-shadow] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${isCompact
                    ? "w-[64px] rounded-[19px] border-[#A5B4FC]/24 shadow-[0_18px_46px_-14px_rgba(0,0,0,0.85),0_0_28px_-12px_rgba(124,58,237,0.3),inset_0_1px_0_rgba(255,255,255,0.22),inset_0_0_20px_-12px_rgba(139,92,246,0.3)] hover:border-[#C3C0FF]/38 hover:shadow-[0_20px_50px_-14px_rgba(0,0,0,0.9),0_0_34px_-10px_rgba(124,58,237,0.42),inset_0_1px_0_rgba(255,255,255,0.26)]"
                    : "w-[min(calc(100vw-2.5rem),328px)] rounded-[20px] border-[#A5B4FC]/26 shadow-[0_26px_68px_-18px_rgba(0,0,0,0.9),0_0_44px_-14px_rgba(124,58,237,0.32),inset_0_1px_0_rgba(255,255,255,0.22),inset_0_-1px_0_rgba(139,92,246,0.14),inset_0_0_28px_-14px_rgba(139,92,246,0.34)]"
                    }`}
            >
                {/* Liquid-glass top specular edge highlight */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-[#E0E7FF]/45 to-transparent"
                />
                {/* Subtle internal purple/indigo glass refraction */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 overflow-hidden"
                >
                    <div className="absolute -top-10 -right-8 w-36 h-24 rounded-full bg-[#8B5CF6]/[0.16] blur-2xl" />
                    <div className="absolute -bottom-12 -left-8 w-36 h-24 rounded-full bg-[#6366F1]/[0.12] blur-2xl" />
                </div>

                {/* Header / Compact Pill Trigger */}
                <button
                    type="button"
                    onClick={toggleCompact}
                    aria-expanded={!isCompact}
                    aria-label={isCompact ? "Open chat history" : "Collapse chat history"}
                    className={`relative z-10 w-full flex items-center justify-between text-left cursor-pointer transition-[height,padding,background-color,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/[0.03] border-b ${isCompact
                        ? "h-[38px] px-2.5 gap-1.5 border-transparent"
                        : "h-[46px] px-4 gap-2 border-[#A5B4FC]/14"
                        }`}
                >
                    <div className={`flex items-center min-w-0 ${isCompact ? "gap-0" : "gap-2"}`}>
                        <span className="relative flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#6366F1]/22 border border-[#A5B4FC]/28">
                            {hasPending ? (
                                <Loader2 className="w-3 h-3 text-[#C3C0FF] animate-spin" />
                            ) : (
                                <MessageSquare className="w-2.5 h-2.5 text-[#D8D4FF]" />
                            )}
                            {hasPending && (
                                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#A78BFA] shadow-[0_0_8px_rgba(167,139,250,0.9)]" />
                            )}
                        </span>
                        <span
                            className={`text-[13px] font-medium tracking-[-0.01em] text-[#F2F1FA]/95 whitespace-nowrap overflow-hidden transition-[max-width,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${isCompact ? "max-w-0 opacity-0" : "max-w-[140px] opacity-100"
                                }`}
                        >
                            Chat History
                        </span>
                    </div>

                    {isCompact ? (
                        <ChevronDown className="w-3.5 h-3.5 shrink-0 text-[#C7C4D8]/70" />
                    ) : (
                        <ChevronRight className="w-3.5 h-3.5 shrink-0 text-[#C7C4D8]/70" />
                    )}
                </button>

                {/* Expanded Body — smooth grid-row collapse (zero height/radius lag) */}
                <div
                    className={`relative z-10 grid transition-[grid-template-rows,opacity] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${isCompact
                        ? "grid-rows-[0fr] opacity-0 pointer-events-none"
                        : "grid-rows-[1fr] opacity-100"
                        }`}
                >
                    <div className="min-h-0 overflow-hidden flex flex-col">
                        <div className="max-h-[min(420px,calc(100vh-276px))] overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden px-3.5 py-3 space-y-2.5">
                            {messages.map((msg) => {
                                const isUser = msg.role === "user";
                                const canJump = Boolean(msg.shapeId && shapes.some((s) => s.id === msg.shapeId));

                                if (isUser) {
                                    return (
                                        <div key={msg.id} className="flex flex-col items-end gap-1">
                                            <div className="max-w-[90%] rounded-[14px] rounded-br-[5px] px-3 py-2 bg-gradient-to-br from-[#6366F1]/28 to-[#7C3AED]/18 border border-[#A5B4FC]/22 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
                                                <p className="text-[12.5px] leading-[17.5px] text-[#F2F1FA] break-words">
                                                    {msg.content}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-1.5 px-1">
                                                {msg.shapeLabel && (
                                                    <button
                                                        type="button"
                                                        disabled={!canJump}
                                                        onClick={() => handleJumpToShape(msg.shapeId)}
                                                        className={`inline-flex items-center gap-1 text-[10.5px] text-[#A5B4FC]/85 transition-colors ${canJump
                                                            ? "hover:text-white cursor-pointer"
                                                            : "opacity-60 cursor-default"
                                                            }`}
                                                    >
                                                        <Layers className="w-2.5 h-2.5" />
                                                        {msg.shapeLabel}
                                                    </button>
                                                )}
                                                <span className="text-[10px] text-[#918FA1]/70">
                                                    {formatTime(msg.timestamp)}
                                                </span>
                                            </div>
                                        </div>
                                    );
                                }

                                return (
                                    <div key={msg.id} className="flex items-start gap-2">
                                        <span
                                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${msg.status === "error"
                                                ? "bg-rose-500/18 border-rose-400/30 text-rose-300"
                                                : msg.status === "pending"
                                                    ? "bg-[#6366F1]/22 border-[#A5B4FC]/30 text-[#C3C0FF]"
                                                    : "bg-[#8B5CF6]/18 border-[#C4B5FD]/26 text-[#DDD6FE]"
                                                }`}
                                        >
                                            {msg.status === "pending" ? (
                                                <Loader2 className="w-2.5 h-2.5 animate-spin" />
                                            ) : msg.status === "error" ? (
                                                <AlertCircle className="w-2.5 h-2.5" />
                                            ) : (
                                                <Sparkles className="w-2.5 h-2.5" />
                                            )}
                                        </span>

                                        <div className="flex-1 min-w-0">
                                            <div
                                                onClick={canJump && msg.status === "done" ? () => handleJumpToShape(msg.shapeId) : undefined}
                                                className={`rounded-[13px] rounded-tl-[5px] px-3 py-2 bg-white/[0.04] border border-white/[0.08] transition-colors ${canJump && msg.status === "done"
                                                    ? "hover:bg-[#6366F1]/14 hover:border-[#A5B4FC]/28 cursor-pointer group/card"
                                                    : ""
                                                    }`}
                                            >
                                                <p
                                                    className={`text-[12px] leading-[17px] ${msg.status === "error"
                                                        ? "text-rose-200/90"
                                                        : "text-[#D4D1E6]/90"
                                                        }`}
                                                >
                                                    {msg.content}
                                                </p>
                                                {canJump && msg.status === "done" && (
                                                    <div className="mt-1.5 inline-flex items-center gap-1 text-[10.5px] font-medium text-[#B8B2FF] group-hover/card:text-white transition-colors">
                                                        Select on canvas
                                                        <ArrowUpRight className="w-3 h-3" />
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                            <div ref={listEndRef} />
                        </div>

                        {/* Footer */}
                        <div className="px-3.5 py-2.5 border-t border-[#A5B4FC]/14 flex items-center justify-between gap-2">
                            <span className="text-[11px] text-[#918FA1]/80 truncate">
                                {isPromptableSelected ? "Frame selected" : "Select a frame to refine"}
                            </span>
                            <button
                                type="button"
                                onClick={async () => {
                                    dispatch(clearChatMessages());
                                    if (projectId) {
                                        try {
                                            await clearMessagesMutation({
                                                projectId: projectId as Id<"projects">,
                                            });
                                        } catch (err) {
                                            console.error("Failed to clear chat history in Convex:", err);
                                        }
                                    }
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] text-[#B8B4C9]/75 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
                                title="Clear chat history"
                            >
                                <Trash2 className="w-3 h-3" />
                                Clear
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </aside>
    );
};

export default ChatHistory;
