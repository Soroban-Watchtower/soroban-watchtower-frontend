"use client";

import { useEffect } from "react";
import { BellRing, X } from "lucide-react";
import { ChannelForm } from "@/components/channels/ChannelForm";
import type { ChannelType, NotificationChannel } from "@/types/api";

export interface AddChannelModalProps {
  open: boolean;
  onClose: () => void;
  defaultType?: ChannelType;
  onCreated?: (channel: NotificationChannel) => void;
}

/**
 * Reusable modal wrapping the type-aware war-room `ChannelForm`
 * (Discord, Slack, Telegram, PagerDuty, and HMAC Webhook).
 */
export function AddChannelModal({
  open,
  onClose,
  defaultType = "DISCORD",
  onCreated,
}: AddChannelModalProps) {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-channel-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-obsidian/80 p-4 backdrop-blur-xs"
    >
      <div className="my-8 w-full max-w-xl overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-border bg-obsidian/80 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-soroban/30 bg-soroban/10 text-soroban">
              <BellRing className="h-4 w-4" />
            </div>
            <div>
              <h3
                id="add-channel-modal-title"
                className="text-sm font-semibold text-foreground"
              >
                Add War-Room Notification Channel
              </h3>
              <p className="text-[11px] text-muted-foreground">
                Discord, Slack, Telegram, PagerDuty, or HMAC-signed Webhook
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close add channel modal"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-surface-elevated hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Type-Aware Provider Form */}
        <div className="p-5">
          <ChannelForm
            defaultType={defaultType}
            onSuccess={(channel) => {
              onCreated?.(channel);
              onClose();
            }}
            onCancel={onClose}
          />
        </div>
      </div>
    </div>
  );
}
