"use client";

import React, { useEffect, useState } from "react";
import { ArrowRight, Check, Copy, Loader2, Sparkles } from "lucide-react";

const ROLE_OPTIONS = ["Designer", "Engineer", "Founder", "Product"] as const;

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
  const [liveCount, setLiveCount] = useState<number | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/waitlist")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { ok?: boolean; count?: number } | null) => {
        if (active && typeof data?.count === "number") {
          setLiveCount(data.count);
        }
      })
      .catch(() => {
        // Silently ignore if offline
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
      setError("Please enter a valid email address.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmed,
          name: showExtras && name.trim() ? name.trim() : undefined,
          role: showExtras && role ? role : undefined,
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
      setLiveCount(tot);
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

  if (result) {
    return (
      <div
        role="status"
        className={`w-full max-w-[490px] rounded-[20px] p-4 sm:p-5 bg-gradient-to-b from-[#17152E]/80 via-[#0F0E1D]/85 to-[#090813]/90 border border-[#A5B4FC]/30 backdrop-blur-2xl shadow-[0_20px_50px_-14px_rgba(0,0,0,0.85),0_0_34px_-12px_rgba(124,58,237,0.38),inset_0_1px_0_rgba(255,255,255,0.2)] text-left ${className}`}
      >
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#6366F1]/25 border border-[#C3C0FF]/40 text-[#E0E7FF]">
            <Check className="w-4 h-4" />
          </span>
          <div className="flex-1 min-w-0">
            <p className="font-dp-title text-[14.5px] font-semibold text-white">
              {result.alreadyJoined ? "Already reserved" : "You’re on the list!"}
            </p>
            <p className="font-dp-body text-[13px] leading-[20px] text-[#B8B4CC] mt-0.5">
              {result.message}{" "}
              {result.emailSent ? (
                <>
                  Check your inbox — we sent a confirmation to{" "}
                  <span className="text-[#E4E1EE] font-medium">{email.trim().toLowerCase()}</span>.
                </>
              ) : (
                <>
                  We&apos;ll email{" "}
                  <span className="text-[#E4E1EE] font-medium">{email.trim().toLowerCase()}</span>{" "}
                  as soon as your invite is ready.
                </>
              )}
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#6366F1]/18 border border-[#A5B4FC]/28 font-dp-code text-[11px] text-[#D8D4FF]">
                <Sparkles className="w-3 h-3 text-[#7BD0FF]" />
                Spot #{result.position}
              </span>
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] font-dp-label text-[11.5px] text-[#E4E1EE] transition-colors cursor-pointer"
              >
                {copiedLink ? <Check className="w-3 h-3 text-[#7BD0FF]" /> : <Copy className="w-3 h-3" />}
                {copiedLink ? "Link copied" : "Share waitlist"}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={`w-full max-w-[490px] flex flex-col gap-3 ${className}`}>
      {showExtras && (
        <div className="flex flex-col gap-2.5 text-left">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name (optional)"
            autoComplete="name"
            maxLength={80}
            className="w-full h-11 px-4 rounded-full bg-[#0D0E1D]/85 border border-[#A5B4FC]/18 focus:border-[#C3C0FF]/48 text-[14px] text-white placeholder:text-[#7E8196] outline-none backdrop-blur-xl transition-colors"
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
      )}

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-1.5 rounded-[22px] sm:rounded-full bg-[#0C0D1B]/85 border border-[#A5B4FC]/22 focus-within:border-[#C3C0FF]/48 backdrop-blur-2xl shadow-[0_18px_46px_-16px_rgba(0,0,0,0.88),0_0_32px_-14px_rgba(124,58,237,0.34),inset_0_1px_0_rgba(255,255,255,0.12)] transition-all">
        <input
          id={inputId}
          type="email"
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error) setError(null);
          }}
          placeholder="Enter your work email..."
          autoComplete="email"
          aria-label="Email address"
          disabled={submitting}
          className="flex-1 min-w-0 h-10 sm:h-11 px-4 bg-transparent text-[14px] text-white placeholder:text-[#7E8196] outline-none disabled:opacity-60"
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

      <div className="flex items-center justify-center gap-2 text-[12px] text-[#8E92A4]">
        <span className="w-1.5 h-1.5 rounded-full bg-[#7BD0FF]" aria-hidden="true" />
        <span>
          {liveCount !== null && liveCount > 0
            ? `${liveCount.toLocaleString()} ${liveCount === 1 ? "builder" : "builders"} already on the waitlist · Invites rolling out weekly`
            : "Early access invites rolling out weekly · No spam"}
        </span>
      </div>
    </form>
  );
}
