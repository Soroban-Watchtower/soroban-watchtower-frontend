"use client";

import { useQuery, type UseQueryOptions } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { Network } from "@/types/api";

export interface TelemetryDataPoint {
  timestamp: string;
  eventCount: number;
  outflowStroops?: string;
  failedTxCount?: number;
}

export interface ContractTelemetry {
  contractId: string;
  network?: Network;
  window?: string;
  totalEvents: number;
  eventsPerMinute: number;
  outflowVolumeStroops?: string;
  totalOutflowStroops?: string;
  outflowVelocityStroopsPerMin?: string;
  burstRate?: number;
  failedTxCount?: number;
  ledgerCursorLag?: number;
  cursorLag?: number;
  latestNetworkLedger?: number | null;
  activeAlertsCount?: number;
  lastEventAt?: string | null;
  lastLedger?: number | null;
  series?: TelemetryDataPoint[];
}

export interface ContractTelemetryParams {
  window?: "5m" | "15m" | "1h" | "6h" | "24h" | "7d";
  interval?: string;
  from?: string;
  to?: string;
}

export const telemetryKeys = {
  all: ["telemetry"] as const,
  contract: (contractId: string, params?: ContractTelemetryParams) =>
    [...telemetryKeys.all, contractId, params ?? {}] as const,
};

/**
 * Fetch live and historical telemetry for a monitored Soroban contract
 * (`GET /api/v1/telemetry/:contractId`).
 */
export function useContractTelemetry(
  contractId: string | undefined,
  params?: ContractTelemetryParams,
  options?: Omit<
    UseQueryOptions<ContractTelemetry, Error>,
    "queryKey" | "queryFn"
  >
) {
  const query = useQuery<ContractTelemetry, Error>({
    queryKey: telemetryKeys.contract(contractId ?? "", params),
    queryFn: () =>
      apiClient.get<ContractTelemetry>(
        `/api/v1/telemetry/${encodeURIComponent(contractId ?? "")}`,
        {
          params: {
            window: params?.window,
            interval: params?.interval,
            from: params?.from,
            to: params?.to,
          },
        }
      ),
    enabled: Boolean(contractId) && (options?.enabled ?? true),
    refetchInterval: 15_000,
    ...options,
  });

  return {
    ...query,
    telemetry: query.data ?? null,
  };
}

/**
 * Alias for `useContractTelemetry`.
 */
export const useTelemetry = useContractTelemetry;
