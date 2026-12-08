"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Copy,
  ExternalLink,
  FileCode2,
  Loader2,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { copyToClipboard, shortenAddress } from "@/lib/formatters";
import { getContractExplorerUrl } from "@/lib/stellar-explorer";
import type { MonitoredContract } from "@/types/api";

export interface ContractTableProps {
  contracts: MonitoredContract[];
  isLoading?: boolean;
  canWrite?: boolean;
  togglingId?: string | null;
  deletingId?: string | null;
  onToggleEnabled?: (contract: MonitoredContract, nextEnabled: boolean) => void;
  onDeleteContract?: (contract: MonitoredContract) => Promise<void> | void;
}

function getRuleCount(contract: MonitoredContract): number {
  if (typeof contract.ruleCount === "number") return contract.ruleCount;
  if (typeof contract._count?.rules === "number") return contract._count.rules;
  return 0;
}

export function ContractTable({
  contracts,
  isLoading = false,
  canWrite = false,
  togglingId = null,
  deletingId = null,
  onToggleEnabled,
  onDeleteContract,
}: ContractTableProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<MonitoredContract | null>(
    null
  );

  async function handleCopyAddress(contract: MonitoredContract): Promise<void> {
    const ok = await copyToClipboard(contract.contractId);
    if (ok) {
      setCopiedId(contract.id);
      toast.success("Contract ID copied", {
        description: shortenAddress(contract.contractId, 8, 6),
      });
      setTimeout(() => {
        setCopiedId((curr) => (curr === contract.id ? null : curr));
      }, 1_500);
    } else {
      toast.error("Failed to copy contract ID");
    }
  }

  async function handleConfirmDelete(): Promise<void> {
    if (!pendingDelete || !onDeleteContract) return;
    await onDeleteContract(pendingDelete);
    setPendingDelete(null);
  }

  if (isLoading) {
    return (
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="space-y-2 p-4">
          {[0, 1, 2, 3].map((row) => (
            <div
              key={row}
              className="h-14 animate-pulse rounded-lg bg-surface-elevated/60"
            />
          ))}
        </div>
      </div>
    );
  }

  if (contracts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card px-6 py-16 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-soroban/30 bg-soroban/10 text-soroban">
          <FileCode2 className="h-5 w-5" />
        </div>
        <h3 className="mt-4 text-sm font-semibold text-foreground">
          No monitored contracts found
        </h3>
        <p className="mt-1 max-w-md text-xs text-muted-foreground">
          Register a Stellar Soroban contract ID (
          <code className="font-ledger text-soroban">C...</code>) to begin
          batched RPC surveillance, anomaly detection, and active defense.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-obsidian/70 font-ledger text-[11px] uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3 font-medium">Contract</th>
                <th className="px-4 py-3 font-medium">Contract ID</th>
                <th className="px-4 py-3 font-medium">Network</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Rules</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {contracts.map((contract) => {
                const isMainnet = contract.network === "MAINNET";
                const isToggling = togglingId === contract.id;
                const isDeleting = deletingId === contract.id;
                const ruleCount = getRuleCount(contract);

                return (
                  <tr
                    key={contract.id}
                    className="transition-colors hover:bg-surface-elevated/40"
                  >
                    {/* Contract Name & Tags */}
                    <td className="px-4 py-3.5">
                      <div className="min-w-0">
                        <Link
                          href={`/dashboard/contracts/${contract.id}`}
                          className="inline-flex items-center gap-1 font-semibold text-foreground hover:text-soroban hover:underline"
                        >
                          <span>{contract.name}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
                        </Link>
                        {contract.tags && contract.tags.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {contract.tags.slice(0, 3).map((tag) => (
                              <span
                                key={tag}
                                className="font-ledger rounded border border-border bg-obsidian px-1.5 py-0.5 text-[10px] text-muted-foreground"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Truncated C... ID + Copy + Stellar Expert Link */}
                    <td className="px-4 py-3.5">
                      <div className="font-ledger inline-flex items-center gap-1.5 rounded-md border border-border bg-obsidian px-2.5 py-1 text-[11px] text-soroban">
                        <span title={contract.contractId}>
                          {shortenAddress(contract.contractId, 6, 4)}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleCopyAddress(contract)}
                          aria-label={`Copy contract ID for ${contract.name}`}
                          className="rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground"
                        >
                          {copiedId === contract.id ? (
                            <Check className="h-3.5 w-3.5 text-healthy" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <a
                          href={getContractExplorerUrl(
                            contract.contractId,
                            contract.network
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Inspect ${contract.name} on Stellar Expert`}
                          title="View on Stellar Expert"
                          className="rounded p-0.5 text-muted-foreground transition-colors hover:text-soroban"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </td>

                    {/* Network Badge */}
                    <td className="px-4 py-3.5">
                      <span
                        className={`font-ledger inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wider ${
                          isMainnet
                            ? "border-healthy/40 bg-healthy/10 text-healthy"
                            : "border-warning/40 bg-warning/10 text-warning"
                        }`}
                      >
                        {contract.network}
                      </span>
                    </td>

                    {/* Active / Paused Toggle (PATCH) */}
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={contract.enabled}
                        aria-label={`Toggle monitoring for ${contract.name}`}
                        disabled={!canWrite || isToggling || !onToggleEnabled}
                        onClick={() =>
                          onToggleEnabled?.(contract, !contract.enabled)
                        }
                        title={
                          canWrite
                            ? contract.enabled
                              ? "Click to pause monitoring"
                              : "Click to resume monitoring"
                            : "Requires write:contracts scope"
                        }
                        className="inline-flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <span
                          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
                            contract.enabled
                              ? "border-healthy/50 bg-healthy/25"
                              : "border-border bg-obsidian"
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform ${
                              contract.enabled
                                ? "translate-x-4 bg-healthy"
                                : "translate-x-0.5 bg-muted-foreground"
                            }`}
                          />
                        </span>
                        <span
                          className={`font-ledger text-[11px] font-medium ${
                            contract.enabled
                              ? "text-healthy"
                              : "text-muted-foreground"
                          }`}
                        >
                          {isToggling
                            ? "Saving..."
                            : contract.enabled
                              ? "ACTIVE"
                              : "PAUSED"}
                        </span>
                      </button>
                    </td>

                    {/* Rule Count */}
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/dashboard/contracts/${contract.id}`}
                        className="font-ledger inline-flex items-center gap-1.5 rounded-md border border-border bg-obsidian px-2 py-1 text-[11px] text-foreground transition-colors hover:border-soroban/40 hover:text-soroban"
                      >
                        <SlidersHorizontal className="h-3 w-3 text-muted-foreground" />
                        <span>{ruleCount}</span>
                      </Link>
                    </td>

                    {/* Row Actions */}
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <Link
                          href={`/dashboard/contracts/${contract.id}`}
                          className="rounded-md border border-border bg-obsidian px-2.5 py-1.5 text-[11px] font-medium text-foreground transition-colors hover:border-soroban/40 hover:text-soroban"
                        >
                          Inspect
                        </Link>
                        <button
                          type="button"
                          disabled={!canWrite || isDeleting}
                          onClick={() => setPendingDelete(contract)}
                          aria-label={`Delete ${contract.name}`}
                          title={
                            canWrite
                              ? "Remove contract from monitoring"
                              : "Requires write:contracts scope"
                          }
                          className="inline-flex items-center justify-center rounded-md border border-border bg-obsidian p-1.5 text-muted-foreground transition-colors hover:border-critical/40 hover:bg-critical/10 hover:text-critical disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isDeleting ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {pendingDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-contract-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/80 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-xl border border-critical/40 bg-card p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-critical/40 bg-critical/15 text-critical">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="min-w-0 space-y-1">
                <h3
                  id="delete-contract-title"
                  className="text-base font-semibold text-foreground"
                >
                  Remove Monitored Contract?
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Watchtower will immediately stop polling events and evaluating
                  anomaly rules for{" "}
                  <strong className="text-foreground">
                    {pendingDelete.name}
                  </strong>
                  .
                </p>
              </div>
            </div>

            <div className="font-ledger mt-4 break-all rounded-lg border border-border bg-obsidian px-3 py-2 text-[11px] text-soroban">
              {pendingDelete.contractId}
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPendingDelete(null)}
                disabled={deletingId === pendingDelete.id}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={() => void handleConfirmDelete()}
                disabled={deletingId === pendingDelete.id}
                className="bg-critical text-white hover:bg-critical/90"
              >
                {deletingId === pendingDelete.id ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Removing...
                  </>
                ) : (
                  "Remove Contract"
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
