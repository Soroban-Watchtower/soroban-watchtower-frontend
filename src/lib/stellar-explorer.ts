import { StellarNetwork } from "@/types/api";

const EXPLORER_ROOT_URL = (
  process.env.NEXT_PUBLIC_STELLAR_EXPERT_URL ?? "https://stellar.expert/explorer"
).replace(/\/+$/, "");

function getExplorerNetworkBase(network: StellarNetwork): string {
  const segment = network === "mainnet" ? "public" : "testnet";
  return `${EXPLORER_ROOT_URL}/${segment}`;
}

export function getContractExplorerUrl(
  contractId: string,
  network: StellarNetwork = "testnet"
): string {
  return `${getExplorerNetworkBase(network)}/contract/${contractId}`;
}

export function getTransactionExplorerUrl(
  txHash: string,
  network: StellarNetwork = "testnet"
): string {
  return `${getExplorerNetworkBase(network)}/tx/${txHash}`;
}

export function getAccountExplorerUrl(
  accountId: string,
  network: StellarNetwork = "testnet"
): string {
  return `${getExplorerNetworkBase(network)}/account/${accountId}`;
}
