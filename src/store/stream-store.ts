import { DecodedSorobanEvent, WatchtowerAlert } from "@/types/api";
import { SseConnectionState } from "@/lib/sse-client";

export const MAX_RING_BUFFER_SIZE = 200;

export interface StreamState {
  connectionState: SseConnectionState;
  alerts: WatchtowerAlert[];
  events: DecodedSorobanEvent[];
  lastEventAt: string | null;
}

export const initialStreamState: StreamState = {
  connectionState: "idle",
  alerts: [],
  events: [],
  lastEventAt: null,
};

export function appendToRingBuffer<T>(
  buffer: T[],
  item: T,
  maxSize = MAX_RING_BUFFER_SIZE
): T[] {
  return [item, ...buffer].slice(0, maxSize);
}
