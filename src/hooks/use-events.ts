"use client";

import { useQuery, type UseQueryOptions } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type {
  DecodedSorobanEvent,
  Network,
  PaginatedResponse,
} from "@/types/api";

export interface EventsListParams {
  contractId?: string;
  eventType?: "contract" | "system" | "diagnostic";
  topic?: string;
  txHash?: string;
  network?: Network;
  page?: number;
  limit?: number;
}

export const eventKeys = {
  all: ["events"] as const,
  lists: () => [...eventKeys.all, "list"] as const,
  list: (params?: EventsListParams) =>
    [...eventKeys.lists(), params ?? {}] as const,
  details: () => [...eventKeys.all, "detail"] as const,
  detail: (id: string) => [...eventKeys.details(), id] as const,
};

/**
 * Fetch paginated decoded Soroban events (`GET /api/v1/events`).
 */
export function useEvents(
  params?: EventsListParams,
  options?: Omit<
    UseQueryOptions<PaginatedResponse<DecodedSorobanEvent>, Error>,
    "queryKey" | "queryFn"
  >
) {
  const query = useQuery<PaginatedResponse<DecodedSorobanEvent>, Error>({
    queryKey: eventKeys.list(params),
    queryFn: () =>
      apiClient.getPaginated<DecodedSorobanEvent>("/api/v1/events", {
        params: {
          contractId: params?.contractId,
          eventType: params?.eventType,
          topic: params?.topic,
          txHash: params?.txHash,
          network: params?.network,
          page: params?.page,
          limit: params?.limit,
        },
      }),
    ...options,
  });

  return {
    ...query,
    events: query.data?.data ?? [],
    meta: query.data?.meta ?? null,
  };
}

/**
 * Fetch a single decoded Soroban event including raw Base64 XDR (`GET /api/v1/events/:id`).
 */
export function useEvent(
  id: string | undefined,
  options?: Omit<
    UseQueryOptions<DecodedSorobanEvent, Error>,
    "queryKey" | "queryFn"
  >
) {
  return useQuery<DecodedSorobanEvent, Error>({
    queryKey: eventKeys.detail(id ?? ""),
    queryFn: () =>
      apiClient.get<DecodedSorobanEvent>(
        `/api/v1/events/${encodeURIComponent(id ?? "")}`
      ),
    enabled: Boolean(id) && (options?.enabled ?? true),
    ...options,
  });
}
