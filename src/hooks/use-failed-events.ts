import { FailedEventRecord } from "@/types/api";

export interface UseFailedEventsResult {
  failedEvents: FailedEventRecord[];
  isLoading: boolean;
  error: Error | null;
}

export function useFailedEvents(): UseFailedEventsResult {
  return {
    failedEvents: [],
    isLoading: false,
    error: null,
  };
}
