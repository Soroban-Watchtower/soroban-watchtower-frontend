import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Decoded Soroban Event Explorer",
};

export default function EventsPage() {
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">
        Decoded Soroban Event Explorer
      </h1>
      <p className="text-sm text-zinc-400">
        Inspect decoded XDR payloads, SAC transfers, and ledger events.
      </p>
    </section>
  );
}
