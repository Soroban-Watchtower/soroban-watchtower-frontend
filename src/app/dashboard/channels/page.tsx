import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Notification Channels",
};

export default function ChannelsPage() {
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">
        Notification Channels
      </h1>
      <p className="text-sm text-zinc-400">
        Configure Discord, Slack, Telegram, PagerDuty, and custom Webhook destinations.
      </p>
    </section>
  );
}
