import { WatchtowerAlert } from "@/types/api";

export interface UseAlertsResult {
  alerts: WatchtowerAlert[];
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
