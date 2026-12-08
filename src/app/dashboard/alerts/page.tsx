import { Suspense } from "react";
import type { Metadata } from "next";
import { AlertsView } from "./alerts-view";

export const metadata: Metadata = {
  title: "Alerts Feed",
};

export default function AlertsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-3">
          <div className="h-14 animate-pulse rounded-xl bg-surface-elevated/60" />
          <div className="h-64 animate-pulse rounded-xl bg-surface-elevated/60" />
        </div>
      }
    >
      <AlertsView />
    </Suspense>
  );
}
