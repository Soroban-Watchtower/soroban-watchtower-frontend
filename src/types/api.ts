/**
 * Exact TypeScript domain types mirroring backend `src/types/index.ts`.
 */

export type StellarNetwork = "testnet" | "mainnet";

export type AlertSeverity = "low" | "medium" | "high" | "critical";

export type AlertStatus = "open" | "acknowledged" | "resolved";

export type ChannelType =
  | "discord"
  | "slack"
  | "telegram"
  | "pagerduty"
  | "webhook";

export type ApiKeyScope =
  | "contracts:read"
  | "contracts:write"
  | "rules:read"
  | "rules:write"
  | "alerts:read"
  | "alerts:write"
  | "defender:execute"
  | "channels:manage"
  | "quarantine:manage"
  | "admin";

export interface ProblemDetails {
  type?: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  errors?: Record<string, string[]>;
}

export interface MonitoredContract {
  id: string;
  contractId: string;
  name: string;
  network: StellarNetwork;
  enabled: boolean;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface AnomalyRule {
  id: string;
  contractId: string;
  name: string;
  type: string;
  severity: AlertSeverity;
  enabled: boolean;
  config: Record<string, unknown>;
  actionPolicy?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface WatchtowerAlert {
  id: string;
  contractId: string;
  ruleId: string;
  severity: AlertSeverity;
  status: AlertStatus;
  title: string;
  summary: string;
  txHash?: string;
  ledger?: number;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface DecodedSorobanEvent {
  id: string;
  contractId: string;
  txHash: string;
  ledger: number;
  topic: string[];
  value: unknown;
  rawXdr?: string;
  timestamp: string;
}

export interface NotificationChannel {
  id: string;
  name: string;
  type: ChannelType;
  enabled: boolean;
  config: Record<string, unknown>;
  createdAt: string;
}

export interface FailedEventRecord {
  id: string;
  contractId?: string;
  txHash?: string;
  ledger?: number;
  reason: string;
  payload: unknown;
  attempts: number;
  createdAt: string;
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

export interface HealthStatus {
  status: "ok" | "degraded" | "error";
  timestamp: string;
  uptimeSeconds?: number;
  checks?: Record<string, unknown>;
}
