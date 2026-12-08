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
import type { CreateChannelInput } from "@/lib/validators";
import type {
  ChannelType,
  NotificationChannel,
  PaginatedResponse,
} from "@/types/api";

export interface ChannelsListParams {
  type?: ChannelType;
  enabled?: boolean;
  page?: number;
  limit?: number;
}

export const channelKeys = {
  all: ["channels"] as const,
  lists: () => [...channelKeys.all, "list"] as const,
  list: (params?: ChannelsListParams) =>
    [...channelKeys.lists(), params ?? {}] as const,
  details: () => [...channelKeys.all, "detail"] as const,
  detail: (id: string) => [...channelKeys.details(), id] as const,
};

/**
 * Fetch paginated notification channels (`GET /api/v1/channels`).
 */
export function useChannels(
  params?: ChannelsListParams,
  options?: Omit<
    UseQueryOptions<PaginatedResponse<NotificationChannel>, Error>,
    "queryKey" | "queryFn"
  >
) {
  const query = useQuery<PaginatedResponse<NotificationChannel>, Error>({
    queryKey: channelKeys.list(params),
    queryFn: () =>
      apiClient.getPaginated<NotificationChannel>("/api/v1/channels", {
        params: {
          type: params?.type,
          enabled: params?.enabled,
          page: params?.page,
          limit: params?.limit,
        },
      }),
    ...options,
  });

  return {
    ...query,
    channels: query.data?.data ?? [],
    meta: query.data?.meta ?? null,
  };
}

/**
 * Create a new notification channel (`POST /api/v1/channels`).
 */
export function useCreateChannel(
  options?: Omit<
    UseMutationOptions<NotificationChannel, Error, CreateChannelInput>,
    "mutationFn"
  >
) {
  const queryClient = useQueryClient();

  return useMutation<NotificationChannel, Error, CreateChannelInput>({
    mutationFn: (payload) =>
      apiClient.post<NotificationChannel>("/api/v1/channels", payload),
    onSuccess: (created, variables, onMutateResult, context) => {
      queryClient.setQueryData(channelKeys.detail(created.id), created);
      void queryClient.invalidateQueries({ queryKey: channelKeys.all });
      toast.success("Notification channel created", {
        description: `${created.name} (${created.type}) is ready for alert routing.`,
      });
      options?.onSuccess?.(created, variables, onMutateResult, context);
    },
    onError: (error, variables, onMutateResult, context) => {
      toast.error("Failed to create channel", {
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
 * Delete a notification channel (`DELETE /api/v1/channels/:id`).
 */
export function useDeleteChannel(
  options?: Omit<UseMutationOptions<void, Error, string>, "mutationFn">
) {
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: (id) =>
      apiClient.delete<void>(`/api/v1/channels/${encodeURIComponent(id)}`),
    onSuccess: (data, id, onMutateResult, context) => {
      queryClient.removeQueries({ queryKey: channelKeys.detail(id) });
      void queryClient.invalidateQueries({ queryKey: channelKeys.all });
      toast.success("Notification channel deleted");
      options?.onSuccess?.(data, id, onMutateResult, context);
    },
    onError: (error, id, onMutateResult, context) => {
      toast.error("Failed to delete channel", {
        description: isApiError(error)
          ? (error.detail ?? error.title)
          : error.message,
      });
      options?.onError?.(error, id, onMutateResult, context);
    },
    ...options,
  });
}
