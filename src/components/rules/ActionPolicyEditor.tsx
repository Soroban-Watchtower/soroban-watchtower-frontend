"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { formatStroops } from "@/lib/formatters";

export interface ActionPolicyDraft {
  enabled: boolean;
  functionName: string;
  maxResourceFee: string;
  simulationOnly: boolean;
  cooldownSeconds: number;
}

export const DEFAULT_ACTION_POLICY_DRAFT: ActionPolicyDraft = {
  enabled: false,
  functionName: "pause",
  maxResourceFee: "5000000", // 0.50 XLM
  simulationOnly: true,
  cooldownSeconds: 300,
};

export interface ActionPolicyEditorProps {
  value: ActionPolicyDraft;
  onChange: (next: ActionPolicyDraft) => void;
  errors?: {
    functionName?: string;
    maxResourceFee?: string;
    cooldownSeconds?: string;
  };
  defaultExpanded?: boolean;
}

export function ActionPolicyEditor({
  value,
  onChange,
  errors,
  defaultExpanded = false,
}: ActionPolicyEditorProps) {
  const [expanded, setExpanded] = useState(defaultExpanded || value.enabled);

  function updateField<K extends keyof ActionPolicyDraft>(
    key: K,
    nextVal: ActionPolicyDraft[K]
  ): void {
    onChange({
      ...value,
      [key]: nextVal,
    });
  }

  const statusBadge = !value.enabled
    ? {
        label: "DISABLED",
        className: "border-border bg-card text-muted-foreground",
      }
    : value.simulationOnly
      ? {
          label: "DRY-RUN ONLY",
          className: "border-warning/40 bg-warning/10 text-warning",
        }
      : {
          label: "LIVE ARMED",
          className: "border-critical/40 bg-critical/15 text-critical",
        };

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-obsidian/70">
      {/* Collapsible Header */}
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-elevated/40"
      >
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-7 w-7 items-center justify-center rounded-md border ${
              value.enabled && !value.simulationOnly
                ? "border-critical/40 bg-critical/15 text-critical"
                : "border-warning/35 bg-warning/10 text-warning"
            }`}
          >
            <ShieldAlert className="h-4 w-4" />
          </div>
          <div>
            <span className="block text-xs font-semibold text-foreground">
              Automated On-Chain Action Policy{" "}
              <span className="font-normal text-muted-foreground">
                (Optional Circuit Breaker)
              </span>
            </span>
            <span className="block text-[11px] text-muted-foreground">
              Configure Guardian contract invocation when this anomaly triggers
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`font-ledger rounded border px-2 py-0.5 text-[10px] font-semibold ${statusBadge.className}`}
          >
            {statusBadge.label}
          </span>
          {expanded ? (
            <ChevronUp className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          )}
        </div>
      </button>

      {/* Collapsible Body */}
      {expanded && (
        <div className="space-y-4 border-t border-border p-4">
          {/* Enable Automated Action Switch */}
          <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-card px-3.5 py-2.5">
            <div>
              <p className="text-xs font-semibold text-foreground">
                Enable Automated Response
              </p>
              <p className="text-[11px] text-muted-foreground">
                Allow Watchtower Guardian to execute a defensive contract call
                when this rule fires.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={value.enabled}
              aria-label="Enable automated on-chain action policy"
              onClick={() => updateField("enabled", !value.enabled)}
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
                value.enabled
                  ? "border-soroban/50 bg-soroban/25"
                  : "border-border bg-obsidian"
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform ${
                  value.enabled
                    ? "translate-x-4 bg-soroban"
                    : "translate-x-0.5 bg-muted-foreground"
                }`}
              />
            </button>
          </div>

          {value.enabled && (
            <>
              {/* Function Name & Max Resource Fee */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="action-functionName"
                    className="block text-xs font-medium text-foreground"
                  >
                    Contract Function Name
                  </label>
                  <input
                    id="action-functionName"
                    type="text"
                    value={value.functionName}
                    onChange={(e) =>
                      updateField("functionName", e.target.value)
                    }
                    placeholder="pause"
                    className="font-ledger w-full rounded-lg border border-input bg-card px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
                  />
                  {errors?.functionName && (
                    <p className="text-xs text-critical">
                      {errors.functionName}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="action-maxResourceFee"
                      className="text-xs font-medium text-foreground"
                    >
                      Max Resource Fee (stroops)
                    </label>
                    <span className="font-ledger text-[10px] text-soroban">
                      {formatStroops(value.maxResourceFee, "XLM")}
                    </span>
                  </div>
                  <input
                    id="action-maxResourceFee"
                    type="text"
                    inputMode="numeric"
                    value={value.maxResourceFee}
                    onChange={(e) =>
                      updateField("maxResourceFee", e.target.value)
                    }
                    placeholder="5000000"
                    className="font-ledger w-full rounded-lg border border-input bg-card px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
                  />
                  {errors?.maxResourceFee && (
                    <p className="text-xs text-critical">
                      {errors.maxResourceFee}
                    </p>
                  )}
                </div>
              </div>

              {/* Cooldown Seconds */}
              <div className="space-y-1.5">
                <label
                  htmlFor="action-cooldown"
                  className="block text-xs font-medium text-foreground"
                >
                  Circuit-Breaker Cooldown (seconds)
                </label>
                <input
                  id="action-cooldown"
                  type="number"
                  min={0}
                  max={86400}
                  value={value.cooldownSeconds}
                  onChange={(e) =>
                    updateField("cooldownSeconds", Number(e.target.value) || 0)
                  }
                  className="font-ledger w-full max-w-xs rounded-lg border border-input bg-card px-3 py-2 text-xs text-foreground focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
                />
                {errors?.cooldownSeconds && (
                  <p className="text-xs text-critical">
                    {errors.cooldownSeconds}
                  </p>
                )}
              </div>

              {/* Simulation-Only Dry-Run Safety Toggle */}
              <div
                className={`flex items-center justify-between gap-4 rounded-lg border px-3.5 py-3 ${
                  value.simulationOnly
                    ? "border-healthy/35 bg-healthy/10"
                    : "border-critical/40 bg-critical/10"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {value.simulationOnly ? (
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-healthy" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-critical" />
                  )}
                  <div>
                    <p className="text-xs font-semibold text-foreground">
                      Simulation-Only Dry-Run Safety Lock
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {value.simulationOnly
                        ? "Safe mode active: simulates transaction footprint and fees via Soroban RPC without submitting on-chain."
                        : "LIVE EXECUTION ARMED: Guardian will sign and submit real on-chain transactions when triggered."}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={value.simulationOnly}
                  aria-label="Toggle simulation-only dry-run safety mode"
                  onClick={() =>
                    updateField("simulationOnly", !value.simulationOnly)
                  }
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
                    value.simulationOnly
                      ? "border-healthy/50 bg-healthy/25"
                      : "border-critical/50 bg-critical/25"
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform ${
                      value.simulationOnly
                        ? "translate-x-4 bg-healthy"
                        : "translate-x-0.5 bg-critical"
                    }`}
                  />
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
