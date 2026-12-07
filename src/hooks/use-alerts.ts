import { AlertPayload } from "@/types/api";

export interface UseAlertsResult {
  alerts: AlertPayload[];
  isLoading: boolean;
  error: Error | null;
}

export function useAlerts(): UseAlertsResult {
  return {
    alerts: [],
    isLoading: false,
    error: null,
  };
}
