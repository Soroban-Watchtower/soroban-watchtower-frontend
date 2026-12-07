import { ChannelType } from "@/types/api";

export interface ChannelTypeBadgeProps {
  type: ChannelType;
}

export function ChannelTypeBadge({ type }: ChannelTypeBadgeProps) {
  return (
    <span className="rounded-full border border-zinc-700 px-2 py-0.5 text-xs uppercase tracking-wide text-zinc-200">
      {type}
    </span>
  );
}
