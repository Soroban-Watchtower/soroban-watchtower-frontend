"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  Check,
  Copy,
  ExternalLink,
  Pause,
  Play,
  Radio,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { SeverityBadge } from "./SeverityBadge";
import { apiClient } from "@/lib/api-client";
import {
  copyToClipboard,
  formatUtcTimestamp,
  shortenAddress,
} from "@/lib/formatters";
import { getTransactionExplorerUrl } from "@/lib/stellar-explorer";
import { useLiveStream } from "@/hooks/use-live-stream";
import { useAuthStore } from "@/store/auth-store";
import { useStreamStore } from "@/store/stream-store";
import type { AlertPayload, Severity } from "@/types/api";

export interface LiveAlertFeedProps {
  /** Maximum number of alerts displayed in the ticker. Defaults to 15. */
  maxItems?: number;
  /** Optional contract ID filter. */
  contractId?: string;
  /** Open a dedicated `/api/v1/stream/alerts` connection if rendered outside DashboardShell. */
  standaloneStream?: boolean;
}

const SEVERITY_FILTERS: Array<"ALL" | Severity> = [
  "ALL",
  "CRITICAL",
  "HIGH",
  "MEDIUM",
  "LOW",
];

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

export function LiveAlertFeed({
  maxItems = 15,
  contractId,
  standaloneStream = false,
}: LiveAlertFeedProps) {
  const network = useAuthStore((state) => state.network);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const liveAlerts = useStreamStore((state) => state.alerts);
  const alertsChannelStatus = useStreamStore(
    (state) => state.channelStatus.alerts
  );
  const unreadCriticalCount = useStreamStore(
    (state) => state.unreadCriticalCount
  );
  const markCriticalRead = useStreamStore((state) => state.markCriticalRead);

  // Optional standalone subscription if rendered outside DashboardShell
  useLiveStream({
    channels: ["alerts"],
    enabled: standaloneStream && isAuthenticated,
    filters: { contractId, network },
  });

  const [severityFilter, setSeverityFilter] = useState<"ALL" | Severity>("ALL");
  const [isPaused, setIsPaused] = useState(false);
  const [pausedSnapshot, setPausedSnapshot] = useState<AlertPayload[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Backfill recent historical alerts so the feed is populated immediately on load
  const historyQuery = useQuery({
    queryKey: ["alerts", "live-feed-backfill", network, contractId],
    queryFn: () =>
      apiClient.getPaginated<AlertPayload>("/api/v1/alerts", {
        params: {
          network,
          contractId,
          limit: maxItems,
        },
      }),
    refetchInterval: 30_000,
  });

  // Merge live SSE alerts at the top with historical alerts, deduplicated by id
  const mergedAlerts = useMemo(() => {
    const seen = new Set<string>();
    const combined: AlertPayload[] = [];

    for (const item of liveAlerts) {
      if (contractId && item.contractId !== contractId) continue;
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      combined.push(item);
    }

    for (const item of historyQuery.data?.data ?? []) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      combined.push(item);
    }

    return combined;
  }, [liveAlerts, historyQuery.data?.data, contractId]);

  const displayedAlerts = useMemo(() => {
    const source = isPaused ? pausedSnapshot : mergedAlerts;
    const filtered =
      severityFilter === "ALL"
        ? source
        : source.filter((item) => item.severity === severityFilter);
    return filtered.slice(0, maxItems);
  }, [isPaused, pausedSnapshot, mergedAlerts, severityFilter, maxItems]);

  const bufferedWhilePaused = isPaused
    ? Math.max(0, mergedAlerts.length - pausedSnapshot.length)
    : 0;

  function handleTogglePause(): void {
    if (!isPaused) {
      setPausedSnapshot(mergedAlerts);
      setIsPaused(true);
    } else {
      setIsPaused(false);
      setPausedSnapshot([]);
    }
  }

  async function handleCopyContract(alertId: string, address: string) {
    const ok = await copyToClipboard(address);
    if (ok) {
      setCopiedId(alertId);
      toast.success("Copied contract ID");
      setTimeout(() => {
        setCopiedId((curr) => (curr === alertId ? null : curr));
      }, 1_500);
    }
  }

  return (
    <section
      aria-label="Real-time live alert ticker"
      className="overflow-hidden rounded-xl border border-border bg-card"
    >
      {/* Feed Header */}
      <div className="flex flex-col justify-between gap-3 border-b border-border bg-obsidian/70 px-5 py-3.5 md:flex-row md:items-center">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <Radio
              className={`h-4 w-4 ${
                alertsChannelStatus === "connected"
                  ? "text-healthy"
                  : alertsChannelStatus === "reconnecting"
                    ? "animate-pulse text-warning"
                    : "text-muted-foreground"
              }`}
            />
            <h3 className="text-sm font-semibold tracking-tight text-foreground">
              Real-Time Live Alert Ticker
            </h3>
          </div>

          <span className="font-ledger rounded border border-border bg-card px-2 py-0.5 text-[10px] text-muted-foreground">
            /api/v1/stream/alerts
          </span>

          {unreadCriticalCount > 0 && (
            <button
              type="button"
              onClick={markCriticalRead}
              className="font-ledger rounded-full border border-critical/40 bg-critical/15 px-2.5 py-0.5 text-[10px] font-semibold text-critical hover:bg-critical/25"
            >
              {unreadCriticalCount} NEW CRITICAL · Mark read
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Severity Filter Pills */}
          <div className="flex items-center gap-1 rounded-lg border border-border bg-obsidian p-0.5">
            {SEVERITY_FILTERS.map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setSeverityFilter(sev)}
                className={`font-ledger rounded-md px-2 py-1 text-[10px] font-semibold transition-colors ${
                  severityFilter === sev
                    ? "bg-soroban text-obsidian"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {sev}
              </button>
            ))}
          </div>

          {/* Pause / Resume Button */}
          <button
            type="button"
            onClick={handleTogglePause}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-soroban/40 hover:bg-surface-elevated"
          >
            {isPaused ? (
              <>
                <Play className="h-3.5 w-3.5 text-healthy" />
                <span>
                  Resume{bufferedWhilePaused > 0 ? ` (+${bufferedWhilePaused})` : ""}
                </span>
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5 text-warning" />
                <span>Pause</span>
              </>
            )}
          </button>

          <Link
            href="/dashboard/alerts"
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-soroban transition-colors hover:border-soroban/40 hover:bg-surface-elevated"
          >
            <span>All Alerts</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Live Feed Rows */}
      {historyQuery.isLoading && displayedAlerts.length === 0 ? (
        <div className="space-y-2 p-5">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-16 animate-pulse rounded-lg bg-surface-elevated/60"
            />
          ))}
        </div>
      ) : displayedAlerts.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full border border-healthy/30 bg-healthy/10 text-healthy">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-medium text-foreground">
            All monitored contracts nominal
          </p>
          <p className="mt-1 max-w-md text-xs text-muted-foreground">
            Listening on{" "}
            <code className="font-ledger text-soroban">
              /api/v1/stream/alerts
            </code>
            . Newly detected exploits and anomalies will stream in here
            immediately without refreshing.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border/70">
          {displayedAlerts.map((alert) => (
            <li
              key={alert.id}
              className={`px-5 py-3.5 transition-colors hover:bg-surface-elevated/40 ${
                alert.severity === "CRITICAL"
                  ? "border-l-2 border-l-critical bg-critical/[0.03]"
                  : ""
              }`}
            >
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <SeverityBadge severity={alert.severity} />
                    {alert.severity === "CRITICAL" && (
                      <ShieldAlert className="h-3.5 w-3.5 text-critical" />
                    )}
                    <Link
                      href={`/dashboard/alerts/${alert.id}`}
                      className="truncate text-sm font-semibold text-foreground hover:text-soroban hover:underline"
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

                  <p className="text-xs text-muted-foreground">
                    {alert.summary}
                  </p>

                  <div className="font-ledger flex flex-wrap items-center gap-3 pt-0.5 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1 text-soroban">
                      <span>{shortenAddress(alert.contractId)}</span>
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyContract(alert.id, alert.contractId)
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

                    {alert.ledger !== undefined && (
                      <span>Ledger #{alert.ledger.toLocaleString("en-US")}</span>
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

                <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-end">
                  <span className="font-ledger text-[11px] text-muted-foreground">
                    {formatUtcTimestamp(alert.createdAt)}
                  </span>
                  <Link
                    href={`/dashboard/alerts/${alert.id}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-soroban hover:underline"
                  >
                    <span>Forensics</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
