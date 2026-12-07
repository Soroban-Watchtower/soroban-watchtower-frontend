import type { SseConnectionState } from "@/lib/sse-client";
import {
  toStreamConnectionStatus,
  type StreamConnectionStatus,
} from "@/store/stream-store";

export interface LiveStatusIndicatorProps {
  status: StreamConnectionStatus | SseConnectionState;
}

function normalizeStatus(
  status: StreamConnectionStatus | SseConnectionState
): StreamConnectionStatus {
  if (
    status === "connected" ||
    status === "reconnecting" ||
    status === "offline"
  ) {
    return status;
  }
  return toStreamConnectionStatus(status);
}

const STATUS_META: Record<
  StreamConnectionStatus,
  { label: string; dotClass: string }
> = {
  connected: {
    label: "Live",
    dotClass: "bg-healthy shadow-[0_0_8px_var(--healthy)]",
  },
  reconnecting: {
    label: "Reconnecting",
    dotClass: "bg-warning animate-pulse",
  },
  offline: {
    label: "Offline",
    dotClass: "bg-muted-foreground/60",
  },
};

export function LiveStatusIndicator({ status }: LiveStatusIndicatorProps) {
  const normalized = normalizeStatus(status);
  const { label, dotClass } = STATUS_META[normalized];

  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-foreground">
      <span className={`h-2 w-2 rounded-full ${dotClass}`} />
      <span>SSE: {label}</span>
    </span>
  );
}
