export interface TelemetrySnapshot {
  eventsPerMinute: number;
  activeAlerts: number;
  monitoredContracts: number;
}

export interface UseTelemetryResult {
  telemetry: TelemetrySnapshot | null;
  isLoading: boolean;
  error: Error | null;
}

export function useTelemetry(): UseTelemetryResult {
  return {
    telemetry: null,
    isLoading: false,
    error: null,
  };
}
