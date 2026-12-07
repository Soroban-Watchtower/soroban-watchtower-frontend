import { SseConnectionState } from "@/lib/sse-client";

export interface LiveStatusIndicatorProps {
  status: SseConnectionState;
}

export function LiveStatusIndicator({ status }: LiveStatusIndicatorProps) {
  const isConnected = status === "connected";

  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-zinc-800 px-3 py-1 text-xs text-zinc-300">
      <span
        className={`h-2 w-2 rounded-full ${
          isConnected ? "bg-emerald-400" : "bg-zinc-500"
        }`}
      />
      <span>SSE: {status}</span>
    </span>
  );
}
