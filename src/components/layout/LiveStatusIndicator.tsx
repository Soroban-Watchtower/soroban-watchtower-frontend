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
  { label: string; dotClass: string; pulseClass?: string; borderClass: string }
> = {
  connected: {
    label: "Live",
    dotClass: "bg-healthy",
    pulseClass: "bg-healthy/75 animate-ping",
    borderClass: "border-healthy/35 text-healthy",
  },
  reconnecting: {
    label: "Reconnecting",
    dotClass: "bg-warning animate-pulse",
    borderClass: "border-warning/35 text-warning",
  },
  offline: {
    label: "Offline",
    dotClass: "bg-muted-foreground/60",
    borderClass: "border-border text-muted-foreground",
  },
};

export function LiveStatusIndicator({ status }: LiveStatusIndicatorProps) {
  const normalized = normalizeStatus(status);
  const { label, dotClass, pulseClass, borderClass } = STATUS_META[normalized];

  return (
    <span
      role="status"
      aria-live="polite"
      className={`font-ledger inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-[11px] font-medium ${borderClass}`}
    >
      <span className="relative flex h-2 w-2">
        {pulseClass && (
          <span
            className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${pulseClass}`}
          />
        )}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${dotClass}`} />
      </span>
      <span>SSE: {label}</span>
    </span>
  );
}
