"use client";

import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertTriangle,
  CheckCircle2,
  FileCode2,
  Loader2,
  Plus,
  Radio,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCreateContract } from "@/hooks/use-contracts";
import { isApiError } from "@/lib/api-client";
import {
  contractIdSchema,
  isValidContractId,
  networkSchema,
} from "@/lib/validators";
import { useAuthStore } from "@/store/auth-store";

const registerContractFormSchema = z.object({
  contractId: contractIdSchema,
  name: z
    .string()
    .trim()
    .min(2, "Contract name must be at least 2 characters.")
    .max(80, "Contract name must be 80 characters or fewer."),
  network: networkSchema,
  description: z
    .string()
    .trim()
    .max(280, "Description must be 280 characters or fewer.")
    .optional(),
  tagsRaw: z.string().trim().max(200).optional(),
});

type RegisterContractFormValues = z.infer<typeof registerContractFormSchema>;

export interface RegisterContractModalProps {
  open: boolean;
  onClose: () => void;
}

export function RegisterContractModal({
  open,
  onClose,
}: RegisterContractModalProps) {
  const defaultNetwork = useAuthStore((state) => state.network);
  const createContract = useCreateContract();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors },
  } = useForm<RegisterContractFormValues>({
    resolver: zodResolver(registerContractFormSchema),
    defaultValues: {
      contractId: "",
      name: "",
      network: defaultNetwork,
      description: "",
      tagsRaw: "",
    },
  });

  const watchedContractId = useWatch({ control, name: "contractId" }) ?? "";
  const watchedNetwork = useWatch({ control, name: "network" });
  const isStrKeyValid = isValidContractId(watchedContractId);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !createContract.isPending) {
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, createContract.isPending]);

  if (!open) return null;

  function handleClose(): void {
    if (createContract.isPending) return;
    setSubmitError(null);
    reset({
      contractId: "",
      name: "",
      network: defaultNetwork,
      description: "",
      tagsRaw: "",
    });
    onClose();
  }

  async function onSubmit(values: RegisterContractFormValues): Promise<void> {
    setSubmitError(null);
    const parsedTags = (values.tagsRaw ?? "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 10);

    try {
      await createContract.mutateAsync({
        contractId: values.contractId.trim().toUpperCase(),
        name: values.name.trim(),
        network: values.network,
        description: values.description?.trim() || undefined,
        tags: parsedTags.length > 0 ? parsedTags : undefined,
      });
      handleClose();
    } catch (err) {
      setSubmitError(
        isApiError(err) ? (err.detail ?? err.title) : "Failed to register contract."
      );
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="register-contract-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/80 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-border bg-obsidian/80 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-soroban/30 bg-soroban/10 text-soroban">
              <FileCode2 className="h-4 w-4" />
            </div>
            <div>
              <h3
                id="register-contract-title"
                className="text-sm font-semibold text-foreground"
              >
                Register Soroban Contract
              </h3>
              <p className="text-[11px] text-muted-foreground">
                Hot-synced into the live batched RPC poller with zero restarts
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={createContract.isPending}
            aria-label="Close register contract modal"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-surface-elevated hover:text-foreground disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Modal Body */}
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

          {/* 56-Char C... Contract ID */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="contractId"
                className="text-xs font-medium text-foreground"
              >
                Soroban Contract ID (56-char C... StrKey)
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
              id="contractId"
              type="text"
              autoComplete="off"
              spellCheck={false}
              placeholder="CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC"
              className="font-ledger w-full rounded-lg border border-input bg-obsidian px-3 py-2.5 text-xs uppercase text-foreground placeholder:normal-case placeholder:text-muted-foreground/50 focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
              {...register("contractId")}
            />
            {errors.contractId && (
              <p className="text-xs text-critical">
                {errors.contractId.message}
              </p>
            )}
          </div>

          {/* Human-Readable Name */}
          <div className="space-y-1.5">
            <label
              htmlFor="contractName"
              className="block text-xs font-medium text-foreground"
            >
              Human-Readable Name
            </label>
            <input
              id="contractName"
              type="text"
              placeholder="e.g. Mainnet USDC Liquidity Vault"
              className="w-full rounded-lg border border-input bg-obsidian px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
              {...register("name")}
            />
            {errors.name && (
              <p className="text-xs text-critical">{errors.name.message}</p>
            )}
          </div>

          {/* Network Selector */}
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-foreground">
              Stellar Network
            </span>
            <div className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-obsidian p-1">
              {(["TESTNET", "MAINNET"] as const).map((net) => {
                const isSelected = watchedNetwork === net;
                return (
                  <button
                    key={net}
                    type="button"
                    onClick={() => setValue("network", net)}
                    className={`font-ledger rounded-md py-2 text-xs font-semibold transition-colors ${
                      isSelected
                        ? net === "MAINNET"
                          ? "bg-healthy text-obsidian"
                          : "bg-soroban text-obsidian"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {net}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Tags */}
          <div className="space-y-1.5">
            <label
              htmlFor="contractTags"
              className="block text-xs font-medium text-foreground"
            >
              Tags{" "}
              <span className="font-normal text-muted-foreground">
                (optional, comma-separated)
              </span>
            </label>
            <input
              id="contractTags"
              type="text"
              placeholder="vault, sac-usdc, tier-1"
              className="font-ledger w-full rounded-lg border border-input bg-obsidian px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
              {...register("tagsRaw")}
            />
          </div>

          {/* Live Poller Sync Notice */}
          <div className="flex items-center gap-2 rounded-lg border border-soroban/25 bg-soroban/5 px-3 py-2 text-[11px] text-muted-foreground">
            <Radio className="h-3.5 w-3.5 shrink-0 text-soroban" />
            <span>
              Automatically enrolled in 5-contract batched{" "}
              <code className="font-ledger text-foreground">getEvents</code>{" "}
              polling immediately upon registration.
            </span>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={createContract.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createContract.isPending}
              className="bg-soroban text-obsidian hover:bg-soroban/90"
            >
              {createContract.isPending ? (
                <>
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  Registering...
                </>
              ) : (
                <>
                  <Plus className="mr-1.5 h-4 w-4" />
                  Register Contract
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
