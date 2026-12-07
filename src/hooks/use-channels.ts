import { NotificationChannel } from "@/types/api";

export interface UseChannelsResult {
  channels: NotificationChannel[];
  isLoading: boolean;
  error: Error | null;
}

export function useChannels(): UseChannelsResult {
  return {
    channels: [],
    isLoading: false,
    error: null,
  };
}
