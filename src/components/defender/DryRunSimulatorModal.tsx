"use client";

import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  FlaskConical,
  Loader2,
  Play,
  X,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useContracts } from "@/hooks/use-contracts";
import {
  useSimulateDefenderAction,
  type SimulateDefenderResult,
} from "@/hooks/use-defender";
import { isApiError } from "@/lib/api-client";
import { formatStroops, shortenAddress } from "@/lib/formatters";
import {
  contractIdSchema,
  isValidContractId,
  networkSchema,
} from "@/lib/validators";
import { useAuthStore } from "@/store/auth-store";

const FUNCTION_PRESETS = ["pause", "freeze", "emergency_halt"] as const;

const dryRunFormSchema = z.object({
  contractId: contractIdSchema,
  functionName: z
    .string()
    .trim()
    .min(1, "Function name is required (e.g. pause or freeze).")
    .max(64, "Function name must be 64 characters or fewer."),
  network: networkSchema,
  argsJson: z
    .string()
    .trim()
    .refine((raw) => {
      if (!raw) return true;
      try {
        const parsed: unknown = JSON.parse(raw);
        return Array.isArray(parsed);
      } catch {
        return false;
      }
    }, "Args must be a valid JSON array (e.g. [] or [\"G...\"])."),
});

type DryRunFormValues = z.infer<typeof dryRunFormSchema>;

export interface DryRunSimulatorModalProps {
  open: boolean;
  onClose: () => void;
  defaultContractId?: string;
}

export function DryRunSimulatorModal({
  open,
  onClose,
  defaultContractId = "",
}: DryRunSimulatorModalProps) {
  const defaultNetwork = useAuthStore((state) => state.network);
  const contractsQuery = useContracts({ limit: 100 });
  const simulateAction = useSimulateDefenderAction();

  const [simResult, setSimResult] = useState<SimulateDefenderResult | null>(
    null
  );
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors },
  } = useForm<DryRunFormValues>({
    resolver: zodResolver(dryRunFormSchema),
    defaultValues: {
      contractId: defaultContractId,
      functionName: "pause",
      network: defaultNetwork,
      argsJson: "[]",
    },
  });

  const watchedContractId = useWatch({ control, name: "contractId" }) ?? "";
  const watchedFunction = useWatch({ control, name: "functionName" }) ?? "";
  const watchedNetwork = useWatch({ control, name: "network" });
  const isStrKeyValid = isValidContractId(watchedContractId);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !simulateAction.isPending) {
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, simulateAction.isPending]);

  if (!open) return null;

  function handleClose(): void {
    if (simulateAction.isPending) return;
    setSimResult(null);
    setSubmitError(null);
    reset({
      contractId: defaultContractId,
      functionName: "pause",
      network: defaultNetwork,
      argsJson: "[]",
    });
    onClose();
  }

  async function onSubmit(values: DryRunFormValues): Promise<void> {
    setSubmitError(null);
    setSimResult(null);

    const parsedArgs: unknown[] = values.argsJson
      ? (JSON.parse(values.argsJson) as unknown[])
      : [];

    try {
      const result = await simulateAction.mutateAsync({
        contractId: values.contractId.trim().toUpperCase(),
        functionName: values.functionName.trim(),
        network: values.network,
        args: parsedArgs,
      });
      setSimResult(result);
    } catch (err) {
      setSubmitError(
        isApiError(err)
          ? (err.detail ?? err.title)
          : "Soroban RPC simulation request failed."
      );
    }
  }

  const minFeeStroops =
    simResult?.minResourceFeeStroops ?? simResult?.estimatedFeeStroops ?? null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dry-run-simulator-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-obsidian/80 p-4 backdrop-blur-xs"
    >
      <div className="my-8 w-full max-w-2xl overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-border bg-obsidian/80 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-soroban/30 bg-soroban/10 text-soroban">
              <FlaskConical className="h-4 w-4" />
            </div>
            <div>
              <h3
                id="dry-run-simulator-title"
                className="text-sm font-semibold text-foreground"
              >
                Circuit-Breaker Dry-Run Simulator
              </h3>
              <p className="text-[11px] text-muted-foreground">
                Pre-flight Soroban RPC simulation via{" "}
                <code className="font-ledger text-soroban">
                  POST /api/v1/defender/simulate
                </code>{" "}
                (never submits on-chain)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={simulateAction.isPending}
            aria-label="Close dry-run simulator"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-surface-elevated hover:text-foreground disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form & Live Result Body */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-5">
          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-critical/40 bg-critical/10 p-3 text-xs"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-critical" />
              <p className="text-foreground">{submitError}</p>
            </div>
          )}

          {/* Quick-pick from Monitored Contracts */}
          {contractsQuery.contracts.length > 0 && (
            <div className="space-y-1.5">
              <label
                htmlFor="sim-contract-preset"
                className="block text-xs font-medium text-muted-foreground"
              >
                Quick-Fill from Monitored Contracts
              </label>
              <select
                id="sim-contract-preset"
                value=""
                onChange={(e) => {
                  const selected = contractsQuery.contracts.find(
                    (c) => c.contractId === e.target.value
                  );
                  if (selected) {
                    setValue("contractId", selected.contractId, {
                      shouldValidate: true,
                    });
                    setValue("network", selected.network);
                  }
                }}
                className="font-ledger w-full rounded-lg border border-input bg-obsidian px-3 py-2 text-xs text-foreground focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
              >
                <option value="">Select a monitored contract...</option>
                {contractsQuery.contracts.map((c) => (
                  <option key={c.id} value={c.contractId}>
                    {c.name} ({shortenAddress(c.contractId, 6, 4)} · {c.network})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Target Contract ID (C...) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="sim-contractId"
                className="text-xs font-medium text-foreground"
              >
                Contract ID (56-char C... StrKey)
              </label>
              <span
                className={`font-ledger inline-flex items-center gap-1 text-[10px] ${
                  isStrKeyValid ? "text-healthy" : "text-muted-foreground"
                }`}
              >
                {isStrKeyValid && <CheckCircle2 className="h-3 w-3" />}
                {watchedContractId.trim().length}/56
              </span>
            </div>
            <input
              id="sim-contractId"
              type="text"
              autoComplete="off"
              spellCheck={false}
              placeholder="CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC"
              className="font-ledger w-full rounded-lg border border-input bg-obsidian px-3 py-2 text-xs uppercase text-foreground placeholder:normal-case placeholder:text-muted-foreground/50 focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
              {...register("contractId")}
            />
            {errors.contractId && (
              <p className="text-xs text-critical">
                {errors.contractId.message}
              </p>
            )}
          </div>

          {/* Function Name & Network */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="sim-functionName"
                  className="text-xs font-medium text-foreground"
                >
                  Function Name
                </label>
                <div className="flex items-center gap-1">
                  {FUNCTION_PRESETS.map((fn) => (
                    <button
                      key={fn}
                      type="button"
                      onClick={() =>
                        setValue("functionName", fn, { shouldValidate: true })
                      }
                      className={`font-ledger rounded border px-1.5 py-0.5 text-[10px] transition-colors ${
                        watchedFunction === fn
                          ? "border-soroban bg-soroban/15 text-soroban"
                          : "border-border bg-obsidian text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {fn}
                    </button>
                  ))}
                </div>
              </div>
              <input
                id="sim-functionName"
                type="text"
                placeholder="pause"
                className="font-ledger w-full rounded-lg border border-input bg-obsidian px-3 py-2 text-xs text-foreground focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
                {...register("functionName")}
              />
              {errors.functionName && (
                <p className="text-xs text-critical">
                  {errors.functionName.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-foreground">
                Target Stellar Network
              </span>
              <div className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-obsidian p-1">
                {(["TESTNET", "MAINNET"] as const).map((net) => (
                  <button
                    key={net}
                    type="button"
                    onClick={() => setValue("network", net)}
                    className={`font-ledger rounded-md py-1.5 text-xs font-semibold transition-colors ${
                      watchedNetwork === net
                        ? net === "MAINNET"
                          ? "bg-healthy text-obsidian"
                          : "bg-soroban text-obsidian"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {net}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* JSON Args */}
          <div className="space-y-1.5">
            <label
              htmlFor="sim-argsJson"
              className="block text-xs font-medium text-foreground"
            >
              Invocation Arguments (JSON Array)
            </label>
            <textarea
              id="sim-argsJson"
              rows={3}
              spellCheck={false}
              placeholder='[]'
              className="font-ledger w-full rounded-lg border border-input bg-obsidian px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/50 focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
              {...register("argsJson")}
            />
            {errors.argsJson && (
              <p className="text-xs text-critical">{errors.argsJson.message}</p>
            )}
          </div>

          {/* Simulation Result Inspector */}
          {simResult && (
            <div
              className={`space-y-3 rounded-xl border p-4 text-xs ${
                simResult.success
                  ? "border-healthy/40 bg-healthy/10"
                  : "border-critical/40 bg-critical/10"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-foreground">
                  {simResult.success ? (
                    <CheckCircle2 className="h-4 w-4 text-healthy" />
                  ) : (
                    <XCircle className="h-4 w-4 text-critical" />
                  )}
                  <span>
                    {simResult.success
                      ? "Soroban RPC Simulation PASSED"
                      : "Soroban RPC Simulation FAILED"}
                  </span>
                </div>
                <span className="font-ledger text-[11px] text-muted-foreground">
                  {simResult.functionName}()
                </span>
              </div>

              {simResult.error && (
                <p className="font-ledger rounded-lg border border-critical/30 bg-obsidian px-3 py-2 text-[11px] text-critical">
                  {simResult.error}
                </p>
              )}

              <div className="grid gap-2.5 sm:grid-cols-3">
                <div className="rounded-lg border border-border bg-obsidian px-3 py-2">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Estimated minResourceFee
                  </span>
                  <p className="font-ledger mt-0.5 text-sm font-bold text-soroban">
                    {minFeeStroops !== null
                      ? `${minFeeStroops} stroops`
                      : "—"}
                  </p>
                  {minFeeStroops !== null && (
                    <p className="font-ledger text-[10px] text-muted-foreground">
                      {formatStroops(minFeeStroops, "XLM", 5)}
                    </p>
                  )}
                </div>

                <div className="rounded-lg border border-border bg-obsidian px-3 py-2">
                  <span className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                    <Cpu className="h-3 w-3" />
                    CPU Instructions
                  </span>
                  <p className="font-ledger mt-0.5 text-sm font-semibold text-foreground">
                    {simResult.cpuInstructions !== undefined
                      ? Number(simResult.cpuInstructions).toLocaleString("en-US")
                      : "—"}
                  </p>
                </div>

                <div className="rounded-lg border border-border bg-obsidian px-3 py-2">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Memory Footprint
                  </span>
                  <p className="font-ledger mt-0.5 text-sm font-semibold text-foreground">
                    {simResult.memoryBytes !== undefined
                      ? `${Number(simResult.memoryBytes).toLocaleString("en-US")} B`
                      : "—"}
                  </p>
                </div>
              </div>

              {simResult.returnValue !== undefined && (
                <div className="rounded-lg border border-border bg-obsidian p-2.5">
                  <span className="font-ledger text-[10px] uppercase tracking-wider text-muted-foreground">
                    Return Value
                  </span>
                  <pre className="font-ledger mt-1 max-h-32 overflow-auto text-[11px] text-foreground/90">
                    {JSON.stringify(simResult.returnValue, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={simulateAction.isPending}
            >
              Close
            </Button>
            <Button
              type="submit"
              disabled={simulateAction.isPending}
              className="bg-soroban text-obsidian hover:bg-soroban/90"
            >
              {simulateAction.isPending ? (
                <>
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  Simulating via RPC...
                </>
              ) : (
                <>
                  <Play className="mr-1.5 h-3.5 w-3.5" />
                  Run Dry-Run Simulation
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
