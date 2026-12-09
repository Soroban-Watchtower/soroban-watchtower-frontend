import { ArrowRight, Coins } from "lucide-react";
import { formatStroops, shortenAddress } from "@/lib/formatters";
import { getAccountExplorerUrl } from "@/lib/stellar-explorer";
import type { Network, SacTransferDetails } from "@/types/api";

export interface SacTransferRowProps {
  transfer: SacTransferDetails;
  network?: Network;
}

export function SacTransferRow({
  transfer,
  network = "TESTNET",
}: SacTransferRowProps) {
  return (
    <div className="font-ledger flex flex-wrap items-center gap-2 rounded-lg border border-healthy/30 bg-healthy/10 px-2.5 py-1.5 text-[11px]">
      <span className="inline-flex items-center gap-1 font-semibold text-healthy">
        <Coins className="h-3.5 w-3.5" />
        <span>
          {formatStroops(transfer.amountStroops, transfer.assetCode)}
        </span>
      </span>
      <span className="text-border">|</span>
      <a
        href={getAccountExplorerUrl(transfer.from, network)}
        target="_blank"
        rel="noopener noreferrer"
        className="text-soroban hover:underline"
      >
        {shortenAddress(transfer.from, 6, 4)}
      </a>
      <ArrowRight className="h-3 w-3 text-muted-foreground" />
      <a
        href={getAccountExplorerUrl(transfer.to, network)}
        target="_blank"
        rel="noopener noreferrer"
        className="text-soroban hover:underline"
      >
        {shortenAddress(transfer.to, 6, 4)}
      </a>
    </div>
  );
}
