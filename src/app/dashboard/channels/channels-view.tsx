"use client";

import { useState } from "react";
import {
  AlertTriangle,
  BellRing,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { SeverityBadge } from "@/components/alerts/SeverityBadge";
import { ChannelForm } from "@/components/channels/ChannelForm";
import {
  CHANNEL_PROVIDER_META,
  ChannelTypeBadge,
} from "@/components/channels/ChannelTypeBadge";
import { Button } from "@/components/ui/button";
import { useChannels, useDeleteChannel } from "@/hooks/use-channels";
import { isApiError } from "@/lib/api-client";
import { formatUtcTimestamp } from "@/lib/formatters";
import { useHasScope } from "@/store/auth-store";
import type { ChannelType, NotificationChannel } from "@/types/api";

const PROVIDER_FILTERS: Array<"ALL" | ChannelType> = [
  "ALL",
  "DISCORD",
  "SLACK",
  "TELEGRAM",
  "PAGERDUTY",
  "WEBHOOK",
];

/**
 * Safely render masked channel destination text. The backend encrypts
 * secrets with AES-256-GCM at rest and returns redacted/masked summaries.
 */
function getMaskedDestination(channel: NotificationChannel): string {
  const cfg = channel.config ?? {};
  const explicitMasked =
    (typeof cfg.maskedDestination === "string" && cfg.maskedDestination) ||
    (typeof cfg.maskedUrl === "string" && cfg.maskedUrl) ||
    (typeof cfg.destination === "string" && cfg.destination);

  if (explicitMasked) return explicitMasked;

  const rawUrl =
    (typeof cfg.webhookUrl === "string" && cfg.webhookUrl) ||
    (typeof cfg.url === "string" && cfg.url);
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      return `${parsed.origin}/••••••••`;
    } catch {
      return "https://••••••••";
    }
  }

  if (channel.type === "TELEGRAM" && typeof cfg.chatId === "string") {
    return `chat:${cfg.chatId} · token:••••••••`;
  }

  if (channel.type === "PAGERDUTY") {
    return "events.pagerduty.com · routingKey:••••••••";
  }

  return "Encrypted destination (AES-256-GCM)";
}

export function ChannelsView() {
  const canWrite = useHasScope("write:channels");

  const [typeFilter, setTypeFilter] = useState<"ALL" | ChannelType>("ALL");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] =
    useState<NotificationChannel | null>(null);

  const channelsQuery = useChannels({
    type: typeFilter === "ALL" ? undefined : typeFilter,
    limit: 100,
  });

  const deleteChannel = useDeleteChannel();

  async function handleConfirmDelete(): Promise<void> {
    if (!pendingDelete) return;
    setDeletingId(pendingDelete.id);
    try {
      await deleteChannel.mutateAsync(pendingDelete.id);
      setPendingDelete(null);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            War-Room Notification Channels
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Manage Discord, Slack, Telegram, PagerDuty, and HMAC Webhook
            destinations for anomaly alert dispatch.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void channelsQuery.refetch()}
            disabled={channelsQuery.isFetching}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-foreground transition-colors hover:border-soroban/40 hover:bg-surface-elevated disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-soroban ${
                channelsQuery.isFetching ? "animate-spin" : ""
              }`}
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            disabled={!canWrite}
            onClick={() => setIsAddOpen(true)}
            title={
              canWrite
                ? "Add a war-room notification channel"
                : "Requires write:channels scope"
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-soroban px-3.5 py-2 text-xs font-semibold text-obsidian transition-colors hover:bg-soroban/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Channel</span>
          </button>
        </div>
      </div>

      {/* AES-256-GCM Security Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-healthy/30 bg-healthy/5 px-4 py-3 text-xs">
        <div className="flex items-center gap-2.5 text-foreground">
          <ShieldCheck className="h-4 w-4 shrink-0 text-healthy" />
          <span>
            All webhook URLs, bot tokens, routing keys, and HMAC secrets are{" "}
            <strong>encrypted at rest with AES-256-GCM</strong> and masked in
            API responses.
          </span>
        </div>
        <span className="font-ledger rounded border border-healthy/35 bg-obsidian px-2 py-0.5 text-[10px] font-semibold text-healthy">
          AES-256-GCM
        </span>
      </div>

      {/* Provider Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {PROVIDER_FILTERS.map((provider) => (
          <button
            key={provider}
            type="button"
            onClick={() => setTypeFilter(provider)}
            className={`font-ledger rounded-md border px-2.5 py-1 text-[10px] font-semibold transition-colors ${
              typeFilter === provider
                ? "border-soroban bg-soroban/15 text-soroban"
                : "border-border bg-card text-muted-foreground hover:border-soroban/30 hover:text-foreground"
            }`}
          >
            {provider === "ALL"
              ? "ALL PROVIDERS"
              : CHANNEL_PROVIDER_META[provider].label.toUpperCase()}
          </button>
        ))}
      </div>

      {/* Error State */}
      {channelsQuery.error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-critical/40 bg-critical/10 p-4 text-xs"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-critical" />
          <div className="space-y-0.5">
            <p className="font-semibold text-foreground">
              Failed to load notification channels
            </p>
            <p className="text-muted-foreground">
              {isApiError(channelsQuery.error)
                ? (channelsQuery.error.detail ?? channelsQuery.error.title)
                : channelsQuery.error.message}
            </p>
          </div>
        </div>
      )}

      {/* Channels Grid */}
      {channelsQuery.isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-44 animate-pulse rounded-xl bg-surface-elevated/60"
            />
          ))}
        </div>
      ) : channelsQuery.channels.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-soroban/30 bg-soroban/10 text-soroban">
            <BellRing className="h-5 w-5" />
          </div>
          <h3 className="mt-4 text-sm font-semibold text-foreground">
            No notification channels configured
          </h3>
          <p className="mt-1 max-w-md text-xs text-muted-foreground">
            Connect Discord, Slack, Telegram, PagerDuty, or an HMAC-signed
            Webhook to route Watchtower anomaly alerts to your security war
            room.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {channelsQuery.channels.map((channel) => {
            const meta = CHANNEL_PROVIDER_META[channel.type];
            const Icon = meta.icon;
            const isDeleting = deletingId === channel.id;

            return (
              <article
                key={channel.id}
                className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 transition-colors hover:border-soroban/35"
              >
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${meta.iconBoxClass}`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-foreground">
                          {channel.name}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <ChannelTypeBadge type={channel.type} />
                          {channel.minSeverity && (
                            <SeverityBadge severity={channel.minSeverity} />
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canWrite || isDeleting}
                      onClick={() => setPendingDelete(channel)}
                      aria-label={`Delete channel ${channel.name}`}
                      title={
                        canWrite
                          ? "Delete notification channel"
                          : "Requires write:channels scope"
                      }
                      className="rounded-md border border-border bg-obsidian p-1.5 text-muted-foreground transition-colors hover:border-critical/40 hover:bg-critical/10 hover:text-critical disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isDeleting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>

                  {/* Masked Destination Box */}
                  <div className="rounded-lg border border-border bg-obsidian px-3 py-2">
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                      <span className="font-ledger uppercase tracking-wider">
                        Masked Destination
                      </span>
                      <span className="inline-flex items-center gap-1 text-healthy">
                        <Lock className="h-3 w-3" />
                        <span>Encrypted</span>
                      </span>
                    </div>
                    <p className="font-ledger mt-1 truncate text-[11px] text-foreground/90">
                      {getMaskedDestination(channel)}
                    </p>
                  </div>
                </div>

                {/* Footer Status */}
                <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3 font-ledger text-[10px] text-muted-foreground">
                  <span>
                    {channel.lastDeliveryStatus
                      ? `Last: ${channel.lastDeliveryStatus}`
                      : channel.enabled
                        ? "Status: ACTIVE"
                        : "Status: DISABLED"}
                  </span>
                  <span>{formatUtcTimestamp(channel.createdAt)}</span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add Channel Modal */}
      {isAddOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-channel-title"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-obsidian/80 p-4 backdrop-blur-xs"
        >
          <div className="my-8 w-full max-w-xl overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
            <div className="flex items-center justify-between border-b border-border bg-obsidian/80 px-5 py-4">
              <div>
                <h3
                  id="add-channel-title"
                  className="text-sm font-semibold text-foreground"
                >
                  Add War-Room Notification Channel
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  Secrets are encrypted at rest with AES-256-GCM
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                aria-label="Close add channel modal"
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-surface-elevated hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5">
              <ChannelForm
                onSuccess={() => setIsAddOpen(false)}
                onCancel={() => setIsAddOpen(false)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Delete Channel Confirmation Modal */}
      {pendingDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-channel-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/80 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-xl border border-critical/40 bg-card p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-critical/40 bg-critical/15 text-critical">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h3
                  id="delete-channel-title"
                  className="text-base font-semibold text-foreground"
                >
                  Delete Notification Channel?
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Watchtower will stop dispatching alerts to{" "}
                  <strong className="text-foreground">
                    {pendingDelete.name}
                  </strong>{" "}
                  ({CHANNEL_PROVIDER_META[pendingDelete.type].label}) and purge
                  its encrypted credentials.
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
                  "Delete Channel"
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
