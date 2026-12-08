"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationOptions,
  type UseQueryOptions,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient, isApiError } from "@/lib/api-client";
import type { RegisterContractInput } from "@/lib/validators";
import type {
  MonitoredContract,
  Network,
  PaginatedResponse,
} from "@/types/api";

export interface ContractsListParams {
  network?: Network;
  enabled?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}

export interface UpdateContractInput {
  name?: string;
  description?: string;
  enabled?: boolean;
  tags?: string[];
}

export interface UpdateContractVariables {
  id: string;
  data: UpdateContractInput;
}

export const contractKeys = {
  all: ["contracts"] as const,
  lists: () => [...contractKeys.all, "list"] as const,
  list: (params?: ContractsListParams) =>
    [...contractKeys.lists(), params ?? {}] as const,
  details: () => [...contractKeys.all, "detail"] as const,
  detail: (id: string) => [...contractKeys.details(), id] as const,
};

/**
 * Fetch paginated monitored Soroban contracts (`GET /api/v1/contracts`).
 */
export function useContracts(
  params?: ContractsListParams,
  options?: Omit<
    UseQueryOptions<PaginatedResponse<MonitoredContract>, Error>,
    "queryKey" | "queryFn"
  >
) {
  const query = useQuery<PaginatedResponse<MonitoredContract>, Error>({
    queryKey: contractKeys.list(params),
    queryFn: () =>
      apiClient.getPaginated<MonitoredContract>("/api/v1/contracts", {
        params: {
          network: params?.network,
          enabled: params?.enabled,
          search: params?.search,
          page: params?.page,
          limit: params?.limit,
        },
      }),
    ...options,
  });

  return {
    ...query,
    contracts: query.data?.data ?? [],
    meta: query.data?.meta ?? null,
  };
}

/**
 * Fetch a single monitored contract by ID (`GET /api/v1/contracts/:id`).
 */
export function useContract(
  id: string | undefined,
  options?: Omit<
    UseQueryOptions<MonitoredContract, Error>,
    "queryKey" | "queryFn"
  >
) {
  return useQuery<MonitoredContract, Error>({
    queryKey: contractKeys.detail(id ?? ""),
    queryFn: () =>
      apiClient.get<MonitoredContract>(
        `/api/v1/contracts/${encodeURIComponent(id ?? "")}`
      ),
    enabled: Boolean(id) && (options?.enabled ?? true),
    ...options,
  });
}

/**
 * Register a new Soroban contract for monitoring (`POST /api/v1/contracts`).
 */
export function useCreateContract(
  options?: Omit<
    UseMutationOptions<MonitoredContract, Error, RegisterContractInput>,
    "mutationFn"
  >
) {
  const queryClient = useQueryClient();

  return useMutation<MonitoredContract, Error, RegisterContractInput>({
    mutationFn: (payload) =>
      apiClient.post<MonitoredContract>("/api/v1/contracts", payload),
    onSuccess: (created, variables, onMutateResult, context) => {
      queryClient.setQueryData(contractKeys.detail(created.id), created);
      void queryClient.invalidateQueries({ queryKey: contractKeys.lists() });
      void queryClient.invalidateQueries({ queryKey: ["contracts", "kpi"] });
      toast.success("Contract registered", {
        description: `${created.name} is now monitored on ${created.network}.`,
      });
      options?.onSuccess?.(created, variables, onMutateResult, context);
    },
    onError: (error, variables, onMutateResult, context) => {
      toast.error("Failed to register contract", {
        description: isApiError(error)
          ? (error.detail ?? error.title)
          : error.message,
      });
      options?.onError?.(error, variables, onMutateResult, context);
    },
    ...options,
  });
}

/**
 * Update a monitored contract's metadata or active state (`PATCH /api/v1/contracts/:id`).
 */
export function useUpdateContract(
  options?: Omit<
    UseMutationOptions<MonitoredContract, Error, UpdateContractVariables>,
    "mutationFn"
  >
) {
  const queryClient = useQueryClient();

  return useMutation<MonitoredContract, Error, UpdateContractVariables>({
    mutationFn: ({ id, data }) =>
      apiClient.patch<MonitoredContract>(
        `/api/v1/contracts/${encodeURIComponent(id)}`,
        data
      ),
    onSuccess: (updated, variables, onMutateResult, context) => {
      queryClient.setQueryData(contractKeys.detail(updated.id), updated);
      void queryClient.invalidateQueries({ queryKey: contractKeys.lists() });
      void queryClient.invalidateQueries({ queryKey: ["contracts", "kpi"] });
      toast.success("Contract updated", {
        description: `${updated.name} settings saved.`,
      });
      options?.onSuccess?.(updated, variables, onMutateResult, context);
    },
    onError: (error, variables, onMutateResult, context) => {
      toast.error("Failed to update contract", {
        description: isApiError(error)
          ? (error.detail ?? error.title)
          : error.message,
      });
      options?.onError?.(error, variables, onMutateResult, context);
    },
    ...options,
  });
}

/**
 * Remove a monitored contract (`DELETE /api/v1/contracts/:id`).
 */
export function useDeleteContract(
  options?: Omit<UseMutationOptions<void, Error, string>, "mutationFn">
) {
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: (id) =>
      apiClient.delete<void>(`/api/v1/contracts/${encodeURIComponent(id)}`),
    onSuccess: (data, id, onMutateResult, context) => {
      queryClient.removeQueries({ queryKey: contractKeys.detail(id) });
      void queryClient.invalidateQueries({ queryKey: contractKeys.lists() });
      void queryClient.invalidateQueries({ queryKey: ["contracts", "kpi"] });
      toast.success("Contract removed from monitoring");
      options?.onSuccess?.(data, id, onMutateResult, context);
    },
    onError: (error, id, onMutateResult, context) => {
      toast.error("Failed to delete contract", {
        description: isApiError(error)
          ? (error.detail ?? error.title)
          : error.message,
      });
      options?.onError?.(error, id, onMutateResult, context);
    },
    ...options,
  });
}
