import {
  Hash,
  MessageSquare,
  Send,
  Siren,
  Webhook,
  type LucideIcon,
} from "lucide-react";
import type { ChannelType } from "@/types/api";

export interface ChannelTypeBadgeProps {
  type: ChannelType;
}

export const CHANNEL_PROVIDER_META: Record<
  ChannelType,
  {
    label: string;
    icon: LucideIcon;
    badgeClass: string;
    iconBoxClass: string;
  }
> = {
  DISCORD: {
    label: "Discord",
    icon: MessageSquare,
    badgeClass: "border-indigo-400/35 bg-indigo-500/15 text-indigo-300",
    iconBoxClass: "border-indigo-400/35 bg-indigo-500/10 text-indigo-300",
  },
  SLACK: {
    label: "Slack",
    icon: Hash,
    badgeClass: "border-healthy/35 bg-healthy/10 text-healthy",
    iconBoxClass: "border-healthy/35 bg-healthy/10 text-healthy",
  },
  TELEGRAM: {
    label: "Telegram",
    icon: Send,
    badgeClass: "border-soroban/35 bg-soroban/10 text-soroban",
    iconBoxClass: "border-soroban/35 bg-soroban/10 text-soroban",
  },
  PAGERDUTY: {
    label: "PagerDuty",
    icon: Siren,
    badgeClass: "border-critical/35 bg-critical/15 text-critical",
    iconBoxClass: "border-critical/35 bg-critical/10 text-critical",
  },
  WEBHOOK: {
    label: "HMAC Webhook",
    icon: Webhook,
    badgeClass: "border-warning/35 bg-warning/10 text-warning",
    iconBoxClass: "border-warning/35 bg-warning/10 text-warning",
  },
};

export function ChannelTypeBadge({ type }: ChannelTypeBadgeProps) {
  const meta = CHANNEL_PROVIDER_META[type];
  const Icon = meta.icon;

  return (
    <span
      className={`font-ledger inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${meta.badgeClass}`}
    >
      <Icon className="h-3 w-3" />
      <span>{meta.label}</span>
    </span>
  );
}
