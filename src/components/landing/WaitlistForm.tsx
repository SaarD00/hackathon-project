"use client";

import React, { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";

const ROLE_OPTIONS = [
  "Product Designer",
  "Frontend Engineer",
  "Design Engineer",
  "Founder / PM",
] as const;

interface WaitlistFormProps {
  source?: string;
  compact?: boolean;
  id?: string;
}

export default function WaitlistForm({
  source = "hero",
  compact = false,
  id,
}: WaitlistFormProps) {
  const joinWaitlist = useMutation(api.waitlist.join);
  const stats = useQuery(api.waitlist.getStats);

  const [email, setEmail] = useState("");
  const [role, setRole] = useState<string>("Design Engineer");
  const [status, setStatus] = useState<"idle" | "submitting" | "joined" | "already_joined" | "error">("idle");
  const [position, setPosition] = useState<number | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
      setStatus("error");
      setErrorMessage("Please enter a valid work or personal email.");
      return;
    }

    setStatus("submitting");
    setErrorMessage("");

    try {
      const res = await joinWaitlist({
        email: trimmed,
        role: compact ? undefined : role,
        source,
      });
      setPosition(res.position);
      setSubmittedEmail(trimmed.toLowerCase());
      setStatus(res.status);
      setEmail("");
    } catch (err) {
      setStatus("error");
      setErrorMessage(
        err instanceof Error ? err.message : "Could not save your spot. Please try again."
      );
    }
  };

  if (status === "joined" || status === "already_joined") {
    return (
      <div
        id={id}
        className="w-full max-w-[540px] mx-auto rounded-[20px] border border-[#A5B4FC]/28 bg-gradient-to-b from-[#17152E]/78 via-[#0F0E1D]/86 to-[#090813]/92 backdrop-blur-2xl px-5 py-4 shadow-[0_20px_54px_-16px_rgba(0,0,0,0.88),0_0_34px_-10px_rgba(99,102,241,0.38),inset_0_1px_0_rgba(255,255,255,0.2)] text-left"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-full bg-[#4F46E5]/25 border border-[#7BD0FF]/45 flex items-center justify-center shrink-0 shadow-[0_0_20px_-4px_rgba(123,208,255,0.5)]">
              <span
                className="material-symbols-outlined text-[#7BD0FF]"
                style={{ fontSize: 18 }}
                aria-hidden="true"
              >
                check
              </span>
            </span>
            <div className="min-w-0">
              <p className="font-dp-label text-[14px] leading-[20px] font-semibold text-white">
                {status === "already_joined"
                  ? "You're already on the waitlist"
                  : "You're on the early access list"}
              </p>
              <p className="font-dp-body text-[12.5px] leading-[18px] text-[#A4A8B8] truncate">
                Invite updates will be sent to{" "}
                <span className="text-[#E4E1EE] font-medium">{submittedEmail}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 self-start sm:self-center">
            {position !== null && (
              <span className="px-3 py-1 rounded-full bg-[#4F46E5]/22 border border-[#C3C0FF]/35 font-dp-code text-[12px] font-medium text-[#C3C0FF] tabular-nums">
                #{position} in line
              </span>
            )}
            <button
              type="button"
              onClick={() => setStatus("idle")}
              className="px-2.5 py-1 rounded-full text-[11.5px] font-dp-label text-[#918FA1] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              Add another
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div id={id} className="w-full max-w-[540px] mx-auto">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="relative flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-1.5 rounded-[24px] sm:rounded-full bg-[#0B0C16]/85 border border-white/[0.12] focus-within:border-[#A5B4FC]/45 shadow-[0_18px_48px_-14px_rgba(0,0,0,0.85),0_0_32px_-12px_rgba(99,102,241,0.32),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl transition-all duration-200"
      >
        <div className="flex items-center gap-2.5 flex-1 min-w-0 pl-3.5 pr-2">
          <span
            className="material-symbols-outlined text-[#918FA1] shrink-0"
            style={{ fontSize: 18 }}
            aria-hidden="true"
          >
            mail
          </span>
          <input
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (status === "error") {
                setStatus("idle");
                setErrorMessage("");
              }
            }}
            placeholder="Enter your email for early access..."
            aria-label="Email address for waitlist"
            autoComplete="email"
            disabled={status === "submitting"}
            className="w-full min-w-0 bg-transparent py-2.5 font-dp-body text-[14px] leading-[20px] text-white placeholder:text-[#7C7E8C] outline-none disabled:opacity-60"
          />
        </div>

        <button
          type="submit"
          disabled={status === "submitting"}
          className="dp-grad-pill shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7BD0FF] cursor-pointer disabled:opacity-70"
        >
          <span className="w-full inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#090A18] hover:bg-[#131530] text-white font-dp-label text-[13.5px] leading-[20px] font-medium transition-colors duration-[120ms] ease-out whitespace-nowrap">
            <span>{status === "submitting" ? "Reserving..." : "Join Waitlist"}</span>
            <span
              className="material-symbols-outlined text-[#C3C0FF]"
              style={{ fontSize: 17 }}
              aria-hidden="true"
            >
              {status === "submitting" ? "hourglass_top" : "arrow_forward"}
            </span>
          </span>
        </button>
      </form>

      {!compact && (
        <div className="mt-3.5 flex flex-wrap items-center justify-center gap-1.5">
          {ROLE_OPTIONS.map((opt) => {
            const active = role === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => setRole(opt)}
                className={`px-3 py-1 rounded-full font-dp-code text-[11px] leading-[16px] transition-all cursor-pointer border ${
                  active
                    ? "bg-[#4F46E5]/24 border-[#A5B4FC]/45 text-[#E4E1EE]"
                    : "bg-white/[0.03] border-white/[0.07] text-[#8E92A4] hover:text-[#E4E1EE] hover:border-white/[0.14]"
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      )}

      {status === "error" && errorMessage ? (
        <p role="alert" className="mt-2.5 font-dp-body text-[12.5px] text-[#FFB4AB] text-center">
          {errorMessage}
        </p>
      ) : (
        <p className="mt-3 font-dp-code text-[11.5px] leading-[16px] text-[#8E92A4]/90 text-center">
          {stats && stats.count > 0
            ? `${stats.count.toLocaleString()} product builders registered · Private beta batches open weekly`
            : "Private beta launching soon · Rolling early-access invites weekly"}
        </p>
      )}
    </div>
  );
}
