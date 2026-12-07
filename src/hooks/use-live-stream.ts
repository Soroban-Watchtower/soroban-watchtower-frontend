"use client";

import { useEffect, useState } from "react";
import {
  SseClient,
  type SseConnectionState,
  type SseStreamChannel,
  type SseStreamFilters,
} from "@/lib/sse-client";
import { useAuthStore } from "@/store/auth-store";

export interface UseLiveStreamOptions<TData = unknown> {
  channel?: SseStreamChannel;
  url?: string;
  filters?: SseStreamFilters;
  enabled?: boolean;
  onData?: (data: TData, eventName: string) => void;
}

/**
 * Live SSE hook wired to the active auth session API key and Watchtower stream channels.
 */
export function useLiveStream<TData = unknown>(
  options: UseLiveStreamOptions<TData> = {}
) {
  const {
    channel = "alerts",
    url,
    filters,
    enabled = false,
    onData,
  } = options;

  const apiKey = useAuthStore((state) => state.apiKey);
  const contractId = filters?.contractId;
  const severity = filters?.severity;
  const network = filters?.network;

  const [connectionState, setConnectionState] =
    useState<SseConnectionState>("idle");
  const [lastKeepaliveAt, setLastKeepaliveAt] = useState<number | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const client = new SseClient<TData>({
      channel,
      url,
      apiKey,
      filters: { contractId, severity, network },
      onStateChange: (nextState, snapshot) => {
        setConnectionState(nextState);
        setLastKeepaliveAt(snapshot.lastKeepaliveAt);
      },
      onKeepalive: (timestamp) => {
        setLastKeepaliveAt(timestamp);
      },
      onData: onData ? (data, eventName) => onData(data, eventName) : undefined,
    });

    client.connect();
    return () => {
      client.disconnect();
    };
  }, [channel, url, apiKey, contractId, severity, network, enabled, onData]);

  return { connectionState, lastKeepaliveAt };
}
