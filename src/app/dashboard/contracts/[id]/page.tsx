import { Suspense } from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contract Telemetry & Rules",
};

async function ContractDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">
        Contract Telemetry &amp; Rules
      </h1>
      <p className="font-mono text-sm text-zinc-400">Contract ID: {id}</p>
    </section>
  );
}

export default function ContractDetailPage({
  params,
}: PageProps<"/dashboard/contracts/[id]">) {
  return (
    <Suspense fallback={<div className="text-sm text-zinc-400">Loading contract...</div>}>
      <ContractDetailContent params={params} />
    </Suspense>
  );
}
