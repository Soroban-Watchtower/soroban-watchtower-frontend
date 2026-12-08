import { Suspense } from "react";
import type { Metadata } from "next";
import { AlertDetailView } from "./alert-detail-view";

export const metadata: Metadata = {
  title: "Alert Forensics & Delivery Logs",
};

async function AlertDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AlertDetailView id={id} />;
}

export default function AlertDetailPage({
  params,
}: PageProps<"/dashboard/alerts/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-24 animate-pulse rounded-xl bg-surface-elevated/60" />
          <div className="grid gap-4 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-36 animate-pulse rounded-xl bg-surface-elevated/60"
              />
            ))}
          </div>
        </div>
      }
    >
      <AlertDetailContent params={params} />
    </Suspense>
  );
}
