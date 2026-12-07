import { WatchtowerAlert } from "@/types/api";
import { SeverityBadge } from "./SeverityBadge";

export interface AlertCardProps {
  alert: WatchtowerAlert;
}

export function AlertCard({ alert }: AlertCardProps) {
  return (
    <article className="rounded-lg border border-zinc-800 p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium">{alert.title}</h3>
        <SeverityBadge severity={alert.severity} />
      </div>
      <p className="mt-1 text-xs text-zinc-400">{alert.summary}</p>
    </article>
  );
}
