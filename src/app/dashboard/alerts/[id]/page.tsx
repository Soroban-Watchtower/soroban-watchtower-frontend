import { Suspense } from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Alert Forensics & Delivery Logs",
};

async function AlertDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">
        Alert Forensics &amp; Delivery Logs
      </h1>
      <p className="font-mono text-sm text-zinc-400">Alert ID: {id}</p>
    </section>
  );
}

export default function AlertDetailPage({
  params,
}: PageProps<"/dashboard/alerts/[id]">) {
  return (
    <Suspense fallback={<div className="text-sm text-zinc-400">Loading alert...</div>}>
      <AlertDetailContent params={params} />
    </Suspense>
  );
}
