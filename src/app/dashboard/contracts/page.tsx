import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Monitored Contracts",
};

export default function ContractsPage() {
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">
        Monitored Contracts
      </h1>
      <p className="text-sm text-zinc-400">
        Manage Soroban contracts registered for real-time event and outflow monitoring.
      </p>
    </section>
  );
}
