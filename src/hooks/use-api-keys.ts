import { ApiKeyRecord } from "@/types/api";

export interface UseApiKeysResult {
  apiKeys: ApiKeyRecord[];
  isLoading: boolean;
  error: Error | null;
}

export function useApiKeys(): UseApiKeysResult {
  return {
    apiKeys: [],
    isLoading: false,
    error: null,
  };
}
