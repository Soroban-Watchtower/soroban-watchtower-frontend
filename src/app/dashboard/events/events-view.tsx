"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Binary,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Pause,
  Radio,
  RefreshCw,
  Search,
} from "lucide-react";
import { SacTransferRow } from "@/components/events/SacTransferRow";
import {
  XdrInspectorDrawer,
  XdrPayloadViewer,
} from "@/components/events/XdrPayloadViewer";
import { useContracts } from "@/hooks/use-contracts";
import { useEvents } from "@/hooks/use-events";
import { isApiError } from "@/lib/api-client";
import { formatUtcTimestamp, shortenAddress } from "@/lib/formatters";
import { getTransactionExplorerUrl } from "@/lib/stellar-explorer";
import { useAuthStore } from "@/store/auth-store";
import { useStreamStore } from "@/store/stream-store";
import type { DecodedSorobanEvent } from "@/types/api";

const PAGE_SIZE = 25;

type EventTypeFilter = "ALL" | "contract" | "system" | "diagnostic";

const EVENT_TYPE_OPTIONS: EventTypeFilter[] = [
  "ALL",
  "contract",
  "system",
  "diagnostic",
];

export function EventsView() {
  const network = useAuthStore((state) => state.network);
  const liveEvents = useStreamStore((state) => state.events);
  const eventsChannelStatus = useStreamStore(
    (state) => state.channelStatus.events
  );

  const [liveTailEnabled, setLiveTailEnabled] = useState(true);
  const [contractFilter, setContractFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState<EventTypeFilter>("ALL");
  const [topicSearch, setTopicSearch] = useState("");
  const [page, setPage] = useState(1);

  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [inspectingEvent, setInspectingEvent] =
    useState<DecodedSorobanEvent | null>(null);

  const contractsQuery = useContracts({ limit: 100 });
  const trimmedSearch = topicSearch.trim();
  const isTxHashSearch = /^[a-fA-F0-9]{64}$/.test(trimmedSearch);

  const eventsQuery = useEvents({
    contractId: contractFilter === "ALL" ? undefined : contractFilter,
    eventType: typeFilter === "ALL" ? undefined : typeFilter,
    topic: trimmedSearch && !isTxHashSearch ? trimmedSearch : undefined,
    txHash: isTxHashSearch ? trimmedSearch : undefined,
    network,
    page,
    limit: PAGE_SIZE,
  });

  const liveEventIds = useMemo(
    () => new Set(liveEvents.map((e) => e.id)),
    [liveEvents]
  );

  const displayedEvents = useMemo<DecodedSorobanEvent[]>(() => {
    const historical = eventsQuery.events;
    if (!liveTailEnabled || page > 1) return historical;

    const seen = new Set<string>();
    const combined: DecodedSorobanEvent[] = [];

    for (const evt of liveEvents) {
      if (contractFilter !== "ALL" && evt.contractId !== contractFilter) {
        continue;
      }
      if (typeFilter !== "ALL" && evt.eventType !== typeFilter) {
        continue;
      }
      if (trimmedSearch) {
        const lower = trimmedSearch.toLowerCase();
        const matchesTopic = (evt.topics ?? []).some((t) =>
          t.toLowerCase().includes(lower)
        );
        const matchesTx = evt.txHash.toLowerCase().includes(lower);
        if (!matchesTopic && !matchesTx) continue;
      }
      if (seen.has(evt.id)) continue;
      seen.add(evt.id);
      combined.push(evt);
    }

    for (const evt of historical) {
      if (seen.has(evt.id)) continue;
      seen.add(evt.id);
      combined.push(evt);
    }

    return combined;
  }, [
    eventsQuery.events,
    liveEvents,
    liveTailEnabled,
    page,
    contractFilter,
    typeFilter,
    trimmedSearch,
  ]);

  function toggleExpanded(id: string): void {
    setExpandedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  }

  const meta = eventsQuery.meta;
  const totalPages = meta?.totalPages ?? 1;

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Decoded Soroban Event Explorer
            </h2>
            <span className="font-ledger inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-0.5 text-[10px] text-muted-foreground">
              <Radio
                className={`h-3 w-3 ${
                  eventsChannelStatus === "connected"
                    ? "text-healthy"
                    : eventsChannelStatus === "reconnecting"
                      ? "animate-pulse text-warning"
                      : "text-muted-foreground"
                }`}
              />
              <span>/api/v1/stream/events · {eventsChannelStatus}</span>
            </span>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Inspect decoded ScVal topics, SAC transfers, and raw Base64 XDR
            payloads across monitored contracts on{" "}
            <span className="font-ledger text-foreground">{network}</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Toggleable Live Tail Button */}
          <button
            type="button"
            onClick={() => {
              setLiveTailEnabled((prev) => !prev);
              setPage(1);
            }}
            aria-pressed={liveTailEnabled}
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
              liveTailEnabled
                ? "border-healthy/40 bg-healthy/15 text-healthy hover:bg-healthy/20"
                : "border-border bg-card text-muted-foreground hover:border-soroban/40 hover:text-foreground"
            }`}
          >
            {liveTailEnabled ? (
              <>
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-healthy opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-healthy" />
                </span>
                <span>Live Tail: ON</span>
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5 text-warning" />
                <span>Live Tail: PAUSED</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => void eventsQuery.refetch()}
            disabled={eventsQuery.isFetching}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-foreground transition-colors hover:border-soroban/40 hover:bg-surface-elevated disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-soroban ${
                eventsQuery.isFetching ? "animate-spin" : ""
              }`}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
          {/* Topic or Tx Hash Search */}
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={topicSearch}
              onChange={(e) => {
                setTopicSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by topic (transfer) or 64-char tx hash"
              className="font-ledger w-full rounded-lg border border-input bg-obsidian py-2 pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
            />
          </div>

          {/* Contract Selector */}
          <select
            aria-label="Filter events by contract"
            value={contractFilter}
            onChange={(e) => {
              setContractFilter(e.target.value);
              setPage(1);
            }}
            className="font-ledger rounded-lg border border-input bg-obsidian px-2.5 py-2 text-xs text-foreground focus:border-soroban focus:outline-none focus:ring-2 focus:ring-soroban/30"
          >
            <option value="ALL">All Contracts</option>
            {contractsQuery.contracts.map((c) => (
              <option key={c.id} value={c.contractId}>
                {c.name} ({shortenAddress(c.contractId, 4, 4)})
              </option>
            ))}
          </select>
        </div>

        {/* Event Type Pills */}
        <div className="flex items-center gap-1 rounded-lg border border-border bg-obsidian p-0.5">
          {EVENT_TYPE_OPTIONS.map((evtType) => (
            <button
              key={evtType}
              type="button"
              onClick={() => {
                setTypeFilter(evtType);
                setPage(1);
              }}
              className={`font-ledger rounded-md px-2.5 py-1 text-[10px] font-semibold uppercase transition-colors ${
                typeFilter === evtType
                  ? "bg-soroban text-obsidian"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {evtType}
            </button>
          ))}
        </div>
      </div>

      {/* Error Banner */}
      {eventsQuery.error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-critical/40 bg-critical/10 p-4 text-xs"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-critical" />
          <div className="space-y-0.5">
            <p className="font-semibold text-foreground">
              Failed to load decoded Soroban events
            </p>
            <p className="text-muted-foreground">
              {isApiError(eventsQuery.error)
                ? (eventsQuery.error.detail ?? eventsQuery.error.title)
                : eventsQuery.error.message}
            </p>
          </div>
        </div>
      )}

      {/* Expandable Events List */}
      {eventsQuery.isLoading && displayedEvents.length === 0 ? (
        <div className="space-y-2 rounded-xl border border-border bg-card p-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-16 animate-pulse rounded-lg bg-surface-elevated/60"
            />
          ))}
        </div>
      ) : displayedEvents.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-soroban/30 bg-soroban/10 text-soroban">
            <Activity className="h-5 w-5" />
          </div>
          <h3 className="mt-4 text-sm font-semibold text-foreground">
            No decoded events found
          </h3>
          <p className="mt-1 max-w-md text-xs text-muted-foreground">
            {liveTailEnabled
              ? "Live Tail is listening on /api/v1/stream/events. New Soroban contract events will stream in here automatically."
              : "Adjust your filters or enable Live Tail to stream incoming ledger events."}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <ul className="divide-y divide-border/70">
            {displayedEvents.map((evt) => {
              const isExpanded = Boolean(expandedIds[evt.id]);
              const isLive = liveEventIds.has(evt.id);
              const eventNetwork = evt.network ?? network;

              return (
                <li key={evt.id} className="transition-colors hover:bg-surface-elevated/30">
                  <div className="flex flex-col gap-3 px-4 py-3.5 lg:flex-row lg:items-center lg:justify-between">
                    {/* Left: Expand Toggle + Topics + SAC Transfer */}
                    <div className="flex min-w-0 flex-1 items-start gap-2.5">
                      <button
                        type="button"
                        onClick={() => toggleExpanded(evt.id)}
                        aria-expanded={isExpanded}
                        aria-label={
                          isExpanded
                            ? "Collapse decoded event JSON"
                            : "Expand decoded event JSON"
                        }
                        className="mt-0.5 rounded-md border border-border bg-obsidian p-1 text-muted-foreground hover:border-soroban/40 hover:text-foreground"
                      >
                        {isExpanded ? (
                          <ChevronDown className="h-3.5 w-3.5 text-soroban" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {isLive && (
                            <span className="font-ledger rounded border border-healthy/40 bg-healthy/10 px-1.5 py-0.5 text-[10px] font-semibold text-healthy">
                              LIVE
                            </span>
                          )}
                          <span className="font-ledger rounded border border-border bg-obsidian px-1.5 py-0.5 text-[10px] uppercase text-muted-foreground">
                            {evt.eventType}
                          </span>
                          {(evt.topics ?? []).slice(0, 4).map((topic, idx) => (
                            <span
                              key={`${evt.id}-t-${idx}`}
                              className="font-ledger rounded border border-soroban/30 bg-soroban/10 px-1.5 py-0.5 text-[10px] font-medium text-soroban"
                            >
                              {topic}
                            </span>
                          ))}
                        </div>

                        {evt.sacTransfer && (
                          <SacTransferRow
                            transfer={evt.sacTransfer}
                            network={eventNetwork}
                          />
                        )}

                        <div className="font-ledger flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                          <Link
                            href={`/dashboard/contracts/${evt.contractId}`}
                            className="text-soroban hover:underline"
                          >
                            {shortenAddress(evt.contractId, 6, 4)}
                          </Link>
                          <span>
                            Ledger #{evt.ledger.toLocaleString("en-US")}
                          </span>
                          <a
                            href={getTransactionExplorerUrl(
                              evt.txHash,
                              eventNetwork
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 hover:text-soroban"
                          >
                            <span>tx:{shortenAddress(evt.txHash, 6, 4)}</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    </div>

                    {/* Right: Timestamp + Inspect Raw XDR Button */}
                    <div className="flex shrink-0 items-center justify-between gap-3 pl-8 lg:justify-end lg:pl-0">
                      <span className="font-ledger text-[11px] text-muted-foreground">
                        {formatUtcTimestamp(evt.timestamp ?? evt.ledgerClosedAt)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setInspectingEvent(evt)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-border bg-obsidian px-2.5 py-1.5 text-[11px] font-medium text-soroban transition-colors hover:border-soroban/40 hover:bg-surface-elevated"
                      >
                        <Binary className="h-3.5 w-3.5" />
                        <span>Inspect XDR</span>
                      </button>
                    </div>
                  </div>

                  {/* Expandable Decoded Topics / Data JSON Tree */}
                  {isExpanded && (
                    <div className="border-t border-border/60 bg-obsidian/50 px-5 py-3.5">
                      <p className="font-ledger mb-2 text-[10px] uppercase tracking-wider text-muted-foreground">
                        Decoded Topics &amp; Data JSON Tree
                      </p>
                      <XdrPayloadViewer
                        payload={{
                          topics: evt.decodedTopics ?? evt.topics,
                          value: evt.value,
                        }}
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Pagination */}
      {meta && meta.total > 0 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="font-ledger">
            Page {meta.page} of {totalPages} ·{" "}
            {meta.total.toLocaleString("en-US")} events
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-surface-elevated disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Previous</span>
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-surface-elevated disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Raw Base64 XDR Inspector Drawer */}
      <XdrInspectorDrawer
        event={inspectingEvent}
        network={network}
        onClose={() => setInspectingEvent(null)}
      />
    </div>
  );
}
