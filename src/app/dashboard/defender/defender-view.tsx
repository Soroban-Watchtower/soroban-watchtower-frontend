"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  FlaskConical,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { DryRunSimulatorModal } from "@/components/defender/DryRunSimulatorModal";
import { GuardianStatusCard } from "@/components/defender/GuardianStatusCard";
import { useContracts } from "@/hooks/use-contracts";
import {
  useDefenderExecutions,
  useDefenderStatus,
} from "@/hooks/use-defender";
import { isApiError } from "@/lib/api-client";
import {
  copyToClipboard,
  formatStroops,
  formatUtcTimestamp,
  shortenAddress,
} from "@/lib/formatters";
import { getTransactionExplorerUrl } from "@/lib/stellar-explorer";
import { useAuthStore } from "@/store/auth-store";
import type { ActionStatus } from "@/types/api";

const PAGE_SIZE = 20;

const STATUS_FILTERS: Array<"ALL" | ActionStatus> = [
  "ALL",
  "CONFIRMED",
  "SIMULATED",
  "DRY_RUN",
  "FAILED",
  "SUBMITTED",
];

function getExecutionStatusClass(status: ActionStatus): string {
  switch (status) {
    case "CONFIRMED":
      return "border-healthy/40 bg-healthy/15 text-healthy";
    case "SIMULATED":
    case "DRY_RUN":
      return "border-soroban/40 bg-soroban/10 text-soroban";
    case "FAILED":
      return "border-critical/40 bg-critical/15 text-critical";
    case "SUBMITTED":
    case "PENDING":
      return "border-warning/40 bg-warning/10 text-warning";
    default:
      return "border-border bg-obsidian text-muted-foreground";
  }
}

export function DefenderView() {
  const network = useAuthStore((state) => state.network);

  const [statusFilter, setStatusFilter] = useState<"ALL" | ActionStatus>("ALL");
  const [contractFilter, setContractFilter] = useState<string>("ALL");
  const [page, setPage] = useState(1);
  const [isSimOpen, setIsSimOpen] = useState(false);
  const [copiedTxId, setCopiedTxId] = useState<string | null>(null);

  const statusQuery = useDefenderStatus();
  const contractsQuery = useContracts({ limit: 100 });
  const executionsQuery = useDefenderExecutions({
    status: statusFilter === "ALL" ? undefined : statusFilter,
    contractId: contractFilter === "ALL" ? undefined : contractFilter,
    network,
    page,
    limit: PAGE_SIZE,
  });

  const isRefreshing = statusQuery.isFetching || executionsQuery.isFetching;

  function handleRefresh(): void {
    void statusQuery.refetch();
    void executionsQuery.refetch();
  }

  async function handleCopyTxHash(id: string, txHash: string): Promise<void> {
    const ok = await copyToClipboard(txHash);
    if (ok) {
      setCopiedTxId(id);
      toast.success("Transaction hash copied");
      setTimeout(() => {
        setCopiedTxId((curr) => (curr === id ? null : curr));
      }, 1_500);
    }
  }

  const meta = executionsQuery.meta;
  const totalPages = meta?.totalPages ?? 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            Active Defender Command
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Inspect Guardian circuit-breaker posture, Stellar network
            passphrase, and every on-chain or simulated defensive execution.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-foreground transition-colors hover:border-soroban/40 hover:bg-surface-elevated disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-soroban ${
                isRefreshing ? "animate-spin" : ""
              }`}
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSimOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-soroban px-3.5 py-2 text-xs font-semibold text-obsidian transition-colors hover:bg-soroban/90"
          >
            <FlaskConical className="h-3.5 w-3.5" />
            <span>Dry-Run Simulator</span>
          </button>
        </div>
      </div>

      {/* Guardian Status Card */}
      <GuardianStatusCard
        status={statusQuery.statusData}
        fallbackNetwork={network}
        isLoading={statusQuery.isLoading}
      />

      {/* Execution Audit Table Section */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4 lg:flex-row lg:items-center">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-soroban" />
            <h3 className="text-sm font-semibold text-foreground">
              On-Chain Execution Audit Log
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Contract Filter */}
            <select
              aria-label="Filter executions by contract"
              value={contractFilter}
              onChange={(e) => {
                setContractFilter(e.target.value);
                setPage(1);
              }}
              className="font-ledger rounded-lg border border-input bg-obsidian px-2.5 py-1.5 text-xs text-foreground focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
            >
              <option value="ALL">All Contracts</option>
              {contractsQuery.contracts.map((c) => (
                <option key={c.id} value={c.contractId}>
                  {c.name} ({shortenAddress(c.contractId, 4, 4)})
                </option>
              ))}
            </select>

            {/* Status Filter Pills */}
            <div className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-obsidian p-0.5">
              {STATUS_FILTERS.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st);
                    setPage(1);
                  }}
                  className={`font-ledger rounded-md px-2 py-1 text-[10px] font-semibold transition-colors ${
                    statusFilter === st
                      ? "bg-soroban text-obsidian"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Error Banner */}
        {executionsQuery.error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-critical/40 bg-critical/10 p-4 text-xs"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-critical" />
            <div className="space-y-0.5">
              <p className="font-semibold text-foreground">
                Failed to load Defender execution audit log
              </p>
              <p className="text-muted-foreground">
                {isApiError(executionsQuery.error)
                  ? (executionsQuery.error.detail ??
                    executionsQuery.error.title)
                  : executionsQuery.error.message}
              </p>
            </div>
          </div>
        )}

        {/* Audit Table */}
        {executionsQuery.isLoading ? (
          <div className="space-y-2 rounded-xl border border-border bg-card p-4">
            {[0, 1, 2, 3].map((row) => (
              <div
                key={row}
                className="h-14 animate-pulse rounded-lg bg-surface-elevated/60"
              />
            ))}
          </div>
        ) : executionsQuery.executions.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-healthy/30 bg-healthy/10 text-healthy">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h4 className="mt-4 text-sm font-semibold text-foreground">
              No Defender executions recorded
            </h4>
            <p className="mt-1 max-w-md text-xs text-muted-foreground">
              Confirmed on-chain circuit-breaker transactions and pre-flight
              dry-run simulations will appear in this audit log.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-obsidian/70 font-ledger text-[11px] uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">
                      Contract &amp; Function
                    </th>
                    <th className="px-4 py-3 font-medium">Tx Hash</th>
                    <th className="px-4 py-3 font-medium">Ledger</th>
                    <th className="px-4 py-3 font-medium">Simulated Fee</th>
                    <th className="px-4 py-3 font-medium">Latency</th>
                    <th className="px-4 py-3 text-right font-medium">
                      Executed At
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {executionsQuery.executions.map((exec) => {
                    const latencyMs =
                      exec.executionLatencyMs ?? exec.latencyMs ?? null;

                    return (
                      <tr
                        key={exec.id}
                        className="transition-colors hover:bg-surface-elevated/40"
                      >
                        {/* Status */}
                        <td className="px-4 py-3.5">
                          <span
                            className={`font-ledger inline-flex items-center rounded border px-2 py-0.5 text-[10px] font-semibold ${getExecutionStatusClass(
                              exec.status
                            )}`}
                          >
                            {exec.status}
                          </span>
                        </td>

                        {/* Contract & Function */}
                        <td className="px-4 py-3.5">
                          <div className="space-y-0.5">
                            <Link
                              href={`/dashboard/contracts/${exec.contractId}`}
                              className="font-ledger font-semibold text-soroban hover:underline"
                            >
                              {shortenAddress(exec.contractId, 6, 4)}
                            </Link>
                            <p className="font-ledger text-[11px] text-foreground">
                              {exec.functionName}()
                            </p>
                            {exec.errorMessage && (
                              <p className="max-w-xs truncate text-[11px] text-critical">
                                {exec.errorMessage}
                              </p>
                            )}
                          </div>
                        </td>

                        {/* Tx Hash */}
                        <td className="px-4 py-3.5">
                          {exec.txHash ? (
                            <div className="font-ledger inline-flex items-center gap-1.5 rounded-md border border-border bg-obsidian px-2 py-1 text-[11px] text-soroban">
                              <a
                                href={getTransactionExplorerUrl(
                                  exec.txHash,
                                  exec.network ?? network
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 hover:underline"
                              >
                                <span>{shortenAddress(exec.txHash, 6, 4)}</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                              <button
                                type="button"
                                onClick={() =>
                                  void handleCopyTxHash(
                                    exec.id,
                                    exec.txHash ?? ""
                                  )
                                }
                                aria-label="Copy transaction hash"
                                className="text-muted-foreground hover:text-foreground"
                              >
                                {copiedTxId === exec.id ? (
                                  <Check className="h-3 w-3 text-healthy" />
                                ) : (
                                  <Copy className="h-3 w-3" />
                                )}
                              </button>
                            </div>
                          ) : (
                            <span className="font-ledger text-[11px] text-muted-foreground">
                              Simulation only
                            </span>
                          )}
                        </td>

                        {/* Ledger */}
                        <td className="font-ledger px-4 py-3.5 text-[11px] text-foreground">
                          {exec.ledger !== undefined
                            ? `#${exec.ledger.toLocaleString("en-US")}`
                            : "—"}
                        </td>

                        {/* Simulated Fee */}
                        <td className="font-ledger px-4 py-3.5 text-[11px] text-foreground">
                          {exec.simulatedFeeStroops
                            ? formatStroops(exec.simulatedFeeStroops, "XLM", 5)
                            : "—"}
                        </td>

                        {/* Execution Latency (ms) */}
                        <td className="font-ledger px-4 py-3.5 text-[11px]">
                          {latencyMs !== null ? (
                            <span
                              className={
                                latencyMs < 1_000
                                  ? "text-healthy"
                                  : "text-warning"
                              }
                            >
                              {latencyMs.toLocaleString("en-US")} ms
                            </span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>

                        {/* Executed At */}
                        <td className="font-ledger px-4 py-3.5 text-right text-[11px] text-muted-foreground">
                          {formatUtcTimestamp(exec.executedAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Pagination */}
        {meta && meta.total > 0 && (
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-ledger">
              Page {meta.page} of {totalPages} ·{" "}
              {meta.total.toLocaleString("en-US")} executions
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-surface-elevated disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-surface-elevated disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>
      {/* Dry-Run Circuit-Breaker Simulator Modal */}
      <DryRunSimulatorModal
        open={isSimOpen}
        onClose={() => setIsSimOpen(false)}
        defaultContractId={contractFilter === "ALL" ? "" : contractFilter}
      />
    </div>
  );
}
