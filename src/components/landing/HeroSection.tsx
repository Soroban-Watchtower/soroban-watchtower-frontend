"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Zap,
} from "lucide-react";

interface PreviewEvent {
  id: string;
  timestamp: string;
  ledger: string;
  tag: "XDR DECODE" | "CRITICAL" | "CIRCUIT BREAKER" | "DISPATCHED";
  tagClass: string;
  contract: string;
  message: string;
  detail: string;
  latency: string;
}

const PREVIEW_EVENTS: PreviewEvent[] = [
  {
    id: "evt-1",
    timestamp: "19:42:08.114",
    ledger: "#54,912,804",
    tag: "XDR DECODE",
    tagClass: "border-soroban/40 bg-soroban/15 text-soroban",
    contract: "CDLZ...CYSC",
    message: "SAC transfer decoded: 425,000.00 USDC",
    detail: "from GB7X...9K2Q -> GDRV...4M8A (inSuccessfulContractCall=true)",
    latency: "38ms",
  },
  {
    id: "evt-2",
    timestamp: "19:42:08.192",
    ledger: "#54,912,804",
    tag: "CRITICAL",
    tagClass: "border-critical/40 bg-critical/15 text-critical",
    contract: "CDLZ...CYSC",
    message: "Rule OUTFLOW_VELOCITY breached (170% of 60s cap)",
    detail: "matched=425,000.00 USDC | threshold=250,000.00 USDC | severity=CRITICAL",
    latency: "78ms",
  },
  {
    id: "evt-3",
    timestamp: "19:42:08.426",
    ledger: "#54,912,805",
    tag: "CIRCUIT BREAKER",
    tagClass: "border-warning/40 bg-warning/15 text-warning",
    contract: "CDLZ...CYSC",
    message: "Guardian invoked emergency pause() -> CONFIRMED",
    detail: "tx=9f4a8e...c71b | fee=0.00412 XLM | mode=ACTIVE",
    latency: "312ms",
  },
  {
    id: "evt-4",
    timestamp: "19:42:08.488",
    ledger: "#54,912,805",
    tag: "DISPATCHED",
    tagClass: "border-healthy/40 bg-healthy/15 text-healthy",
    contract: "CDLZ...CYSC",
    message: "Forensic alert delivered to PagerDuty, Slack & Discord",
    detail: "3/3 channels DELIVERED | SSE subscribers notified",
    latency: "374ms",
  },
];

const METRICS = [
  { label: "Event-to-Alert Latency", value: "< 450ms" },
  { label: "XDR / SAC Decoding", value: "100% Native" },
  { label: "Defense Execution", value: "Auto + Dry-Run" },
] as const;

export function HeroSection() {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % PREVIEW_EVENTS.length);
    }, 2_800);
    return () => clearInterval(timer);
  }, []);

  const currentEvent = PREVIEW_EVENTS[activeIndex];

  return (
    <section className="relative overflow-hidden border-b border-border/80 bg-obsidian">
      {/* Subtle radial cyan & obsidian security grid glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(6,182,212,0.14),transparent_60%)]"
      />

      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24">
        {/* Left Column: Copy & CTAs */}
        <div className="space-y-6 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-soroban/30 bg-card/90 px-3 py-1 text-xs font-medium text-soroban">
            <span className="h-2 w-2 animate-pulse rounded-full bg-healthy shadow-[0_0_8px_var(--healthy)]" />
            <span>Live Soroban Mainnet &amp; Testnet Sentinel</span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
            Sub-Second Threat Surveillance &amp; Automated On-Chain Defense for{" "}
            <span className="text-soroban">Stellar Soroban</span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-muted-foreground">
            Decode raw Soroban XDR contract events and SAC token flows in real
            time, evaluate deterministic anomaly rules, and trigger automated
            Guardian circuit-breaker transactions before exploits drain
            protocol liquidity.
          </p>

          {/* Dual CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-lg bg-soroban px-5 py-3 text-sm font-semibold text-obsidian shadow-[0_0_24px_rgba(6,182,212,0.3)] transition-colors hover:bg-soroban/90"
            >
              <span>Launch Watchtower</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/docs"
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-5 py-3 text-sm font-medium text-foreground transition-colors hover:border-soroban/40 hover:bg-surface-elevated"
            >
              <BookOpen className="h-4 w-4 text-soroban" />
              <span>Explore API Docs</span>
            </Link>
          </div>

          {/* Institutional Telemetry Metrics */}
          <div className="grid grid-cols-3 gap-4 border-t border-border/80 pt-6">
            {METRICS.map((metric) => (
              <div key={metric.label}>
                <p className="font-ledger text-lg font-semibold text-foreground">
                  {metric.value}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {metric.label}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Animated Live Terminal / Alert Preview Card */}
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-[0_24px_70px_rgba(0,0,0,0.65)]">
            {/* Terminal Chrome Header */}
            <div className="flex items-center justify-between border-b border-border bg-obsidian/90 px-4 py-3">
              <div className="flex items-center gap-2">
                <Terminal className="h-4 w-4 text-soroban" />
                <span className="font-ledger text-xs font-medium text-foreground">
                  watchtower-stream://mainnet
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-healthy/30 bg-healthy/10 px-2.5 py-0.5 font-ledger text-[11px] text-healthy">
                  <Activity className="h-3 w-3" />
                  SSE LIVE
                </span>
              </div>
            </div>

            {/* Active Alert Highlight Banner */}
            <div className="border-b border-border bg-surface-elevated/60 px-4 py-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  {currentEvent.tag === "CRITICAL" ? (
                    <ShieldAlert className="h-4 w-4 text-critical" />
                  ) : currentEvent.tag === "DISPATCHED" ? (
                    <CheckCircle2 className="h-4 w-4 text-healthy" />
                  ) : (
                    <ShieldCheck className="h-4 w-4 text-soroban" />
                  )}
                  <span>{currentEvent.message}</span>
                </div>
                <span className="font-ledger shrink-0 text-[11px] text-muted-foreground">
                  {currentEvent.latency}
                </span>
              </div>
              <p className="font-ledger mt-1 truncate text-[11px] text-muted-foreground">
                {currentEvent.detail}
              </p>
            </div>

            {/* Live Pipeline Feed */}
            <div className="divide-y divide-border/60 p-2">
              {PREVIEW_EVENTS.map((item, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`w-full rounded-lg px-3 py-2.5 text-left transition-colors ${
                      isActive
                        ? "bg-surface-elevated ring-1 ring-soroban/40"
                        : "hover:bg-obsidian/50"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-ledger text-[11px] text-muted-foreground">
                          {item.timestamp}
                        </span>
                        <span
                          className={`font-ledger rounded border px-1.5 py-0.5 text-[10px] font-semibold ${item.tagClass}`}
                        >
                          {item.tag}
                        </span>
                        <span className="font-ledger text-[11px] text-soroban">
                          {item.contract}
                        </span>
                      </div>
                      <span className="font-ledger text-[11px] text-muted-foreground">
                        {item.ledger}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-medium text-foreground">
                      {item.message}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Terminal Footer Bar */}
            <div className="flex items-center justify-between border-t border-border bg-obsidian/80 px-4 py-2.5 text-[11px] text-muted-foreground">
              <div className="flex items-center gap-1.5 font-ledger">
                <Zap className="h-3.5 w-3.5 text-soroban" />
                <span>Guardian Circuit-Breaker: ARMED</span>
              </div>
              <div className="flex items-center gap-1.5">
                {PREVIEW_EVENTS.map((item, idx) => (
                  <span
                    key={item.id}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === activeIndex
                        ? "w-4 bg-soroban"
                        : "w-1.5 bg-border"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
