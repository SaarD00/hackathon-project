import React from "react";
import { notFound } from "next/navigation";
import { fetchQuery } from "convex/nextjs";
import { convexAuthNextjsToken } from "@convex-dev/auth/nextjs/server";
import { api } from "../../../../convex/_generated/api";
import { getAIConfig } from "@/lib/ai/config";
import { Activity, Cpu, ShieldAlert, Zap } from "lucide-react";

export const dynamic = "force-dynamic";

type TelemetryRow = {
  _id: string;
  model: string;
  stage: string;
  mode: string;
  routeReason: string;
  inputTokens: number;
  outputTokens: number;
  thinkingTokens: number;
  cachedTokens: number;
  latencyMs: number;
  validationPassed: boolean;
  escalated: boolean;
  status: string;
  refunded: boolean;
  simulatedCostUsd: number;
  simulatedCredits: number;
  createdAt: number;
};

type TelemetrySummary = {
  billingEnabled: boolean;
  totalRequests: number;
  passedCount: number;
  escalatedCount: number;
  refundedCount: number;
  rateLimitedCount: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalThinkingTokens: number;
  totalCachedTokens: number;
  cacheHitRate: number;
  totalSimulatedCostUsd: number;
  totalSimulatedCredits: number;
};

export default async function DevAITelemetryPage() {
  const cfg = getAIConfig();
  if (!cfg.telemetryEnabled) {
    notFound();
  }

  let warning: string | null = null;
  let summary: TelemetrySummary = {
    billingEnabled: false,
    totalRequests: 0,
    passedCount: 0,
    escalatedCount: 0,
    refundedCount: 0,
    rateLimitedCount: 0,
    totalInputTokens: 0,
    totalOutputTokens: 0,
    totalThinkingTokens: 0,
    totalCachedTokens: 0,
    cacheHitRate: 0,
    totalSimulatedCostUsd: 0,
    totalSimulatedCredits: 0,
  };
  let generations: TelemetryRow[] = [];

  try {
    let token: string | undefined;
    try {
      token = (await convexAuthNextjsToken()) ?? undefined;
    } catch {
      token = undefined;
    }
    const [s, g] = await Promise.all([
      fetchQuery(api.aiTelemetry.getTelemetrySummary, { limit: 200 }, token ? { token } : undefined),
      fetchQuery(api.aiTelemetry.listRecentGenerations, { limit: 50 }, token ? { token } : undefined),
    ]);
    summary = s;
    generations = g as TelemetryRow[];
  } catch (err) {
    warning =
      err instanceof Error
        ? `Convex telemetry table not reachable yet (push convex/schema.ts with npx convex dev --once). Detail: ${err.message}`
        : "Convex telemetry table not reachable yet.";
  }

  return (
    <main className="min-h-screen bg-[#050509] text-[#F2F1FA] px-6 py-10">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#A5B4FC]/25 bg-[#6366F1]/12 px-3 py-1 text-[11px] font-medium text-[#C3C0FF]">
              <Cpu className="h-3.5 w-3.5" />
              DEV TELEMETRY · billingEnabled: false
            </div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Drawply AI Engine Ledger
            </h1>
            <p className="text-sm text-[#9A97B0]">
              Simulated production COGS, routing decisions, implicit cache hits, and escalation status ({cfg.providerMode} · {cfg.rpmLimit} RPM / {cfg.rpdLimit} RPD dev cap).
            </p>
          </div>
          <a
            href="/api/ai/telemetry"
            className="rounded-full border border-white/[0.12] bg-white/[0.04] px-4 py-2 text-xs font-mono text-[#D8D4FF] hover:bg-white/[0.08] transition-colors"
          >
            GET /api/ai/telemetry
          </a>
        </header>

        {warning && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-400/25 bg-amber-500/10 p-4 text-xs text-amber-100">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <span>{warning}</span>
          </div>
        )}

        <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <div className="rounded-2xl border border-white/[0.1] bg-gradient-to-b from-[#17152E]/65 to-[#0C0B16]/80 p-4">
            <div className="flex items-center gap-2 text-xs text-[#9A97B0]">
              <Activity className="h-3.5 w-3.5 text-[#818CF8]" />
              Total Requests
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums">
              {summary.totalRequests}
            </p>
            <p className="mt-1 text-[11px] text-[#7E7B94]">
              {summary.passedCount} passed · {summary.escalatedCount} escalated · {summary.refundedCount} refunded
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.1] bg-gradient-to-b from-[#17152E]/65 to-[#0C0B16]/80 p-4">
            <div className="flex items-center gap-2 text-xs text-[#9A97B0]">
              <Zap className="h-3.5 w-3.5 text-[#A78BFA]" />
              Simulated COGS
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums">
              ${summary.totalSimulatedCostUsd.toFixed(4)}
            </p>
            <p className="mt-1 text-[11px] text-[#7E7B94]">
              {summary.totalSimulatedCredits.toFixed(2)} simulated credits (Free Tier)
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.1] bg-gradient-to-b from-[#17152E]/65 to-[#0C0B16]/80 p-4">
            <p className="text-xs text-[#9A97B0]">Implicit Cache Hit Rate</p>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#93C5FD]">
              {(summary.cacheHitRate * 100).toFixed(1)}%
            </p>
            <p className="mt-1 text-[11px] text-[#7E7B94]">
              {summary.totalCachedTokens.toLocaleString()} / {summary.totalInputTokens.toLocaleString()} input tokens
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.1] bg-gradient-to-b from-[#17152E]/65 to-[#0C0B16]/80 p-4">
            <p className="text-xs text-[#9A97B0]">Output + Thinking Tokens</p>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums">
              {(summary.totalOutputTokens + summary.totalThinkingTokens).toLocaleString()}
            </p>
            <p className="mt-1 text-[11px] text-[#7E7B94]">
              {summary.totalOutputTokens.toLocaleString()} out · {summary.totalThinkingTokens.toLocaleString()} think
            </p>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0B0A14]/90">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/[0.08] bg-white/[0.02] text-[#9A97B0]">
                <tr>
                  <th className="px-4 py-3 font-medium">Model</th>
                  <th className="px-4 py-3 font-medium">Mode / Stage</th>
                  <th className="px-4 py-3 font-medium">Route Reason</th>
                  <th className="px-4 py-3 font-medium text-right">In / Out / Think / Cache</th>
                  <th className="px-4 py-3 font-medium text-right">Latency</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Sim. USD</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {generations.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-[#7E7B94]">
                      No AI generations recorded yet. Call <code className="text-[#C3C0FF]">POST /api/ai/generate</code> to populate telemetry.
                    </td>
                  </tr>
                ) : (
                  generations.map((row) => (
                    <tr key={row._id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 font-mono text-[#E4E1EE] whitespace-nowrap">
                        {row.model}
                        {row.escalated && (
                          <span className="ml-1.5 rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-200">
                            esc
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-[#C7C4D8]">
                        <div>{row.mode}</div>
                        <div className="text-[10px] text-[#7E7B94]">{row.stage}</div>
                      </td>
                      <td className="px-4 py-3 max-w-[260px] truncate text-[#9A97B0]" title={row.routeReason}>
                        {row.routeReason}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#C7C4D8] whitespace-nowrap">
                        {row.inputTokens} / {row.outputTokens} / {row.thinkingTokens} /{" "}
                        <span className="text-[#93C5FD]">{row.cachedTokens}</span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#9A97B0] whitespace-nowrap">
                        {row.latencyMs}ms
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-medium ${
                            row.validationPassed
                              ? "bg-emerald-500/15 text-emerald-300 border border-emerald-400/25"
                              : row.status === "rate_limited"
                                ? "bg-amber-500/15 text-amber-200 border border-amber-400/25"
                                : "bg-rose-500/15 text-rose-200 border border-rose-400/25"
                          }`}
                        >
                          {row.validationPassed ? "pass" : row.refunded ? "refunded" : row.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#D8D4FF] whitespace-nowrap">
                        ${row.simulatedCostUsd.toFixed(5)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
