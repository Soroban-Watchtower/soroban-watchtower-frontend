"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Radio,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { SeverityBadge } from "@/components/alerts/SeverityBadge";
import { useAlerts } from "@/hooks/use-alerts";
import { useContracts } from "@/hooks/use-contracts";
import { useRules } from "@/hooks/use-rules";
import { isApiError } from "@/lib/api-client";
import {
  copyToClipboard,
  formatUtcTimestamp,
  shortenAddress,
} from "@/lib/formatters";
import { getTransactionExplorerUrl } from "@/lib/stellar-explorer";
import { useAuthStore } from "@/store/auth-store";
import { useStreamStore } from "@/store/stream-store";
import type { AlertPayload, Severity } from "@/types/api";

const PAGE_SIZE = 20;

const SEVERITY_OPTIONS: Array<"ALL" | Severity> = [
  "ALL",
  "CRITICAL",
  "HIGH",
  "MEDIUM",
  "LOW",
  "INFO",
];

function parseSeverityParam(raw: string | null): "ALL" | Severity {
  if (
    raw === "CRITICAL" ||
    raw === "HIGH" ||
    raw === "MEDIUM" ||
    raw === "LOW" ||
    raw === "INFO"
  ) {
    return raw;
  }
  return "ALL";
}

function getActionBadgeClass(status: string): string {
  switch (status) {
    case "CONFIRMED":
      return "border-healthy/40 bg-healthy/10 text-healthy";
    case "FAILED":
      return "border-critical/40 bg-critical/10 text-critical";
    case "DRY_RUN":
      return "border-soroban/40 bg-soroban/10 text-soroban";
    default:
      return "border-warning/40 bg-warning/10 text-warning";
  }
}

export function AlertsView() {
  const searchParams = useSearchParams();
  const network = useAuthStore((state) => state.network);

  const liveAlerts = useStreamStore((state) => state.alerts);
  const alertsChannelStatus = useStreamStore(
    (state) => state.channelStatus.alerts
  );
  const unreadCriticalCount = useStreamStore(
    (state) => state.unreadCriticalCount
  );
  const markCriticalRead = useStreamStore((state) => state.markCriticalRead);

  const [contractFilter, setContractFilter] = useState<string>(
    () => searchParams.get("contractId") ?? "ALL"
  );
  const [severityFilter, setSeverityFilter] = useState<"ALL" | Severity>(() =>
    parseSeverityParam(searchParams.get("severity"))
  );
  const [ruleFilter, setRuleFilter] = useState<string>(
    () => searchParams.get("ruleId") ?? "ALL"
  );
  const [page, setPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const contractsQuery = useContracts({ limit: 100 });
  const rulesQuery = useRules({
    contractId: contractFilter === "ALL" ? undefined : contractFilter,
    limit: 100,
  });

  const alertsQuery = useAlerts({
    contractId: contractFilter === "ALL" ? undefined : contractFilter,
    severity: severityFilter === "ALL" ? undefined : severityFilter,
    ruleId: ruleFilter === "ALL" ? undefined : ruleFilter,
    network,
    page,
    limit: PAGE_SIZE,
  });

  const liveAlertIds = useMemo(
    () => new Set(liveAlerts.map((item) => item.id)),
    [liveAlerts]
  );

  // Merge matching live SSE alerts onto page 1, deduplicated by ID
  const displayedAlerts = useMemo<AlertPayload[]>(() => {
    const historical = alertsQuery.alerts;
    if (page > 1) return historical;

    const seen = new Set<string>();
    const combined: AlertPayload[] = [];

    for (const alert of liveAlerts) {
      if (contractFilter !== "ALL" && alert.contractId !== contractFilter) {
        continue;
      }
      if (severityFilter !== "ALL" && alert.severity !== severityFilter) {
        continue;
      }
      if (ruleFilter !== "ALL" && alert.ruleId !== ruleFilter) {
        continue;
      }
      if (seen.has(alert.id)) continue;
      seen.add(alert.id);
      combined.push(alert);
    }

    for (const alert of historical) {
      if (seen.has(alert.id)) continue;
      seen.add(alert.id);
      combined.push(alert);
    }

    return combined;
  }, [
    alertsQuery.alerts,
    liveAlerts,
    page,
    contractFilter,
    severityFilter,
    ruleFilter,
  ]);

  const hasActiveFilters =
    contractFilter !== "ALL" ||
    severityFilter !== "ALL" ||
    ruleFilter !== "ALL";

  function handleResetFilters(): void {
    setContractFilter("ALL");
    setSeverityFilter("ALL");
    setRuleFilter("ALL");
    setPage(1);
  }

  async function handleCopyContract(
    alertId: string,
    address: string
  ): Promise<void> {
    const ok = await copyToClipboard(address);
    if (ok) {
      setCopiedId(alertId);
      toast.success("Contract ID copied");
      setTimeout(() => {
        setCopiedId((curr) => (curr === alertId ? null : curr));
      }, 1_500);
    }
  }

  const meta = alertsQuery.meta;
  const totalPages = meta?.totalPages ?? 1;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Alerts Feed &amp; Triage
            </h2>
            <span className="font-ledger inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-0.5 text-[10px] text-muted-foreground">
              <Radio
                className={`h-3 w-3 ${
                  alertsChannelStatus === "connected"
                    ? "text-healthy"
                    : alertsChannelStatus === "reconnecting"
                      ? "animate-pulse text-warning"
                      : "text-muted-foreground"
                }`}
              />
              <span>/api/v1/stream/alerts · {alertsChannelStatus}</span>
            </span>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Paginated alert history merged seamlessly with live SSE exploit
            notifications on{" "}
            <span className="font-ledger text-foreground">{network}</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {unreadCriticalCount > 0 && (
            <button
              type="button"
              onClick={markCriticalRead}
              className="font-ledger rounded-lg border border-critical/40 bg-critical/15 px-3 py-2 text-xs font-semibold text-critical hover:bg-critical/25"
            >
              {unreadCriticalCount} Unread Critical · Mark Read
            </button>
          )}

          <button
            type="button"
            onClick={() => void alertsQuery.refetch()}
            disabled={alertsQuery.isFetching}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-foreground transition-colors hover:border-soroban/40 hover:bg-surface-elevated disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-soroban ${
                alertsQuery.isFetching ? "animate-spin" : ""
              }`}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-12 lg:items-center">
          {/* Contract Filter */}
          <div className="flex items-center gap-2 lg:col-span-4">
            <label
              htmlFor="alerts-contract-filter"
              className="shrink-0 text-xs font-medium text-muted-foreground"
            >
              Contract:
            </label>
            <select
              id="alerts-contract-filter"
              value={contractFilter}
              onChange={(e) => {
                setContractFilter(e.target.value);
                setRuleFilter("ALL");
                setPage(1);
              }}
              className="font-ledger w-full rounded-lg border border-input bg-obsidian px-2.5 py-1.5 text-xs text-foreground focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
            >
              <option value="ALL">All Contracts</option>
              {contractsQuery.contracts.map((c) => (
                <option key={c.id} value={c.contractId}>
                  {c.name} ({shortenAddress(c.contractId, 4, 4)})
                </option>
              ))}
            </select>
          </div>

          {/* Rule Filter */}
          <div className="flex items-center gap-2 lg:col-span-4">
            <label
              htmlFor="alerts-rule-filter"
              className="shrink-0 text-xs font-medium text-muted-foreground"
            >
              Rule:
            </label>
            <select
              id="alerts-rule-filter"
              value={ruleFilter}
              onChange={(e) => {
                setRuleFilter(e.target.value);
                setPage(1);
              }}
              className="font-ledger w-full rounded-lg border border-input bg-obsidian px-2.5 py-1.5 text-xs text-foreground focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
            >
              <option value="ALL">All Rules</option>
              {rulesQuery.rules.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.type})
                </option>
              ))}
            </select>
          </div>

          {/* Reset Filters */}
          <div className="flex justify-end lg:col-span-4">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-obsidian px-3 py-1.5 text-xs font-medium text-muted-foreground hover:border-soroban/40 hover:text-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Filters</span>
              </button>
            )}
          </div>
        </div>

        {/* Severity Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-border/70 pt-3">
          <span className="mr-1 text-[11px] font-medium text-muted-foreground">
            Severity:
          </span>
          {SEVERITY_OPTIONS.map((sev) => (
            <button
              key={sev}
              type="button"
              onClick={() => {
                setSeverityFilter(sev);
                setPage(1);
              }}
              className={`font-ledger rounded-md border px-2.5 py-1 text-[10px] font-semibold transition-colors ${
                severityFilter === sev
                  ? "border-soroban bg-soroban/15 text-soroban"
                  : "border-border bg-obsidian text-muted-foreground hover:border-soroban/30 hover:text-foreground"
              }`}
            >
              {sev}
            </button>
          ))}
        </div>
      </div>

      {/* Error State */}
      {alertsQuery.error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-critical/40 bg-critical/10 p-4 text-xs"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-critical" />
          <div className="space-y-0.5">
            <p className="font-semibold text-foreground">
              Failed to load alerts
            </p>
            <p className="text-muted-foreground">
              {isApiError(alertsQuery.error)
                ? (alertsQuery.error.detail ?? alertsQuery.error.title)
                : alertsQuery.error.message}
            </p>
          </div>
        </div>
      )}

      {/* Alerts List */}
      {alertsQuery.isLoading && displayedAlerts.length === 0 ? (
        <div className="space-y-2 rounded-xl border border-border bg-card p-4">
          {[0, 1, 2, 3].map((row) => (
            <div
              key={row}
              className="h-20 animate-pulse rounded-lg bg-surface-elevated/60"
            />
          ))}
        </div>
      ) : displayedAlerts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-healthy/30 bg-healthy/10 text-healthy">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h3 className="mt-4 text-sm font-semibold text-foreground">
            No alerts match the current filters
          </h3>
          <p className="mt-1 max-w-md text-xs text-muted-foreground">
            Incoming SSE alerts from{" "}
            <code className="font-ledger text-soroban">
              /api/v1/stream/alerts
            </code>{" "}
            will automatically appear at the top of this feed.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <ul className="divide-y divide-border/70">
            {displayedAlerts.map((alert) => {
              const isLive = liveAlertIds.has(alert.id);
              return (
                <li
                  key={alert.id}
                  className={`px-5 py-4 transition-colors hover:bg-surface-elevated/40 ${
                    alert.severity === "CRITICAL"
                      ? "border-l-2 border-l-critical bg-critical/[0.03]"
                      : ""
                  }`}
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <SeverityBadge severity={alert.severity} />
                        {isLive && (
                          <span className="font-ledger rounded border border-healthy/40 bg-healthy/10 px-1.5 py-0.5 text-[10px] font-semibold text-healthy">
                            LIVE
                          </span>
                        )}
                        {alert.severity === "CRITICAL" && (
                          <ShieldAlert className="h-3.5 w-3.5 text-critical" />
                        )}
                        <Link
                          href={`/dashboard/alerts/${alert.id}`}
                          className="text-sm font-semibold text-foreground hover:text-soroban hover:underline"
                        >
                          {alert.title}
                        </Link>
                        {alert.actionStatus && (
                          <span
                            className={`font-ledger rounded border px-1.5 py-0.5 text-[10px] font-semibold ${getActionBadgeClass(
                              alert.actionStatus
                            )}`}
                          >
                            DEFENDER: {alert.actionStatus}
                          </span>
                        )}
                      </div>

                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {alert.summary}
                      </p>

                      <div className="font-ledger flex flex-wrap items-center gap-3 pt-0.5 text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1 text-soroban">
                          <span>{shortenAddress(alert.contractId, 6, 4)}</span>
                          <button
                            type="button"
                            onClick={() =>
                              void handleCopyContract(
                                alert.id,
                                alert.contractId
                              )
                            }
                            aria-label="Copy contract ID"
                            className="rounded p-0.5 text-muted-foreground hover:text-foreground"
                          >
                            {copiedId === alert.id ? (
                              <Check className="h-3 w-3 text-healthy" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                        </span>

                        {alert.ruleName && (
                          <span>Rule: {alert.ruleName}</span>
                        )}

                        {alert.ledger !== undefined && (
                          <span>
                            Ledger #{alert.ledger.toLocaleString("en-US")}
                          </span>
                        )}

                        {alert.txHash && (
                          <a
                            href={getTransactionExplorerUrl(
                              alert.txHash,
                              alert.network ?? network
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 hover:text-soroban"
                          >
                            <span>tx:{shortenAddress(alert.txHash, 6, 4)}</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
                      <span className="font-ledger text-[11px] text-muted-foreground">
                        {formatUtcTimestamp(alert.createdAt)}
                      </span>
                      <Link
                        href={`/dashboard/alerts/${alert.id}`}
                        className="inline-flex items-center gap-1 rounded-md border border-border bg-obsidian px-2.5 py-1 text-xs font-medium text-soroban transition-colors hover:border-soroban/40 hover:bg-surface-elevated"
                      >
                        <span>Forensics</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Pagination */}
      {meta && meta.total > 0 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="font-ledger">
            Page {meta.page} of {totalPages} ·{" "}
            {meta.total.toLocaleString("en-US")} alerts
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-surface-elevated disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Previous</span>
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-surface-elevated disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
