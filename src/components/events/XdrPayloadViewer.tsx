"use client";

import { useEffect, useState } from "react";
import {
  Binary,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  ExternalLink,
  Loader2,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { SacTransferRow } from "@/components/events/SacTransferRow";
import { useEvent } from "@/hooks/use-events";
import {
  copyToClipboard,
  formatUtcTimestamp,
  shortenAddress,
} from "@/lib/formatters";
import {
  getContractExplorerUrl,
  getTransactionExplorerUrl,
} from "@/lib/stellar-explorer";
import type { DecodedSorobanEvent, Network } from "@/types/api";

export interface XdrPayloadViewerProps {
  payload: unknown;
}

export function XdrPayloadViewer({ payload }: XdrPayloadViewerProps) {
  return (
    <pre className="font-ledger overflow-x-auto rounded-lg border border-border bg-obsidian p-4 text-xs leading-relaxed text-foreground/95">
      {JSON.stringify(payload, null, 2)}
    </pre>
  );
}

export interface XdrInspectorDrawerProps {
  event: DecodedSorobanEvent | null;
  network: Network;
  onClose: () => void;
}

/**
 * Slide-over forensic drawer displaying raw Base64 XDR and decoded ScVal
 * topics/value hydrated from `GET /api/v1/events/:id`.
 */
export function XdrInspectorDrawer({
  event,
  network,
  onClose,
}: XdrInspectorDrawerProps) {
  const detailQuery = useEvent(event?.id);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  useEffect(() => {
    if (!event) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [event, onClose]);

  if (!event) return null;

  const activeEvent = detailQuery.data ?? event;
  const effectiveNetwork = activeEvent.network ?? network;
  const decodedPayload = {
    topics: activeEvent.decodedTopics ?? activeEvent.topics,
    value: activeEvent.value,
  };
  const decodedJsonString = JSON.stringify(decodedPayload, null, 2);

  async function handleCopy(label: string, text: string): Promise<void> {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedField(label);
      toast.success(`Copied ${label}`);
      setTimeout(() => {
        setCopiedField((curr) => (curr === label ? null : curr));
      }, 1_500);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="xdr-drawer-title"
      className="fixed inset-0 z-50 flex justify-end bg-obsidian/80 backdrop-blur-xs"
    >
      <button
        type="button"
        aria-label="Close XDR inspector backdrop"
        onClick={onClose}
        className="flex-1 cursor-default"
      />

      <aside className="relative flex h-full w-full max-w-2xl flex-col border-l border-border bg-card shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-border bg-obsidian/90 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-soroban/30 bg-soroban/10 text-soroban">
              <Binary className="h-4 w-4" />
            </div>
            <div>
              <h3
                id="xdr-drawer-title"
                className="text-sm font-semibold text-foreground"
              >
                Raw Base64 XDR &amp; ScVal Inspector
              </h3>
              <p className="font-ledger text-[11px] text-muted-foreground">
                Event {shortenAddress(activeEvent.id, 8, 6)} · Ledger #
                {activeEvent.ledger.toLocaleString("en-US")}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close XDR inspector drawer"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-surface-elevated hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Drawer Content */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5 text-xs">
          {/* Metadata Summary */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-border bg-obsidian p-3">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                Contract ID
              </span>
              <div className="font-ledger mt-1 flex items-center justify-between gap-2 text-[11px] text-soroban">
                <a
                  href={getContractExplorerUrl(
                    activeEvent.contractId,
                    effectiveNetwork
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:underline"
                >
                  <span>{shortenAddress(activeEvent.contractId, 8, 6)}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
                <button
                  type="button"
                  onClick={() =>
                    void handleCopy("Contract ID", activeEvent.contractId)
                  }
                  aria-label="Copy contract ID"
                  className="text-muted-foreground hover:text-foreground"
                >
                  {copiedField === "Contract ID" ? (
                    <Check className="h-3.5 w-3.5 text-healthy" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-obsidian p-3">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                Transaction Hash
              </span>
              <div className="font-ledger mt-1 flex items-center justify-between gap-2 text-[11px] text-soroban">
                <a
                  href={getTransactionExplorerUrl(
                    activeEvent.txHash,
                    effectiveNetwork
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:underline"
                >
                  <span>{shortenAddress(activeEvent.txHash, 8, 6)}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopy("Tx Hash", activeEvent.txHash)}
                  aria-label="Copy tx hash"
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
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`font-ledger inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-semibold ${
                activeEvent.inSuccessfulContractCall
                  ? "border-healthy/40 bg-healthy/10 text-healthy"
                  : "border-critical/40 bg-critical/10 text-critical"
              }`}
            >
              {activeEvent.inSuccessfulContractCall ? (
                <CheckCircle2 className="h-3 w-3" />
              ) : (
                <XCircle className="h-3 w-3" />
              )}
              <span>
                {activeEvent.inSuccessfulContractCall
                  ? "SUCCESSFUL CALL"
                  : "FAILED CALL"}
              </span>
            </span>
            <span className="font-ledger rounded border border-border bg-obsidian px-2 py-0.5 text-[10px] uppercase text-muted-foreground">
              Type: {activeEvent.eventType}
            </span>
            <span className="font-ledger text-[11px] text-muted-foreground">
              {formatUtcTimestamp(
                activeEvent.timestamp ?? activeEvent.ledgerClosedAt
              )}
            </span>
          </div>

          {activeEvent.sacTransfer && (
            <SacTransferRow
              transfer={activeEvent.sacTransfer}
              network={effectiveNetwork}
            />
          )}

          {/* Raw Base64 XDR Section */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-semibold text-foreground">
                <Binary className="h-4 w-4 text-soroban" />
                Raw Base64 XDR Envelope
                {detailQuery.isFetching && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                )}
              </span>
              {activeEvent.rawXdr && (
                <button
                  type="button"
                  onClick={() =>
                    void handleCopy("Base64 XDR", activeEvent.rawXdr ?? "")
                  }
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-obsidian px-2 py-1 text-[11px] font-medium text-foreground hover:border-soroban/40"
                >
                  {copiedField === "Base64 XDR" ? (
                    <>
                      <Check className="h-3 w-3 text-healthy" />
                      <span className="text-healthy">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3 text-soroban" />
                      <span>Copy XDR</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {activeEvent.rawXdr ? (
              <pre className="font-ledger max-h-48 overflow-auto break-all whitespace-pre-wrap rounded-lg border border-border bg-obsidian p-3.5 text-[11px] leading-relaxed text-warning">
                {activeEvent.rawXdr}
              </pre>
            ) : (
              <div className="rounded-lg border border-dashed border-border bg-obsidian/60 p-4 text-center text-muted-foreground">
                No raw Base64 XDR payload was stored for this event.
              </div>
            )}
          </div>

          {/* Decoded Topics & Data JSON Tree */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-semibold text-foreground">
                <Code2 className="h-4 w-4 text-soroban" />
                Decoded ScVal Topics &amp; Data
              </span>
              <button
                type="button"
                onClick={() => void handleCopy("Decoded JSON", decodedJsonString)}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-obsidian px-2 py-1 text-[11px] font-medium text-foreground hover:border-soroban/40"
              >
                {copiedField === "Decoded JSON" ? (
                  <>
                    <Check className="h-3 w-3 text-healthy" />
                    <span className="text-healthy">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3 text-soroban" />
                    <span>Copy JSON</span>
                  </>
                )}
              </button>
            </div>
            <XdrPayloadViewer payload={decodedPayload} />
          </div>
        </div>
      </aside>
    </div>
  );
}
