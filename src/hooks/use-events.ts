import { DecodedSorobanEvent } from "@/types/api";

export interface UseEventsResult {
  events: DecodedSorobanEvent[];
  isLoading: boolean;
  error: Error | null;
}

export function useEvents(): UseEventsResult {
  return {
    events: [],
    isLoading: false,
    error: null,
  };
}
