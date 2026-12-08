"use client";

import { useState, type KeyboardEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  BellRing,
  Check,
  Loader2,
  Plus,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { ChannelTypeBadge } from "@/components/channels/ChannelTypeBadge";
import {
  ActionPolicyEditor,
  DEFAULT_ACTION_POLICY_DRAFT,
  type ActionPolicyDraft,
} from "@/components/rules/ActionPolicyEditor";
import { Button } from "@/components/ui/button";
import { useContracts } from "@/hooks/use-contracts";
import { useCreateRule } from "@/hooks/use-rules";
import { apiClient, isApiError } from "@/lib/api-client";
import { formatStroops, shortenAddress } from "@/lib/formatters";
import { contractIdSchema, severitySchema } from "@/lib/validators";
import type {
  AnomalyRule,
  NotificationChannel,
  ResponseActionPolicy,
} from "@/types/api";

const SUPPORTED_DETECTORS = [
  "LARGE_VALUE_TRANSFER",
  "RAPID_DRAIN",
  "EMERGENCY_PAUSE",
  "FAILED_TX_BURST",
] as const;

type SupportedDetector = (typeof SUPPORTED_DETECTORS)[number];

const STROOPS_DIGITS_REGEX = /^\d+$/;

const ruleBuilderSchema = z
  .object({
    contractId: contractIdSchema,
    name: z
      .string()
      .trim()
      .min(2, "Rule name must be at least 2 characters.")
      .max(100, "Rule name must be 100 characters or fewer."),
    type: z.enum(SUPPORTED_DETECTORS),
    severity: severitySchema,
    enabled: z.boolean(),
    previewSymbol: z.enum(["XLM", "USDC"]),
    // LARGE_VALUE_TRANSFER & RAPID_DRAIN (absolute mode)
    thresholdStroops: z.string().trim().optional(),
    // RAPID_DRAIN & FAILED_TX_BURST
    windowSeconds: z.number().int().optional(),
    rapidDrainMode: z.enum(["threshold", "reserve"]),
    baselineReserveStroops: z.string().trim().optional(),
    maxDrainPercent: z.number().min(1).max(100).optional(),
    // EMERGENCY_PAUSE
    pauseTopics: z.array(z.string().trim().min(1)).optional(),
    // FAILED_TX_BURST
    burstThreshold: z.number().int().optional(),
    // Multi-select channel binding
    channelIds: z.array(z.string()),
  })
  .superRefine((data, ctx) => {
    if (data.type === "LARGE_VALUE_TRANSFER") {
      if (
        !data.thresholdStroops ||
        !STROOPS_DIGITS_REGEX.test(data.thresholdStroops) ||
        data.thresholdStroops === "0"
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["thresholdStroops"],
          message: "Enter a positive integer threshold in stroops.",
        });
      }
    }

    if (data.type === "RAPID_DRAIN") {
      if (!data.windowSeconds || data.windowSeconds < 10) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["windowSeconds"],
          message: "Window must be at least 10 seconds.",
        });
      }
      if (data.rapidDrainMode === "threshold") {
        if (
          !data.thresholdStroops ||
          !STROOPS_DIGITS_REGEX.test(data.thresholdStroops) ||
          data.thresholdStroops === "0"
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["thresholdStroops"],
            message: "Enter a positive drain threshold in stroops.",
          });
        }
      } else {
        if (
          !data.baselineReserveStroops ||
          !STROOPS_DIGITS_REGEX.test(data.baselineReserveStroops) ||
          data.baselineReserveStroops === "0"
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["baselineReserveStroops"],
            message: "Enter a positive baseline reserve in stroops.",
          });
        }
        if (
          data.maxDrainPercent === undefined ||
          Number.isNaN(data.maxDrainPercent) ||
          data.maxDrainPercent <= 0 ||
          data.maxDrainPercent > 100
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["maxDrainPercent"],
            message: "Max drain percent must be between 1 and 100.",
          });
        }
      }
    }

    if (data.type === "EMERGENCY_PAUSE") {
      if (!data.pauseTopics || data.pauseTopics.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["pauseTopics"],
          message: "Add at least one Soroban pause topic.",
        });
      }
    }

    if (data.type === "FAILED_TX_BURST") {
      if (
        data.windowSeconds === undefined ||
        Number.isNaN(data.windowSeconds) ||
        data.windowSeconds < 10
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["windowSeconds"],
          message: "windowSeconds must be at least 10 seconds.",
        });
      }
      if (
        data.burstThreshold === undefined ||
        Number.isNaN(data.burstThreshold) ||
        data.burstThreshold < 1
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["burstThreshold"],
          message: "burstThreshold must be at least 1 failed transaction.",
        });
      }
    }
  });

type RuleBuilderValues = z.infer<typeof ruleBuilderSchema>;

export interface RuleBuilderFormProps {
  /** Optional pre-selected C... contract ID. */
  defaultContractId?: string;
  onSuccess?: (rule: AnomalyRule) => void;
  onCancel?: () => void;
}

export function RuleBuilderForm({
  defaultContractId = "",
  onSuccess,
  onCancel,
}: RuleBuilderFormProps) {
  const contractsQuery = useContracts({ limit: 100 });
  const channelsQuery = useQuery({
    queryKey: ["channels", "rule-builder"],
    queryFn: () =>
      apiClient.getPaginated<NotificationChannel>("/api/v1/channels", {
        params: { limit: 100 },
      }),
  });
  const createRule = useCreateRule();

  const [topicDraft, setTopicDraft] = useState("");
  const [actionPolicy, setActionPolicy] = useState<ActionPolicyDraft>(
    DEFAULT_ACTION_POLICY_DRAFT
  );
  const [policyErrors, setPolicyErrors] = useState<{
    functionName?: string;
    maxResourceFee?: string;
    cooldownSeconds?: string;
  }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<RuleBuilderValues>({
    resolver: zodResolver(ruleBuilderSchema),
    defaultValues: {
      contractId: defaultContractId,
      name: "",
      type: "LARGE_VALUE_TRANSFER",
      severity: "HIGH",
      enabled: true,
      previewSymbol: "USDC",
      thresholdStroops: "100000000000", // 10,000.00
      windowSeconds: 60,
      rapidDrainMode: "threshold",
      baselineReserveStroops: "5000000000000", // 500,000.00
      maxDrainPercent: 15,
      pauseTopics: ["pause", "emergency_pause"],
      burstThreshold: 10,
      channelIds: [],
    },
  });

  const detectorType = useWatch({ control, name: "type" });
  const previewSymbol = useWatch({ control, name: "previewSymbol" });
  const thresholdStroops = useWatch({ control, name: "thresholdStroops" }) ?? "";
  const baselineReserveStroops =
    useWatch({ control, name: "baselineReserveStroops" }) ?? "";
  const rapidDrainMode = useWatch({ control, name: "rapidDrainMode" });
  const pauseTopics = useWatch({ control, name: "pauseTopics" }) ?? [];
  const selectedChannelIds = useWatch({ control, name: "channelIds" }) ?? [];
  const selectedSeverity = useWatch({ control, name: "severity" });

  function addPauseTopic(): void {
    const cleaned = topicDraft.trim();
    if (!cleaned) return;
    if (!pauseTopics.includes(cleaned)) {
      setValue("pauseTopics", [...pauseTopics, cleaned], {
        shouldValidate: true,
      });
    }
    setTopicDraft("");
  }

  function removePauseTopic(topic: string): void {
    setValue(
      "pauseTopics",
      pauseTopics.filter((item) => item !== topic),
      { shouldValidate: true }
    );
  }

  function handleTopicKeyDown(e: KeyboardEvent<HTMLInputElement>): void {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addPauseTopic();
    }
  }

  function toggleChannel(channelId: string): void {
    const exists = selectedChannelIds.includes(channelId);
    const next = exists
      ? selectedChannelIds.filter((id) => id !== channelId)
      : [...selectedChannelIds, channelId];
    setValue("channelIds", next, { shouldValidate: true });
  }

  async function onSubmit(values: RuleBuilderValues): Promise<void> {
    setSubmitError(null);
    setPolicyErrors({});

    let resolvedActionPolicy: ResponseActionPolicy | undefined;
    if (actionPolicy.enabled) {
      const nextPolicyErrors: {
        functionName?: string;
        maxResourceFee?: string;
        cooldownSeconds?: string;
      } = {};

      if (!actionPolicy.functionName.trim()) {
        nextPolicyErrors.functionName = "Function name is required (e.g. pause).";
      }
      if (
        !STROOPS_DIGITS_REGEX.test(actionPolicy.maxResourceFee.trim()) ||
        actionPolicy.maxResourceFee.trim() === "0"
      ) {
        nextPolicyErrors.maxResourceFee =
          "Enter a positive integer max resource fee in stroops.";
      }
      if (
        actionPolicy.cooldownSeconds < 0 ||
        actionPolicy.cooldownSeconds > 86_400
      ) {
        nextPolicyErrors.cooldownSeconds =
          "Cooldown must be between 0 and 86,400 seconds.";
      }

      if (Object.keys(nextPolicyErrors).length > 0) {
        setPolicyErrors(nextPolicyErrors);
        return;
      }

      resolvedActionPolicy = {
        enabled: true,
        mode: actionPolicy.simulationOnly ? "DRY_RUN" : "ACTIVE",
        actionType:
          actionPolicy.functionName.trim() === "pause"
            ? "PAUSE_CONTRACT"
            : "CUSTOM_INVOCATION",
        targetContractId: values.contractId,
        functionName: actionPolicy.functionName.trim(),
        maxResourceFee: actionPolicy.maxResourceFee.trim(),
        simulationOnly: actionPolicy.simulationOnly,
        minSeverity: values.severity,
        cooldownSeconds: actionPolicy.cooldownSeconds,
      };
    }

    let config: Record<string, unknown> = {};
    let windowSeconds: number | undefined;
    let threshold: string | number | undefined;

    switch (values.type) {
      case "LARGE_VALUE_TRANSFER": {
        threshold = values.thresholdStroops;
        config = {
          threshold: values.thresholdStroops,
          assetSymbol: values.previewSymbol,
        };
        break;
      }
      case "RAPID_DRAIN": {
        windowSeconds = values.windowSeconds;
        if (values.rapidDrainMode === "threshold") {
          threshold = values.thresholdStroops;
          config = {
            windowSeconds: values.windowSeconds,
            threshold: values.thresholdStroops,
          };
        } else {
          config = {
            windowSeconds: values.windowSeconds,
            baselineReserve: values.baselineReserveStroops,
            maxDrainPercent: values.maxDrainPercent,
          };
        }
        break;
      }
      case "EMERGENCY_PAUSE": {
        config = {
          pauseTopics: values.pauseTopics ?? [],
        };
        break;
      }
      case "FAILED_TX_BURST": {
        windowSeconds = values.windowSeconds;
        threshold = values.burstThreshold;
        config = {
          windowSeconds: values.windowSeconds,
          burstThreshold: values.burstThreshold,
        };
        break;
      }
    }

    try {
      const created = await createRule.mutateAsync({
        contractId: values.contractId,
        name: values.name,
        type: values.type,
        severity: values.severity,
        enabled: values.enabled,
        windowSeconds,
        threshold,
        config,
        channelIds:
          values.channelIds.length > 0 ? values.channelIds : undefined,
        actionPolicy: resolvedActionPolicy,
      });
      onSuccess?.(created);
    } catch (err) {
      setSubmitError(
        isApiError(err) ? (err.detail ?? err.title) : "Failed to create rule."
      );
    }
  }

  const channels = channelsQuery.data?.data ?? [];

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-critical/40 bg-critical/10 p-3 text-xs"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-critical" />
          <p className="text-foreground">{submitError}</p>
        </div>
      )}

      {/* Target Contract & Rule Name */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="rule-contractId"
            className="block text-xs font-medium text-foreground"
          >
            Target Soroban Contract
          </label>
          <select
            id="rule-contractId"
            className="font-ledger w-full rounded-lg border border-input bg-obsidian px-3 py-2 text-xs text-foreground focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
            {...register("contractId")}
          >
            <option value="">Select a monitored contract...</option>
            {contractsQuery.contracts.map((c) => (
              <option key={c.id} value={c.contractId}>
                {c.name} ({shortenAddress(c.contractId, 4, 4)})
              </option>
            ))}
          </select>
          {errors.contractId && (
            <p className="text-xs text-critical">{errors.contractId.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="rule-name"
            className="block text-xs font-medium text-foreground"
          >
            Rule Name
          </label>
          <input
            id="rule-name"
            type="text"
            placeholder="e.g. Vault Rapid Drain Guard"
            className="w-full rounded-lg border border-input bg-obsidian px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
            {...register("name")}
          />
          {errors.name && (
            <p className="text-xs text-critical">{errors.name.message}</p>
          )}
        </div>
      </div>

      {/* Detector Type & Severity */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="rule-type"
            className="block text-xs font-medium text-foreground"
          >
            Detector Type
          </label>
          <select
            id="rule-type"
            className="font-ledger w-full rounded-lg border border-input bg-obsidian px-3 py-2 text-xs text-foreground focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
            {...register("type")}
          >
            {SUPPORTED_DETECTORS.map((det: SupportedDetector) => (
              <option key={det} value={det}>
                {det}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-foreground">
            Alert Severity
          </span>
          <div className="grid grid-cols-4 gap-1 rounded-lg border border-border bg-obsidian p-1">
            {(["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const).map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setValue("severity", sev)}
                className={`font-ledger rounded-md py-1.5 text-[10px] font-semibold transition-colors ${
                  selectedSeverity === sev
                    ? sev === "CRITICAL"
                      ? "bg-critical text-white"
                      : sev === "HIGH" || sev === "MEDIUM"
                        ? "bg-warning text-obsidian"
                        : "bg-soroban text-obsidian"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {sev}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Dynamic Detector-Specific Parameter Panel */}
      <div className="space-y-4 rounded-xl border border-border bg-obsidian/70 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-soroban" />
            <h4 className="font-ledger text-xs font-semibold text-foreground">
              {detectorType} Parameters
            </h4>
          </div>
          {(detectorType === "LARGE_VALUE_TRANSFER" ||
            detectorType === "RAPID_DRAIN") && (
            <div className="flex items-center gap-1 rounded-md border border-border bg-card p-0.5">
              {(["USDC", "XLM"] as const).map((sym) => (
                <button
                  key={sym}
                  type="button"
                  onClick={() => setValue("previewSymbol", sym)}
                  className={`font-ledger rounded px-2 py-0.5 text-[10px] font-semibold ${
                    previewSymbol === sym
                      ? "bg-soroban text-obsidian"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {sym}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 1. LARGE_VALUE_TRANSFER */}
        {detectorType === "LARGE_VALUE_TRANSFER" && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="lvt-threshold"
                className="text-xs font-medium text-foreground"
              >
                Transfer Threshold (stroops · 7 decimals)
              </label>
              <span className="font-ledger rounded border border-soroban/30 bg-soroban/10 px-2 py-0.5 text-[11px] text-soroban">
                Preview: {formatStroops(thresholdStroops, previewSymbol)}
              </span>
            </div>
            <input
              id="lvt-threshold"
              type="text"
              inputMode="numeric"
              placeholder="100000000000"
              className="font-ledger w-full rounded-lg border border-input bg-card px-3 py-2 text-xs text-foreground focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
              {...register("thresholdStroops")}
            />
            {errors.thresholdStroops && (
              <p className="text-xs text-critical">
                {errors.thresholdStroops.message}
              </p>
            )}
          </div>
        )}

        {/* 2. RAPID_DRAIN */}
        {detectorType === "RAPID_DRAIN" && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="rd-window"
                  className="block text-xs font-medium text-foreground"
                >
                  Sliding Window (seconds)
                </label>
                <input
                  id="rd-window"
                  type="number"
                  min={10}
                  max={86400}
                  className="font-ledger w-full rounded-lg border border-input bg-card px-3 py-2 text-xs text-foreground focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
                  {...register("windowSeconds", { valueAsNumber: true })}
                />
                {errors.windowSeconds && (
                  <p className="text-xs text-critical">
                    {errors.windowSeconds.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-foreground">
                  Drain Detection Mode
                </span>
                <div className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-card p-1">
                  <button
                    type="button"
                    onClick={() => setValue("rapidDrainMode", "threshold")}
                    className={`rounded-md py-1.5 text-[11px] font-medium ${
                      rapidDrainMode === "threshold"
                        ? "bg-soroban text-obsidian"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Absolute Threshold
                  </button>
                  <button
                    type="button"
                    onClick={() => setValue("rapidDrainMode", "reserve")}
                    className={`rounded-md py-1.5 text-[11px] font-medium ${
                      rapidDrainMode === "reserve"
                        ? "bg-soroban text-obsidian"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Reserve %
                  </button>
                </div>
              </div>
            </div>

            {rapidDrainMode === "threshold" ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="rd-threshold"
                    className="text-xs font-medium text-foreground"
                  >
                    Cumulative Drain Threshold (stroops)
                  </label>
                  <span className="font-ledger rounded border border-warning/30 bg-warning/10 px-2 py-0.5 text-[11px] text-warning">
                    Preview: {formatStroops(thresholdStroops, previewSymbol)}
                  </span>
                </div>
                <input
                  id="rd-threshold"
                  type="text"
                  inputMode="numeric"
                  className="font-ledger w-full rounded-lg border border-input bg-card px-3 py-2 text-xs text-foreground focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
                  {...register("thresholdStroops")}
                />
                {errors.thresholdStroops && (
                  <p className="text-xs text-critical">
                    {errors.thresholdStroops.message}
                  </p>
                )}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="rd-baseline"
                      className="text-xs font-medium text-foreground"
                    >
                      Baseline Reserve (stroops)
                    </label>
                    <span className="font-ledger text-[10px] text-soroban">
                      {formatStroops(baselineReserveStroops, previewSymbol)}
                    </span>
                  </div>
                  <input
                    id="rd-baseline"
                    type="text"
                    inputMode="numeric"
                    className="font-ledger w-full rounded-lg border border-input bg-card px-3 py-2 text-xs text-foreground focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
                    {...register("baselineReserveStroops")}
                  />
                  {errors.baselineReserveStroops && (
                    <p className="text-xs text-critical">
                      {errors.baselineReserveStroops.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="rd-max-percent"
                    className="block text-xs font-medium text-foreground"
                  >
                    Max Drain Percent (1–100%)
                  </label>
                  <input
                    id="rd-max-percent"
                    type="number"
                    min={1}
                    max={100}
                    step={0.5}
                    className="font-ledger w-full rounded-lg border border-input bg-card px-3 py-2 text-xs text-foreground focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
                    {...register("maxDrainPercent", { valueAsNumber: true })}
                  />
                  {errors.maxDrainPercent && (
                    <p className="text-xs text-critical">
                      {errors.maxDrainPercent.message}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 3. EMERGENCY_PAUSE */}
        {detectorType === "EMERGENCY_PAUSE" && (
          <div className="space-y-2.5">
            <label
              htmlFor="ep-topic-input"
              className="block text-xs font-medium text-foreground"
            >
              Custom Pause Topics (press Enter to add)
            </label>
            <div className="flex gap-2">
              <input
                id="ep-topic-input"
                type="text"
                value={topicDraft}
                onChange={(e) => setTopicDraft(e.target.value)}
                onKeyDown={handleTopicKeyDown}
                placeholder="e.g. circuit_break, halt_withdrawals"
                className="font-ledger flex-1 rounded-lg border border-input bg-card px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
              />
              <Button
                type="button"
                variant="outline"
                onClick={addPauseTopic}
                className="shrink-0"
              >
                <Plus className="mr-1 h-3.5 w-3.5" />
                Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {pauseTopics.map((topic) => (
                <span
                  key={topic}
                  className="font-ledger inline-flex items-center gap-1.5 rounded-md border border-soroban/35 bg-soroban/10 px-2.5 py-1 text-[11px] text-soroban"
                >
                  <span>{topic}</span>
                  <button
                    type="button"
                    onClick={() => removePauseTopic(topic)}
                    aria-label={`Remove topic ${topic}`}
                    className="rounded hover:text-foreground"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
            {errors.pauseTopics && (
              <p className="text-xs text-critical">
                {errors.pauseTopics.message}
              </p>
            )}
          </div>
        )}

        {/* 4. FAILED_TX_BURST */}
        {detectorType === "FAILED_TX_BURST" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="ftb-window"
                className="block text-xs font-medium text-foreground"
              >
                Window Seconds (&ge; 10)
              </label>
              <input
                id="ftb-window"
                type="number"
                min={10}
                max={86400}
                className="font-ledger w-full rounded-lg border border-input bg-card px-3 py-2 text-xs text-foreground focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
                {...register("windowSeconds", { valueAsNumber: true })}
              />
              {errors.windowSeconds && (
                <p className="text-xs text-critical">
                  {errors.windowSeconds.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="ftb-burst"
                className="block text-xs font-medium text-foreground"
              >
                Burst Threshold (&ge; 1 failed tx)
              </label>
              <input
                id="ftb-burst"
                type="number"
                min={1}
                className="font-ledger w-full rounded-lg border border-input bg-card px-3 py-2 text-xs text-foreground focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
                {...register("burstThreshold", { valueAsNumber: true })}
              />
              {errors.burstThreshold && (
                <p className="text-xs text-critical">
                  {errors.burstThreshold.message}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Multi-Select Notification Channel Binding (channelIds) */}
      <div className="space-y-2.5 rounded-xl border border-border bg-obsidian/70 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BellRing className="h-4 w-4 text-soroban" />
            <h4 className="text-xs font-semibold text-foreground">
              Alert Channel Bindings
            </h4>
          </div>
          <span className="font-ledger text-[11px] text-muted-foreground">
            {selectedChannelIds.length} selected
          </span>
        </div>

        {channelsQuery.isLoading ? (
          <div className="h-12 animate-pulse rounded-lg bg-surface-elevated/60" />
        ) : channels.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No notification channels configured yet. Rules will still emit live
            SSE alerts and can be bound to channels later.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {channels.map((channel) => {
              const isSelected = selectedChannelIds.includes(channel.id);
              return (
                <button
                  key={channel.id}
                  type="button"
                  onClick={() => toggleChannel(channel.id)}
                  aria-pressed={isSelected}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                    isSelected
                      ? "border-soroban bg-soroban/10 text-foreground"
                      : "border-border bg-card text-muted-foreground hover:border-soroban/30 hover:text-foreground"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        isSelected
                          ? "border-soroban bg-soroban text-obsidian"
                          : "border-border bg-obsidian"
                      }`}
                    >
                      {isSelected && <Check className="h-3 w-3" />}
                    </span>
                    <span className="truncate font-medium">{channel.name}</span>
                  </div>
                  <ChannelTypeBadge type={channel.type} />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Automated Action Policy Editor (Optional Collapsible) */}
      <ActionPolicyEditor
        value={actionPolicy}
        onChange={setActionPolicy}
        errors={policyErrors}
      />

      {/* Form Actions */}
      <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={createRule.isPending}
          >
            Cancel
          </Button>
        )}
        <Button
          type="submit"
          disabled={createRule.isPending}
          className="bg-soroban text-obsidian hover:bg-soroban/90"
        >
          {createRule.isPending ? (
            <>
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              Creating Rule...
            </>
          ) : (
            <>
              <Plus className="mr-1.5 h-4 w-4" />
              Create Anomaly Rule
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
