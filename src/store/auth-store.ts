import { ApiKeyScope, StellarNetwork } from "@/types/api";

export interface AuthState {
  apiKey: string | null;
  scopes: ApiKeyScope[];
  network: StellarNetwork;
  isAuthenticated: boolean;
}

const DEFAULT_NETWORK: StellarNetwork =
  process.env.NEXT_PUBLIC_DEFAULT_NETWORK?.toLowerCase() === "mainnet"
    ? "mainnet"
    : "testnet";

export const initialAuthState: AuthState = {
  apiKey: null,
  scopes: [],
  network: DEFAULT_NETWORK,
  isAuthenticated: false,
};
