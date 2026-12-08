/**
 * Shared Soroban Watchtower domain types mirroring backend `src/types/index.ts`.
 */

// ---------------------------------------------------------------------------
// Core Enums / Union Types
// ---------------------------------------------------------------------------

export type Network = "TESTNET" | "MAINNET";

export type Severity = "INFO" | "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type ChannelType =
  | "DISCORD"
  | "SLACK"
  | "TELEGRAM"
  | "PAGERDUTY"
  | "WEBHOOK";

export type DeliveryStatus =
  | "PENDING"
  | "RETRYING"
  | "SENT"
  | "DELIVERED"
  | "FAILED";

export type ActionStatus =
  | "PENDING"
  | "SIMULATED"
  | "DRY_RUN"
  | "SUBMITTED"
  | "CONFIRMED"
  | "FAILED"
  | "SKIPPED";

export type ApiKeyScope =
  | "*"
  | "read:telemetry"
  | "read:contracts"
  | "write:contracts"
  | "read:rules"
  | "write:rules"
  | "read:alerts"
  | "write:alerts"
  | "read:events"
  | "read:defender"
  | "write:defender"
  | "read:channels"
  | "write:channels"
  | "read:quarantine"
  | "write:quarantine"
  | "admin:keys";

export type AlertStatus = "OPEN" | "ACKNOWLEDGED" | "RESOLVED";

export type RuleType =
  | "LARGE_VALUE_TRANSFER"
  | "RAPID_DRAIN"
  | "EMERGENCY_PAUSE"
  | "FAILED_TX_BURST"
  | "UNAUTHORIZED_ADMIN"
  | "CONTRACT_UPGRADE"
  | "EVENT_PATTERN"
  | "CUSTOM_THRESHOLD";

export type ResponseActionMode = "DRY_RUN" | "ACTIVE";

// ---------------------------------------------------------------------------
// RFC 7807 Problem Details
// ---------------------------------------------------------------------------

export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  code?: string;
  traceId?: string;
  errors?: Record<string, string[]>;
}

// ---------------------------------------------------------------------------
// Active Defense / Circuit-Breaker Policy
// ---------------------------------------------------------------------------

export interface ResponseActionPolicy {
  enabled: boolean;
  mode: ResponseActionMode;
  actionType: "PAUSE_CONTRACT" | "CUSTOM_INVOCATION" | "WEBHOOK_TRIGGER";
  targetContractId?: string;
  functionName?: string;
  maxResourceFee?: string;
  simulationOnly?: boolean;
  args?: unknown[];
  minSeverity: Severity;
  cooldownSeconds: number;
  maxRetries?: number;
  gasLimit?: number;
  requireQuorum?: boolean;
}

export interface DefenderActionExecution {
  id: string;
  alertId: string;
  contractId: string;
  network: Network;
  mode: ResponseActionMode;
  status: ActionStatus;
  functionName: string;
  txHash?: string;
  ledger?: number;
  simulatedFeeStroops?: string;
  executionLatencyMs?: number;
  latencyMs?: number;
  errorMessage?: string;
  executedAt: string;
}

// ---------------------------------------------------------------------------
// Soroban Events & Alerts
// ---------------------------------------------------------------------------

export interface SacTransferDetails {
  assetCode: string;
  assetIssuer?: string;
  from: string;
  to: string;
  amountStroops: string;
}

export interface DecodedSorobanEvent {
  id: string;
  contractId: string;
  network: Network;
  txHash: string;
  ledger: number;
  ledgerClosedAt: string;
  eventType: "contract" | "system" | "diagnostic";
  topics: string[];
  decodedTopics?: unknown[];
  value: unknown;
  rawXdr?: string;
  inSuccessfulContractCall: boolean;
  sacTransfer?: SacTransferDetails;
  timestamp: string;
}

export interface AlertDeliveryLog {
  id: string;
  alertId: string;
  channelId: string;
  channelName?: string;
  channelType: ChannelType;
  status: DeliveryStatus;
  attempt: number;
  httpStatus?: number;
  errorMessage?: string;
  sentAt?: string;
  createdAt: string;
}

export interface AlertPayload {
  id: string;
  contractId: string;
  contractName?: string;
  ruleId: string;
  ruleName?: string;
  network: Network;
  severity: Severity;
  status: AlertStatus;
  title: string;
  summary: string;
  txHash?: string;
  ledger?: number;
  eventId?: string;
  matchedValue?: string | number;
  thresholdValue?: string | number;
  actionStatus?: ActionStatus;
  actionTxHash?: string;
  metadata?: Record<string, unknown>;
  deliveries?: AlertDeliveryLog[];
  createdAt: string;
  updatedAt?: string;
}

// ---------------------------------------------------------------------------
// Core Entities
// ---------------------------------------------------------------------------

export interface MonitoredContract {
  id: string;
  contractId: string;
  name: string;
  description?: string;
  network: Network;
  enabled: boolean;
  tags?: string[];
  ruleCount?: number;
  _count?: {
    rules?: number;
    alerts?: number;
    events?: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface AnomalyRule {
  id: string;
  contractId: string;
  name: string;
  type: RuleType;
  severity: Severity;
  enabled: boolean;
  windowSeconds?: number;
  threshold?: string | number;
  config: Record<string, unknown>;
  actionPolicy?: ResponseActionPolicy;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationChannel {
  id: string;
  name: string;
  type: ChannelType;
  enabled: boolean;
  minSeverity?: Severity;
  config: Record<string, unknown>;
  lastDeliveryStatus?: DeliveryStatus;
  lastDeliveredAt?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface FailedEventRecord {
  id: string;
  contractId?: string;
  network?: Network;
  txHash?: string;
  ledger?: number;
  reason: string;
  errorStack?: string;
  payload: unknown;
  attempts: number;
  status: "QUARANTINED" | "REPLAYED" | "DISCARDED";
  createdAt: string;
  lastAttemptAt?: string;
}

export interface ApiKeyRecord {
  id: string;
  name: string;
  prefix: string;
  scopes: ApiKeyScope[];
  lastUsedAt?: string | null;
  expiresAt?: string | null;
  revokedAt?: string | null;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Health, Telemetry & API Envelopes
// ---------------------------------------------------------------------------

export interface HealthStatus {
  status: "ok" | "degraded" | "error";
  timestamp: string;
  uptimeSeconds?: number;
  version?: string;
  checks?: Record<string, unknown>;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasMore?: boolean;
  nextCursor?: string | null;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface SseEventEnvelope<T = unknown> {
  event: "alert" | "event" | "health" | "action" | "heartbeat";
  timestamp: string;
  payload: T;
}

// ---------------------------------------------------------------------------
// Convenience Aliases
// ---------------------------------------------------------------------------

export type StellarNetwork = Network;
export type AlertSeverity = Severity;
export type WatchtowerAlert = AlertPayload;
