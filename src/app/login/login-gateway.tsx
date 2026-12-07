"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogOut,
  Shield,
  Terminal,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  apiFetch,
  DEFAULT_API_BASE_URL,
  isApiError,
  type AuthHeaderScheme,
} from "@/lib/api-client";
import { networkSchema } from "@/lib/validators";
import { useAuthStore } from "@/store/auth-store";
import type { ApiKeyScope, Network } from "@/types/api";

const loginFormSchema = z.object({
  apiKey: z
    .string()
    .trim()
    .min(8, "Enter a valid Master Key or sb_live_... API key."),
  authScheme: z.enum(["x-api-key", "bearer"]),
  network: networkSchema,
  verifyTarget: z.enum(["auto", "defender", "contracts"]),
});

type LoginFormValues = z.infer<typeof loginFormSchema>;

interface VerificationResponse {
  scopes?: ApiKeyScope[];
  name?: string;
  keyLabel?: string;
  [key: string]: unknown;
}

interface ErrorBannerState {
  title: string;
  detail: string;
  requestId?: string;
  status?: number;
}

function inferScopesFromKey(
  apiKey: string,
  response?: VerificationResponse | null
): ApiKeyScope[] {
  if (Array.isArray(response?.scopes) && response.scopes.length > 0) {
    return response.scopes;
  }
  if (apiKey.startsWith("sb_live_")) {
    return [
      "read:telemetry",
      "read:contracts",
      "write:contracts",
      "read:rules",
      "write:rules",
      "read:alerts",
      "write:alerts",
      "read:events",
      "read:defender",
      "read:channels",
      "read:quarantine",
    ];
  }
  return ["*"];
}

function inferKeyLabel(
  apiKey: string,
  response?: VerificationResponse | null
): string {
  if (typeof response?.keyLabel === "string" && response.keyLabel.trim()) {
    return response.keyLabel.trim();
  }
  if (typeof response?.name === "string" && response.name.trim()) {
    return response.name.trim();
  }
  return apiKey.startsWith("sb_live_")
    ? `${apiKey.slice(0, 14)}...`
    : "Master Operator Key";
}

export function LoginGateway() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const activeKeyLabel = useAuthStore((state) => state.keyLabel);
  const activeNetwork = useAuthStore((state) => state.network);
  const setSession = useAuthStore((state) => state.setSession);
  const clearSession = useAuthStore((state) => state.clearSession);

  const [showKey, setShowKey] = useState(false);
  const [isVerifyingKey, setIsVerifyingKey] = useState(false);
  const [isProbingDevMode, setIsProbingDevMode] = useState(false);
  const [errorBanner, setErrorBanner] = useState<ErrorBannerState | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      apiKey: "",
      authScheme: "x-api-key",
      network: activeNetwork,
      verifyTarget: "auto",
    },
  });

  const selectedNetwork = useWatch({ control, name: "network" });
  const selectedScheme = useWatch({ control, name: "authScheme" });

  async function verifyKeyAgainstBackend(
    values: LoginFormValues
  ): Promise<{ endpoint: string; payload: VerificationResponse | null }> {
    const reqOptions = {
      apiKey: values.apiKey,
      authScheme: values.authScheme as AuthHeaderScheme,
    };

    if (values.verifyTarget === "defender") {
      const payload = await apiFetch<VerificationResponse>(
        "/api/v1/defender/status",
        reqOptions
      );
      return { endpoint: "/api/v1/defender/status", payload };
    }

    if (values.verifyTarget === "contracts") {
      const payload = await apiFetch<VerificationResponse>(
        "/api/v1/contracts",
        { ...reqOptions, params: { limit: 1 } }
      );
      return { endpoint: "/api/v1/contracts", payload };
    }

    // Auto mode: try /api/v1/defender/status first; fall back to /api/v1/contracts on 403
    try {
      const payload = await apiFetch<VerificationResponse>(
        "/api/v1/defender/status",
        reqOptions
      );
      return { endpoint: "/api/v1/defender/status", payload };
    } catch (err) {
      if (isApiError(err) && err.isForbidden()) {
        const payload = await apiFetch<VerificationResponse>(
          "/api/v1/contracts",
          { ...reqOptions, params: { limit: 1 } }
        );
        return { endpoint: "/api/v1/contracts", payload };
      }
      throw err;
    }
  }

  async function onSubmit(values: LoginFormValues): Promise<void> {
    setErrorBanner(null);
    setIsVerifyingKey(true);

    try {
      const { endpoint, payload } = await verifyKeyAgainstBackend(values);
      const scopes = inferScopesFromKey(values.apiKey, payload);
      const keyLabel = inferKeyLabel(values.apiKey, payload);

      setSession({
        apiKey: values.apiKey,
        scopes,
        keyLabel,
        authScheme: values.authScheme,
        network: values.network as Network,
      });

      toast.success("Authenticated with Soroban Watchtower", {
        description: `Verified via ${endpoint} (${values.network})`,
      });
      router.push("/dashboard");
    } catch (err) {
      if (isApiError(err)) {
        setErrorBanner({
          title: err.title,
          detail:
            err.detail ??
            (err.isUnauthorized()
              ? "Invalid or revoked API key. Verify your Master Key or sb_live_... token."
              : "Backend rejected authentication request."),
          requestId: err.requestId,
          status: err.status,
        });
      } else {
        setErrorBanner({
          title: "Watchtower Backend Unreachable",
          detail: `Could not reach ${DEFAULT_API_BASE_URL}. Confirm the backend server is running or use Local Dev Mode if API_KEY_AUTH_ENABLED=false.`,
        });
      }
    } finally {
      setIsVerifyingKey(false);
    }
  }

  async function handleEnterLocalDevMode(): Promise<void> {
    setErrorBanner(null);
    setIsProbingDevMode(true);

    try {
      let verifiedEndpoint = "/api/v1/defender/status";
      try {
        await apiFetch<unknown>("/api/v1/defender/status", { skipAuth: true });
      } catch (err) {
        if (isApiError(err) && (err.isUnauthorized() || err.isForbidden())) {
          throw err;
        }
        verifiedEndpoint = "/api/v1/contracts";
        await apiFetch<unknown>("/api/v1/contracts", {
          skipAuth: true,
          params: { limit: 1 },
        });
      }

      setSession({
        apiKey: "local-dev-mode",
        scopes: ["*"],
        keyLabel: "Local Dev Mode (Unauthenticated)",
        authScheme: "x-api-key",
        network: selectedNetwork,
      });

      toast.info("Entered Local Dev Mode", {
        description: `Verified unauthenticated access via ${verifiedEndpoint} (API_KEY_AUTH_ENABLED=false).`,
      });
      router.push("/dashboard");
    } catch (err) {
      if (isApiError(err) && (err.isUnauthorized() || err.isForbidden())) {
        setErrorBanner({
          title: "API Key Authentication Is Enforced",
          detail:
            "The backend returned HTTP " +
            err.status +
            ". Local Dev Mode requires API_KEY_AUTH_ENABLED=false on the backend.",
          requestId: err.requestId,
          status: err.status,
        });
      } else {
        setErrorBanner({
          title: "Backend Offline — Local Dev Probe Failed",
          detail: `Could not reach ${DEFAULT_API_BASE_URL}. Start the Watchtower backend with API_KEY_AUTH_ENABLED=false and retry.`,
        });
      }
    } finally {
      setIsProbingDevMode(false);
    }
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12 text-foreground">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-soroban/30 bg-card text-soroban shadow-[0_0_24px_rgba(6,182,212,0.15)]">
            <Shield className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight">
            Watchtower Operator Gateway
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Authenticate with a Master Key or scoped{" "}
            <code className="font-ledger rounded bg-surface-elevated px-1.5 py-0.5 text-xs text-soroban">
              sb_live_...
            </code>{" "}
            key.
          </p>
        </div>

        {/* Active Session Banner */}
        {isAuthenticated && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-healthy/30 bg-healthy/10 px-4 py-3 text-xs">
            <div className="flex items-center gap-2 text-foreground">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-healthy" />
              <div>
                <p className="font-medium">Active session detected</p>
                <p className="text-muted-foreground">
                  {activeKeyLabel ?? "Authenticated Operator"} ({activeNetwork})
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() => router.push("/dashboard")}
              >
                Resume
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  clearSession();
                  toast.info("Cleared active operator session.");
                }}
              >
                <LogOut className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}

        {/* Main Auth Card */}
        <div className="rounded-xl border border-border bg-card p-6 shadow-xl">
          {errorBanner && (
            <div
              role="alert"
              className="mb-5 rounded-lg border border-critical/40 bg-critical/10 p-3.5 text-xs"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-critical" />
                <div className="space-y-1">
                  <p className="font-semibold text-foreground">
                    {errorBanner.status
                      ? `${errorBanner.title} (HTTP ${errorBanner.status})`
                      : errorBanner.title}
                  </p>
                  <p className="text-muted-foreground">{errorBanner.detail}</p>
                  {errorBanner.requestId && (
                    <p className="font-ledger text-[11px] text-muted-foreground/80">
                      Request ID: {errorBanner.requestId}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* API Key Input */}
            <div className="space-y-1.5">
              <label
                htmlFor="apiKey"
                className="flex items-center gap-1.5 text-xs font-medium text-foreground"
              >
                <KeyRound className="h-3.5 w-3.5 text-soroban" />
                API Key or Master Key
              </label>
              <div className="relative">
                <input
                  id="apiKey"
                  type={showKey ? "text" : "password"}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="sb_live_xxxxxxxxxxxxxxxxxxxxxxxx"
                  className="font-ledger w-full rounded-lg border border-input bg-obsidian px-3 py-2.5 pr-10 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
                  {...register("apiKey")}
                />
                <button
                  type="button"
                  onClick={() => setShowKey((prev) => !prev)}
                  aria-label={showKey ? "Hide API key" : "Show API key"}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground"
                >
                  {showKey ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.apiKey && (
                <p className="text-xs text-critical">{errors.apiKey.message}</p>
              )}
            </div>

            {/* Network + Auth Header Row */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-foreground">
                  Stellar Network
                </span>
                <div className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-obsidian p-1">
                  {(["TESTNET", "MAINNET"] as const).map((net) => (
                    <button
                      key={net}
                      type="button"
                      onClick={() => setValue("network", net)}
                      className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
                        selectedNetwork === net
                          ? "bg-soroban text-obsidian"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {net}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-foreground">
                  Auth Header
                </span>
                <div className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-obsidian p-1">
                  {(
                    [
                      { value: "x-api-key", label: "x-api-key" },
                      { value: "bearer", label: "Bearer" },
                    ] as const
                  ).map((scheme) => (
                    <button
                      key={scheme.value}
                      type="button"
                      onClick={() => setValue("authScheme", scheme.value)}
                      className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
                        selectedScheme === scheme.value
                          ? "bg-surface-elevated text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {scheme.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Verification Endpoint Selector */}
            <div className="space-y-1.5">
              <label
                htmlFor="verifyTarget"
                className="block text-xs font-medium text-foreground"
              >
                Verification Probe
              </label>
              <select
                id="verifyTarget"
                className="w-full rounded-lg border border-input bg-obsidian px-3 py-2 text-xs text-foreground focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
                {...register("verifyTarget")}
              >
                <option value="auto">
                  Auto (/api/v1/defender/status → /api/v1/contracts)
                </option>
                <option value="defender">GET /api/v1/defender/status</option>
                <option value="contracts">GET /api/v1/contracts</option>
              </select>
            </div>

            <Button
              type="submit"
              className="w-full bg-soroban text-obsidian hover:bg-soroban/90"
              disabled={isVerifyingKey || isProbingDevMode}
            >
              {isVerifyingKey ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Verifying Key...
                </>
              ) : (
                <>
                  Authenticate &amp; Enter Console
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>
          </form>

          {/* Local Dev Mode Divider */}
          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-border" />
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
              or local development
            </span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <Button
            type="button"
            variant="outline"
            className="w-full border-border bg-obsidian text-foreground hover:bg-surface-elevated"
            disabled={isVerifyingKey || isProbingDevMode}
            onClick={handleEnterLocalDevMode}
          >
            {isProbingDevMode ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Checking API_KEY_AUTH_ENABLED...
              </>
            ) : (
              <>
                <Terminal className="mr-2 h-4 w-4 text-warning" />
                Enter Local Dev Mode (API_KEY_AUTH_ENABLED=false)
              </>
            )}
          </Button>
        </div>

        {/* Security Notice & Footer */}
        <div className="space-y-2 text-center text-xs text-muted-foreground">
          <p>
            API Target:{" "}
            <code className="font-ledger text-foreground/80">
              {DEFAULT_API_BASE_URL}
            </code>
          </p>
          <p>
            Keys are stored only in browser{" "}
            <code className="font-ledger text-foreground/80">
              sessionStorage
            </code>{" "}
            and cleared automatically when this tab closes.
          </p>
          <div className="pt-1">
            <Link href="/docs" className="text-soroban hover:underline">
              View API Quickstart &amp; RBAC Scopes
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
