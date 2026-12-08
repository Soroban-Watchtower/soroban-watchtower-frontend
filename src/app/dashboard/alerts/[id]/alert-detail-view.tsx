"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Code2,
  Coins,
  Copy,
  ExternalLink,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import { DeliveryTimeline } from "@/components/alerts/DeliveryTimeline";
import { SeverityBadge } from "@/components/alerts/SeverityBadge";
import { useAlert } from "@/hooks/use-alerts";
import { isApiError } from "@/lib/api-client";
import {
  copyToClipboard,
  formatStroops,
  formatUtcTimestamp,
  shortenAddress,
} from "@/lib/formatters";
import {
  getAccountExplorerUrl,
  getContractExplorerUrl,
  getTransactionExplorerUrl,
} from "@/lib/stellar-explorer";
import { useAuthStore } from "@/store/auth-store";
import { useStreamStore } from "@/store/stream-store";
import type { AlertPayload } from "@/types/api";

export interface AlertDetailViewProps {
  id: string;
}

interface ExtractedSacTransfer {
  symbol: string;
  amountStroops: string;
  from?: string;
  to?: string;
  assetIssuer?: string;
}

function extractSacTransfer(
  metadata?: Record<string, unknown>
): ExtractedSacTransfer | null {
  if (!metadata) return null;

  const nested =
    (metadata.sacTransfer as Record<string, unknown> | undefined) ??
    (metadata.transfer as Record<string, unknown> | undefined) ??
    metadata;

  const rawAmount =
    nested.amountStroops ?? nested.amount ?? nested.valueStroops;
  if (rawAmount === undefined || rawAmount === null) return null;

  const amountStr = String(rawAmount).trim();
  if (!/^-?\d+$/.test(amountStr)) return null;

  const symbol =
    (typeof nested.assetCode === "string" && nested.assetCode.trim()) ||
    (typeof nested.symbol === "string" && nested.symbol.trim()) ||
    (typeof nested.asset === "string" && nested.asset.trim()) ||
    "XLM";

  return {
    symbol,
    amountStroops: amountStr,
    from: typeof nested.from === "string" ? nested.from : undefined,
    to: typeof nested.to === "string" ? nested.to : undefined,
    assetIssuer:
      typeof nested.assetIssuer === "string" ? nested.assetIssuer : undefined,
  };
}

export function AlertDetailView({ id }: AlertDetailViewProps) {
  const defaultNetwork = useAuthStore((state) => state.network);
  const liveAlertFallback = useStreamStore((state) =>
    state.alerts.find((item) => item.id === id)
  );

  const alertQuery = useAlert(id);
  const alert: AlertPayload | undefined = alertQuery.data ?? liveAlertFallback;

  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [jsonViewMode, setJsonViewMode] = useState<"metadata" | "full">(
    "metadata"
  );

  const sacTransfer = useMemo(
    () => extractSacTransfer(alert?.metadata),
    [alert?.metadata]
  );

  async function handleCopy(label: string, value: string): Promise<void> {
    const ok = await copyToClipboard(value);
    if (ok) {
      setCopiedField(label);
      toast.success(`Copied ${label}`);
      setTimeout(() => {
        setCopiedField((curr) => (curr === label ? null : curr));
      }, 1_500);
    } else {
      toast.error(`Failed to copy ${label}`);
    }
  }

  const network = alert?.network ?? defaultNetwork;
  const formattedJson = useMemo(() => {
    const payload =
      jsonViewMode === "metadata" ? (alert?.metadata ?? {}) : (alert ?? {});
    return JSON.stringify(payload, null, 2);
  }, [jsonViewMode, alert]);

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 lg:flex-row lg:items-start">
        <div className="space-y-2">
          <Link
            href="/dashboard/alerts"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-soroban"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Alerts Feed</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            {alert && <SeverityBadge severity={alert.severity} />}
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              {alert?.title ?? `Alert ${shortenAddress(id, 8, 6)}`}
            </h2>
            {alert?.actionStatus && (
              <span className="font-ledger inline-flex items-center gap-1 rounded border border-warning/40 bg-warning/10 px-2 py-0.5 text-[10px] font-semibold text-warning">
                <ShieldAlert className="h-3 w-3" />
                <span>DEFENDER: {alert.actionStatus}</span>
              </span>
            )}
          </div>

          {alert?.summary && (
            <p className="max-w-3xl text-xs leading-relaxed text-muted-foreground">
              {alert.summary}
            </p>
          )}

          <div className="font-ledger flex flex-wrap items-center gap-3 pt-1 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <span>ID: {id}</span>
              <button
                type="button"
                onClick={() => void handleCopy("Alert ID", id)}
                aria-label="Copy alert ID"
                className="rounded p-0.5 hover:text-foreground"
              >
                {copiedField === "Alert ID" ? (
                  <Check className="h-3 w-3 text-healthy" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </button>
            </span>

            {alert?.ledger !== undefined && (
              <span>Ledger #{alert.ledger.toLocaleString("en-US")}</span>
            )}

            {alert?.createdAt && (
              <span>{formatUtcTimestamp(alert.createdAt)}</span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {alert?.txHash && (
            <a
              href={getTransactionExplorerUrl(alert.txHash, network)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-soroban px-3.5 py-2 text-xs font-semibold text-obsidian transition-colors hover:bg-soroban/90"
            >
              <span>Inspect Tx on Stellar Expert</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}

          <button
            type="button"
            onClick={() => void alertQuery.refetch()}
            disabled={alertQuery.isFetching}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-foreground hover:border-soroban/40 hover:bg-surface-elevated disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-soroban ${
                alertQuery.isFetching ? "animate-spin" : ""
              }`}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Error State */}
      {alertQuery.error && !alert && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-critical/40 bg-critical/10 p-4 text-xs"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-critical" />
          <div className="space-y-0.5">
            <p className="font-semibold text-foreground">
              Failed to load alert forensics
            </p>
            <p className="text-muted-foreground">
              {isApiError(alertQuery.error)
                ? (alertQuery.error.detail ?? alertQuery.error.title)
                : alertQuery.error.message}
            </p>
          </div>
        </div>
      )}

      {/* Forensic Summary Cards */}
      {alert && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {/* Contract & Rule Context */}
          <div className="rounded-xl border border-border bg-card p-5 text-xs">
            <p className="font-ledger text-[10px] uppercase tracking-wider text-muted-foreground">
              Monitored Contract
            </p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <Link
                href={`/dashboard/contracts/${alert.contractId}`}
                className="font-semibold text-foreground hover:text-soroban hover:underline"
              >
                {alert.contractName ?? shortenAddress(alert.contractId, 8, 6)}
              </Link>
              <a
                href={getContractExplorerUrl(alert.contractId, network)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] text-soroban hover:underline"
              >
                <span>Explorer</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div className="font-ledger mt-2 flex items-center gap-1.5 break-all rounded-md border border-border bg-obsidian px-2.5 py-1.5 text-[11px] text-soroban">
              <span className="flex-1">{alert.contractId}</span>
              <button
                type="button"
                onClick={() =>
                  void handleCopy("Contract ID", alert.contractId)
                }
                aria-label="Copy contract ID"
                className="shrink-0 text-muted-foreground hover:text-foreground"
              >
                {copiedField === "Contract ID" ? (
                  <Check className="h-3.5 w-3.5 text-healthy" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
            {alert.ruleName && (
              <p className="mt-2.5 text-[11px] text-muted-foreground">
                Triggered Rule:{" "}
                <strong className="text-foreground">{alert.ruleName}</strong>
              </p>
            )}
          </div>

          {/* Decoded SAC Transfer Card */}
          <div className="rounded-xl border border-border bg-card p-5 text-xs">
            <div className="flex items-center justify-between">
              <p className="font-ledger text-[10px] uppercase tracking-wider text-muted-foreground">
                Decoded SAC Transfer
              </p>
              <Coins className="h-4 w-4 text-soroban" />
            </div>

            {sacTransfer ? (
              <div className="mt-2 space-y-2">
                <p className="font-ledger text-2xl font-bold text-foreground">
                  {formatStroops(
                    sacTransfer.amountStroops,
                    sacTransfer.symbol
                  )}
                </p>
                <p className="font-ledger text-[11px] text-muted-foreground">
                  Raw stroops: {sacTransfer.amountStroops}
                </p>
                {(sacTransfer.from || sacTransfer.to) && (
                  <div className="font-ledger flex flex-wrap items-center gap-1.5 rounded-md border border-border bg-obsidian px-2.5 py-1.5 text-[11px]">
                    {sacTransfer.from && (
                      <a
                        href={getAccountExplorerUrl(sacTransfer.from, network)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-soroban hover:underline"
                      >
                        {shortenAddress(sacTransfer.from, 6, 4)}
                      </a>
                    )}
                    <ArrowRight className="h-3 w-3 text-muted-foreground" />
                    {sacTransfer.to && (
                      <a
                        href={getAccountExplorerUrl(sacTransfer.to, network)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-soroban hover:underline"
                      >
                        {shortenAddress(sacTransfer.to, 6, 4)}
                      </a>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-3 space-y-1.5">
                {alert.matchedValue !== undefined ? (
                  <>
                    <p className="font-ledger text-xl font-bold text-foreground">
                      {String(alert.matchedValue)}
                    </p>
                    {alert.thresholdValue !== undefined && (
                      <p className="font-ledger text-[11px] text-muted-foreground">
                        Threshold: {String(alert.thresholdValue)}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="text-muted-foreground">
                    No SAC transfer payload attached to this anomaly.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Transaction & Active Defense Forensics */}
          <div className="rounded-xl border border-border bg-card p-5 text-xs md:col-span-2 xl:col-span-1">
            <p className="font-ledger text-[10px] uppercase tracking-wider text-muted-foreground">
              Transaction &amp; Circuit Breaker
            </p>
            <div className="mt-2 space-y-2.5">
              {alert.txHash ? (
                <div>
                  <span className="text-[11px] text-muted-foreground">
                    Triggering Transaction
                  </span>
                  <div className="font-ledger mt-1 flex items-center justify-between gap-2 rounded-md border border-border bg-obsidian px-2.5 py-1.5 text-[11px] text-soroban">
                    <a
                      href={getTransactionExplorerUrl(alert.txHash, network)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      <span>{shortenAddress(alert.txHash, 10, 8)}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopy("Tx Hash", alert.txHash ?? "")
                      }
                      aria-label="Copy transaction hash"
                      className="text-muted-foreground hover:text-foreground"
                    >
                      {copiedField === "Tx Hash" ? (
                        <Check className="h-3.5 w-3.5 text-healthy" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">
                  No triggering transaction hash attached.
                </p>
              )}

              {alert.actionTxHash && (
                <div>
                  <span className="text-[11px] text-muted-foreground">
                    Defender Response Transaction
                  </span>
                  <div className="font-ledger mt-1 flex items-center justify-between gap-2 rounded-md border border-warning/35 bg-warning/10 px-2.5 py-1.5 text-[11px] text-warning">
                    <a
                      href={getTransactionExplorerUrl(
                        alert.actionTxHash,
                        network
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      <span>{shortenAddress(alert.actionTxHash, 10, 8)}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <span>{alert.actionStatus}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delivery Status Timeline */}
      <DeliveryTimeline
        deliveries={alert?.deliveries ?? []}
        isLoading={alertQuery.isLoading && !alert}
      />

      {/* Full Alert Metadata JSON Viewer */}
      <section
        aria-label="Alert metadata JSON"
        className="overflow-hidden rounded-xl border border-border bg-card"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-obsidian/70 px-5 py-3">
          <div className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-soroban" />
            <h3 className="text-sm font-semibold text-foreground">
              Forensic Metadata JSON
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg border border-border bg-obsidian p-0.5">
              <button
                type="button"
                onClick={() => setJsonViewMode("metadata")}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${
                  jsonViewMode === "metadata"
                    ? "bg-soroban text-obsidian"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Metadata
              </button>
              <button
                type="button"
                onClick={() => setJsonViewMode("full")}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${
                  jsonViewMode === "full"
                    ? "bg-soroban text-obsidian"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Full Payload
              </button>
            </div>

            <button
              type="button"
              onClick={() => void handleCopy("Alert JSON", formattedJson)}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground hover:border-soroban/40 hover:bg-surface-elevated"
            >
              {copiedField === "Alert JSON" ? (
                <>
                  <Check className="h-3.5 w-3.5 text-healthy" />
                  <span className="text-healthy">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-soroban" />
                  <span>Copy JSON</span>
                </>
              )}
            </button>
          </div>
        </div>

        <pre className="font-ledger max-h-[460px] overflow-auto bg-obsidian p-5 text-xs leading-relaxed text-foreground/95">
          <code>{formattedJson}</code>
        </pre>
      </section>
    </div>
  );
}
