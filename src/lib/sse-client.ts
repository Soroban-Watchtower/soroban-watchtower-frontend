export type SseConnectionState =
  | "idle"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "disconnected";

export interface SseClientOptions {
  url: string;
  reconnectDelayMs?: number;
  maxReconnectDelayMs?: number;
  onMessage?: (event: MessageEvent<string>) => void;
  onStateChange?: (state: SseConnectionState) => void;
}

/**
 * Auto-reconnecting EventSource manager for live Watchtower SSE streams.
 */
export class SseClient {
  private source: EventSource | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private attempt = 0;
  private closed = false;
  private readonly options: Required<
    Pick<SseClientOptions, "url" | "reconnectDelayMs" | "maxReconnectDelayMs">
  > &
    Pick<SseClientOptions, "onMessage" | "onStateChange">;

  constructor(options: SseClientOptions) {
    this.options = {
      reconnectDelayMs: 1_500,
      maxReconnectDelayMs: 30_000,
      ...options,
    };
  }

  connect(): void {
    if (typeof window === "undefined" || this.source) return;
    this.closed = false;
    this.options.onStateChange?.(this.attempt > 0 ? "reconnecting" : "connecting");

    const source = new EventSource(this.options.url);
    this.source = source;

    source.onopen = () => {
      this.attempt = 0;
      this.options.onStateChange?.("connected");
    };

    source.onmessage = (event) => {
      this.options.onMessage?.(event);
    };

    source.onerror = () => {
      this.cleanupSource();
      if (this.closed) return;
      this.scheduleReconnect();
    };
  }

  disconnect(): void {
    this.closed = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.cleanupSource();
    this.options.onStateChange?.("disconnected");
  }

  private cleanupSource(): void {
    if (this.source) {
      this.source.close();
      this.source = null;
    }
  }

  private scheduleReconnect(): void {
    const delay = Math.min(
      this.options.reconnectDelayMs * 2 ** this.attempt,
      this.options.maxReconnectDelayMs
    );
    this.attempt += 1;
    this.options.onStateChange?.("reconnecting");
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }
}
