import { MonitoredContract } from "@/types/api";

export interface ContractTableProps {
  contracts: MonitoredContract[];
}

export function ContractTable({ contracts }: ContractTableProps) {
  return (
    <div className="rounded-lg border border-zinc-800 p-4 text-sm text-zinc-400">
      Monitored contracts: {contracts.length}
    </div>
  );
}
