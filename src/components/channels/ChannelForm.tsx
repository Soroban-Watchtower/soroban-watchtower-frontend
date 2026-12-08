"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertTriangle, Loader2, Lock, Plus } from "lucide-react";
import { CHANNEL_PROVIDER_META } from "@/components/channels/ChannelTypeBadge";
import { Button } from "@/components/ui/button";
import { useCreateChannel } from "@/hooks/use-channels";
import { isApiError } from "@/lib/api-client";
import { channelTypeSchema, severitySchema } from "@/lib/validators";
import type { ChannelType, NotificationChannel } from "@/types/api";

const PROVIDERS: ChannelType[] = [
  "DISCORD",
  "SLACK",
  "TELEGRAM",
  "PAGERDUTY",
  "WEBHOOK",
];

const channelFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Channel name must be at least 2 characters.")
      .max(80, "Channel name must be 80 characters or fewer."),
    type: channelTypeSchema,
    minSeverity: severitySchema,
    webhookUrl: z.string().trim().optional(),
    botToken: z.string().trim().optional(),
    chatId: z.string().trim().optional(),
    routingKey: z.string().trim().optional(),
    hmacSecret: z.string().trim().optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.type === "DISCORD" ||
      data.type === "SLACK" ||
      data.type === "WEBHOOK"
    ) {
      if (!data.webhookUrl || !/^https?:\/\/.+/i.test(data.webhookUrl)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["webhookUrl"],
          message: "Enter a valid https:// webhook destination URL.",
        });
      }
    }

    if (data.type === "TELEGRAM") {
      if (!data.botToken || data.botToken.length < 10) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["botToken"],
          message: "Enter a valid Telegram Bot API token.",
        });
      }
      if (!data.chatId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["chatId"],
          message: "Enter the target Telegram chat or channel ID.",
        });
      }
    }

    if (data.type === "PAGERDUTY") {
      if (!data.routingKey || data.routingKey.length < 16) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["routingKey"],
          message: "Enter a valid PagerDuty Events v2 routing key.",
        });
      }
    }
  });

type ChannelFormValues = z.infer<typeof channelFormSchema>;

export interface ChannelFormProps {
  defaultType?: ChannelType;
  onSuccess?: (channel: NotificationChannel) => void;
  onCancel?: () => void;
}

export function ChannelForm({
  defaultType = "DISCORD",
  onSuccess,
  onCancel,
}: ChannelFormProps) {
  const createChannel = useCreateChannel();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<ChannelFormValues>({
    resolver: zodResolver(channelFormSchema),
    defaultValues: {
      name: "",
      type: defaultType,
      minSeverity: "HIGH",
      webhookUrl: "",
      botToken: "",
      chatId: "",
      routingKey: "",
      hmacSecret: "",
    },
  });

  const selectedType = useWatch({ control, name: "type" });
  const selectedSeverity = useWatch({ control, name: "minSeverity" });

  async function onSubmit(values: ChannelFormValues): Promise<void> {
    setSubmitError(null);

    let config: Record<string, unknown> = {};
    switch (values.type) {
      case "DISCORD":
      case "SLACK":
        config = { webhookUrl: values.webhookUrl };
        break;
      case "TELEGRAM":
        config = {
          botToken: values.botToken,
          chatId: values.chatId,
        };
        break;
      case "PAGERDUTY":
        config = { routingKey: values.routingKey };
        break;
      case "WEBHOOK":
        config = {
          url: values.webhookUrl,
          ...(values.hmacSecret ? { hmacSecret: values.hmacSecret } : {}),
        };
        break;
    }

    try {
      const created = await createChannel.mutateAsync({
        name: values.name,
        type: values.type,
        enabled: true,
        minSeverity: values.minSeverity,
        config,
      });
      onSuccess?.(created);
    } catch (err) {
      setSubmitError(
        isApiError(err) ? (err.detail ?? err.title) : "Failed to create channel."
      );
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-critical/40 bg-critical/10 p-3 text-xs"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-critical" />
          <p className="text-foreground">{submitError}</p>
        </div>
      )}

      {/* Provider Selector Grid */}
      <div className="space-y-1.5">
        <span className="block text-xs font-medium text-foreground">
          War-Room Provider
        </span>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {PROVIDERS.map((provider) => {
            const meta = CHANNEL_PROVIDER_META[provider];
            const Icon = meta.icon;
            const isSelected = selectedType === provider;

            return (
              <button
                key={provider}
                type="button"
                onClick={() => setValue("type", provider)}
                className={`flex flex-col items-center gap-1.5 rounded-lg border p-2.5 text-center transition-colors ${
                  isSelected
                    ? "border-soroban bg-soroban/10 text-foreground"
                    : "border-border bg-obsidian text-muted-foreground hover:border-soroban/30 hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="text-[11px] font-medium">{meta.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Channel Name & Min Severity */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="channel-name"
            className="block text-xs font-medium text-foreground"
          >
            Destination Name
          </label>
          <input
            id="channel-name"
            type="text"
            placeholder="e.g. Security War Room"
            className="w-full rounded-lg border border-input bg-obsidian px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
            {...register("name")}
          />
          {errors.name && (
            <p className="text-xs text-critical">{errors.name.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-foreground">
            Minimum Severity
          </span>
          <div className="grid grid-cols-4 gap-1 rounded-lg border border-border bg-obsidian p-1">
            {(["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const).map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setValue("minSeverity", sev)}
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

      {/* Provider-Specific Secret Inputs */}
      {(selectedType === "DISCORD" ||
        selectedType === "SLACK" ||
        selectedType === "WEBHOOK") && (
        <div className="space-y-1.5">
          <label
            htmlFor="channel-webhookUrl"
            className="block text-xs font-medium text-foreground"
          >
            {selectedType === "DISCORD"
              ? "Discord Webhook URL"
              : selectedType === "SLACK"
                ? "Slack Incoming Webhook URL"
                : "HTTPS Webhook Endpoint URL"}
          </label>
          <input
            id="channel-webhookUrl"
            type="password"
            autoComplete="off"
            placeholder={
              selectedType === "DISCORD"
                ? "https://discord.com/api/webhooks/..."
                : selectedType === "SLACK"
                  ? "https://hooks.slack.com/services/..."
                  : "https://ops.example.com/watchtower/alerts"
            }
            className="font-ledger w-full rounded-lg border border-input bg-obsidian px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/50 focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
            {...register("webhookUrl")}
          />
          {errors.webhookUrl && (
            <p className="text-xs text-critical">{errors.webhookUrl.message}</p>
          )}
        </div>
      )}

      {selectedType === "WEBHOOK" && (
        <div className="space-y-1.5">
          <label
            htmlFor="channel-hmacSecret"
            className="block text-xs font-medium text-foreground"
          >
            HMAC-SHA256 Signing Secret{" "}
            <span className="font-normal text-muted-foreground">
              (optional, sent via X-Watchtower-Signature)
            </span>
          </label>
          <input
            id="channel-hmacSecret"
            type="password"
            autoComplete="off"
            placeholder="whsec_xxxxxxxxxxxxxxxx"
            className="font-ledger w-full rounded-lg border border-input bg-obsidian px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/50 focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
            {...register("hmacSecret")}
          />
        </div>
      )}

      {selectedType === "TELEGRAM" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="channel-botToken"
              className="block text-xs font-medium text-foreground"
            >
              Telegram Bot Token
            </label>
            <input
              id="channel-botToken"
              type="password"
              autoComplete="off"
              placeholder="123456789:AAH..."
              className="font-ledger w-full rounded-lg border border-input bg-obsidian px-3 py-2 text-xs text-foreground focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
              {...register("botToken")}
            />
            {errors.botToken && (
              <p className="text-xs text-critical">{errors.botToken.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="channel-chatId"
              className="block text-xs font-medium text-foreground"
            >
              Chat / Channel ID
            </label>
            <input
              id="channel-chatId"
              type="text"
              placeholder="-1001234567890"
              className="font-ledger w-full rounded-lg border border-input bg-obsidian px-3 py-2 text-xs text-foreground focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
              {...register("chatId")}
            />
            {errors.chatId && (
              <p className="text-xs text-critical">{errors.chatId.message}</p>
            )}
          </div>
        </div>
      )}

      {selectedType === "PAGERDUTY" && (
        <div className="space-y-1.5">
          <label
            htmlFor="channel-routingKey"
            className="block text-xs font-medium text-foreground"
          >
            PagerDuty Events v2 Routing Key
          </label>
          <input
            id="channel-routingKey"
            type="password"
            autoComplete="off"
            placeholder="32-character integration routing key"
            className="font-ledger w-full rounded-lg border border-input bg-obsidian px-3 py-2 text-xs text-foreground focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
            {...register("routingKey")}
          />
          {errors.routingKey && (
            <p className="text-xs text-critical">{errors.routingKey.message}</p>
          )}
        </div>
      )}

      {/* AES-256-GCM Encryption Notice */}
      <div className="flex items-center gap-2 rounded-lg border border-healthy/25 bg-healthy/5 px-3 py-2 text-[11px] text-muted-foreground">
        <Lock className="h-3.5 w-3.5 shrink-0 text-healthy" />
        <span>
          Destination secrets are encrypted at rest with{" "}
          <strong className="text-foreground">AES-256-GCM</strong> and are
          never returned in plaintext after creation.
        </span>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={createChannel.isPending}
          >
            Cancel
          </Button>
        )}
        <Button
          type="submit"
          disabled={createChannel.isPending}
          className="bg-soroban text-obsidian hover:bg-soroban/90"
        >
          {createChannel.isPending ? (
            <>
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              Saving Channel...
            </>
          ) : (
            <>
              <Plus className="mr-1.5 h-4 w-4" />
              Add Channel
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
