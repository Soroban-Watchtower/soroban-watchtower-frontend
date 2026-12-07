import { MonitoredContract } from "@/types/api";

export interface UseContractsResult {
  contracts: MonitoredContract[];
  isLoading: boolean;
  error: Error | null;
}

export function useContracts(): UseContractsResult {
  return {
    contracts: [],
    isLoading: false,
    error: null,
  };
}
