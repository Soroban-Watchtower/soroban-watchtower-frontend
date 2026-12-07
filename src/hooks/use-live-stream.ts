"use client";

import { useContext, useEffect, useRef } from "react";
import { QueryClientContext } from "@tanstack/react-query";
import { toast } from "sonner";
import { shortenAddress } from "@/lib/formatters";
import {
  SseClient,
  type SseStreamChannel,
  type SseStreamFilters,
  type SseTelemetryPayload,
} from "@/lib/sse-client";
import { useAuthStore } from "@/store/auth-store";
import {
  toStreamConnectionStatus,
  useStreamStore,
  type StreamConnectionStatus,
} from "@/store/stream-store";
import type {
  ActionStatus,
  AlertPayload,
  DecodedSorobanEvent,
  DefenderActionExecution,
} from "@/types/api";

export interface DefensiveActionEventPayload {
  id?: string;
  alertId?: string;
  contractId: string;
  functionName?: string;
  mode?: "DRY_RUN" | "ACTIVE";
  status: ActionStatus;
  txHash?: string;
  errorMessage?: string;
  executedAt?: string;
}

export interface UseLiveStreamOptions {
  /** Which Watchtower SSE channels to connect to. Defaults to `["alerts", "events", "telemetry"]`. */
  channels?: SseStreamChannel[];
  /** Optional stream query filters (`contractId`, `severity`, `network`). */
  filters?: SseStreamFilters;
  /** Enable/disable live SSE connections. Defaults to `true` when authenticated. */
  enabled?: boolean;
  /** Trigger Sonner toast notifications for CRITICAL alerts and defensive_action events. Defaults to `true`. */
  enableToasts?: boolean;
  /** Optional custom callback when an alert arrives. */
  onAlert?: (alert: AlertPayload) => void;
  /** Optional custom callback when a decoded event arrives. */
  onEvent?: (event: DecodedSorobanEvent) => void;
  /** Optional custom callback when a defensive_action event arrives. */
  onDefensiveAction?: (action: DefensiveActionEventPayload) => void;
}

export interface UseLiveStreamResult {
  connectionStatus: StreamConnectionStatus;
  alerts: AlertPayload[];
  events: DecodedSorobanEvent[];
  latestTelemetry: SseTelemetryPayload | null;
  unreadCriticalCount: number;
  lastKeepaliveAt: number | null;
}

const DEFAULT_CHANNELS: SseStreamChannel[] = ["alerts", "events", "telemetry"];

function notifyCriticalAlert(alert: AlertPayload): void {
  const shortContract = alert.contractId
    ? shortenAddress(alert.contractId)
    : "unknown contract";

  toast.error(`CRITICAL: ${alert.title}`, {
    description: `${shortContract} — ${alert.summary}`,
    duration: 8_000,
  });
}

function notifyDefensiveAction(
  action: DefensiveActionEventPayload | DefenderActionExecution
): void {
  const shortContract = action.contractId
    ? shortenAddress(action.contractId)
    : "unknown contract";
  const fnLabel = action.functionName ? `${action.functionName}()` : "circuit breaker";
  const modeLabel = action.mode === "DRY_RUN" ? " [DRY RUN]" : "";

  if (action.status === "FAILED") {
    toast.error(`Defensive Action Failed${modeLabel}`, {
      description: `${shortContract} · ${fnLabel}${action.errorMessage ? ` — ${action.errorMessage}` : ""}`,
      duration: 8_000,
    });
    return;
  }

  if (action.status === "DRY_RUN") {
    toast.info(`Defensive Action Simulated${modeLabel}`, {
      description: `${shortContract} · ${fnLabel} simulated cleanly.`,
      duration: 6_000,
    });
    return;
  }

  toast.warning(`Defensive Action ${action.status}${modeLabel}`, {
    description: `${shortContract} · ${fnLabel}${action.txHash ? ` (${shortenAddress(action.txHash, 6, 4)})` : ""}`,
    duration: 7_000,
  });
}

/**
 * Live SSE hook that connects to Watchtower streams, maintains bounded Zustand
 * ring buffers, syncs React Query caches when present, and dispatches Sonner
 * toast alerts for incoming CRITICAL alerts and `defensive_action` events.
 */
export function useLiveStream(
  options: UseLiveStreamOptions = {}
): UseLiveStreamResult {
  const {
    channels = DEFAULT_CHANNELS,
    filters,
    enabled = true,
    enableToasts = true,
    onAlert,
    onEvent,
    onDefensiveAction,
  } = options;

  const queryClient = useContext(QueryClientContext);
  const apiKey = useAuthStore((state) => state.apiKey);

  const connectionStatus = useStreamStore((state) => state.connectionStatus);
  const alerts = useStreamStore((state) => state.alerts);
  const events = useStreamStore((state) => state.events);
  const latestTelemetry = useStreamStore((state) => state.latestTelemetry);
  const unreadCriticalCount = useStreamStore(
    (state) => state.unreadCriticalCount
  );
  const lastKeepaliveAt = useStreamStore((state) => state.lastKeepaliveAt);

  const callbacksRef = useRef({ onAlert, onEvent, onDefensiveAction });
  useEffect(() => {
    callbacksRef.current = { onAlert, onEvent, onDefensiveAction };
  }, [onAlert, onEvent, onDefensiveAction]);

  const channelsKey = channels.join(",");
  const contractId = filters?.contractId;
  const severity = filters?.severity;
  const network = filters?.network;

  useEffect(() => {
    if (!enabled || !apiKey) return;

    const activeChannels = channelsKey
      .split(",")
      .filter((c): c is SseStreamChannel =>
        c === "alerts" || c === "events" || c === "telemetry"
      );

    const store = useStreamStore.getState();
    const clients: SseClient<unknown>[] = [];

    if (activeChannels.includes("alerts")) {
      const alertsClient = new SseClient<
        AlertPayload | DefensiveActionEventPayload
      >({
        channel: "alerts",
        apiKey,
        filters: { contractId, severity, network },
        eventTypes: ["alert", "defensive_action"],
        onStateChange: (nextState) => {
          store.setChannelStatus("alerts", toStreamConnectionStatus(nextState));
        },
        onKeepalive: (ts) => store.recordKeepalive(ts),
        onData: (payload, eventName) => {
          if (eventName === "defensive_action") {
            const action = payload as DefensiveActionEventPayload;
            if (enableToasts) {
              notifyDefensiveAction(action);
            }
            callbacksRef.current.onDefensiveAction?.(action);
            queryClient?.invalidateQueries({ queryKey: ["defender"] });
            queryClient?.invalidateQueries({ queryKey: ["alerts"] });
            return;
          }

          const alert = payload as AlertPayload;
          store.pushAlert(alert);

          if (enableToasts && alert.severity === "CRITICAL") {
            notifyCriticalAlert(alert);
          }
          if (enableToasts && alert.actionStatus) {
            notifyDefensiveAction({
              alertId: alert.id,
              contractId: alert.contractId,
              status: alert.actionStatus,
              txHash: alert.actionTxHash,
            });
          }

          callbacksRef.current.onAlert?.(alert);
          queryClient?.invalidateQueries({ queryKey: ["alerts"] });
        },
      });
      alertsClient.connect();
      clients.push(alertsClient as SseClient<unknown>);
    }

    if (activeChannels.includes("events")) {
      const eventsClient = new SseClient<DecodedSorobanEvent>({
        channel: "events",
        apiKey,
        filters: { contractId, network },
        eventTypes: ["event"],
        onStateChange: (nextState) => {
          store.setChannelStatus("events", toStreamConnectionStatus(nextState));
        },
        onKeepalive: (ts) => store.recordKeepalive(ts),
        onData: (eventPayload) => {
          store.pushEvent(eventPayload);
          callbacksRef.current.onEvent?.(eventPayload);
          queryClient?.invalidateQueries({ queryKey: ["events"] });
        },
      });
      eventsClient.connect();
      clients.push(eventsClient as SseClient<unknown>);
    }

    if (activeChannels.includes("telemetry")) {
      const telemetryClient = new SseClient<SseTelemetryPayload>({
        channel: "telemetry",
        apiKey,
        filters: { contractId, network },
        eventTypes: ["telemetry"],
        onStateChange: (nextState) => {
          store.setChannelStatus(
            "telemetry",
            toStreamConnectionStatus(nextState)
          );
        },
        onKeepalive: (ts) => store.recordKeepalive(ts),
        onData: (telemetryPayload) => {
          store.setTelemetry(telemetryPayload);
          queryClient?.invalidateQueries({ queryKey: ["telemetry"] });
        },
      });
      telemetryClient.connect();
      clients.push(telemetryClient as SseClient<unknown>);
    }

    return () => {
      for (const client of clients) {
        client.disconnect();
      }
      for (const ch of activeChannels) {
        useStreamStore.getState().setChannelStatus(ch, "offline");
      }
    };
  }, [
    enabled,
    apiKey,
    channelsKey,
    contractId,
    severity,
    network,
    enableToasts,
    queryClient,
  ]);

  return {
    connectionStatus,
    alerts,
    events,
    latestTelemetry,
    unreadCriticalCount,
    lastKeepaliveAt,
  };
}
