"use client";

import { useState } from "react";
import {
  ArrowRight,
  Binary,
  Radio,
  ScanSearch,
  ShieldAlert,
} from "lucide-react";

interface PipelineStage {
  step: string;
  id: string;
  title: string;
  subtitle: string;
  latency: string;
  accentClass: string;
  activeBorderClass: string;
  icon: typeof Radio;
  highlights: string[];
  payloadLabel: string;
  payloadSnippet: string;
}

const PIPELINE_STAGES: PipelineStage[] = [
  {
    step: "01",
    id: "rpc",
    title: "Soroban RPC (getEvents)",
    subtitle: "5-contract batched ledger ingestion",
    latency: "~120ms",
    accentClass: "border-soroban/30 bg-soroban/10 text-soroban",
    activeBorderClass: "border-soroban ring-1 ring-soroban/40",
    icon: Radio,
    highlights: [
      "Batches up to 5 contract IDs per getEvents call (80% fewer RPC requests)",
      "Persists ledger cursors to guarantee zero missed events across restarts",
      "Routes unparseable frames into Dead-Letter Quarantine automatically",
    ],
    payloadLabel: "JSON-RPC Request · getEvents",
    payloadSnippet: `{
  "method": "getEvents",
  "params": {
    "startLedger": 54912804,
    "filters": [{ "type": "contract", "contractIds": ["CDLZ...CYSC", "+4 batched"] }]
  }
}`,
  },
  {
    step: "02",
    id: "decoder",
    title: "XDR BigInt Decoder",
    subtitle: "Zero-loss i128/u128 ScVal decoding",
    latency: "~18ms",
    accentClass: "border-soroban/30 bg-soroban/10 text-soroban",
    activeBorderClass: "border-soroban ring-1 ring-soroban/40",
    icon: Binary,
    highlights: [
      "Decodes raw base64 XDR ScVal topics and values into typed JSON",
      "Extracts SAC transfers with exact 128-bit BigInt stroop math (7 decimals)",
      "Normalizes StrKey C... contract and G... account identifiers",
    ],
    payloadLabel: "DecodedSorobanEvent · SAC Transfer",
    payloadSnippet: `{
  "contractId": "CDLZ...CYSC",
  "topics": ["transfer", "GB7X...9K2Q", "GDRV...4M8A"],
  "sacTransfer": { "assetCode": "USDC", "amountStroops": "4250000000000" },
  "inSuccessfulContractCall": true
}`,
  },
  {
    step: "03",
    id: "detectors",
    title: "Anomaly Detectors",
    subtitle: "Stateful sliding-window rules engine",
    latency: "~42ms",
    accentClass: "border-warning/30 bg-warning/10 text-warning",
    activeBorderClass: "border-warning ring-1 ring-warning/40",
    icon: ScanSearch,
    highlights: [
      "Evaluates RapidDrain, FailedTxBurst, UnauthorizedAdmin & Upgrade rules",
      "Maintains rolling BigInt outflow windows per monitored contract",
      "Applies per-rule cooldown locks to eliminate alert fatigue storms",
    ],
    payloadLabel: "Rule Match · OUTFLOW_VELOCITY",
    payloadSnippet: `{
  "ruleType": "OUTFLOW_VELOCITY",
  "severity": "CRITICAL",
  "windowSeconds": 60,
  "matchedValue": "425,000.00 USDC",
  "thresholdValue": "250,000.00 USDC"
}`,
  },
  {
    step: "04",
    id: "response",
    title: "War-Room Alerts + pause() Defender",
    subtitle: "5-channel dispatch & on-chain circuit breaker",
    latency: "~290ms",
    accentClass: "border-critical/30 bg-critical/10 text-critical",
    activeBorderClass: "border-critical ring-1 ring-critical/40",
    icon: ShieldAlert,
    highlights: [
      "Fans out alerts to Discord, Slack, Telegram, PagerDuty, and Webhooks",
      "Pushes live frames over SSE (/api/v1/stream/alerts) to operator consoles",
      "Triggers Guardian pause() on-chain (ACTIVE or pre-flight DRY_RUN)",
    ],
    payloadLabel: "Defender Execution · Circuit Breaker",
    payloadSnippet: `{
  "actionType": "PAUSE_CONTRACT",
  "functionName": "pause",
  "mode": "ACTIVE",
  "status": "CONFIRMED",
  "txHash": "9f4a8e...c71b",
  "deliveries": "5/5 DELIVERED"
}`,
  },
];

export function ArchitectureFlow() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const activeStage = PIPELINE_STAGES[selectedIndex];

  return (
    <section className="border-b border-border/80 bg-card/30 py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="font-ledger text-xs font-semibold uppercase tracking-widest text-soroban">
              Pipeline Architecture
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              From Raw Soroban Ledger Event to On-Chain Defense in Under 1 Second
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Select any stage below to inspect how Watchtower ingests, decodes,
              evaluates, and neutralizes protocol threats end-to-end.
            </p>
          </div>
          <span className="font-ledger self-start rounded-full border border-healthy/30 bg-healthy/10 px-3 py-1 text-xs text-healthy sm:self-auto">
            End-to-End p95: ~470ms
          </span>
        </div>

        {/* 4-Stage Visual Flow */}
        <div className="mt-12 grid gap-4 lg:grid-cols-4">
          {PIPELINE_STAGES.map((stage, idx) => {
            const Icon = stage.icon;
            const isSelected = idx === selectedIndex;

            return (
              <div key={stage.id} className="relative flex items-stretch">
                <button
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  aria-pressed={isSelected}
                  className={`flex w-full flex-col rounded-xl border bg-card p-5 text-left transition-all ${
                    isSelected
                      ? stage.activeBorderClass
                      : "border-border hover:border-soroban/40 hover:bg-surface-elevated/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-ledger text-xs font-semibold text-muted-foreground">
                      STAGE {stage.step}
                    </span>
                    <span className="font-ledger rounded bg-obsidian px-2 py-0.5 text-[11px] text-soroban">
                      {stage.latency}
                    </span>
                  </div>

                  <div
                    className={`mt-4 flex h-10 w-10 items-center justify-center rounded-lg border ${stage.accentClass}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>

                  <h3 className="mt-4 text-sm font-semibold text-foreground">
                    {stage.title}
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {stage.subtitle}
                  </p>
                </button>

                {/* Desktop Connector Arrow */}
                {idx < PIPELINE_STAGES.length - 1 && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-3 top-1/2 z-10 hidden -translate-y-1/2 rounded-full border border-border bg-obsidian p-1 text-soroban lg:flex"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Interactive Stage Inspector */}
        <div className="mt-6 grid gap-6 rounded-xl border border-border bg-card p-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <div className="flex items-center gap-2">
              <span className="font-ledger rounded border border-soroban/30 bg-soroban/10 px-2 py-0.5 text-xs font-semibold text-soroban">
                STAGE {activeStage.step}
              </span>
              <h3 className="text-base font-semibold text-foreground">
                {activeStage.title}
              </h3>
            </div>
            <ul className="space-y-2.5 text-xs leading-relaxed text-muted-foreground">
              {activeStage.highlights.map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-soroban" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-lg border border-border bg-obsidian">
              <div className="flex items-center justify-between border-b border-border px-3.5 py-2">
                <span className="font-ledger text-[11px] font-medium text-muted-foreground">
                  {activeStage.payloadLabel}
                </span>
                <span className="font-ledger text-[11px] text-healthy">
                  {activeStage.latency}
                </span>
              </div>
              <pre className="font-ledger overflow-x-auto p-4 text-xs leading-relaxed text-foreground/90">
                {activeStage.payloadSnippet}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
