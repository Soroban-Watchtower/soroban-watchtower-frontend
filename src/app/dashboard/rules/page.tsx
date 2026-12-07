import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Anomaly Rules & Action Policies",
};

export default function RulesPage() {
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">
        Anomaly Rules &amp; Action Policies
      </h1>
      <p className="text-sm text-zinc-400">
        Configure detection thresholds, severity levels, and automated action policies.
      </p>
    </section>
  );
}
