import { Network } from "@/types/api";

const EXPLORER_ROOT_URL = (
  process.env.NEXT_PUBLIC_STELLAR_EXPERT_URL ?? "https://stellar.expert/explorer"
).replace(/\/+$/, "");

function getExplorerNetworkBase(network: Network): string {
  const segment = network === "MAINNET" ? "public" : "testnet";
  return `${EXPLORER_ROOT_URL}/${segment}`;
}

export function getContractExplorerUrl(
  contractId: string,
  network: Network = "TESTNET"
): string {
  return `${getExplorerNetworkBase(network)}/contract/${contractId}`;
}

export function getTransactionExplorerUrl(
  txHash: string,
  network: Network = "TESTNET"
): string {
  return `${getExplorerNetworkBase(network)}/tx/${txHash}`;
}

export function getAccountExplorerUrl(
  accountId: string,
  network: Network = "TESTNET"
): string {
  return `${getExplorerNetworkBase(network)}/account/${accountId}`;
}
