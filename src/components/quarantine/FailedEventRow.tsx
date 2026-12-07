import { FailedEventRecord } from "@/types/api";

export interface FailedEventRowProps {
  record: FailedEventRecord;
}

export function FailedEventRow({ record }: FailedEventRowProps) {
  return (
    <div className="flex items-center justify-between border-b border-zinc-800 py-2 text-xs text-zinc-300">
      <span className="font-mono">{record.id}</span>
      <span className="text-zinc-400">{record.reason}</span>
    </div>
  );
}
