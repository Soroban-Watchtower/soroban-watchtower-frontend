"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Code2,
  Container,
  Copy,
  Radio,
  Terminal,
} from "lucide-react";
import { toast } from "sonner";
import { copyToClipboard } from "@/lib/formatters";

interface QuickstartTab {
  id: "docker" | "curl" | "sse";
  label: string;
  filename: string;
  language: string;
  icon: typeof Container;
  summary: string;
  code: string;
}

const QUICKSTART_TABS: QuickstartTab[] = [
  {
    id: "docker",
    label: "Docker Compose",
    filename: "docker-compose.yml",
    language: "YAML",
    icon: Container,
    summary:
      "Boot the full Watchtower stack (API, XDR ingestion worker, and PostgreSQL) locally or on your VPC in under 60 seconds.",
    code: `services:
  watchtower:
    image: ghcr.io/soroban-watchtower/backend:latest
    ports:
      - "4000:4000"
    environment:
      DATABASE_URL: postgres://watchtower:secret@postgres:5432/watchtower
      SOROBAN_RPC_URL: https://soroban-testnet.stellar.org
      STELLAR_NETWORK: TESTNET
      API_KEY_AUTH_ENABLED: "true"
      MASTER_API_KEY: sb_live_replace_with_secure_key
    depends_on:
      - postgres

  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: watchtower
      POSTGRES_PASSWORD: secret
      POSTGRES_DB: watchtower`,
  },
  {
    id: "curl",
    label: "REST API cURL",
    filename: "register-contract.sh",
    language: "BASH",
    icon: Terminal,
    summary:
      "Register a Soroban contract for real-time surveillance and verify Guardian circuit-breaker readiness via REST.",
    code: `# 1. Register a Soroban contract for monitoring
curl -X POST http://localhost:4000/api/v1/contracts \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: sb_live_your_scoped_key" \\
  -d '{
    "contractId": "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
    "name": "Soroban Liquidity Vault",
    "network": "TESTNET",
    "tags": ["vault", "sac-usdc"]
  }'

# 2. Verify Active Defender status
curl -H "x-api-key: sb_live_your_scoped_key" \\
  http://localhost:4000/api/v1/defender/status`,
  },
  {
    id: "sse",
    label: "SSE EventSource JS",
    filename: "watchtower-stream.ts",
    language: "TS",
    icon: Radio,
    summary:
      "Subscribe to sub-second CRITICAL alerts and automated defensive_action frames using native browser or Node EventSource.",
    code: `const stream = new EventSource(
  "http://localhost:4000/api/v1/stream/alerts" +
    "?api_key=sb_live_your_scoped_key&severity=CRITICAL"
);

stream.addEventListener("alert", (event) => {
  const alert = JSON.parse(event.data);
  console.error("[CRITICAL ALERT]", alert.title, alert.contractId);
});

stream.addEventListener("defensive_action", (event) => {
  const action = JSON.parse(event.data);
  console.warn("[CIRCUIT BREAKER]", action.status, action.txHash);
});`,
  },
];

export function QuickstartSection() {
  const [activeTabId, setActiveTabId] = useState<QuickstartTab["id"]>("docker");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeTab =
    QUICKSTART_TABS.find((tab) => tab.id === activeTabId) ?? QUICKSTART_TABS[0];

  async function handleCopy(tab: QuickstartTab): Promise<void> {
    const ok = await copyToClipboard(tab.code);
    if (ok) {
      setCopiedId(tab.id);
      toast.success(`Copied ${tab.label} snippet`);
      setTimeout(() => {
        setCopiedId((current) => (current === tab.id ? null : current));
      }, 2_000);
    } else {
      toast.error("Failed to copy snippet to clipboard");
    }
  }

  return (
    <section className="border-b border-border/80 bg-obsidian py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="font-ledger text-xs font-semibold uppercase tracking-widest text-soroban">
              Developer Quickstart
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Self-Host &amp; Connect Your Protocol in Under 2 Minutes
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Deploy on your own infrastructure with full custody of Guardian
              keys, or integrate Watchtower&apos;s REST &amp; SSE APIs directly
              into your existing incident-response workflows.
            </p>
          </div>
          <Link
            href="/docs"
            className="inline-flex items-center gap-1.5 self-start text-xs font-semibold text-soroban hover:underline sm:self-auto"
          >
            <Code2 className="h-4 w-4" />
            <span>Full OpenAPI &amp; Quickstart Docs</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Tabbed Code Container */}
        <div className="mt-10 overflow-hidden rounded-xl border border-border bg-card shadow-xl">
          {/* Tab Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-obsidian/90 px-4 py-3">
            <div
              role="tablist"
              aria-label="Quickstart code examples"
              className="flex flex-wrap items-center gap-1.5"
            >
              {QUICKSTART_TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = tab.id === activeTab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTabId(tab.id)}
                    className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      isActive
                        ? "bg-soroban text-obsidian"
                        : "text-muted-foreground hover:bg-surface-elevated hover:text-foreground"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              <span className="font-ledger hidden text-[11px] text-muted-foreground sm:inline">
                {activeTab.filename} · {activeTab.language}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(activeTab)}
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-soroban/40 hover:bg-surface-elevated"
              >
                {copiedId === activeTab.id ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-healthy" />
                    <span className="text-healthy">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-soroban" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Summary Strip */}
          <div className="border-b border-border/60 bg-surface-elevated/40 px-4 py-2.5 text-xs text-muted-foreground">
            {activeTab.summary}
          </div>

          {/* Code Panel */}
          <pre className="font-ledger overflow-x-auto bg-obsidian p-5 text-xs leading-relaxed text-foreground/95">
            <code>{activeTab.code}</code>
          </pre>
        </div>
      </div>
    </section>
  );
}
