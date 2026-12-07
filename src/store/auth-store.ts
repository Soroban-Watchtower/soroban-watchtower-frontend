import { ApiKeyScope, Network } from "@/types/api";

export interface AuthState {
  apiKey: string | null;
  scopes: ApiKeyScope[];
  network: Network;
  isAuthenticated: boolean;
}

const DEFAULT_NETWORK: Network =
  process.env.NEXT_PUBLIC_DEFAULT_NETWORK?.toUpperCase() === "MAINNET"
    ? "MAINNET"
    : "TESTNET";

export const initialAuthState: AuthState = {
  apiKey: null,
  scopes: [],
  network: DEFAULT_NETWORK,
  isAuthenticated: false,
};
