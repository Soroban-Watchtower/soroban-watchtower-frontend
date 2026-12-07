import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Security Command Overview",
};

export default function DashboardOverviewPage() {
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">
        Security Command Overview
      </h1>
      <p className="text-sm text-zinc-400">
        Real-time contract telemetry, anomaly alerts, and defender status.
      </p>
    </section>
  );
}
