"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Check, Copy, Loader2, Sparkles, X } from "lucide-react";
import DrawplyLogo from "./DrawplyLogo";

const ROLE_OPTIONS = ["Designer", "Engineer", "Founder", "Product"] as const;

export const OPEN_WAITLIST_MODAL_EVENT = "drawply:open-waitlist";

interface WaitlistFormProps {
  source?: "hero" | "footer" | "page";
  showExtras?: boolean;
  inputId?: string;
  className?: string;
}

interface WaitlistResponse {
  ok: boolean;
  alreadyJoined?: boolean;
  position?: number;
  total?: number;
  emailSent?: boolean;
  message?: string;
  error?: string;
}

export default function WaitlistForm({
  source = "hero",
  showExtras = false,
  inputId,
  className = "",
}: WaitlistFormProps) {
  const isModalMode = !showExtras;
  const [modalOpen, setModalOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    alreadyJoined: boolean;
    position: number;
    total: number;
    emailSent: boolean;
    message: string;
  } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const emailInputRef = useRef<HTMLInputElement | null>(null);

  // Allow the Navbar "Join Waitlist" button to open the hero waitlist modal from anywhere
  useEffect(() => {
    if (!isModalMode || source !== "hero") return;
    const onOpen = () => {
      setError(null);
      setModalOpen(true);
    };
    window.addEventListener(OPEN_WAITLIST_MODAL_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_WAITLIST_MODAL_EVENT, onOpen);
  }, [isModalMode, source]);

  // Escape key & scroll lock while modal is open
  useEffect(() => {
    if (!modalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      emailInputRef.current?.focus();
    }, 60);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [modalOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
      setError("Please enter a valid email address.");
      emailInputRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmed,
          name: name.trim() ? name.trim() : undefined,
          role: role || undefined,
          source,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as WaitlistResponse;
      if (!res.ok || !data.ok) {
        setError(data.error || "Something went wrong. Please try again.");
        return;
      }

      const pos = data.position ?? 1;
      const tot = data.total ?? pos;
      setResult({
        alreadyJoined: Boolean(data.alreadyJoined),
        position: pos,
        total: tot,
        emailSent: Boolean(data.emailSent),
        message:
          data.message ||
          (data.alreadyJoined
            ? `You're already on the Drawply waitlist (#${pos}).`
            : `You're on the waitlist! You're #${pos} in line.`),
      });
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyShareLink = async () => {
    try {
      const url = `${window.location.origin}/waitlist`;
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const renderSuccessCard = (compact = false) => (
    <div
      role="status"
      className={
        compact
          ? "text-left"
          : `w-full max-w-[490px] rounded-[20px] p-4 sm:p-5 bg-gradient-to-b from-[#17152E]/80 via-[#0F0E1D]/85 to-[#090813]/90 border border-[#A5B4FC]/30 backdrop-blur-2xl shadow-[0_20px_50px_-14px_rgba(0,0,0,0.85),0_0_34px_-12px_rgba(124,58,237,0.38),inset_0_1px_0_rgba(255,255,255,0.2)] text-left ${className}`
      }
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#6366F1]/25 border border-[#C3C0FF]/40 text-[#E0E7FF]">
          <Check className="w-4 h-4" />
        </span>
        <div className="flex-1 min-w-0">
          <p className="font-dp-title text-[15px] font-semibold text-white">
            {result?.alreadyJoined ? "Already reserved" : "You’re on the list!"}
          </p>
          <p className="font-dp-body text-[13px] leading-[20px] text-[#B8B4CC] mt-1">
            {result?.message}{" "}
            {result?.emailSent ? (
              <>
                Check your inbox — we sent a confirmation to{" "}
                <span className="text-[#E4E1EE] font-medium">
                  {email.trim().toLowerCase()}
                </span>
                .
              </>
            ) : (
              <>
                We&apos;ll email{" "}
                <span className="text-[#E4E1EE] font-medium">
                  {email.trim().toLowerCase()}
                </span>{" "}
                as soon as your invite is ready.
              </>
            )}
          </p>
          <div className="flex flex-wrap items-center gap-2 mt-4">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#6366F1]/18 border border-[#A5B4FC]/28 font-dp-code text-[11px] text-[#D8D4FF]">
              <Sparkles className="w-3 h-3 text-[#7BD0FF]" />
              Spot #{result?.position}
            </span>
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] font-dp-label text-[11.5px] text-[#E4E1EE] transition-colors cursor-pointer"
            >
              {copiedLink ? (
                <Check className="w-3 h-3 text-[#7BD0FF]" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
              {copiedLink ? "Link copied" : "Share waitlist"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  // Modal trigger mode for Hero & Footer on the landing page
  if (isModalMode) {
    return (
      <div className={`w-full max-w-[490px] flex flex-col items-center gap-3 ${className}`}>
        <div className="w-full max-w-[490px] flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setModalOpen(true);
            }}
            className="dp-grad-pill focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7BD0FF] cursor-pointer"
          >
            <span className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-[#090A18] hover:bg-[#141633] text-white font-dp-label text-[14px] leading-[20px] font-medium transition-colors duration-[120ms] ease-out whitespace-nowrap">
              <span>{result ? `Reserved · Spot #${result.position}` : "Join Waitlist"}</span>
              {result ? (
                <Check className="w-4 h-4 text-[#7BD0FF]" />
              ) : (
                <ArrowRight className="w-4 h-4 text-[#C3C0FF]" />
              )}
            </span>
          </button>
        </div>

        {modalOpen &&
          typeof document !== "undefined" &&
          createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="drawply-waitlist-modal-title"
              className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-[#04040A]/58 backdrop-blur-md animate-in fade-in duration-150"
              onClick={() => setModalOpen(false)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-[400px] rounded-[24px] p-6 backdrop-blur-2xl backdrop-saturate-[180%] bg-gradient-to-b from-[#17152E]/58 via-[#0F0E1D]/64 to-[#090813]/74 border border-[#C3C0FF]/22 shadow-[0_28px_80px_-16px_rgba(0,0,0,0.9),0_0_48px_-14px_rgba(124,58,237,0.28),inset_0_1px_0_rgba(255,255,255,0.26),inset_0_-1px_0_rgba(165,180,252,0.12),inset_0_0_32px_-16px_rgba(139,92,246,0.3)] text-[#E4E1EE] overflow-hidden"
              >
                {/* Liquid-glass top specular edge highlight */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[#E0E7FF]/55 to-transparent"
                />
                {/* Subtle internal liquid-glass refraction orbs */}
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[24px]">
                  <div className="absolute -top-12 -left-10 w-44 h-32 rounded-full bg-[#8B5CF6]/[0.14] blur-2xl" />
                  <div className="absolute -bottom-14 -right-10 w-44 h-32 rounded-full bg-[#38BDF8]/[0.09] blur-2xl" />
                  <div className="absolute inset-0 bg-gradient-to-b from-white/[0.06] via-transparent to-transparent" />
                </div>

                {/* Close button */}
                <button
                  type="button"
                  aria-label="Close waitlist modal"
                  onClick={() => setModalOpen(false)}
                  className="relative z-10 ml-auto -mt-1 -mr-1 mb-0 float-right w-8 h-8 rounded-full flex items-center justify-center text-[#C7C4D8]/80 hover:text-white hover:bg-white/[0.1] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>

                <div className="relative z-10 mb-4">
                  <DrawplyLogo className="w-7 h-7" />
                </div>

                {result ? (
                  <div className="relative z-10">{renderSuccessCard(true)}</div>
                ) : (
                  <div className="relative z-10">
                    <h2
                      id="drawply-waitlist-modal-title"
                      className="text-[20px] leading-[26px] font-semibold tracking-[-0.025em] text-[#F4F3FA]"
                    >
                      Join the waitlist
                    </h2>
                    <p className="text-[13.5px] leading-[20px] text-[#B2AFC4] mt-1">
                      Get early access to Drawply. Invites roll out weekly.
                    </p>

                    <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-3">
                      <div className="text-left">
                        <input
                          ref={emailInputRef}
                          id={inputId || "waitlist-modal-email"}
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          autoCapitalize="none"
                          required
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (error) setError(null);
                          }}
                          placeholder="Enter your email..."
                          aria-label="Email address"
                          disabled={submitting}
                          className="w-full h-11 px-4 rounded-[12px] bg-[#080812]/65 backdrop-blur-md border border-white/[0.14] focus:border-[#C3C0FF]/50 text-base sm:text-[14px] text-white placeholder:text-[#8E92A4] outline-none shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-colors disabled:opacity-60"
                        />
                        {error && (
                          <p role="alert" className="text-[12px] text-rose-300/95 mt-1.5 px-1">
                            {error}
                          </p>
                        )}
                      </div>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="dp-grad-pill w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7BD0FF] disabled:opacity-65 cursor-pointer"
                      >
                        <span className="w-full h-10 inline-flex items-center justify-center gap-2 px-5 rounded-full bg-[#090A18]/90 hover:bg-[#13152B]/95 text-white text-[13.5px] font-medium transition-colors">
                          {submitting ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin text-[#C3C0FF]" />
                              <span>Joining...</span>
                            </>
                          ) : (
                            <>
                              <span>Reserve spot</span>
                              <ArrowRight className="w-3.5 h-3.5 text-[#C3C0FF]" />
                            </>
                          )}
                        </span>
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>,
            document.body
          )}
      </div>
    );
  }

  // Inline full form mode (standalone `/waitlist` page)
  if (result) {
    return renderSuccessCard(false);
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={`w-full max-w-[490px] flex flex-col gap-3 ${className}`}
    >
      <div className="flex flex-col gap-2.5 text-left">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name (optional)"
          autoComplete="name"
          maxLength={80}
          className="w-full h-11 px-4 rounded-full bg-[#0D0E1D]/85 border border-[#A5B4FC]/18 focus:border-[#C3C0FF]/48 text-base sm:text-[14px] text-white placeholder:text-[#7E8196] outline-none backdrop-blur-xl transition-colors"
        />
        <div className="flex flex-wrap items-center gap-1.5">
          {ROLE_OPTIONS.map((opt) => {
            const active = role === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => setRole(active ? "" : opt)}
                className={`px-3 py-1.5 rounded-full text-[12px] font-medium border transition-all cursor-pointer ${
                  active
                    ? "bg-[#6366F1]/28 border-[#C3C0FF]/45 text-white shadow-[0_0_16px_-6px_rgba(129,140,248,0.65)]"
                    : "bg-white/[0.03] border-white/[0.1] text-[#9A9BB0] hover:text-white hover:bg-white/[0.07]"
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-1.5 rounded-[22px] sm:rounded-full bg-[#0C0D1B]/85 border border-[#A5B4FC]/22 focus-within:border-[#C3C0FF]/48 backdrop-blur-2xl shadow-[0_18px_46px_-16px_rgba(0,0,0,0.88),0_0_32px_-14px_rgba(124,58,237,0.34),inset_0_1px_0_rgba(255,255,255,0.12)] transition-all">
        <input
          ref={emailInputRef}
          id={inputId}
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error) setError(null);
          }}
          placeholder="Enter your email..."
          aria-label="Email address"
          disabled={submitting}
          className="flex-1 min-w-0 h-10 sm:h-11 px-4 bg-transparent text-base sm:text-[14px] text-white placeholder:text-[#7E8196] outline-none disabled:opacity-60"
        />

        <button
          type="submit"
          disabled={submitting}
          className="dp-grad-pill shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7BD0FF] disabled:opacity-65 cursor-pointer"
        >
          <span className="w-full inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#090A18] hover:bg-[#141633] text-white font-dp-label text-[13.5px] leading-[20px] font-medium transition-colors duration-[120ms] ease-out whitespace-nowrap">
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#C3C0FF]" />
                <span>Joining...</span>
              </>
            ) : (
              <>
                <span>Join Waitlist</span>
                <ArrowRight className="w-4 h-4 text-[#C3C0FF]" />
              </>
            )}
          </span>
        </button>
      </div>

      {error && (
        <p role="alert" className="text-[12.5px] text-rose-300/95 px-2 text-center sm:text-left">
          {error}
        </p>
      )}
    </form>
  );
}
