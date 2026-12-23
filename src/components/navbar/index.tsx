"use client";
import { useQuery } from "convex/react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";
import { Id } from "../../../convex/_generated/dataModel";
import { api } from "../../../convex/_generated/api";
import { ArrowUpRight, CreditCard, ExternalLink, Frame, LogOut, Palette, Sparkles, X } from "lucide-react";
import { useAppSelector } from "@/redux/store";
import CreateProject from "../buttons/project";
import ExportProject from "../buttons/export";
import AutoSave from "../canvas/autosave";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { useDashboardSearchQuery } from "@/lib/dashboard-search";
import { useAuth } from "@/hooks/use-auth";
import DrawplyLogo from "../landing/DrawplyLogo";
import {
    formatCompactDisplayCredits,
    formatDisplayCredits,
} from "@/lib/billing/credit-display";

const Navbar = () => {
    const params = useSearchParams();
    const projectId = params.get("project");
    const pathName = usePathname();
    const [searchQuery, setSearchQuery] = useDashboardSearchQuery();
    const [menuOpen, setMenuOpen] = useState(false);
    const searchInputRef = useRef<HTMLInputElement | null>(null);
    const menuRef = useRef<HTMLDivElement | null>(null);
    const { handleSignOut } = useAuth();

    const me = useAppSelector((state) => state.profile);
    const hasCanvas = pathName.includes("canvas");
    const hasStyleGuide = pathName.includes("style-guide");
    const isDashboardHome = !hasCanvas && !hasStyleGuide;

    const project = useQuery(
        api.projects.getProject,
        projectId ? { projectId: projectId as Id<"projects"> } : "skip",
    );
    const creditBalance = useQuery(api.subscription.getCreditBalance, {});

    useEffect(() => {
        if (!isDashboardHome) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                searchInputRef.current?.focus();
            } else if (e.key === "Escape") {
                setMenuOpen(false);
                if (document.activeElement === searchInputRef.current) {
                    searchInputRef.current?.blur();
                }
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [isDashboardHome]);

    useEffect(() => {
        if (!menuOpen) return;
        const onClickOutside = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", onClickOutside);
        return () => document.removeEventListener("mousedown", onClickOutside);
    }, [menuOpen]);

    const initials = me.name
        ? me.name
            .split(" ")
            .map((part: string) => part[0])
            .join("")
            .slice(0, 2)
            .toUpperCase()
        : "UN";

    return (
        <header
            className={
                isDashboardHome
                    ? "fixed top-0 left-0 right-0 z-40 bg-[#06060B]/75 backdrop-blur-md"
                    : "fixed top-0 left-0 right-0 z-50"
            }
        >
            <div
                className={
                    isDashboardHome
                        ? "w-full max-w-[1160px] mx-auto px-4 sm:px-6 pt-6 pb-5 flex items-center justify-between gap-4 border-b border-[#3D3D4E]/30"
                        : "flex items-center justify-between gap-4 w-full max-w-full px-4 sm:px-6 py-4 pointer-events-none"
                }
            >
                {/* Left Brand / Canvas Project Pill */}
                {isDashboardHome ? (
                    <div className="flex items-center gap-3 shrink-0">
                        <Link
                            href={`/dashboard/${me.name}`}
                            className="inline-flex items-center gap-2.5 rounded-[12px] px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7BD0FF] select-none"
                        >
                            <DrawplyLogo />
                            <span className="text-[16px] leading-[24px] tracking-[-0.2px] font-semibold text-[#E4E1EE]">
                                Drawply
                            </span>
                        </Link>
                    </div>
                ) : (
                    <div className="pointer-events-auto inline-flex items-center gap-2.5 h-9 pl-2 pr-3.5 rounded-full bg-[#11111A]/90 border border-white/[0.09] backdrop-blur-xl shadow-[0_8px_24px_-10px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.06)] shrink-0">
                        <Link
                            href={`/dashboard/${me.name}`}
                            title="Back to dashboard"
                            className="inline-flex items-center justify-center w-6 h-6 rounded-full hover:bg-white/[0.08] transition-colors shrink-0"
                        >
                            <DrawplyLogo className="w-5 h-5" />
                        </Link>
                        {project?.name && (
                            <span className="text-[13px] font-medium tracking-[-0.01em] text-[#E4E1EE] max-w-[160px] truncate">
                                {project.name}
                            </span>
                        )}
                        {hasCanvas && <AutoSave compact />}
                    </div>
                )}

                {/* Centered Fluid Morphing Design / Canvas Bubble */}
                {!isDashboardHome && projectId && (
                    <Link
                        href={
                            hasCanvas
                                ? `/dashboard/${me.name}/style-guide?project=${projectId}`
                                : `/dashboard/${me.name}/canvas?project=${projectId}`
                        }
                        aria-label={hasCanvas ? "Open Design system" : "Back to Canvas"}
                        className="group/bubble pointer-events-auto relative inline-flex h-9 items-center overflow-hidden rounded-[18px] px-2.5 hover:px-3.5 focus-visible:px-3.5 bg-gradient-to-b from-[#17152E]/68 via-[#0F0E1D]/74 to-[#090813]/82 backdrop-blur-2xl backdrop-saturate-[180%] border border-[#A5B4FC]/24 hover:border-[#C3C0FF]/42 shadow-[0_12px_32px_-10px_rgba(0,0,0,0.85),0_0_24px_-10px_rgba(124,58,237,0.3),inset_0_1px_0_rgba(255,255,255,0.24),inset_0_-1px_0_rgba(139,92,246,0.14)] hover:shadow-[0_16px_40px_-10px_rgba(0,0,0,0.9),0_0_32px_-8px_rgba(124,58,237,0.45),inset_0_1px_0_rgba(255,255,255,0.3)] transition-[padding,border-color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.96] select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A5B4FC]/50"
                    >
                        {/* Top specular glass rim */}
                        <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-2 top-0 h-px bg-gradient-to-r from-transparent via-[#E0E7FF]/55 to-transparent"
                        />
                        {hasCanvas ? (
                            <Palette className="relative z-10 w-4 h-4 shrink-0 text-[#C3C0FF] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/bubble:scale-95" />
                        ) : (
                            <Frame className="relative z-10 w-4 h-4 shrink-0 text-[#C3C0FF] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/bubble:scale-95" />
                        )}
                        <span className="relative z-10 grid grid-cols-[0fr] group-hover/bubble:grid-cols-[1fr] group-focus-visible/bubble:grid-cols-[1fr] transition-[grid-template-columns] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                            <span className="overflow-hidden whitespace-nowrap">
                                <span className="inline-flex items-center gap-1 pl-2 text-[12.5px] font-medium tracking-[-0.01em] text-[#F2F1FA] opacity-0 group-hover/bubble:opacity-100 group-focus-visible/bubble:opacity-100 transition-opacity duration-200 delay-75">
                                    {hasCanvas ? "Design" : "Canvas"}
                                    <ArrowUpRight className="w-3 h-3 text-[#A5B4FC]" />
                                </span>
                            </span>
                        </span>
                    </Link>
                )}

                {/* Centered Search Input */}
                {isDashboardHome && (
                    <div className="hidden sm:flex relative items-center">
                        <span
                            className="material-symbols-outlined text-[#918FA1] absolute left-3 pointer-events-none"
                            style={{ fontSize: 16 }}
                            aria-hidden="true"
                        >
                            search
                        </span>
                        <input
                            ref={searchInputRef}
                            id="project-search"
                            type="search"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search canvases..."
                            aria-label="Search canvases"
                            className="w-72 pl-9 pr-12 py-1.5 rounded-full bg-[#11111A] border border-[#3D3D4E]/60 text-[14px] leading-[22px] text-[#E4E1EE] placeholder:text-[#918FA1] focus:outline-none focus:border-[#C3C0FF]/60 focus:ring-1 focus:ring-[#C3C0FF]/40 transition-colors duration-[120ms]"
                        />
                        {searchQuery ? (
                            <button
                                type="button"
                                aria-label="Clear search"
                                onClick={() => setSearchQuery("")}
                                className="absolute right-3 text-[#918FA1] hover:text-[#E4E1EE] cursor-pointer"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        ) : (
                            <kbd className="absolute right-3 font-mono text-[12px] leading-[16px] tracking-[0.3px] text-[#918FA1] pointer-events-none">
                                ⌘K
                            </kbd>
                        )}
                    </div>
                )}

                {/* Primary CTA + Credits Badge + Monogram Avatar */}
                <div className="pointer-events-auto flex items-center gap-2.5 shrink-0">
                    {creditBalance && (
                        <div className="relative group/credits">
                            <Link
                                href="/billing"
                                aria-label={`Credits: ${formatDisplayCredits(creditBalance.total)} available (${formatDisplayCredits(creditBalance.monthlyCredits)} monthly, ${formatDisplayCredits(creditBalance.topUpCredits)} top-up)`}
                                className="relative overflow-hidden inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full bg-[#11111A]/88 hover:bg-[#171724]/95 border border-white/[0.09] hover:border-[#C3C0FF]/35 backdrop-blur-2xl shadow-[0_8px_24px_-10px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.08)] text-[11.5px] font-mono font-medium tabular-nums text-[#F2F1FA] transition-[background-color,border-color,box-shadow,transform] duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C3C0FF]/40"
                            >
                                <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-x-2.5 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent"
                                />
                                <Sparkles className="w-3 h-3 shrink-0 text-[#C3C0FF]/90" />
                                <span className="tracking-[-0.01em]">
                                    {formatCompactDisplayCredits(creditBalance.total)}
                                </span>
                            </Link>

                            {/* Minimalist glass breakdown popover */}
                            <div
                                role="tooltip"
                                className="pointer-events-none opacity-0 translate-y-1.5 scale-[0.98] group-hover/credits:opacity-100 group-hover/credits:translate-y-0 group-hover/credits:scale-100 group-focus-within/credits:opacity-100 group-focus-within/credits:translate-y-0 group-focus-within/credits:scale-100 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] origin-top-right absolute right-0 mt-2.5 w-56 overflow-hidden rounded-[16px] p-3.5 bg-[#0E0E17]/95 border border-white/[0.09] backdrop-blur-2xl shadow-[0_24px_56px_-16px_rgba(0,0,0,0.92),inset_0_1px_0_rgba(255,255,255,0.08)] z-50 text-[12px]"
                            >
                                <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-[#C3C0FF]/40 to-transparent"
                                />

                                <div className="flex items-center justify-between">
                                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium capitalize text-[#918FA1]">
                                        <span
                                            className={`w-1.5 h-1.5 rounded-full ${
                                                creditBalance.plan === "free"
                                                    ? "bg-[#918FA1]"
                                                    : "bg-[#7BD0FF]"
                                            }`}
                                        />
                                        {creditBalance.plan}
                                    </span>
                                    <span className="text-[10.5px] font-mono text-[#918FA1]/80">
                                        {creditBalance.total > 0
                                            ? "Active"
                                            : "Empty"}
                                    </span>
                                </div>

                                <div className="mt-2 flex items-baseline gap-1.5">
                                    <span className="text-[22px] leading-none font-semibold tracking-[-0.03em] tabular-nums text-[#F4F3FA]">
                                        {formatDisplayCredits(creditBalance.total)}
                                    </span>
                                    <span className="text-[11.5px] text-[#918FA1]">
                                        credits left
                                    </span>
                                </div>

                                {/* Slim monthly capacity indicator */}
                                <div className="mt-3 h-1 w-full rounded-full bg-white/[0.06] overflow-hidden">
                                    <div
                                        className="h-full rounded-full bg-gradient-to-r from-[#6366F1] via-[#C3C0FF] to-[#7BD0FF] transition-all duration-300"
                                        style={{
                                            width: `${
                                                creditBalance.rolloverLimit > 0
                                                    ? Math.max(
                                                          creditBalance.monthlyCredits > 0 ? 4 : 0,
                                                          Math.min(
                                                              100,
                                                              Math.round(
                                                                  (creditBalance.monthlyCredits /
                                                                      creditBalance.rolloverLimit) *
                                                                      100
                                                              )
                                                          )
                                                      )
                                                    : 0
                                            }%`,
                                        }}
                                    />
                                </div>

                                <div className="mt-3 pt-2.5 border-t border-white/[0.06] space-y-1.5 text-[11.5px]">
                                    <div className="flex items-center justify-between text-[#C7C4D8]">
                                        <span className="inline-flex items-center gap-1.5">
                                            <span className="w-1.5 h-1.5 rounded-full bg-[#C3C0FF]/80" />
                                            Monthly
                                        </span>
                                        <span className="font-mono tabular-nums text-[#E4E1EE]">
                                            {formatDisplayCredits(creditBalance.monthlyCredits)} cr
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-[#C7C4D8]">
                                        <span className="inline-flex items-center gap-1.5">
                                            <span className="w-1.5 h-1.5 rounded-full bg-[#7BD0FF]/80" />
                                            Top-up
                                        </span>
                                        <span className="font-mono tabular-nums text-[#7BD0FF]">
                                            {formatDisplayCredits(creditBalance.topUpCredits)} cr
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {hasCanvas ? <ExportProject /> : <CreateProject />}

                    <div className="relative" ref={menuRef}>
                        <button
                            type="button"
                            aria-label="Account profile"
                            aria-expanded={menuOpen}
                            onClick={() => setMenuOpen((prev) => !prev)}
                            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#181824] border border-[#3D3D4E]/70 font-mono text-[12px] leading-[16px] tracking-[0.3px] font-medium text-[#C7C4D8] hover:border-[#C3C0FF]/60 hover:text-[#E4E1EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7BD0FF] transition-colors duration-[120ms] ease-out cursor-pointer overflow-hidden"
                        >
                            {me.image ? (
                                <Avatar className="size-9">
                                    <AvatarImage src={me.image} />
                                    <AvatarFallback className="bg-[#181824] text-[#C7C4D8] font-mono text-[12px]">
                                        {initials}
                                    </AvatarFallback>
                                </Avatar>
                            ) : (
                                <span>{initials}</span>
                            )}
                        </button>

                        {menuOpen && (
                            <div className="absolute right-0 mt-2.5 w-60 rounded-[16px] border border-[#3D3D4E]/70 bg-[#11111A]/95 backdrop-blur-xl shadow-[0_20px_48px_-16px_rgba(2,2,6,0.95)] p-1.5 z-50">
                                <div className="px-3 py-2.5 border-b border-[#3D3D4E]/40 mb-1">
                                    <p className="text-[13px] font-medium text-[#E4E1EE] truncate">
                                        {me.name || "Drawply User"}
                                    </p>
                                    {me.email && (
                                        <p className="text-[11px] font-mono text-[#918FA1] truncate mt-0.5">
                                            {me.email}
                                        </p>
                                    )}
                                </div>
                                <Link
                                    href="/billing"
                                    onClick={() => setMenuOpen(false)}
                                    className="flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-[13px] text-[#C7C4D8] hover:text-[#E4E1EE] hover:bg-[#181824] transition-colors"
                                >
                                    <CreditCard className="w-3.5 h-3.5 text-[#C3C0FF]" />
                                    <span>Billing &amp; Plan</span>
                                </Link>
                                <Link
                                    href="/"
                                    onClick={() => setMenuOpen(false)}
                                    className="flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-[13px] text-[#C7C4D8] hover:text-[#E4E1EE] hover:bg-[#181824] transition-colors"
                                >
                                    <ExternalLink className="w-3.5 h-3.5 text-[#7BD0FF]" />
                                    <span>Landing Page</span>
                                </Link>
                                <div className="h-px bg-[#3D3D4E]/40 my-1" />
                                <button
                                    type="button"
                                    onClick={() => {
                                        setMenuOpen(false);
                                        void handleSignOut();
                                    }}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-[13px] text-[#FFB4AB] hover:bg-[#FFB4AB]/10 transition-colors cursor-pointer text-left"
                                >
                                    <LogOut className="w-3.5 h-3.5" />
                                    <span>Sign out</span>
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </header>
    );
};

export default Navbar;
