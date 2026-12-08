"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  ArchiveRestore,
  ArrowUpRight,
  FileCode2,
  Radio,
  RefreshCw,
  ShieldAlert,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { apiClient, isApiError } from "@/lib/api-client";
import { useAuthStore } from "@/store/auth-store";
import { useStreamStore } from "@/store/stream-store";
import type {
  AlertPayload,
  DefenderActionExecution,
  FailedEventRecord,
  MonitoredContract,
} from "@/types/api";

interface StreamStatsResponse {
  connectedClients?: number;
  activeStreams?: number;
  eventsPerMinute?: number;
  alertsBroadcasted?: number;
  uptimeSeconds?: number;
  [key: string]: unknown;
}

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

function formatCount(value: number | null): string {
  if (value === null) return "—";
  return value.toLocaleString("en-US");
}

function getErrorHint(error: unknown): string {
  if (isApiError(error)) {
    if (error.isUnauthorized()) return "Auth required";
    if (error.isForbidden()) return "Scope restricted";
    return `HTTP ${error.status}`;
  }
  return "Backend offline";
}

interface KpiCardProps {
  title: string;
  value: number | null;
  subtext: string;
  href: string;
  icon: LucideIcon;
  accentClass: string;
  isLoading: boolean;
  error?: unknown;
}

function KpiCard({
  title,
  value,
  subtext,
  href,
  icon: Icon,
  accentClass,
  isLoading,
  error,
}: KpiCardProps) {
  return (
    <Link
      href={href}
      className="group flex flex-col justify-between rounded-xl border border-border bg-card p-5 transition-colors hover:border-soroban/40 hover:bg-surface-elevated/60"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium text-muted-foreground">
          {title}
        </span>
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${accentClass}`}
        >
          <Icon className="h-4 w-4" />
        </div>
      </div>

      <div className="mt-4">
        {isLoading ? (
          <div className="h-8 w-20 animate-pulse rounded bg-surface-elevated" />
        ) : (
          <p className="font-ledger text-3xl font-bold tracking-tight text-foreground">
            {formatCount(value)}
          </p>
        )}

        <div className="mt-2 flex items-center justify-between gap-2 text-xs">
          {error ? (
            <span className="font-ledger text-warning">
              {getErrorHint(error)}
            </span>
          ) : (
            <span className="truncate text-muted-foreground">{subtext}</span>
          )}
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-soroban" />
        </div>
      </div>
    </Link>
  );
}

export function OverviewKpiGrid() {
  const network = useAuthStore((state) => state.network);
  const connectionStatus = useStreamStore((state) => state.connectionStatus);
  const liveTelemetry = useStreamStore((state) => state.latestTelemetry);

  const contractsQuery = useQuery({
    queryKey: ["contracts", "kpi", network],
    queryFn: () =>
      apiClient.getPaginated<MonitoredContract>("/api/v1/contracts", {
        params: { network, limit: 100 },
      }),
    refetchInterval: 15_000,
  });

  const criticalAlertsQuery = useQuery({
    queryKey: ["alerts", "kpi", "critical-24h", network],
    queryFn: async () => {
      const response = await apiClient.getPaginated<AlertPayload>(
        "/api/v1/alerts",
        {
          params: { severity: "CRITICAL", network, limit: 100 },
        }
      );
      const cutoffMs = Date.now() - TWENTY_FOUR_HOURS_MS;
      const count24h = response.data.filter((alert) => {
        const createdMs = new Date(alert.createdAt).getTime();
        if (Number.isNaN(createdMs)) return true;
        return createdMs >= cutoffMs;
      }).length;
      return { ...response, count24h };
    },
    refetchInterval: 15_000,
  });

  const defenderExecutionsQuery = useQuery({
    queryKey: ["defender", "executions", "kpi", network],
    queryFn: () =>
      apiClient.getPaginated<DefenderActionExecution>(
        "/api/v1/defender/executions",
        {
          params: { network, limit: 100 },
        }
      ),
    refetchInterval: 15_000,
  });

  const failedEventsQuery = useQuery({
    queryKey: ["failed-events", "kpi", network],
    queryFn: () =>
      apiClient.getPaginated<FailedEventRecord>("/api/v1/failed-events", {
        params: { limit: 100 },
      }),
    refetchInterval: 15_000,
  });

  const streamStatsQuery = useQuery({
    queryKey: ["stream", "stats"],
    queryFn: () => apiClient.get<StreamStatsResponse>("/api/v1/stream/stats"),
    refetchInterval: 15_000,
  });

  // Compute Active Contracts
  const activeContractsCount = contractsQuery.data
    ? contractsQuery.data.data.filter((c) => c.enabled !== false).length ||
      contractsQuery.data.meta.total
    : null;
  const totalContractsCount = contractsQuery.data?.meta.total ?? null;

  // Compute Critical Alerts (24h)
  const criticalAlerts24h = criticalAlertsQuery.data?.count24h ?? null;

  // Compute On-Chain Defenses Executed
  const defenderExecutionsCount =
    defenderExecutionsQuery.data?.meta.total ?? null;
  const confirmedDefensesCount = defenderExecutionsQuery.data
    ? defenderExecutionsQuery.data.data.filter(
        (exec) => exec.status === "CONFIRMED"
      ).length
    : null;

  // Compute Quarantined Events
  const quarantinedEventsCount = failedEventsQuery.data?.meta.total ?? null;

  const isAnyFetching =
    contractsQuery.isFetching ||
    criticalAlertsQuery.isFetching ||
    defenderExecutionsQuery.isFetching ||
    failedEventsQuery.isFetching ||
    streamStatsQuery.isFetching;

  function handleRefreshAll(): void {
    void contractsQuery.refetch();
    void criticalAlertsQuery.refetch();
    void defenderExecutionsQuery.refetch();
    void failedEventsQuery.refetch();
    void streamStatsQuery.refetch();
  }

  const connectedClients =
    streamStatsQuery.data?.connectedClients ??
    streamStatsQuery.data?.activeStreams ??
    liveTelemetry?.connectedClients ??
    null;
  const eventsPerMinute =
    streamStatsQuery.data?.eventsPerMinute ??
    liveTelemetry?.eventsPerMinute ??
    null;

  return (
    <div className="space-y-4">
      {/* Section Header + Live Stream Stats Bar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            Security Command Overview
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Real-time contract telemetry, anomaly alerts, circuit-breaker
            executions, and quarantine health on{" "}
            <span className="font-ledger text-foreground">{network}</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="font-ledger inline-flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-1.5 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Radio className="h-3.5 w-3.5 text-soroban" />
              <span>
                Clients:{" "}
                <strong className="text-foreground">
                  {formatCount(connectedClients)}
                </strong>
              </span>
            </span>
            <span className="text-border">|</span>
            <span className="inline-flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5 text-healthy" />
              <span>
                Rate:{" "}
                <strong className="text-foreground">
                  {eventsPerMinute !== null ? `${eventsPerMinute}/m` : "—"}
                </strong>
              </span>
            </span>
            <span className="hidden text-border sm:inline">|</span>
            <span className="hidden sm:inline">
              Stream:{" "}
              <strong className="uppercase text-foreground">
                {connectionStatus}
              </strong>
            </span>
          </div>

          <button
            type="button"
            onClick={handleRefreshAll}
            disabled={isAnyFetching}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-soroban/40 hover:bg-surface-elevated disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-soroban ${
                isAnyFetching ? "animate-spin" : ""
              }`}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Active Contracts"
          value={activeContractsCount}
          subtext={
            totalContractsCount !== null
              ? `${totalContractsCount.toLocaleString("en-US")} total registered`
              : "Monitored Soroban contracts"
          }
          href="/dashboard/contracts"
          icon={FileCode2}
          accentClass="border-soroban/30 bg-soroban/10 text-soroban"
          isLoading={contractsQuery.isLoading}
          error={contractsQuery.error}
        />

        <KpiCard
          title="Critical Alerts (24h)"
          value={criticalAlerts24h}
          subtext={
            criticalAlerts24h && criticalAlerts24h > 0
              ? "Immediate triage recommended"
              : "No critical anomalies in 24h"
          }
          href="/dashboard/alerts?severity=CRITICAL"
          icon={ShieldAlert}
          accentClass={
            criticalAlerts24h && criticalAlerts24h > 0
              ? "border-critical/40 bg-critical/15 text-critical"
              : "border-healthy/30 bg-healthy/10 text-healthy"
          }
          isLoading={criticalAlertsQuery.isLoading}
          error={criticalAlertsQuery.error}
        />

        <KpiCard
          title="On-Chain Defenses Executed"
          value={defenderExecutionsCount}
          subtext={
            confirmedDefensesCount !== null
              ? `${confirmedDefensesCount.toLocaleString("en-US")} confirmed on-chain`
              : "Guardian circuit-breaker actions"
          }
          href="/dashboard/defender"
          icon={Zap}
          accentClass="border-warning/30 bg-warning/10 text-warning"
          isLoading={defenderExecutionsQuery.isLoading}
          error={defenderExecutionsQuery.error}
        />

        <KpiCard
          title="Quarantined Events"
          value={quarantinedEventsCount}
          subtext={
            quarantinedEventsCount && quarantinedEventsCount > 0
              ? "Pending dead-letter replay"
              : "Dead-letter queue clear"
          }
          href="/dashboard/quarantine"
          icon={ArchiveRestore}
          accentClass={
            quarantinedEventsCount && quarantinedEventsCount > 0
              ? "border-warning/40 bg-warning/15 text-warning"
              : "border-healthy/30 bg-healthy/10 text-healthy"
          }
          isLoading={failedEventsQuery.isLoading}
          error={failedEventsQuery.error}
        />
      </div>
    </div>
  );
}
