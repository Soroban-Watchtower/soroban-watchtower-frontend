import type { Metadata } from "next";
import { OverviewKpiGrid } from "./overview-kpis";
import { OverviewCharts } from "@/components/charts/OverviewCharts";
import { LiveAlertFeed } from "@/components/alerts/LiveAlertFeed";

export const metadata: Metadata = {
  title: "Security Command Overview",
};

export default function DashboardOverviewPage() {
  return (
    <section className="space-y-6">
      <OverviewKpiGrid />
      <OverviewCharts />
      <LiveAlertFeed />
    </section>
  );
}
