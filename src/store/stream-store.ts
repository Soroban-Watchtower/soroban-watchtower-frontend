"use client";

import { create } from "zustand";
import type {
  SseConnectionState,
  SseStreamChannel,
  SseTelemetryPayload,
} from "@/lib/sse-client";
import type { AlertPayload, DecodedSorobanEvent } from "@/types/api";

export const MAX_RING_BUFFER_SIZE = 100;

export type StreamConnectionStatus = "connected" | "reconnecting" | "offline";

export type ChannelStatusMap = Record<SseStreamChannel, StreamConnectionStatus>;

export interface StreamState {
  connectionStatus: StreamConnectionStatus;
  channelStatus: ChannelStatusMap;
  alerts: AlertPayload[];
  events: DecodedSorobanEvent[];
  latestTelemetry: SseTelemetryPayload | null;
  unreadCriticalCount: number;
  lastEventAt: string | null;
  lastKeepaliveAt: number | null;
}

export interface StreamActions {
  setConnectionStatus: (status: StreamConnectionStatus) => void;
  setChannelStatus: (
    channel: SseStreamChannel,
    status: StreamConnectionStatus
  ) => void;
  pushAlert: (alert: AlertPayload) => void;
  pushEvent: (event: DecodedSorobanEvent) => void;
  setTelemetry: (telemetry: SseTelemetryPayload) => void;
  recordKeepalive: (timestamp: number) => void;
  markCriticalRead: () => void;
  clearBuffers: () => void;
  reset: () => void;
}

export type StreamStore = StreamState & StreamActions;

const INITIAL_CHANNEL_STATUS: ChannelStatusMap = {
  alerts: "offline",
  events: "offline",
  telemetry: "offline",
};

export const initialStreamState: StreamState = {
  connectionStatus: "offline",
  channelStatus: { ...INITIAL_CHANNEL_STATUS },
  alerts: [],
  events: [],
  latestTelemetry: null,
  unreadCriticalCount: 0,
  lastEventAt: null,
  lastKeepaliveAt: null,
};

/**
 * Normalize low-level `SseConnectionState` into the UI-facing
 * `connected | reconnecting | offline` state.
 */
export function toStreamConnectionStatus(
  state: SseConnectionState
): StreamConnectionStatus {
  switch (state) {
    case "connected":
      return "connected";
    case "connecting":
    case "reconnecting":
      return "reconnecting";
    case "idle":
    case "disconnected":
    default:
      return "offline";
  }
}

/**
 * Derive aggregate connection status from per-channel statuses.
 */
function deriveAggregateStatus(
  channelStatus: ChannelStatusMap
): StreamConnectionStatus {
  const statuses = Object.values(channelStatus);
  if (statuses.includes("connected")) return "connected";
  if (statuses.includes("reconnecting")) return "reconnecting";
  return "offline";
}

/**
 * Prepend an item into a bounded ring buffer (default latest 100 items),
 * deduplicating by `id` when present so SSE replays never duplicate entries.
 */
export function appendToRingBuffer<T>(
  buffer: readonly T[],
  item: T,
  maxSize = MAX_RING_BUFFER_SIZE,
  getId?: (entry: T) => string | undefined
): T[] {
  const itemId = getId?.(item);
  const filtered = itemId
    ? buffer.filter((existing) => getId?.(existing) !== itemId)
    : buffer;
  return [item, ...filtered].slice(0, maxSize);
}

export const useStreamStore = create<StreamStore>()((set) => ({
  ...initialStreamState,

  setConnectionStatus: (status) => set({ connectionStatus: status }),

  setChannelStatus: (channel, status) =>
    set((state) => {
      const nextChannelStatus: ChannelStatusMap = {
        ...state.channelStatus,
        [channel]: status,
      };
      return {
        channelStatus: nextChannelStatus,
        connectionStatus: deriveAggregateStatus(nextChannelStatus),
      };
    }),

  pushAlert: (alert) =>
    set((state) => {
      const isDuplicate = state.alerts.some((item) => item.id === alert.id);
      return {
        alerts: appendToRingBuffer(
          state.alerts,
          alert,
          MAX_RING_BUFFER_SIZE,
          (item) => item.id
        ),
        unreadCriticalCount:
          !isDuplicate && alert.severity === "CRITICAL"
            ? state.unreadCriticalCount + 1
            : state.unreadCriticalCount,
        lastEventAt: alert.createdAt ?? new Date().toISOString(),
      };
    }),

  pushEvent: (event) =>
    set((state) => ({
      events: appendToRingBuffer(
        state.events,
        event,
        MAX_RING_BUFFER_SIZE,
        (item) => item.id
      ),
      lastEventAt: event.timestamp ?? new Date().toISOString(),
    })),

  setTelemetry: (telemetry) =>
    set({
      latestTelemetry: telemetry,
      lastEventAt: telemetry.timestamp ?? new Date().toISOString(),
    }),

  recordKeepalive: (timestamp) => set({ lastKeepaliveAt: timestamp }),

  markCriticalRead: () => set({ unreadCriticalCount: 0 }),

  clearBuffers: () =>
    set({
      alerts: [],
      events: [],
      unreadCriticalCount: 0,
    }),

  reset: () =>
    set({
      ...initialStreamState,
      channelStatus: { ...INITIAL_CHANNEL_STATUS },
    }),
}));
