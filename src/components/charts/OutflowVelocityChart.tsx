"use client";

import { useMemo, useState } from "react";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity, TrendingDown } from "lucide-react";
import type { TelemetryDataPoint } from "@/hooks/use-telemetry";
import { formatStroops, STROOPS_PER_UNIT } from "@/lib/formatters";

export type ChartTimeWindow = "5m" | "15m" | "1h" | "24h";

export type ChartDisplayMode = "combined" | "outflow" | "events";

export interface OutflowVelocityChartProps {
  /** Telemetry time-series points from GET /api/v1/telemetry/:contractId. */
  series?: TelemetryDataPoint[];
  /** Controlled active time window (`5m`, `15m`, `1h`, `24h`). */
  window?: ChartTimeWindow;
  /** Callback invoked when the user switches the time window. */
  onWindowChange?: (nextWindow: ChartTimeWindow) => void;
  /** Display symbol for outflow amounts (defaults to `"XLM"`). */
  assetSymbol?: string;
  /** Optional subtitle / contract identifier label. */
  subtitle?: string;
  /** Loading state indicator. */
  isLoading?: boolean;
}

interface ChartDatum {
  time: string;
  rawTimestamp: string;
  outflowUnits: number;
  outflowStroops: string;
  eventCount: number;
  failedTxCount: number;
}

const CHART_WINDOWS: ChartTimeWindow[] = ["5m", "15m", "1h", "24h"];

const DISPLAY_MODES: Array<{ key: ChartDisplayMode; label: string }> = [
  { key: "combined", label: "Combined" },
  { key: "outflow", label: "Outflow" },
  { key: "events", label: "Event Spikes" },
];

function stroopsToChartNumber(stroops: string | undefined): number {
  if (!stroops || !/^-?\d+$/.test(stroops.trim())) return 0;
  try {
    const raw = BigInt(stroops.trim());
    const whole = Number(raw / STROOPS_PER_UNIT);
    const frac = Number(raw % STROOPS_PER_UNIT) / 10_000_000;
    return Number((whole + frac).toFixed(4));
  } catch {
    return 0;
  }
}

function formatTickTime(iso: string, window: ChartTimeWindow): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const hh = String(date.getUTCHours()).padStart(2, "0");
  const mm = String(date.getUTCMinutes()).padStart(2, "0");
  const ss = String(date.getUTCSeconds()).padStart(2, "0");
  return window === "5m" ? `${hh}:${mm}:${ss}` : `${hh}:${mm}`;
}

export function OutflowVelocityChart({
  series = [],
  window: controlledWindow,
  onWindowChange,
  assetSymbol = "XLM",
  subtitle,
  isLoading = false,
}: OutflowVelocityChartProps) {
  const [internalWindow, setInternalWindow] = useState<ChartTimeWindow>("1h");
  const [displayMode, setDisplayMode] = useState<ChartDisplayMode>("combined");

  const activeWindow = controlledWindow ?? internalWindow;

  function handleSelectWindow(nextWindow: ChartTimeWindow): void {
    if (controlledWindow === undefined) {
      setInternalWindow(nextWindow);
    }
    onWindowChange?.(nextWindow);
  }

  const chartData = useMemo<ChartDatum[]>(() => {
    return series.map((point) => ({
      time: formatTickTime(point.timestamp, activeWindow),
      rawTimestamp: point.timestamp,
      outflowUnits: stroopsToChartNumber(point.outflowStroops),
      outflowStroops: point.outflowStroops ?? "0",
      eventCount: point.eventCount ?? 0,
      failedTxCount: point.failedTxCount ?? 0,
    }));
  }, [series, activeWindow]);

  const summary = useMemo(() => {
    let peakOutflow = BigInt(0);
    let peakEvents = 0;
    let totalEvents = 0;

    for (const point of chartData) {
      totalEvents += point.eventCount;
      if (point.eventCount > peakEvents) {
        peakEvents = point.eventCount;
      }
      if (/^-?\d+$/.test(point.outflowStroops.trim())) {
        try {
          const val = BigInt(point.outflowStroops.trim());
          if (val > peakOutflow) peakOutflow = val;
        } catch {
          // ignore malformed stroop values
        }
      }
    }

    return {
      peakOutflow,
      peakEvents,
      totalEvents,
    };
  }, [chartData]);

  const showOutflow = displayMode === "combined" || displayMode === "outflow";
  const showEvents = displayMode === "combined" || displayMode === "events";

  return (
    <section
      aria-label="Outflow velocity and event frequency chart"
      className="rounded-xl border border-border bg-card p-5"
    >
      {/* Header & Interactive Controls */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <TrendingDown className="h-4 w-4 text-soroban" />
            <h3 className="text-sm font-semibold tracking-tight text-foreground">
              Outflow Velocity &amp; Event Frequency ({activeWindow})
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {subtitle ??
              `Rolling ${assetSymbol} transfer outflow and contract event spikes`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Series Display Mode */}
          <div className="flex items-center gap-1 rounded-lg border border-border bg-obsidian p-0.5">
            {DISPLAY_MODES.map((mode) => (
              <button
                key={mode.key}
                type="button"
                onClick={() => setDisplayMode(mode.key)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  displayMode === mode.key
                    ? "bg-surface-elevated text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          {/* Interactive Time-Window Selector (5m, 15m, 1h, 24h) */}
          <div
            role="group"
            aria-label="Telemetry time window"
            className="flex items-center gap-1 rounded-lg border border-border bg-obsidian p-0.5"
          >
            {CHART_WINDOWS.map((win) => (
              <button
                key={win}
                type="button"
                onClick={() => handleSelectWindow(win)}
                aria-pressed={activeWindow === win}
                className={`font-ledger rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  activeWindow === win
                    ? "bg-soroban text-obsidian"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {win}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
        <div className="rounded-lg border border-border/80 bg-obsidian/70 px-3 py-2">
          <span className="text-[11px] text-muted-foreground">
            Peak Interval Outflow
          </span>
          <p className="font-ledger mt-0.5 text-sm font-semibold text-warning">
            {formatStroops(summary.peakOutflow, assetSymbol)}
          </p>
        </div>
        <div className="rounded-lg border border-border/80 bg-obsidian/70 px-3 py-2">
          <span className="text-[11px] text-muted-foreground">
            Peak Event Spike
          </span>
          <p className="font-ledger mt-0.5 text-sm font-semibold text-soroban">
            {summary.peakEvents.toLocaleString("en-US")} events
          </p>
        </div>
        <div className="rounded-lg border border-border/80 bg-obsidian/70 px-3 py-2">
          <span className="text-[11px] text-muted-foreground">
            Window Event Volume
          </span>
          <p className="font-ledger mt-0.5 text-sm font-semibold text-foreground">
            {summary.totalEvents.toLocaleString("en-US")} total
          </p>
        </div>
      </div>

      {/* Chart Canvas */}
      <div className="mt-5 h-72 w-full">
        {isLoading && chartData.length === 0 ? (
          <div className="h-full w-full animate-pulse rounded-lg bg-surface-elevated/60" />
        ) : chartData.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center rounded-lg border border-dashed border-border bg-obsidian/40 px-4 text-center">
            <Activity className="h-5 w-5 text-muted-foreground" />
            <p className="mt-2 text-xs font-medium text-foreground">
              No outflow or event activity recorded in the {activeWindow} window
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Rolling transfer outflow and event spikes will plot here in real
              time as Soroban ledgers close.
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={chartData}
              margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
            >
              <defs>
                <linearGradient
                  id="outflowVelocityGradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.02} />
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

              {showOutflow && (
                <YAxis
                  yAxisId="outflow"
                  orientation="left"
                  tick={{ fill: "#F59E0B", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
              )}

              {showEvents && (
                <YAxis
                  yAxisId="events"
                  orientation={showOutflow ? "right" : "left"}
                  allowDecimals={false}
                  tick={{ fill: "#06B6D4", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
              )}

              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const datum = payload[0]?.payload as ChartDatum | undefined;
                  if (!datum) return null;

                  return (
                    <div className="rounded-lg border border-border bg-obsidian px-3 py-2.5 text-xs shadow-xl">
                      <p className="font-ledger font-semibold text-foreground">
                        {label} UTC
                      </p>
                      <div className="mt-1.5 space-y-1 font-ledger text-[11px]">
                        {showOutflow && (
                          <p className="text-warning">
                            Outflow:{" "}
                            {formatStroops(datum.outflowStroops, assetSymbol)}
                          </p>
                        )}
                        {showEvents && (
                          <p className="text-soroban">
                            Events: {datum.eventCount.toLocaleString("en-US")}
                          </p>
                        )}
                        {datum.failedTxCount > 0 && (
                          <p className="text-critical">
                            Failed Tx:{" "}
                            {datum.failedTxCount.toLocaleString("en-US")}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                }}
              />

              {showEvents && (
                <Bar
                  yAxisId="events"
                  dataKey="eventCount"
                  name="Event Spikes"
                  fill="rgba(6, 182, 212, 0.45)"
                  stroke="#06B6D4"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                />
              )}

              {showOutflow && (
                <Area
                  yAxisId="outflow"
                  type="monotone"
                  dataKey="outflowUnits"
                  name={`Outflow (${assetSymbol})`}
                  stroke="#F59E0B"
                  strokeWidth={2}
                  fill="url(#outflowVelocityGradient)"
                  activeDot={{ r: 4, fill: "#F59E0B", stroke: "#090D16" }}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
