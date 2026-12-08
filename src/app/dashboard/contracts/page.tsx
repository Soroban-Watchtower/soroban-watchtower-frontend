import type { Metadata } from "next";
import { ContractsView } from "./contracts-view";

export const metadata: Metadata = {
  title: "Monitored Contracts",
};

export default function ContractsPage() {
  return <ContractsView />;
}
