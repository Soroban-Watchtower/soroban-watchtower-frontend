import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Alerts Feed",
};

export default function AlertsPage() {
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">
        Alerts Feed &amp; Filters
      </h1>
      <p className="text-sm text-zinc-400">
        Triage real-time anomaly alerts across monitored Soroban contracts.
      </p>
    </section>
  );
}
