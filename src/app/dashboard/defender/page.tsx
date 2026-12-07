import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Active Defender",
};

export default function DefenderPage() {
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">
        Active Circuit-Breaker &amp; Dry-Run Simulator
      </h1>
      <p className="text-sm text-zinc-400">
        Monitor Guardian status and simulate automated emergency pause transactions.
      </p>
    </section>
  );
}
