"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationOptions,
  type UseQueryOptions,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { contractKeys } from "@/hooks/use-contracts";
import { apiClient, isApiError } from "@/lib/api-client";
import type { CreateRuleInput } from "@/lib/validators";
import type {
  AnomalyRule,
  PaginatedResponse,
  ResponseActionPolicy,
  RuleType,
  Severity,
} from "@/types/api";

export interface RulesListParams {
  contractId?: string;
  type?: RuleType;
  severity?: Severity;
  enabled?: boolean;
  page?: number;
  limit?: number;
}

export interface UpdateRuleInput {
  name?: string;
  type?: RuleType;
  severity?: Severity;
  enabled?: boolean;
  windowSeconds?: number;
  threshold?: string | number;
  config?: Record<string, unknown>;
  actionPolicy?: ResponseActionPolicy | null;
}

export interface UpdateRuleVariables {
  id: string;
  data: UpdateRuleInput;
}

export const ruleKeys = {
  all: ["rules"] as const,
  lists: () => [...ruleKeys.all, "list"] as const,
  list: (params?: RulesListParams) =>
    [...ruleKeys.lists(), params ?? {}] as const,
  details: () => [...ruleKeys.all, "detail"] as const,
  detail: (id: string) => [...ruleKeys.details(), id] as const,
};

/**
 * Fetch paginated anomaly detection rules (`GET /api/v1/rules`).
 */
export function useRules(
  params?: RulesListParams,
  options?: Omit<
    UseQueryOptions<PaginatedResponse<AnomalyRule>, Error>,
    "queryKey" | "queryFn"
  >
) {
  const query = useQuery<PaginatedResponse<AnomalyRule>, Error>({
    queryKey: ruleKeys.list(params),
    queryFn: () =>
      apiClient.getPaginated<AnomalyRule>("/api/v1/rules", {
        params: {
          contractId: params?.contractId,
          type: params?.type,
          severity: params?.severity,
          enabled: params?.enabled,
          page: params?.page,
          limit: params?.limit,
        },
      }),
    ...options,
  });

  return {
    ...query,
    rules: query.data?.data ?? [],
    meta: query.data?.meta ?? null,
  };
}

/**
 * Fetch a single anomaly rule by ID (`GET /api/v1/rules/:id`).
 */
export function useRule(
  id: string | undefined,
  options?: Omit<UseQueryOptions<AnomalyRule, Error>, "queryKey" | "queryFn">
) {
  return useQuery<AnomalyRule, Error>({
    queryKey: ruleKeys.detail(id ?? ""),
    queryFn: () =>
      apiClient.get<AnomalyRule>(
        `/api/v1/rules/${encodeURIComponent(id ?? "")}`
      ),
    enabled: Boolean(id) && (options?.enabled ?? true),
    ...options,
  });
}

/**
 * Create a new anomaly detection rule & optional action policy (`POST /api/v1/rules`).
 */
export function useCreateRule(
  options?: Omit<
    UseMutationOptions<AnomalyRule, Error, CreateRuleInput>,
    "mutationFn"
  >
) {
  const queryClient = useQueryClient();

  return useMutation<AnomalyRule, Error, CreateRuleInput>({
    mutationFn: (payload) =>
      apiClient.post<AnomalyRule>("/api/v1/rules", payload),
    onSuccess: (created, variables, onMutateResult, context) => {
      queryClient.setQueryData(ruleKeys.detail(created.id), created);
      void queryClient.invalidateQueries({ queryKey: ruleKeys.lists() });
      void queryClient.invalidateQueries({ queryKey: contractKeys.lists() });
      toast.success("Anomaly rule created", {
        description: `${created.name} (${created.severity}) is now active.`,
      });
      options?.onSuccess?.(created, variables, onMutateResult, context);
    },
    onError: (error, variables, onMutateResult, context) => {
      toast.error("Failed to create rule", {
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
 * Update an anomaly rule's thresholds, severity, enabled state, or action policy (`PATCH /api/v1/rules/:id`).
 */
export function useUpdateRule(
  options?: Omit<
    UseMutationOptions<AnomalyRule, Error, UpdateRuleVariables>,
    "mutationFn"
  >
) {
  const queryClient = useQueryClient();

  return useMutation<AnomalyRule, Error, UpdateRuleVariables>({
    mutationFn: ({ id, data }) =>
      apiClient.patch<AnomalyRule>(
        `/api/v1/rules/${encodeURIComponent(id)}`,
        data
      ),
    onSuccess: (updated, variables, onMutateResult, context) => {
      queryClient.setQueryData(ruleKeys.detail(updated.id), updated);
      void queryClient.invalidateQueries({ queryKey: ruleKeys.lists() });
      toast.success("Anomaly rule updated", {
        description: `${updated.name} changes saved.`,
      });
      options?.onSuccess?.(updated, variables, onMutateResult, context);
    },
    onError: (error, variables, onMutateResult, context) => {
      toast.error("Failed to update rule", {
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
 * Delete an anomaly detection rule (`DELETE /api/v1/rules/:id`).
 */
export function useDeleteRule(
  options?: Omit<UseMutationOptions<void, Error, string>, "mutationFn">
) {
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: (id) =>
      apiClient.delete<void>(`/api/v1/rules/${encodeURIComponent(id)}`),
    onSuccess: (data, id, onMutateResult, context) => {
      queryClient.removeQueries({ queryKey: ruleKeys.detail(id) });
      void queryClient.invalidateQueries({ queryKey: ruleKeys.lists() });
      void queryClient.invalidateQueries({ queryKey: contractKeys.lists() });
      toast.success("Anomaly rule deleted");
      options?.onSuccess?.(data, id, onMutateResult, context);
    },
    onError: (error, id, onMutateResult, context) => {
      toast.error("Failed to delete rule", {
        description: isApiError(error)
          ? (error.detail ?? error.title)
          : error.message,
      });
      options?.onError?.(error, id, onMutateResult, context);
    },
    ...options,
  });
}
