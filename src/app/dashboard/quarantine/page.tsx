import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Quarantine",
};

export default function QuarantinePage() {
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">
        Dead-Letter Quarantine
      </h1>
      <p className="text-sm text-zinc-400">
        Inspect, replay, or discard failed events from the dead-letter queue.
      </p>
    </section>
  );
}
