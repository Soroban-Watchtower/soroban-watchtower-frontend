"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity, BarChart3 } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { useAuthStore } from "@/store/auth-store";
import { useStreamStore } from "@/store/stream-store";
import type { AlertPayload, DecodedSorobanEvent, Severity } from "@/types/api";

type ChartSeverity = Exclude<Severity, "INFO">;

interface SeverityBucket {
  severity: ChartSeverity;
  count: number;
  fill: string;
}

interface ThroughputBucket {
  label: string;
  events: number;
}

const SEVERITY_ORDER: Array<{ key: ChartSeverity; fill: string }> = [
  { key: "CRITICAL", fill: "#EF4444" },
  { key: "HIGH", fill: "#F97316" },
  { key: "MEDIUM", fill: "#F59E0B" },
  { key: "LOW", fill: "#06B6D4" },
];

const TOOLTIP_STYLE = {
  backgroundColor: "#090D16",
  borderColor: "#1E293B",
  borderRadius: "8px",
  fontSize: "12px",
  color: "#F8FAFC",
};

function formatBucketLabel(date: Date): string {
  const hh = String(date.getUTCHours()).padStart(2, "0");
  const mm = String(date.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function OverviewCharts() {
  const network = useAuthStore((state) => state.network);
  const liveAlerts = useStreamStore((state) => state.alerts);
  const liveEvents = useStreamStore((state) => state.events);

  const alertsQuery = useQuery({
    queryKey: ["alerts", "charts-severity", network],
    queryFn: () =>
      apiClient.getPaginated<AlertPayload>("/api/v1/alerts", {
        params: { network, limit: 100 },
      }),
    refetchInterval: 20_000,
  });

  const eventsQuery = useQuery({
    queryKey: ["events", "charts-throughput", network],
    queryFn: () =>
      apiClient.getPaginated<DecodedSorobanEvent>("/api/v1/events", {
        params: { network, limit: 100 },
      }),
    refetchInterval: 20_000,
  });

  // Merge live + historical alerts and bucket by CRITICAL / HIGH / MEDIUM / LOW
  const severityData = useMemo<SeverityBucket[]>(() => {
    const counts: Record<ChartSeverity, number> = {
      CRITICAL: 0,
      HIGH: 0,
      MEDIUM: 0,
      LOW: 0,
    };

    const seen = new Set<string>();
    const combined = [...liveAlerts, ...(alertsQuery.data?.data ?? [])];

    for (const alert of combined) {
      if (seen.has(alert.id)) continue;
      seen.add(alert.id);
      if (alert.severity in counts) {
        counts[alert.severity as ChartSeverity] += 1;
      }
    }

    return SEVERITY_ORDER.map(({ key, fill }) => ({
      severity: key,
      count: counts[key],
      fill,
    }));
  }, [liveAlerts, alertsQuery.data?.data]);

  const totalSeverityAlerts = useMemo(
    () => severityData.reduce((sum, item) => sum + item.count, 0),
    [severityData]
  );

  // Merge live + historical events and bucket chronologically by UTC minute
  const throughputData = useMemo<ThroughputBucket[]>(() => {
    const seen = new Set<string>();
    const combined = [...liveEvents, ...(eventsQuery.data?.data ?? [])];
    const buckets = new Map<number, { label: string; events: number }>();

    for (const evt of combined) {
      if (seen.has(evt.id)) continue;
      seen.add(evt.id);

      const ts = new Date(evt.timestamp ?? evt.ledgerClosedAt).getTime();
      if (Number.isNaN(ts)) continue;

      const minuteKey = Math.floor(ts / 60_000) * 60_000;
      const existing = buckets.get(minuteKey);
      if (existing) {
        existing.events += 1;
      } else {
        buckets.set(minuteKey, {
          label: formatBucketLabel(new Date(minuteKey)),
          events: 1,
        });
      }
    }

    return Array.from(buckets.entries())
      .sort(([a], [b]) => a - b)
      .slice(-16)
      .map(([, bucket]) => bucket);
  }, [liveEvents, eventsQuery.data?.data]);

  const totalRecentEvents = useMemo(
    () => throughputData.reduce((sum, item) => sum + item.events, 0),
    [throughputData]
  );

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      {/* Left: Alerts by Severity Bar Chart */}
      <section
        aria-label="Alerts by severity chart"
        className="flex flex-col rounded-xl border border-border bg-card p-5 lg:col-span-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-soroban" />
              <h3 className="text-sm font-semibold tracking-tight text-foreground">
                Alerts by Severity
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Distribution across CRITICAL, HIGH, MEDIUM, and LOW anomalies
            </p>
          </div>
          <span className="font-ledger rounded border border-border bg-obsidian px-2 py-0.5 text-[11px] text-foreground">
            {totalSeverityAlerts.toLocaleString("en-US")} total
          </span>
        </div>

        {/* Severity Legend Strip */}
        <div className="mt-4 grid grid-cols-4 gap-2">
          {severityData.map((item) => (
            <div
              key={item.severity}
              className="rounded-lg border border-border/80 bg-obsidian/70 px-2.5 py-2"
            >
              <span
                className="font-ledger block text-[10px] font-semibold"
                style={{ color: item.fill }}
              >
                {item.severity}
              </span>
              <span className="font-ledger mt-0.5 block text-sm font-bold text-foreground">
                {item.count.toLocaleString("en-US")}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-4 h-56 w-full">
          {alertsQuery.isLoading && totalSeverityAlerts === 0 ? (
            <div className="h-full w-full animate-pulse rounded-lg bg-surface-elevated/60" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={severityData}
                margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#1E293B"
                  vertical={false}
                />
                <XAxis
                  dataKey="severity"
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
                  cursor={{ fill: "rgba(6, 182, 212, 0.08)" }}
                  contentStyle={TOOLTIP_STYLE}
                  itemStyle={{ color: "#F8FAFC" }}
                  labelStyle={{ color: "#94A3B8", marginBottom: 4 }}
                />
                <Bar dataKey="count" name="Alerts" radius={[6, 6, 0, 0]} maxBarSize={44}>
                  {severityData.map((entry) => (
                    <Cell key={entry.severity} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      {/* Right: Recent Contract Event Throughput Area Chart */}
      <section
        aria-label="Recent contract event throughput chart"
        className="flex flex-col rounded-xl border border-border bg-card p-5 lg:col-span-7"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-soroban" />
              <h3 className="text-sm font-semibold tracking-tight text-foreground">
                Recent Contract Event Throughput
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Decoded Soroban contract events per UTC minute ({network})
            </p>
          </div>
          <span className="font-ledger rounded border border-soroban/30 bg-soroban/10 px-2 py-0.5 text-[11px] text-soroban">
            {totalRecentEvents.toLocaleString("en-US")} events
          </span>
        </div>

        <div className="mt-6 h-64 w-full">
          {eventsQuery.isLoading && throughputData.length === 0 ? (
            <div className="h-full w-full animate-pulse rounded-lg bg-surface-elevated/60" />
          ) : throughputData.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center rounded-lg border border-dashed border-border bg-obsidian/40 px-4 text-center">
              <Activity className="h-5 w-5 text-muted-foreground" />
              <p className="mt-2 text-xs font-medium text-foreground">
                Awaiting decoded Soroban contract events
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Event throughput will plot automatically as contracts emit
                ledger activity.
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={throughputData}
                margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id="sorobanThroughputFill"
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
                  dataKey="label"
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
                  contentStyle={TOOLTIP_STYLE}
                  itemStyle={{ color: "#06B6D4" }}
                  labelStyle={{ color: "#94A3B8", marginBottom: 4 }}
                />
                <Area
                  type="monotone"
                  dataKey="events"
                  name="Decoded Events"
                  stroke="#06B6D4"
                  strokeWidth={2}
                  fill="url(#sorobanThroughputFill)"
                  activeDot={{ r: 4, fill: "#22D3EE", stroke: "#090D16" }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>
    </div>
  );
}
