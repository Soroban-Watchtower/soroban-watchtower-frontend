import {
  Activity,
  ArchiveRestore,
  BellOff,
  Layers,
  Radio,
  ShieldAlert,
} from "lucide-react";

const CAPABILITIES = [
  {
    title: "Dynamic Multi-Contract Ingestion",
    badge: "5-CONTRACT BATCHING",
    description:
      "Register or pause Soroban contracts on the fly without daemon restarts. Batched getEvents RPC polling reduces node load by 80% while decoding native XDR and SAC transfers.",
    icon: Layers,
    accentClass: "border-soroban/30 bg-soroban/10 text-soroban",
  },
  {
    title: "Stateful Sliding-Window Detectors",
    badge: "RAPIDDRAIN · FAILEDTXBURST",
    description:
      "Evaluate rolling-window threat detectors like RapidDrain and FailedTxBurst using exact 128-bit BigInt stroop accounting across consecutive Stellar ledgers.",
    icon: Activity,
    accentClass: "border-critical/30 bg-critical/10 text-critical",
  },
  {
    title: "Automated On-Chain Circuit Breakers",
    badge: "ACTIVE + DRY-RUN",
    description:
      "Arm a Soroban Guardian key to automatically invoke emergency pause() transactions on CRITICAL anomalies, with full pre-flight Dry-Run simulation and cooldown locks.",
    icon: ShieldAlert,
    accentClass: "border-warning/30 bg-warning/10 text-warning",
  },
  {
    title: "Alert Fatigue Cooldown Defense",
    badge: "DEDUP + ESCALATION",
    description:
      "Suppress noisy repeat triggers with per-rule cooldown windows and severity routing across Discord, Slack, Telegram, PagerDuty, and signed HTTP Webhooks.",
    icon: BellOff,
    accentClass: "border-healthy/30 bg-healthy/10 text-healthy",
  },
  {
    title: "Real-Time SSE Streaming",
    badge: "SUB-SECOND PUSH",
    description:
      "Stream live alerts, decoded Soroban events, and protocol telemetry over auto-reconnecting Server-Sent Events with exponential backoff and keepalive watchdogs.",
    icon: Radio,
    accentClass: "border-soroban/30 bg-soroban/10 text-soroban",
  },
  {
    title: "Dead-Letter Quarantine Recovery",
    badge: "ZERO EVENT LOSS",
    description:
      "Isolate failed or unparseable ledger payloads in a persistent dead-letter quarantine with full forensic context, enabling one-click replay or safe discard.",
    icon: ArchiveRestore,
    accentClass: "border-warning/30 bg-warning/10 text-warning",
  },
] as const;

export function FeaturesGrid() {
  return (
    <section className="border-b border-border/80 bg-obsidian py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="font-ledger text-xs font-semibold uppercase tracking-widest text-soroban">
            Core Capabilities
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Built for High-Stakes Soroban Protocol Operations
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Every layer of Soroban Watchtower is engineered for deterministic
            detection, sub-second incident response, and zero blind spots.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {CAPABILITIES.map((capability) => {
            const Icon = capability.icon;
            return (
              <article
                key={capability.title}
                className="group flex flex-col rounded-xl border border-border bg-card p-6 transition-colors hover:border-soroban/40 hover:bg-surface-elevated/60"
              >
                <div className="flex items-center justify-between gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${capability.accentClass}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-ledger rounded border border-border bg-obsidian px-2 py-0.5 text-[10px] font-medium tracking-wider text-muted-foreground">
                    {capability.badge}
                  </span>
                </div>

                <h3 className="mt-5 text-base font-semibold tracking-tight text-foreground">
                  {capability.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  {capability.description}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
