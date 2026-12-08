"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Flame,
  Gauge,
  RefreshCw,
  ShieldAlert,
  SlidersHorizontal,
  TrendingDown,
} from "lucide-react";
import { toast } from "sonner";
import { SeverityBadge } from "@/components/alerts/SeverityBadge";
import { useContract, useUpdateContract } from "@/hooks/use-contracts";
import {
  useContractTelemetry,
  type ContractTelemetryParams,
} from "@/hooks/use-telemetry";
import { apiClient, isApiError } from "@/lib/api-client";
import {
  copyToClipboard,
  formatStroops,
  formatUtcTimestamp,
  shortenAddress,
} from "@/lib/formatters";
import {
  getContractExplorerUrl,
  getTransactionExplorerUrl,
} from "@/lib/stellar-explorer";
import { useHasScope } from "@/store/auth-store";
import { useStreamStore } from "@/store/stream-store";
import type { AnomalyRule, DecodedSorobanEvent } from "@/types/api";

export interface ContractDetailViewProps {
  id: string;
}

const TIME_WINDOWS: Array<NonNullable<ContractTelemetryParams["window"]>> = [
  "15m",
  "1h",
  "6h",
  "24h",
  "7d",
];

function formatSeriesTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function ContractDetailView({ id }: ContractDetailViewProps) {
  const canWrite = useHasScope("write:contracts");
  const [windowRange, setWindowRange] =
    useState<NonNullable<ContractTelemetryParams["window"]>>("1h");
  const [copied, setCopied] = useState(false);

  const contractQuery = useContract(id);
  const updateContract = useUpdateContract();

  const contract = contractQuery.data;
  const telemetryTargetId = contract?.contractId ?? id;

  const telemetryQuery = useContractTelemetry(telemetryTargetId, {
    window: windowRange,
  });

  const rulesQuery = useQuery({
    queryKey: ["rules", "contract", telemetryTargetId],
    queryFn: () =>
      apiClient.getPaginated<AnomalyRule>("/api/v1/rules", {
        params: { contractId: telemetryTargetId, limit: 50 },
      }),
    enabled: Boolean(telemetryTargetId),
  });

  const eventsQuery = useQuery({
    queryKey: ["events", "contract", telemetryTargetId],
    queryFn: () =>
      apiClient.getPaginated<DecodedSorobanEvent>("/api/v1/events", {
        params: { contractId: telemetryTargetId, limit: 25 },
      }),
    enabled: Boolean(telemetryTargetId),
    refetchInterval: 15_000,
  });

  const liveEvents = useStreamStore((state) => state.events);

  const recentEvents = useMemo(() => {
    const seen = new Set<string>();
    const combined: DecodedSorobanEvent[] = [];

    for (const evt of liveEvents) {
      if (evt.contractId !== telemetryTargetId) continue;
      if (seen.has(evt.id)) continue;
      seen.add(evt.id);
      combined.push(evt);
    }

    for (const evt of eventsQuery.data?.data ?? []) {
      if (seen.has(evt.id)) continue;
      seen.add(evt.id);
      combined.push(evt);
    }

    return combined.slice(0, 20);
  }, [liveEvents, eventsQuery.data?.data, telemetryTargetId]);

  const telemetry = telemetryQuery.telemetry;
  const outflowStroops =
    telemetry?.outflowVolumeStroops ?? telemetry?.totalOutflowStroops ?? null;
  const velocityStroopsPerMin = telemetry?.outflowVelocityStroopsPerMin ?? null;
  const burstRate = telemetry?.burstRate ?? telemetry?.eventsPerMinute ?? null;
  const cursorLag =
    telemetry?.ledgerCursorLag ?? telemetry?.cursorLag ?? null;

  const chartData = useMemo(
    () =>
      (telemetry?.series ?? []).map((point) => ({
        time: formatSeriesTime(point.timestamp),
        events: point.eventCount,
        failed: point.failedTxCount ?? 0,
      })),
    [telemetry?.series]
  );

  const isRefreshing =
    contractQuery.isFetching ||
    telemetryQuery.isFetching ||
    rulesQuery.isFetching ||
    eventsQuery.isFetching;

  function handleRefreshAll(): void {
    void contractQuery.refetch();
    void telemetryQuery.refetch();
    void rulesQuery.refetch();
    void eventsQuery.refetch();
  }

  async function handleCopyId(): Promise<void> {
    const ok = await copyToClipboard(telemetryTargetId);
    if (ok) {
      setCopied(true);
      toast.success("Contract ID copied");
      setTimeout(() => setCopied(false), 1_500);
    }
  }

  async function handleToggleStatus(): Promise<void> {
    if (!contract) return;
    await updateContract.mutateAsync({
      id: contract.id,
      data: { enabled: !contract.enabled },
    });
  }

  const network = contract?.network ?? telemetry?.network ?? "TESTNET";
  const isMainnet = network === "MAINNET";

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Controls */}
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 lg:flex-row lg:items-center">
        <div className="space-y-2">
          <Link
            href="/dashboard/contracts"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-soroban"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Monitored Contracts</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              {contract?.name ?? shortenAddress(telemetryTargetId, 8, 6)}
            </h2>
            <span
              className={`font-ledger rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wider ${
                isMainnet
                  ? "border-healthy/40 bg-healthy/10 text-healthy"
                  : "border-warning/40 bg-warning/10 text-warning"
              }`}
            >
              {network}
            </span>
            {contract && (
              <button
                type="button"
                disabled={!canWrite || updateContract.isPending}
                onClick={() => void handleToggleStatus()}
                title={
                  canWrite
                    ? "Toggle active monitoring status"
                    : "Requires write:contracts scope"
                }
                className={`font-ledger rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition-colors disabled:opacity-60 ${
                  contract.enabled
                    ? "border-healthy/40 bg-healthy/10 text-healthy hover:bg-healthy/20"
                    : "border-border bg-obsidian text-muted-foreground hover:text-foreground"
                }`}
              >
                {contract.enabled ? "MONITORING ACTIVE" : "PAUSED"}
              </button>
            )}
          </div>

          <div className="font-ledger flex flex-wrap items-center gap-2 text-xs text-soroban">
            <span className="break-all">{telemetryTargetId}</span>
            <button
              type="button"
              onClick={() => void handleCopyId()}
              aria-label="Copy contract ID"
              className="rounded p-1 text-muted-foreground hover:bg-surface-elevated hover:text-foreground"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-healthy" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
            <a
              href={getContractExplorerUrl(telemetryTargetId, network)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-surface-elevated hover:text-soroban"
            >
              <span>Stellar Expert</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-border bg-obsidian p-0.5">
            {TIME_WINDOWS.map((win) => (
              <button
                key={win}
                type="button"
                onClick={() => setWindowRange(win)}
                className={`font-ledger rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  windowRange === win
                    ? "bg-soroban text-obsidian"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {win}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleRefreshAll}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:border-soroban/40 hover:bg-surface-elevated disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-soroban ${
                isRefreshing ? "animate-spin" : ""
              }`}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {(contractQuery.error || telemetryQuery.error) && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning/10 p-4 text-xs"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          <div className="space-y-0.5">
            <p className="font-semibold text-foreground">
              Telemetry feed partially unavailable
            </p>
            <p className="text-muted-foreground">
              {isApiError(telemetryQuery.error)
                ? (telemetryQuery.error.detail ?? telemetryQuery.error.title)
                : isApiError(contractQuery.error)
                  ? (contractQuery.error.detail ?? contractQuery.error.title)
                  : "Verify the Watchtower backend is reachable."}
            </p>
          </div>
        </div>
      )}

      {/* 4 Telemetry KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Outflow Volume ({windowRange})
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-soroban/30 bg-soroban/10 text-soroban">
              <TrendingDown className="h-4 w-4" />
            </div>
          </div>
          <p className="font-ledger mt-3 text-xl font-bold text-foreground">
            {telemetryQuery.isLoading
              ? "Loading..."
              : outflowStroops !== null
                ? formatStroops(outflowStroops, "XLM")
                : "—"}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            128-bit BigInt SAC / native outflow
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Outflow Velocity
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-warning/30 bg-warning/10 text-warning">
              <Gauge className="h-4 w-4" />
            </div>
          </div>
          <p className="font-ledger mt-3 text-xl font-bold text-foreground">
            {telemetryQuery.isLoading
              ? "Loading..."
              : velocityStroopsPerMin !== null
                ? `${formatStroops(velocityStroopsPerMin, "XLM")}/m`
                : "—"}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Rolling per-minute outflow rate
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Burst Rate
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-critical/30 bg-critical/10 text-critical">
              <Flame className="h-4 w-4" />
            </div>
          </div>
          <p className="font-ledger mt-3 text-xl font-bold text-foreground">
            {telemetryQuery.isLoading
              ? "Loading..."
              : burstRate !== null
                ? `${burstRate.toLocaleString("en-US")} ev/m`
                : "—"}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {telemetry?.failedTxCount !== undefined
              ? `${telemetry.failedTxCount.toLocaleString("en-US")} failed tx in window`
              : "Peak sliding-window event rate"}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Ledger Cursor Lag
            </span>
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
                cursorLag !== null && cursorLag > 2
                  ? "border-warning/30 bg-warning/10 text-warning"
                  : "border-healthy/30 bg-healthy/10 text-healthy"
              }`}
            >
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="font-ledger mt-3 text-xl font-bold text-foreground">
            {telemetryQuery.isLoading
              ? "Loading..."
              : cursorLag !== null
                ? `${cursorLag} ledger${cursorLag === 1 ? "" : "s"}`
                : "—"}
          </p>
          <p className="font-ledger mt-1 text-[11px] text-muted-foreground">
            {telemetry?.lastLedger
              ? `Cursor #${telemetry.lastLedger.toLocaleString("en-US")}`
              : "Awaiting synced ledger cursor"}
          </p>
        </div>
      </div>

      {/* Telemetry Event Rate Chart */}
      <section className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Contract Event Activity ({windowRange})
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Time-series telemetry from{" "}
              <code className="font-ledger text-soroban">
                /api/v1/telemetry/{shortenAddress(telemetryTargetId, 6, 4)}
              </code>
            </p>
          </div>
          <span className="font-ledger text-xs text-muted-foreground">
            Total: {(telemetry?.totalEvents ?? 0).toLocaleString("en-US")} events
          </span>
        </div>

        <div className="mt-4 h-56 w-full">
          {chartData.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center rounded-lg border border-dashed border-border bg-obsidian/40 text-center">
              <Activity className="h-5 w-5 text-muted-foreground" />
              <p className="mt-2 text-xs font-medium text-foreground">
                No telemetry series points in the {windowRange} window
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id="contractTelemetryFill"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#1E293B"
                  vertical={false}
                />
                <XAxis
                  dataKey="time"
                  tick={{ fill: "#94A3B8", fontSize: 11 }}
                  axisLine={{ stroke: "#1E293B" }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "#94A3B8", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#090D16",
                    borderColor: "#1E293B",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="events"
                  name="Events"
                  stroke="#06B6D4"
                  strokeWidth={2}
                  fill="url(#contractTelemetryFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      {/* Lower Two-Column Grid: Rules & Recent Events */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Contract Anomaly Rules */}
        <section className="overflow-hidden rounded-xl border border-border bg-card lg:col-span-5">
          <div className="flex items-center justify-between border-b border-border bg-obsidian/70 px-4 py-3">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-soroban" />
              <h3 className="text-sm font-semibold text-foreground">
                Anomaly Rules
              </h3>
            </div>
            <Link
              href="/dashboard/rules"
              className="inline-flex items-center gap-1 text-xs font-medium text-soroban hover:underline"
            >
              <span>Manage Rules</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {rulesQuery.isLoading ? (
            <div className="space-y-2 p-4">
              {[0, 1].map((idx) => (
                <div
                  key={idx}
                  className="h-14 animate-pulse rounded-lg bg-surface-elevated/60"
                />
              ))}
            </div>
          ) : (rulesQuery.data?.data.length ?? 0) === 0 ? (
            <div className="px-5 py-10 text-center text-xs text-muted-foreground">
              No anomaly rules attached to this contract yet.
            </div>
          ) : (
            <ul className="divide-y divide-border/70">
              {rulesQuery.data?.data.map((rule) => (
                <li key={rule.id} className="space-y-1.5 px-4 py-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      {rule.name}
                    </span>
                    <SeverityBadge severity={rule.severity} />
                  </div>
                  <div className="font-ledger flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                    <span>{rule.type}</span>
                    {rule.windowSeconds !== undefined && (
                      <span>· {rule.windowSeconds}s window</span>
                    )}
                    {rule.actionPolicy?.enabled && (
                      <span className="inline-flex items-center gap-1 rounded border border-warning/35 bg-warning/10 px-1.5 py-0.5 text-[10px] text-warning">
                        <ShieldAlert className="h-3 w-3" />
                        {rule.actionPolicy.mode}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Recent Decoded Events */}
        <section className="overflow-hidden rounded-xl border border-border bg-card lg:col-span-7">
          <div className="flex items-center justify-between border-b border-border bg-obsidian/70 px-4 py-3">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-soroban" />
              <h3 className="text-sm font-semibold text-foreground">
                Recent Decoded Events
              </h3>
            </div>
            <Link
              href="/dashboard/events"
              className="inline-flex items-center gap-1 text-xs font-medium text-soroban hover:underline"
            >
              <span>Event Explorer</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {eventsQuery.isLoading && recentEvents.length === 0 ? (
            <div className="space-y-2 p-4">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-14 animate-pulse rounded-lg bg-surface-elevated/60"
                />
              ))}
            </div>
          ) : recentEvents.length === 0 ? (
            <div className="px-5 py-10 text-center text-xs text-muted-foreground">
              No decoded Soroban events recorded for this contract yet.
            </div>
          ) : (
            <ul className="divide-y divide-border/70">
              {recentEvents.map((evt) => (
                <li
                  key={evt.id}
                  className="flex flex-col justify-between gap-2 px-4 py-3 text-xs sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(evt.topics ?? []).slice(0, 3).map((topic, idx) => (
                        <span
                          key={`${evt.id}-${idx}`}
                          className="font-ledger rounded border border-border bg-obsidian px-1.5 py-0.5 text-[10px] text-soroban"
                        >
                          {topic}
                        </span>
                      ))}
                      {evt.sacTransfer && (
                        <span className="font-ledger rounded border border-healthy/35 bg-healthy/10 px-1.5 py-0.5 text-[10px] font-semibold text-healthy">
                          {formatStroops(
                            evt.sacTransfer.amountStroops,
                            evt.sacTransfer.assetCode
                          )}
                        </span>
                      )}
                    </div>
                    <div className="font-ledger flex flex-wrap items-center gap-2.5 text-[11px] text-muted-foreground">
                      <span>Ledger #{evt.ledger.toLocaleString("en-US")}</span>
                      <a
                        href={getTransactionExplorerUrl(evt.txHash, network)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:text-soroban"
                      >
                        <span>tx:{shortenAddress(evt.txHash, 6, 4)}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                  <span className="font-ledger shrink-0 text-[11px] text-muted-foreground">
                    {formatUtcTimestamp(evt.timestamp ?? evt.ledgerClosedAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
