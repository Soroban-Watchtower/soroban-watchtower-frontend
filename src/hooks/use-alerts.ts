"use client";

import { useQuery, type UseQueryOptions } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type {
  AlertPayload,
  AlertStatus,
  Network,
  PaginatedResponse,
  Severity,
} from "@/types/api";

export interface AlertsListParams {
  contractId?: string;
  ruleId?: string;
  severity?: Severity;
  status?: AlertStatus;
  network?: Network;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export const alertKeys = {
  all: ["alerts"] as const,
  lists: () => [...alertKeys.all, "list"] as const,
  list: (params?: AlertsListParams) =>
    [...alertKeys.lists(), params ?? {}] as const,
  details: () => [...alertKeys.all, "detail"] as const,
  detail: (id: string) => [...alertKeys.details(), id] as const,
};

/**
 * Fetch paginated anomaly alerts (`GET /api/v1/alerts`).
 */
export function useAlerts(
  params?: AlertsListParams,
  options?: Omit<
    UseQueryOptions<PaginatedResponse<AlertPayload>, Error>,
    "queryKey" | "queryFn"
  >
) {
  const query = useQuery<PaginatedResponse<AlertPayload>, Error>({
    queryKey: alertKeys.list(params),
    queryFn: () =>
      apiClient.getPaginated<AlertPayload>("/api/v1/alerts", {
        params: {
          contractId: params?.contractId,
          ruleId: params?.ruleId,
          severity: params?.severity,
          status: params?.status,
          network: params?.network,
          from: params?.from,
          to: params?.to,
          page: params?.page,
          limit: params?.limit,
        },
      }),
    ...options,
  });

  return {
    ...query,
    alerts: query.data?.data ?? [],
    meta: query.data?.meta ?? null,
  };
}

/**
 * Fetch detailed alert forensics and delivery logs (`GET /api/v1/alerts/:id`).
 */
export function useAlert(
  id: string | undefined,
  options?: Omit<UseQueryOptions<AlertPayload, Error>, "queryKey" | "queryFn">
) {
  return useQuery<AlertPayload, Error>({
    queryKey: alertKeys.detail(id ?? ""),
    queryFn: () =>
      apiClient.get<AlertPayload>(
        `/api/v1/alerts/${encodeURIComponent(id ?? "")}`
      ),
    enabled: Boolean(id) && (options?.enabled ?? true),
    ...options,
  });
}
