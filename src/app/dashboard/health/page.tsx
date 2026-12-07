import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "System Health",
};

export default function HealthPage() {
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">
        System Health &amp; Stream Stats
      </h1>
      <p className="text-sm text-zinc-400">
        Live status of /healthz, /livez, /readyz probes and SSE ingestion stream telemetry.
      </p>
    </section>
  );
}
