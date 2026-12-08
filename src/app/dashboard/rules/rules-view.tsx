"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  RefreshCw,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { SeverityBadge } from "@/components/alerts/SeverityBadge";
import { RuleBuilderForm } from "@/components/rules/RuleBuilderForm";
import { Button } from "@/components/ui/button";
import { useContracts } from "@/hooks/use-contracts";
import { useDeleteRule, useRules, useUpdateRule } from "@/hooks/use-rules";
import { isApiError } from "@/lib/api-client";
import { shortenAddress } from "@/lib/formatters";
import { useHasScope } from "@/store/auth-store";
import type { AnomalyRule, RuleType, Severity } from "@/types/api";

const PAGE_SIZE = 20;

const DETECTOR_TYPES: Array<{ value: "ALL" | RuleType; label: string }> = [
  { value: "ALL", label: "ALL" },
  { value: "LARGE_VALUE_TRANSFER", label: "LARGE_VALUE_TRANSFER" },
  { value: "RAPID_DRAIN", label: "RAPID_DRAIN" },
  { value: "EMERGENCY_PAUSE", label: "EMERGENCY_PAUSE" },
  { value: "FAILED_TX_BURST", label: "FAILED_TX_BURST" },
];

const SEVERITY_FILTERS: Array<"ALL" | Severity> = [
  "ALL",
  "CRITICAL",
  "HIGH",
  "MEDIUM",
  "LOW",
];

function getDetectorBadgeClass(type: RuleType): string {
  switch (type) {
    case "RAPID_DRAIN":
    case "EMERGENCY_PAUSE":
      return "border-critical/35 bg-critical/10 text-critical";
    case "FAILED_TX_BURST":
      return "border-warning/35 bg-warning/10 text-warning";
    case "LARGE_VALUE_TRANSFER":
      return "border-soroban/35 bg-soroban/10 text-soroban";
    default:
      return "border-border bg-obsidian text-muted-foreground";
  }
}

export function RulesView() {
  const canWrite = useHasScope("write:rules");

  const [contractFilter, setContractFilter] = useState<string>("ALL");
  const [detectorFilter, setDetectorFilter] = useState<"ALL" | RuleType>("ALL");
  const [severityFilter, setSeverityFilter] = useState<"ALL" | Severity>("ALL");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "ENABLED" | "DISABLED"
  >("ALL");
  const [page, setPage] = useState(1);
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);

  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AnomalyRule | null>(null);

  const contractsQuery = useContracts({ limit: 100 });
  const rulesQuery = useRules({
    contractId: contractFilter === "ALL" ? undefined : contractFilter,
    type: detectorFilter === "ALL" ? undefined : detectorFilter,
    severity: severityFilter === "ALL" ? undefined : severityFilter,
    enabled:
      statusFilter === "ALL" ? undefined : statusFilter === "ENABLED",
    page,
    limit: PAGE_SIZE,
  });

  const updateRule = useUpdateRule();
  const deleteRule = useDeleteRule();

  const contractMap = useMemo(() => {
    const map = new Map<string, { id: string; name: string }>();
    for (const c of contractsQuery.contracts) {
      map.set(c.contractId, { id: c.id, name: c.name });
      map.set(c.id, { id: c.id, name: c.name });
    }
    return map;
  }, [contractsQuery.contracts]);

  async function handleToggleRule(rule: AnomalyRule): Promise<void> {
    setTogglingId(rule.id);
    try {
      await updateRule.mutateAsync({
        id: rule.id,
        data: { enabled: !rule.enabled },
      });
    } finally {
      setTogglingId(null);
    }
  }

  async function handleConfirmDelete(): Promise<void> {
    if (!pendingDelete) return;
    setDeletingId(pendingDelete.id);
    try {
      await deleteRule.mutateAsync(pendingDelete.id);
      setPendingDelete(null);
    } finally {
      setDeletingId(null);
    }
  }

  const meta = rulesQuery.meta;
  const totalPages = meta?.totalPages ?? 1;

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            Anomaly Rules &amp; Action Policies
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Filter and toggle sliding-window detectors and Guardian
            circuit-breaker policies across monitored Soroban contracts.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => void rulesQuery.refetch()}
            disabled={rulesQuery.isFetching}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-foreground transition-colors hover:border-soroban/40 hover:bg-surface-elevated disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-soroban ${
                rulesQuery.isFetching ? "animate-spin" : ""
              }`}
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            disabled={!canWrite}
            onClick={() => setIsBuilderOpen(true)}
            title={
              canWrite
                ? "Create a new anomaly detection rule"
                : "Requires write:rules scope"
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-soroban px-3.5 py-2 text-xs font-semibold text-obsidian transition-colors hover:bg-soroban/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create Rule</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Contract Filter Dropdown */}
          <div className="flex items-center gap-2">
            <label
              htmlFor="rule-contract-filter"
              className="text-xs font-medium text-muted-foreground"
            >
              Contract:
            </label>
            <select
              id="rule-contract-filter"
              value={contractFilter}
              onChange={(e) => {
                setContractFilter(e.target.value);
                setPage(1);
              }}
              className="font-ledger rounded-lg border border-input bg-obsidian px-3 py-1.5 text-xs text-foreground focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
            >
              <option value="ALL">All Monitored Contracts</option>
              {contractsQuery.contracts.map((c) => (
                <option key={c.id} value={c.contractId}>
                  {c.name} ({shortenAddress(c.contractId, 4, 4)})
                </option>
              ))}
            </select>
          </div>

          {/* Severity + Enabled Status Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg border border-border bg-obsidian p-0.5">
              {SEVERITY_FILTERS.map((sev) => (
                <button
                  key={sev}
                  type="button"
                  onClick={() => {
                    setSeverityFilter(sev);
                    setPage(1);
                  }}
                  className={`font-ledger rounded-md px-2 py-1 text-[10px] font-semibold transition-colors ${
                    severityFilter === sev
                      ? "bg-soroban text-obsidian"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {sev}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-border bg-obsidian p-0.5">
              {(["ALL", "ENABLED", "DISABLED"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st);
                    setPage(1);
                  }}
                  className={`font-ledger rounded-md px-2 py-1 text-[10px] font-semibold transition-colors ${
                    statusFilter === st
                      ? "bg-surface-elevated text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Detector Type Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-border/70 pt-3">
          <span className="mr-1 text-[11px] font-medium text-muted-foreground">
            Detector:
          </span>
          {DETECTOR_TYPES.map((det) => (
            <button
              key={det.value}
              type="button"
              onClick={() => {
                setDetectorFilter(det.value);
                setPage(1);
              }}
              className={`font-ledger rounded-md border px-2.5 py-1 text-[10px] font-semibold transition-colors ${
                detectorFilter === det.value
                  ? "border-soroban bg-soroban/15 text-soroban"
                  : "border-border bg-obsidian text-muted-foreground hover:border-soroban/30 hover:text-foreground"
              }`}
            >
              {det.label}
            </button>
          ))}
        </div>
      </div>

      {/* Error Banner */}
      {rulesQuery.error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-critical/40 bg-critical/10 p-4 text-xs"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-critical" />
          <div className="space-y-0.5">
            <p className="font-semibold text-foreground">
              Failed to load anomaly rules
            </p>
            <p className="text-muted-foreground">
              {isApiError(rulesQuery.error)
                ? (rulesQuery.error.detail ?? rulesQuery.error.title)
                : rulesQuery.error.message}
            </p>
          </div>
        </div>
      )}

      {/* Rules Table */}
      {rulesQuery.isLoading ? (
        <div className="space-y-2 rounded-xl border border-border bg-card p-4">
          {[0, 1, 2, 3].map((row) => (
            <div
              key={row}
              className="h-14 animate-pulse rounded-lg bg-surface-elevated/60"
            />
          ))}
        </div>
      ) : rulesQuery.rules.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-soroban/30 bg-soroban/10 text-soroban">
            <SlidersHorizontal className="h-5 w-5" />
          </div>
          <h3 className="mt-4 text-sm font-semibold text-foreground">
            No anomaly rules match these filters
          </h3>
          <p className="mt-1 max-w-md text-xs text-muted-foreground">
            Configure{" "}
            <code className="font-ledger text-soroban">
              LARGE_VALUE_TRANSFER
            </code>
            , <code className="font-ledger text-soroban">RAPID_DRAIN</code>,{" "}
            <code className="font-ledger text-soroban">EMERGENCY_PAUSE</code>,
            or <code className="font-ledger text-soroban">FAILED_TX_BURST</code>{" "}
            detectors to protect your Soroban contracts.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[840px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-obsidian/70 font-ledger text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Rule &amp; Contract</th>
                  <th className="px-4 py-3 font-medium">Detector Type</th>
                  <th className="px-4 py-3 font-medium">Severity</th>
                  <th className="px-4 py-3 font-medium">Threshold / Window</th>
                  <th className="px-4 py-3 font-medium">Defense Policy</th>
                  <th className="px-4 py-3 font-medium">Enabled</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {rulesQuery.rules.map((rule) => {
                  const contractMeta = contractMap.get(rule.contractId);
                  const isToggling = togglingId === rule.id;
                  const isDeleting = deletingId === rule.id;

                  return (
                    <tr
                      key={rule.id}
                      className="transition-colors hover:bg-surface-elevated/40"
                    >
                      {/* Rule Name & Target Contract */}
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-foreground">
                          {rule.name}
                        </p>
                        <Link
                          href={`/dashboard/contracts/${contractMeta?.id ?? rule.contractId}`}
                          className="font-ledger mt-0.5 inline-block text-[11px] text-soroban hover:underline"
                        >
                          {contractMeta
                            ? `${contractMeta.name} (${shortenAddress(rule.contractId, 4, 4)})`
                            : shortenAddress(rule.contractId, 6, 4)}
                        </Link>
                      </td>

                      {/* Detector Type */}
                      <td className="px-4 py-3.5">
                        <span
                          className={`font-ledger inline-flex items-center rounded border px-2 py-0.5 text-[10px] font-semibold ${getDetectorBadgeClass(
                            rule.type
                          )}`}
                        >
                          {rule.type}
                        </span>
                      </td>

                      {/* Severity */}
                      <td className="px-4 py-3.5">
                        <SeverityBadge severity={rule.severity} />
                      </td>

                      {/* Threshold / Window */}
                      <td className="font-ledger px-4 py-3.5 text-[11px] text-muted-foreground">
                        <div>
                          {rule.threshold !== undefined
                            ? String(rule.threshold)
                            : "Default"}
                        </div>
                        {rule.windowSeconds !== undefined && (
                          <div className="text-[10px] text-muted-foreground/80">
                            {rule.windowSeconds}s window
                          </div>
                        )}
                      </td>

                      {/* Defense Policy */}
                      <td className="px-4 py-3.5">
                        {rule.actionPolicy?.enabled ? (
                          <span
                            className={`font-ledger inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-semibold ${
                              rule.actionPolicy.mode === "ACTIVE"
                                ? "border-critical/40 bg-critical/10 text-critical"
                                : "border-warning/40 bg-warning/10 text-warning"
                            }`}
                          >
                            <ShieldAlert className="h-3 w-3" />
                            <span>{rule.actionPolicy.mode}</span>
                          </span>
                        ) : (
                          <span className="font-ledger text-[11px] text-muted-foreground">
                            Alert Only
                          </span>
                        )}
                      </td>

                      {/* Quick Enable / Disable Switch */}
                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={rule.enabled}
                          aria-label={`Toggle rule ${rule.name}`}
                          disabled={!canWrite || isToggling}
                          onClick={() => void handleToggleRule(rule)}
                          title={
                            canWrite
                              ? rule.enabled
                                ? "Disable rule"
                                : "Enable rule"
                              : "Requires write:rules scope"
                          }
                          className="inline-flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <span
                            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
                              rule.enabled
                                ? "border-healthy/50 bg-healthy/25"
                                : "border-border bg-obsidian"
                            }`}
                          >
                            <span
                              className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform ${
                                rule.enabled
                                  ? "translate-x-4 bg-healthy"
                                  : "translate-x-0.5 bg-muted-foreground"
                              }`}
                            />
                          </span>
                          <span
                            className={`font-ledger text-[10px] font-semibold ${
                              rule.enabled
                                ? "text-healthy"
                                : "text-muted-foreground"
                            }`}
                          >
                            {isToggling
                              ? "Saving..."
                              : rule.enabled
                                ? "ON"
                                : "OFF"}
                          </span>
                        </button>
                      </td>

                      {/* Delete Action */}
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          disabled={!canWrite || isDeleting}
                          onClick={() => setPendingDelete(rule)}
                          aria-label={`Delete rule ${rule.name}`}
                          title={
                            canWrite
                              ? "Delete anomaly rule"
                              : "Requires write:rules scope"
                          }
                          className="inline-flex items-center justify-center rounded-md border border-border bg-obsidian p-1.5 text-muted-foreground transition-colors hover:border-critical/40 hover:bg-critical/10 hover:text-critical disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isDeleting ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                        </button>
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
            {meta.total.toLocaleString("en-US")} rules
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

      {/* Delete Rule Confirmation Modal */}
      {pendingDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-rule-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/80 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-xl border border-critical/40 bg-card p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-critical/40 bg-critical/15 text-critical">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h3
                  id="delete-rule-title"
                  className="text-base font-semibold text-foreground"
                >
                  Delete Anomaly Rule?
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Watchtower will stop evaluating{" "}
                  <strong className="text-foreground">
                    {pendingDelete.name}
                  </strong>{" "}
                  (
                  <code className="font-ledger text-soroban">
                    {pendingDelete.type}
                  </code>
                  ) immediately.
                </p>
              </div>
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
                    Deleting...
                  </>
                ) : (
                  "Delete Rule"
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
      {/* Create Rule Builder Modal */}
      {isBuilderOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="rule-builder-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-obsidian/80 p-4 backdrop-blur-xs"
        >
          <div className="my-8 w-full max-w-2xl overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
            <div className="flex items-center justify-between border-b border-border bg-obsidian/80 px-5 py-4">
              <div>
                <h3
                  id="rule-builder-modal-title"
                  className="text-sm font-semibold text-foreground"
                >
                  Create Anomaly Detection Rule
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  Configure detector parameters and bind notification channels
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsBuilderOpen(false)}
                aria-label="Close rule builder"
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-surface-elevated hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5">
              <RuleBuilderForm
                defaultContractId={
                  contractFilter === "ALL" ? "" : contractFilter
                }
                onSuccess={() => setIsBuilderOpen(false)}
                onCancel={() => setIsBuilderOpen(false)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
