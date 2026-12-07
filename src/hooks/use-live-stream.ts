"use client";

import { useEffect, useState } from "react";
import { SseClient, SseConnectionState } from "@/lib/sse-client";

export interface UseLiveStreamOptions {
  url?: string;
  enabled?: boolean;
}

/**
 * Live SSE hook ready to hydrate React Query cache and ring-buffer state.
 */
export function useLiveStream(options: UseLiveStreamOptions = {}) {
  const {
    url = `${
      (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000").replace(
        /\/+$/,
        ""
      )
    }/api/v1/stream`,
    enabled = false,
  } = options;

  const [connectionState, setConnectionState] =
    useState<SseConnectionState>("idle");

  useEffect(() => {
    if (!enabled) return;

    const client = new SseClient({
      url,
      onStateChange: setConnectionState,
    });

    client.connect();
    return () => {
      client.disconnect();
    };
  }, [url, enabled]);

  return { connectionState };
}
