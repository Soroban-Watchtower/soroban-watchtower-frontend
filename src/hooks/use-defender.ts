export interface DefenderStatus {
  armed: boolean;
  guardianAddress: string | null;
  lastActionAt: string | null;
}

export interface UseDefenderResult {
  status: DefenderStatus | null;
  isLoading: boolean;
  error: Error | null;
}

export function useDefender(): UseDefenderResult {
  return {
    status: null,
    isLoading: false,
    error: null,
  };
}
