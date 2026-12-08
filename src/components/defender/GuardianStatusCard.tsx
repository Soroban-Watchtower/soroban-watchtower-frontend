"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  FlaskConical,
  KeyRound,
  Network as NetworkIcon,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import type { DefenderStatus } from "@/hooks/use-defender";
import {
  copyToClipboard,
  formatStroops,
  formatUtcTimestamp,
} from "@/lib/formatters";
import { getAccountExplorerUrl } from "@/lib/stellar-explorer";
import type { Network } from "@/types/api";

export interface GuardianStatusCardProps {
  status: DefenderStatus | null;
  fallbackNetwork?: Network;
  isLoading?: boolean;
}

const DEFAULT_PASSPHRASES: Record<Network, string> = {
  TESTNET: "Test SDF Network ; September 2015",
  MAINNET: "Public Global Stellar Network ; September 2015",
};

export function GuardianStatusCard({
  status,
  fallbackNetwork = "TESTNET",
  isLoading = false,
}: GuardianStatusCardProps) {
  const [copiedKey, setCopiedKey] = useState(false);

  if (isLoading && !status) {
    return (
      <div className="h-44 animate-pulse rounded-xl border border-border bg-card" />
    );
  }

  const network = status?.network ?? fallbackNetwork;
  const isLiveArmed = Boolean(
    status?.armed && !status?.simulationOnly && status?.mode !== "DRY_RUN"
  );
  const passphrase =
    status?.networkPassphrase ?? DEFAULT_PASSPHRASES[network];
  const guardianKey = status?.guardianAddress ?? null;

  async function handleCopyGuardianKey(): Promise<void> {
    if (!guardianKey) return;
    const ok = await copyToClipboard(guardianKey);
    if (ok) {
      setCopiedKey(true);
      toast.success("Guardian public key copied");
      setTimeout(() => setCopiedKey(false), 1_500);
    }
  }

  return (
    <section
      aria-label="Guardian status card"
      className={`overflow-hidden rounded-xl border bg-card ${
        isLiveArmed ? "border-critical/40" : "border-border"
      }`}
    >
      {/* Top Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-obsidian/80 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
              isLiveArmed
                ? "border-critical/40 bg-critical/15 text-critical"
                : "border-warning/35 bg-warning/10 text-warning"
            }`}
          >
            {isLiveArmed ? (
              <ShieldAlert className="h-4 w-4" />
            ) : (
              <FlaskConical className="h-4 w-4" />
            )}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Soroban Guardian Circuit-Breaker
            </h3>
            <p className="text-[11px] text-muted-foreground">
              Automated emergency transaction signer &amp; pre-flight simulator
            </p>
          </div>
        </div>

        {/* Configuration Mode Badge: LIVE ARMED vs EPHEMERAL SIMULATION */}
        <span
          className={`font-ledger inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold tracking-wider ${
            isLiveArmed
              ? "border-critical/50 bg-critical/15 text-critical"
              : "border-warning/40 bg-warning/10 text-warning"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              isLiveArmed ? "animate-pulse bg-critical" : "bg-warning"
            }`}
          />
          <span>{isLiveArmed ? "LIVE ARMED" : "EPHEMERAL SIMULATION"}</span>
        </span>
      </div>

      {/* Details Grid */}
      <div className="grid gap-4 p-5 lg:grid-cols-12">
        {/* Guardian Public Key (G...) */}
        <div className="space-y-1.5 lg:col-span-6">
          <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
            <KeyRound className="h-3.5 w-3.5 text-soroban" />
            Guardian Public Key (G...)
          </span>

          {guardianKey ? (
            <div className="font-ledger flex items-center justify-between gap-2 rounded-lg border border-border bg-obsidian px-3 py-2 text-xs text-soroban">
              <span className="break-all">{guardianKey}</span>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => void handleCopyGuardianKey()}
                  aria-label="Copy Guardian public key"
                  className="rounded p-1 text-muted-foreground hover:bg-surface-elevated hover:text-foreground"
                >
                  {copiedKey ? (
                    <Check className="h-3.5 w-3.5 text-healthy" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
                <a
                  href={getAccountExplorerUrl(guardianKey, network)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Inspect Guardian account on Stellar Expert"
                  className="rounded p-1 text-muted-foreground hover:bg-surface-elevated hover:text-soroban"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          ) : (
            <div className="font-ledger rounded-lg border border-dashed border-border bg-obsidian/60 px-3 py-2 text-xs text-muted-foreground">
              Ephemeral simulation keypair (no live secret configured)
            </div>
          )}
        </div>

        {/* Network Passphrase */}
        <div className="space-y-1.5 lg:col-span-6">
          <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
            <NetworkIcon className="h-3.5 w-3.5 text-soroban" />
            Stellar Network Passphrase ({network})
          </span>
          <div className="font-ledger rounded-lg border border-border bg-obsidian px-3 py-2 text-xs text-foreground">
            {passphrase}
          </div>
        </div>

        {/* Telemetry Sub-Row */}
        <div className="grid gap-3 sm:grid-cols-3 lg:col-span-12">
          <div className="rounded-lg border border-border/80 bg-obsidian/60 px-3.5 py-2.5 text-xs">
            <span className="text-[11px] text-muted-foreground">
              Guardian Balance
            </span>
            <p className="font-ledger mt-0.5 font-semibold text-foreground">
              {status?.guardianBalanceStroops
                ? formatStroops(status.guardianBalanceStroops, "XLM")
                : "—"}
            </p>
          </div>

          <div className="rounded-lg border border-border/80 bg-obsidian/60 px-3.5 py-2.5 text-xs">
            <span className="text-[11px] text-muted-foreground">
              Max Resource Fee Cap
            </span>
            <p className="font-ledger mt-0.5 font-semibold text-foreground">
              {status?.maxResourceFeeStroops
                ? formatStroops(status.maxResourceFeeStroops, "XLM")
                : "Default"}
            </p>
          </div>

          <div className="rounded-lg border border-border/80 bg-obsidian/60 px-3.5 py-2.5 text-xs">
            <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <ShieldCheck className="h-3 w-3 text-healthy" />
              Last Defensive Action
            </span>
            <p className="font-ledger mt-0.5 font-semibold text-foreground">
              {status?.lastActionAt
                ? formatUtcTimestamp(status.lastActionAt)
                : "No executions yet"}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
