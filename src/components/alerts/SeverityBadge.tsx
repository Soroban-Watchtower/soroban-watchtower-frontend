import type { Severity } from "@/types/api";

export interface SeverityBadgeProps {
  severity: Severity;
}

const SEVERITY_STYLES: Record<Severity, string> = {
  CRITICAL: "border-critical/40 bg-critical/15 text-critical",
  HIGH: "border-warning/50 bg-warning/15 text-warning",
  MEDIUM: "border-warning/35 bg-warning/10 text-warning",
  LOW: "border-soroban/35 bg-soroban/10 text-soroban",
  INFO: "border-border bg-surface-elevated text-muted-foreground",
};

export function SeverityBadge({ severity }: SeverityBadgeProps) {
  return (
    <span
      className={`font-ledger inline-flex items-center rounded border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${SEVERITY_STYLES[severity]}`}
    >
      {severity}
    </span>
  );
}
