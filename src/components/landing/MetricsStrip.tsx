import { BellRing, Cpu, Layers, Zap } from "lucide-react";

const PROTOCOL_METRICS = [
  {
    value: "80%",
    label: "Fewer RPC Calls",
    detail: "5-Contract Batching per Soroban getEvents poll",
    icon: Layers,
    accentClass: "text-soroban border-soroban/30 bg-soroban/10",
  },
  {
    value: "<1s",
    label: "Circuit-Breaker Response",
    detail: "Sub-second Guardian emergency pause execution",
    icon: Zap,
    accentClass: "text-warning border-warning/30 bg-warning/10",
  },
  {
    value: "5",
    label: "War-Room Alert Channels",
    detail: "Discord, Slack, Telegram, PagerDuty & Webhook",
    icon: BellRing,
    accentClass: "text-healthy border-healthy/30 bg-healthy/10",
  },
  {
    value: "128-Bit",
    label: "BigInt XDR Precision",
    detail: "Zero-loss i128/u128 SAC & stroop decoding",
    icon: Cpu,
    accentClass: "text-soroban border-soroban/30 bg-soroban/10",
  },
] as const;

export function MetricsStrip() {
  return (
    <section
      aria-label="Protocol architectural metrics"
      className="border-b border-border/80 bg-card/50"
    >
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PROTOCOL_METRICS.map((metric) => {
            const Icon = metric.icon;
            return (
              <div
                key={metric.label}
                className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 transition-colors hover:border-soroban/40"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-ledger text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                    {metric.value}
                  </span>
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${metric.accentClass}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3">
                  <h2 className="text-sm font-semibold text-foreground">
                    {metric.label}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {metric.detail}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
