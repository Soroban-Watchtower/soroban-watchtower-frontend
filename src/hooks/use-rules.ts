import { AnomalyRule } from "@/types/api";

export interface UseRulesResult {
  rules: AnomalyRule[];
  isLoading: boolean;
  error: Error | null;
}

export function useRules(): UseRulesResult {
  return {
    rules: [],
    isLoading: false,
    error: null,
  };
}
