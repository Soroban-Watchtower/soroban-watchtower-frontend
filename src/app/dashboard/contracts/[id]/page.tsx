import { Suspense } from "react";
import type { Metadata } from "next";
import { ContractDetailView } from "./contract-detail-view";

export const metadata: Metadata = {
  title: "Contract Telemetry & Rules",
};

async function ContractDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ContractDetailView id={id} />;
}

export default function ContractDetailPage({
  params,
}: PageProps<"/dashboard/contracts/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-20 animate-pulse rounded-xl bg-surface-elevated/60" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-xl bg-surface-elevated/60"
              />
            ))}
          </div>
        </div>
      }
    >
      <ContractDetailContent params={params} />
    </Suspense>
  );
}
