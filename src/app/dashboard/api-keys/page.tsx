import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "API Keys",
};

export default function ApiKeysPage() {
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">
        RBAC API Key Management
      </h1>
      <p className="text-sm text-zinc-400">
        Issue, inspect, and revoke scoped API keys for Watchtower access.
      </p>
    </section>
  );
}
