import {
  CheckCircle2,
  Clock,
  RefreshCw,
  Send,
  XCircle,
} from "lucide-react";
import { ChannelTypeBadge } from "@/components/channels/ChannelTypeBadge";
import { formatUtcTimestamp } from "@/lib/formatters";
import type { AlertDeliveryLog, DeliveryStatus } from "@/types/api";

export interface DeliveryTimelineProps {
  deliveries: AlertDeliveryLog[];
  isLoading?: boolean;
}

const DELIVERY_STATUS_META: Record<
  DeliveryStatus,
  {
    badgeClass: string;
    dotClass: string;
    icon: typeof CheckCircle2;
  }
> = {
  DELIVERED: {
    badgeClass: "border-healthy/40 bg-healthy/15 text-healthy",
    dotClass: "border-healthy/50 bg-healthy/20 text-healthy",
    icon: CheckCircle2,
  },
  SENT: {
    badgeClass: "border-healthy/40 bg-healthy/15 text-healthy",
    dotClass: "border-healthy/50 bg-healthy/20 text-healthy",
    icon: CheckCircle2,
  },
  FAILED: {
    badgeClass: "border-critical/40 bg-critical/15 text-critical",
    dotClass: "border-critical/50 bg-critical/20 text-critical",
    icon: XCircle,
  },
  RETRYING: {
    badgeClass: "border-warning/40 bg-warning/15 text-warning",
    dotClass: "border-warning/50 bg-warning/20 text-warning",
    icon: RefreshCw,
  },
  PENDING: {
    badgeClass: "border-border bg-obsidian text-muted-foreground",
    dotClass: "border-border bg-obsidian text-muted-foreground",
    icon: Clock,
  },
};

function getHttpStatusClass(httpStatus: number): string {
  if (httpStatus >= 200 && httpStatus < 300) {
    return "border-healthy/35 bg-healthy/10 text-healthy";
  }
  if (httpStatus >= 400 && httpStatus < 500) {
    return "border-warning/35 bg-warning/10 text-warning";
  }
  return "border-critical/35 bg-critical/10 text-critical";
}

export function DeliveryTimeline({
  deliveries,
  isLoading = false,
}: DeliveryTimelineProps) {
  if (isLoading) {
    return (
      <div className="space-y-3 rounded-xl border border-border bg-card p-5">
        <div className="h-5 w-48 animate-pulse rounded bg-surface-elevated/60" />
        {[0, 1].map((idx) => (
          <div
            key={idx}
            className="h-16 animate-pulse rounded-lg bg-surface-elevated/60"
          />
        ))}
      </div>
    );
  }

  return (
    <section
      aria-label="Alert delivery status timeline"
      className="overflow-hidden rounded-xl border border-border bg-card"
    >
      <div className="flex items-center justify-between border-b border-border bg-obsidian/70 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Send className="h-4 w-4 text-soroban" />
          <h3 className="text-sm font-semibold text-foreground">
            Delivery Status Timeline
          </h3>
        </div>
        <span className="font-ledger text-[11px] text-muted-foreground">
          {deliveries.length} channel dispatch
          {deliveries.length === 1 ? "" : "es"}
        </span>
      </div>

      {deliveries.length === 0 ? (
        <div className="px-5 py-10 text-center text-xs text-muted-foreground">
          No external channel delivery attempts recorded for this alert yet.
        </div>
      ) : (
        <ol className="relative space-y-4 p-5">
          {deliveries.map((delivery, idx) => {
            const meta =
              DELIVERY_STATUS_META[delivery.status] ??
              DELIVERY_STATUS_META.PENDING;
            const StatusIcon = meta.icon;
            const isLast = idx === deliveries.length - 1;

            return (
              <li key={delivery.id} className="relative flex gap-3.5">
                {/* Vertical connector line */}
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className="absolute left-3.5 top-8 h-[calc(100%-0.5rem)] w-px bg-border"
                  />
                )}

                {/* Timeline Node */}
                <div
                  className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${meta.dotClass}`}
                >
                  <StatusIcon className="h-3.5 w-3.5" />
                </div>

                {/* Delivery Card */}
                <div className="flex-1 rounded-lg border border-border bg-obsidian/70 p-3.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-foreground">
                        {delivery.channelName ?? delivery.channelId}
                      </span>
                      <ChannelTypeBadge type={delivery.channelType} />
                      <span
                        className={`font-ledger rounded border px-1.5 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}
                      >
                        {delivery.status}
                      </span>
                      {typeof delivery.httpStatus === "number" && (
                        <span
                          className={`font-ledger rounded border px-1.5 py-0.5 text-[10px] font-semibold ${getHttpStatusClass(
                            delivery.httpStatus
                          )}`}
                        >
                          HTTP {delivery.httpStatus}
                        </span>
                      )}
                    </div>

                    <span className="font-ledger text-[11px] text-muted-foreground">
                      {formatUtcTimestamp(
                        delivery.sentAt ?? delivery.createdAt
                      )}
                    </span>
                  </div>

                  <div className="font-ledger mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                    <span>Attempt #{delivery.attempt}</span>
                    <span>Channel ID: {delivery.channelId}</span>
                  </div>

                  {delivery.errorMessage && (
                    <p className="font-ledger mt-2 rounded border border-critical/30 bg-critical/10 px-2.5 py-1.5 text-[11px] text-critical">
                      {delivery.errorMessage}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
