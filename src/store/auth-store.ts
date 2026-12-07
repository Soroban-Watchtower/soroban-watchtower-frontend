"use client";

import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";
import {
  setApiAuthProvider,
  type AuthHeaderScheme,
} from "@/lib/api-client";
import type { ApiKeyScope, Network } from "@/types/api";

export const AUTH_STORAGE_KEY = "soroban-watchtower.auth";

const DEFAULT_NETWORK: Network =
  process.env.NEXT_PUBLIC_DEFAULT_NETWORK?.toUpperCase() === "MAINNET"
    ? "MAINNET"
    : "TESTNET";

export interface AuthSessionInput {
  apiKey: string;
  scopes: ApiKeyScope[];
  keyLabel?: string | null;
  authScheme?: AuthHeaderScheme;
  network?: Network;
}

export interface AuthState {
  apiKey: string | null;
  authScheme: AuthHeaderScheme;
  scopes: ApiKeyScope[];
  keyLabel: string | null;
  network: Network;
  isAuthenticated: boolean;
  hasHydrated: boolean;
}

export interface AuthActions {
  setSession: (input: AuthSessionInput) => void;
  setScopes: (scopes: ApiKeyScope[]) => void;
  setNetwork: (network: Network) => void;
  clearSession: () => void;
  setHasHydrated: (hydrated: boolean) => void;
  hasScope: (scope: ApiKeyScope | string) => boolean;
  hasAnyScope: (scopes: ReadonlyArray<ApiKeyScope | string>) => boolean;
  hasAllScopes: (scopes: ReadonlyArray<ApiKeyScope | string>) => boolean;
}

export type AuthStore = AuthState & AuthActions;

export const initialAuthState: AuthState = {
  apiKey: null,
  authScheme: "x-api-key",
  scopes: [],
  keyLabel: null,
  network: DEFAULT_NETWORK,
  isAuthenticated: false,
  hasHydrated: false,
};

/**
 * Pure RBAC scope matcher supporting:
 * - Master wildcard (`*`)
 * - Exact scope match (`read:telemetry`, `write:contracts`, `admin:keys`, etc.)
 * - Action wildcard match (`admin:*`, `write:*`, `read:*`)
 */
export function matchScope(
  grantedScopes: ReadonlyArray<string>,
  requiredScope: string
): boolean {
  if (!requiredScope || grantedScopes.length === 0) return false;
  if (grantedScopes.includes("*")) return true;
  if (grantedScopes.includes(requiredScope)) return true;

  const [action] = requiredScope.split(":");
  if (action && grantedScopes.includes(`${action}:*`)) {
    return true;
  }

  return false;
}

const noopStorage: StateStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

const safeSessionStorage = createJSONStorage<
  Pick<AuthState, "apiKey" | "authScheme" | "scopes" | "keyLabel" | "network">
>(() => (typeof window !== "undefined" ? window.sessionStorage : noopStorage));

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      ...initialAuthState,

      setSession: ({
        apiKey,
        scopes,
        keyLabel = null,
        authScheme = "x-api-key",
        network,
      }) => {
        const trimmedKey = apiKey.trim();
        if (!trimmedKey) return;

        set((state) => ({
          apiKey: trimmedKey,
          authScheme,
          scopes: Array.from(new Set(scopes)),
          keyLabel,
          network: network ?? state.network,
          isAuthenticated: true,
        }));
      },

      setScopes: (scopes) =>
        set({
          scopes: Array.from(new Set(scopes)),
        }),

      setNetwork: (network) => set({ network }),

      clearSession: () => {
        set((state) => ({
          apiKey: null,
          authScheme: "x-api-key",
          scopes: [],
          keyLabel: null,
          network: state.network,
          isAuthenticated: false,
        }));
        if (typeof window !== "undefined") {
          window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
        }
      },

      setHasHydrated: (hydrated) => set({ hasHydrated: hydrated }),

      hasScope: (scope) => matchScope(get().scopes, scope),

      hasAnyScope: (scopes) =>
        scopes.some((scope) => matchScope(get().scopes, scope)),

      hasAllScopes: (scopes) =>
        scopes.every((scope) => matchScope(get().scopes, scope)),
    }),
    {
      name: AUTH_STORAGE_KEY,
      storage: safeSessionStorage,
      partialize: (state) => ({
        apiKey: state.apiKey,
        authScheme: state.authScheme,
        scopes: state.scopes,
        keyLabel: state.keyLabel,
        network: state.network,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        if (state.apiKey) {
          useAuthStore.setState({ isAuthenticated: true });
        }
        state.setHasHydrated(true);
      },
    }
  )
);

// Bind the HTTP API client to always pull the active session key dynamically.
setApiAuthProvider(() => {
  const { apiKey, authScheme } = useAuthStore.getState();
  if (!apiKey) return null;
  return { apiKey, scheme: authScheme };
});

/**
 * Imperative scope check against the active auth store state.
 */
export function hasScope(scope: ApiKeyScope | string): boolean {
  return useAuthStore.getState().hasScope(scope);
}

/**
 * Reactive hook for hiding or disabling unauthorized UI controls.
 */
export function useHasScope(scope: ApiKeyScope | string): boolean {
  return useAuthStore((state) => matchScope(state.scopes, scope));
}
