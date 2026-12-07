import { StellarNetwork } from "@/types/api";

const EXPLORER_BASE_URLS: Record<StellarNetwork, string> = {
  testnet:
    process.env.NEXT_PUBLIC_STELLAR_EXPERT_TESTNET_URL ??
    "https://stellar.expert/explorer/testnet",
  mainnet:
    process.env.NEXT_PUBLIC_STELLAR_EXPERT_MAINNET_URL ??
    "https://stellar.expert/explorer/public",
};

export function getContractExplorerUrl(
  contractId: string,
  network: StellarNetwork = "testnet"
): string {
  return `${EXPLORER_BASE_URLS[network]}/contract/${contractId}`;
}

export function getTransactionExplorerUrl(
  txHash: string,
  network: StellarNetwork = "testnet"
): string {
  return `${EXPLORER_BASE_URLS[network]}/tx/${txHash}`;
}

export function getAccountExplorerUrl(
  accountId: string,
  network: StellarNetwork = "testnet"
): string {
  return `${EXPLORER_BASE_URLS[network]}/account/${accountId}`;
}
