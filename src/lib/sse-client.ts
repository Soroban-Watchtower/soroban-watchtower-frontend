import { DEFAULT_API_BASE_URL } from "@/lib/api-client";
import type {
  AlertPayload,
  DecodedSorobanEvent,
  Network,
  Severity,
} from "@/types/api";

export type SseConnectionState =
  | "idle"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "disconnected";

export type SseStreamChannel = "alerts" | "events" | "telemetry";

export const SSE_STREAM_PATHS: Record<SseStreamChannel, string> = {
  alerts: "/api/v1/stream/alerts",
  events: "/api/v1/stream/events",
  telemetry: "/api/v1/stream/telemetry",
};

export interface SseStreamFilters {
  contractId?: string;
  severity?: Severity;
  network?: Network;
}

export interface SseTelemetryPayload {
  eventsPerMinute?: number;
  alertsPerMinute?: number;
  activeContracts?: number;
  latestLedger?: number;
  connectedClients?: number;
  timestamp: string;
  [key: string]: unknown;
}

export interface SseStatusSnapshot {
  state: SseConnectionState;
  reconnectAttempt: number;
  lastEventId: string | null;
  lastMessageAt: number | null;
  lastKeepaliveAt: number | null;
}

export interface SseClientOptions<TData = unknown> {
  /** Watchtower SSE channel (`alerts` | `events` | `telemetry`). Ignored if `url` is provided. */
  channel?: SseStreamChannel;
  /** Explicit SSE endpoint URL override (takes precedence over `baseUrl` + `channel`). */
  url?: string;
  /** Backend API base URL (defaults to NEXT_PUBLIC_API_BASE_URL). */
  baseUrl?: string;
  /** API key appended as `?api_key=...` (native EventSource does not support custom headers). */
  apiKey?: string | null;
  /** Optional server-side stream filters (`contractId`, `severity`, `network`). */
  filters?: SseStreamFilters;
  /** Named SSE event types to subscribe to in addition to default `message` events. */
  eventTypes?: string[];
  /** Base reconnect delay in milliseconds for exponential backoff. Defaults to 1500ms. */
  reconnectDelayMs?: number;
  /** Maximum reconnect backoff delay in milliseconds. Defaults to 30000ms. */
  maxReconnectDelayMs?: number;
  /** Maximum consecutive reconnect attempts before disconnecting. Defaults to Infinity. */
  maxReconnectAttempts?: number;
  /** Keepalive watchdog timeout in ms; reconnects if silent longer than this. Set 0 to disable. Defaults to 45000ms. */
  keepaliveTimeoutMs?: number;
  /** Pass `withCredentials` to native EventSource. Defaults to false. */
  withCredentials?: boolean;
  /** Parsed data callback for JSON messages and named domain events. */
  onData?: (data: TData, eventName: string, rawEvent: MessageEvent<string>) => void;
  /** Raw `MessageEvent` callback for default `message` events. */
  onMessage?: (event: MessageEvent<string>) => void;
  /** Invoked when a keepalive/heartbeat frame arrives. */
  onKeepalive?: (timestamp: number) => void;
  /** Invoked whenever the connection state transitions. */
  onStateChange?: (state: SseConnectionState, snapshot: SseStatusSnapshot) => void;
  /** Invoked when an EventSource error or keepalive timeout occurs. */
  onError?: (error: Event | Error) => void;
}

const KEEPALIVE_EVENTS = ["keepalive", "heartbeat", "ping"] as const;

/**
 * Build a Watchtower SSE stream URL with `?api_key=...` and optional filters.
 */
export function buildSseUrl(params: {
  channel?: SseStreamChannel;
  url?: string;
  baseUrl?: string;
  apiKey?: string | null;
  filters?: SseStreamFilters;
  lastEventId?: string | null;
}): string {
  const {
    channel = "alerts",
    url,
    baseUrl = DEFAULT_API_BASE_URL,
    apiKey,
    filters,
    lastEventId,
  } = params;

  const normalizedBase = baseUrl.replace(/\/+$/, "");
  const rawEndpoint = url
    ? /^https?:\/\//i.test(url)
      ? url
      : `${normalizedBase}${url.startsWith("/") ? url : `/${url}`}`
    : `${normalizedBase}${SSE_STREAM_PATHS[channel]}`;

  const parsed = new URL(rawEndpoint);

  if (apiKey?.trim()) {
    parsed.searchParams.set("api_key", apiKey.trim());
  }
  if (filters?.contractId?.trim()) {
    parsed.searchParams.set("contractId", filters.contractId.trim());
  }
  if (filters?.severity) {
    parsed.searchParams.set("severity", filters.severity);
  }
  if (filters?.network) {
    parsed.searchParams.set("network", filters.network);
  }
  if (lastEventId) {
    parsed.searchParams.set("lastEventId", lastEventId);
  }

  return parsed.toString();
}

function safeParseJson<T>(raw: string): T | null {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/**
 * Auto-reconnecting native `EventSource` manager for Soroban Watchtower SSE streams
 * (`/api/v1/stream/alerts`, `/api/v1/stream/events`, `/api/v1/stream/telemetry`)
 * with exponential reconnect backoff + jitter and keepalive watchdog tracking.
 */
export class SseClient<TData = unknown> {
  private source: EventSource | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private keepaliveTimer: ReturnType<typeof setInterval> | null = null;
  private closed = false;

  private state: SseConnectionState = "idle";
  private reconnectAttempt = 0;
  private lastEventId: string | null = null;
  private lastMessageAt: number | null = null;
  private lastKeepaliveAt: number | null = null;

  private readonly options: SseClientOptions<TData> & {
    reconnectDelayMs: number;
    maxReconnectDelayMs: number;
    maxReconnectAttempts: number;
    keepaliveTimeoutMs: number;
    withCredentials: boolean;
  };

  constructor(options: SseClientOptions<TData>) {
    this.options = {
      reconnectDelayMs: 1_500,
      maxReconnectDelayMs: 30_000,
      maxReconnectAttempts: Number.POSITIVE_INFINITY,
      keepaliveTimeoutMs: 45_000,
      withCredentials: false,
      ...options,
    };
  }

  getStatus(): SseStatusSnapshot {
    return {
      state: this.state,
      reconnectAttempt: this.reconnectAttempt,
      lastEventId: this.lastEventId,
      lastMessageAt: this.lastMessageAt,
      lastKeepaliveAt: this.lastKeepaliveAt,
    };
  }

  connect(): void {
    if (typeof window === "undefined" || typeof EventSource === "undefined") {
      return;
    }
    if (this.source) return;

    this.closed = false;
    this.clearReconnectTimer();
    this.setState(this.reconnectAttempt > 0 ? "reconnecting" : "connecting");

    const streamUrl = buildSseUrl({
      channel: this.options.channel,
      url: this.options.url,
      baseUrl: this.options.baseUrl,
      apiKey: this.options.apiKey,
      filters: this.options.filters,
      lastEventId: this.lastEventId,
    });

    const source = new EventSource(streamUrl, {
      withCredentials: this.options.withCredentials,
    });
    this.source = source;

    source.onopen = () => {
      const now = Date.now();
      this.reconnectAttempt = 0;
      this.lastKeepaliveAt = now;
      this.setState("connected");
      this.startKeepaliveWatchdog();
    };

    source.onmessage = (event: MessageEvent<string>) => {
      this.recordActivity(event);
      this.options.onMessage?.(event);
      this.dispatchParsed("message", event);
    };

    for (const keepaliveEvent of KEEPALIVE_EVENTS) {
      source.addEventListener(keepaliveEvent, (event) => {
        const messageEvent = event as MessageEvent<string>;
        const now = Date.now();
        this.lastKeepaliveAt = now;
        this.lastMessageAt = now;
        if (messageEvent.lastEventId) {
          this.lastEventId = messageEvent.lastEventId;
        }
        this.options.onKeepalive?.(now);
      });
    }

    const customEvents = this.options.eventTypes ?? this.getDefaultEventTypes();
    for (const eventName of customEvents) {
      source.addEventListener(eventName, (event) => {
        const messageEvent = event as MessageEvent<string>;
        this.recordActivity(messageEvent);
        this.dispatchParsed(eventName, messageEvent);
      });
    }

    source.onerror = (event) => {
      this.options.onError?.(event);
      this.cleanupSource();
      if (this.closed) return;
      this.scheduleReconnect();
    };
  }

  disconnect(): void {
    this.closed = true;
    this.clearReconnectTimer();
    this.stopKeepaliveWatchdog();
    this.cleanupSource();
    this.setState("disconnected");
  }

  private getDefaultEventTypes(): string[] {
    switch (this.options.channel) {
      case "alerts":
        return ["alert"];
      case "events":
        return ["event"];
      case "telemetry":
        return ["telemetry"];
      default:
        return [];
    }
  }

  private recordActivity(event: MessageEvent<string>): void {
    const now = Date.now();
    this.lastMessageAt = now;
    this.lastKeepaliveAt = now;
    if (event.lastEventId) {
      this.lastEventId = event.lastEventId;
    }
  }

  private dispatchParsed(eventName: string, event: MessageEvent<string>): void {
    if (!this.options.onData) return;
    const parsed = safeParseJson<TData>(event.data);
    if (parsed !== null) {
      this.options.onData(parsed, eventName, event);
    }
  }

  private setState(nextState: SseConnectionState): void {
    this.state = nextState;
    this.options.onStateChange?.(nextState, this.getStatus());
  }

  private cleanupSource(): void {
    this.stopKeepaliveWatchdog();
    if (this.source) {
      this.source.close();
      this.source = null;
    }
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private startKeepaliveWatchdog(): void {
    this.stopKeepaliveWatchdog();
    const timeoutMs = this.options.keepaliveTimeoutMs;
    if (timeoutMs <= 0) return;

    const checkIntervalMs = Math.max(5_000, Math.floor(timeoutMs / 3));
    this.keepaliveTimer = setInterval(() => {
      if (this.closed || this.state !== "connected") return;
      const lastSeen = this.lastKeepaliveAt ?? this.lastMessageAt;
      if (lastSeen && Date.now() - lastSeen > timeoutMs) {
        this.options.onError?.(
          new Error(`SSE keepalive timeout after ${timeoutMs}ms`)
        );
        this.cleanupSource();
        this.scheduleReconnect();
      }
    }, checkIntervalMs);
  }

  private stopKeepaliveWatchdog(): void {
    if (this.keepaliveTimer) {
      clearInterval(this.keepaliveTimer);
      this.keepaliveTimer = null;
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectAttempt >= this.options.maxReconnectAttempts) {
      this.setState("disconnected");
      return;
    }

    const baseDelay = Math.min(
      this.options.reconnectDelayMs * 2 ** this.reconnectAttempt,
      this.options.maxReconnectDelayMs
    );
    // Add +/- 20% jitter to avoid synchronized reconnect storms
    const jitter = baseDelay * 0.2 * (Math.random() * 2 - 1);
    const delayMs = Math.max(250, Math.round(baseDelay + jitter));

    this.reconnectAttempt += 1;
    this.setState("reconnecting");

    this.clearReconnectTimer();
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.closed) {
        this.connect();
      }
    }, delayMs);
  }
}

export function createAlertsStream(
  options: Omit<SseClientOptions<AlertPayload>, "channel"> = {}
): SseClient<AlertPayload> {
  return new SseClient<AlertPayload>({
    ...options,
    channel: "alerts",
  });
}

export function createEventsStream(
  options: Omit<SseClientOptions<DecodedSorobanEvent>, "channel"> = {}
): SseClient<DecodedSorobanEvent> {
  return new SseClient<DecodedSorobanEvent>({
    ...options,
    channel: "events",
  });
}

export function createTelemetryStream(
  options: Omit<SseClientOptions<SseTelemetryPayload>, "channel"> = {}
): SseClient<SseTelemetryPayload> {
  return new SseClient<SseTelemetryPayload>({
    ...options,
    channel: "telemetry",
  });
}
