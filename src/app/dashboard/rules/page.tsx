import type { Metadata } from "next";
import { RulesView } from "./rules-view";

export const metadata: Metadata = {
  title: "Anomaly Rules & Action Policies",
};

export default function RulesPage() {
  return <RulesView />;
}
