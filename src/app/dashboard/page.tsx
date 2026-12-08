import type { Metadata } from "next";
import { OverviewKpiGrid } from "./overview-kpis";

export const metadata: Metadata = {
  title: "Security Command Overview",
};

export default function DashboardOverviewPage() {
  return (
    <section className="space-y-6">
      <OverviewKpiGrid />
    </section>
  );
}
