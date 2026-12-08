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
import { formatStroops } from "@/lib/formatters";
import type {
  ActionStatus,
  DefenderActionExecution,
  Network,
  PaginatedResponse,
  ResponseActionMode,
} from "@/types/api";

export interface DefenderStatus {
  armed: boolean;
  enabled?: boolean;
  mode?: ResponseActionMode;
  simulationOnly?: boolean;
  guardianAddress: string | null;
  guardianBalanceStroops?: string | null;
  network?: Network;
  networkPassphrase?: string;
  rpcUrl?: string;
  maxResourceFeeStroops?: string;
  totalExecutions?: number;
  lastActionAt: string | null;
}

export interface DefenderExecutionsParams {
  status?: ActionStatus;
  contractId?: string;
  network?: Network;
  page?: number;
  limit?: number;
}

export interface SimulateDefenderInput {
  contractId: string;
  functionName: string;
  network?: Network;
  args?: unknown[];
  maxResourceFee?: string;
}

export interface SimulateDefenderResult {
  success: boolean;
  contractId: string;
  functionName: string;
  network?: Network;
  estimatedFeeStroops?: string;
  minResourceFeeStroops?: string;
  cpuInstructions?: number | string;
  memoryBytes?: number | string;
  returnValue?: unknown;
  diagnosticEvents?: unknown[];
  error?: string | null;
  simulatedAt?: string;
}

export const defenderKeys = {
  all: ["defender"] as const,
  status: () => [...defenderKeys.all, "status"] as const,
  executions: () => [...defenderKeys.all, "executions"] as const,
  executionList: (params?: DefenderExecutionsParams) =>
    [...defenderKeys.executions(), params ?? {}] as const,
};

/**
 * Fetch live Active Defender & Guardian status (`GET /api/v1/defender/status`).
 */
export function useDefenderStatus(
  options?: Omit<UseQueryOptions<DefenderStatus, Error>, "queryKey" | "queryFn">
) {
  const query = useQuery<DefenderStatus, Error>({
    queryKey: defenderKeys.status(),
    queryFn: () => apiClient.get<DefenderStatus>("/api/v1/defender/status"),
    refetchInterval: 15_000,
    ...options,
  });

  return {
    ...query,
    statusData: query.data ?? null,
  };
}

/**
 * Fetch paginated Defender circuit-breaker executions (`GET /api/v1/defender/executions`).
 */
export function useDefenderExecutions(
  params?: DefenderExecutionsParams,
  options?: Omit<
    UseQueryOptions<PaginatedResponse<DefenderActionExecution>, Error>,
    "queryKey" | "queryFn"
  >
) {
  const query = useQuery<PaginatedResponse<DefenderActionExecution>, Error>({
    queryKey: defenderKeys.executionList(params),
    queryFn: () =>
      apiClient.getPaginated<DefenderActionExecution>(
        "/api/v1/defender/executions",
        {
          params: {
            status: params?.status,
            contractId: params?.contractId,
            network: params?.network,
            page: params?.page,
            limit: params?.limit,
          },
        }
      ),
    refetchInterval: 15_000,
    ...options,
  });

  return {
    ...query,
    executions: query.data?.data ?? [],
    meta: query.data?.meta ?? null,
  };
}

/**
 * Run a pre-flight Soroban RPC dry-run simulation for a Guardian invocation
 * (`POST /api/v1/defender/simulate`).
 */
export function useSimulateDefenderAction(
  options?: Omit<
    UseMutationOptions<SimulateDefenderResult, Error, SimulateDefenderInput>,
    "mutationFn"
  >
) {
  const queryClient = useQueryClient();

  return useMutation<SimulateDefenderResult, Error, SimulateDefenderInput>({
    mutationFn: (payload) =>
      apiClient.post<SimulateDefenderResult>(
        "/api/v1/defender/simulate",
        payload
      ),
    onSuccess: (result, variables, onMutateResult, context) => {
      void queryClient.invalidateQueries({
        queryKey: defenderKeys.executions(),
      });
      if (result.success) {
        toast.success("Dry-run simulation succeeded", {
          description: result.estimatedFeeStroops
            ? `${variables.functionName}() estimated fee: ${formatStroops(result.estimatedFeeStroops, "XLM")}`
            : `${variables.functionName}() simulated cleanly without submitting on-chain.`,
        });
      } else {
        toast.warning("Dry-run simulation reverted", {
          description:
            result.error ?? "Contract invocation failed during Soroban RPC simulation.",
        });
      }
      options?.onSuccess?.(result, variables, onMutateResult, context);
    },
    onError: (error, variables, onMutateResult, context) => {
      toast.error("Simulation request failed", {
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
 * Backward-compatible alias for `useDefenderStatus`.
 */
export const useDefender = useDefenderStatus;
