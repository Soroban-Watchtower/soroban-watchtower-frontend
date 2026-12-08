"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react";
import { ContractTable } from "@/components/contracts/ContractTable";
import { RegisterContractModal } from "@/components/contracts/RegisterContractModal";
import {
  useContracts,
  useDeleteContract,
  useUpdateContract,
} from "@/hooks/use-contracts";
import { isApiError } from "@/lib/api-client";
import { useHasScope } from "@/store/auth-store";
import type { MonitoredContract, Network } from "@/types/api";

const PAGE_SIZE = 20;

export function ContractsView() {
  const canWrite = useHasScope("write:contracts");

  const [search, setSearch] = useState("");
  const [networkFilter, setNetworkFilter] = useState<"ALL" | Network>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "PAUSED">(
    "ALL"
  );
  const [page, setPage] = useState(1);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const contractsQuery = useContracts({
    network: networkFilter === "ALL" ? undefined : networkFilter,
    enabled:
      statusFilter === "ALL" ? undefined : statusFilter === "ACTIVE",
    search: search.trim() || undefined,
    page,
    limit: PAGE_SIZE,
  });

  const updateContract = useUpdateContract();
  const deleteContract = useDeleteContract();

  async function handleToggleEnabled(
    contract: MonitoredContract,
    nextEnabled: boolean
  ): Promise<void> {
    setTogglingId(contract.id);
    try {
      await updateContract.mutateAsync({
        id: contract.id,
        data: { enabled: nextEnabled },
      });
    } finally {
      setTogglingId(null);
    }
  }

  async function handleDeleteContract(
    contract: MonitoredContract
  ): Promise<void> {
    setDeletingId(contract.id);
    try {
      await deleteContract.mutateAsync(contract.id);
    } finally {
      setDeletingId(null);
    }
  }

  const meta = contractsQuery.meta;
  const totalPages = meta?.totalPages ?? 1;

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            Monitored Contracts
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Manage Soroban smart contracts registered for batched RPC event
            ingestion, anomaly detection, and active defense.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void contractsQuery.refetch()}
            disabled={contractsQuery.isFetching}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-foreground transition-colors hover:border-soroban/40 hover:bg-surface-elevated disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-soroban ${
                contractsQuery.isFetching ? "animate-spin" : ""
              }`}
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            disabled={!canWrite}
            onClick={() => setIsRegisterOpen(true)}
            title={
              canWrite
                ? "Register a new Soroban contract"
                : "Requires write:contracts scope"
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-soroban px-3.5 py-2 text-xs font-semibold text-obsidian transition-colors hover:bg-soroban/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Register Contract</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3.5 md:flex-row md:items-center md:justify-between">
        {/* Search Input */}
        <div className="relative flex-1 md:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by contract name or C... ID"
            className="font-ledger w-full rounded-lg border border-input bg-obsidian py-2 pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
          />
        </div>

        {/* Network & Status Filter Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-border bg-obsidian p-0.5">
            {(["ALL", "TESTNET", "MAINNET"] as const).map((net) => (
              <button
                key={net}
                type="button"
                onClick={() => {
                  setNetworkFilter(net);
                  setPage(1);
                }}
                className={`font-ledger rounded-md px-2.5 py-1 text-[10px] font-semibold transition-colors ${
                  networkFilter === net
                    ? "bg-soroban text-obsidian"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {net}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-border bg-obsidian p-0.5">
            {(["ALL", "ACTIVE", "PAUSED"] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => {
                  setStatusFilter(status);
                  setPage(1);
                }}
                className={`font-ledger rounded-md px-2.5 py-1 text-[10px] font-semibold transition-colors ${
                  statusFilter === status
                    ? "bg-surface-elevated text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Error State */}
      {contractsQuery.error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-critical/40 bg-critical/10 p-4 text-xs"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-critical" />
          <div className="space-y-1">
            <p className="font-semibold text-foreground">
              Failed to load monitored contracts
            </p>
            <p className="text-muted-foreground">
              {isApiError(contractsQuery.error)
                ? (contractsQuery.error.detail ?? contractsQuery.error.title)
                : contractsQuery.error.message}
            </p>
          </div>
        </div>
      )}

      {/* Contracts Table */}
      <ContractTable
        contracts={contractsQuery.contracts}
        isLoading={contractsQuery.isLoading}
        canWrite={canWrite}
        togglingId={togglingId}
        deletingId={deletingId}
        onToggleEnabled={(contract, nextEnabled) =>
          void handleToggleEnabled(contract, nextEnabled)
        }
        onDeleteContract={handleDeleteContract}
      />

      {/* Pagination Footer */}
      {meta && meta.total > 0 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="font-ledger">
            Page {meta.page} of {totalPages} ·{" "}
            {meta.total.toLocaleString("en-US")} contracts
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
      {/* Register Contract Modal */}
      <RegisterContractModal
        open={isRegisterOpen}
        onClose={() => setIsRegisterOpen(false)}
      />
    </div>
  );
}
