const STROOPS_PER_UNIT = 10_000_000;

/**
 * Convert stroops (1e-7) into a human-readable XLM or USDC decimal string.
 */
export function formatStroops(
  stroops: bigint | number | string,
  symbol = "XLM",
  decimals = 2
): string {
  const numeric = typeof stroops === "bigint" ? Number(stroops) : Number(stroops);
  if (!Number.isFinite(numeric)) return `0 ${symbol}`;
  const value = numeric / STROOPS_PER_UNIT;
  return `${value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })} ${symbol}`;
}

/**
 * Truncate Stellar C... contract IDs or G... account public keys.
 */
export function truncateStellarAddress(
  address: string,
  prefixLength = 6,
  suffixLength = 6
): string {
  if (address.length <= prefixLength + suffixLength + 3) {
    return address;
  }
  return `${address.slice(0, prefixLength)}...${address.slice(-suffixLength)}`;
}

/**
 * Format an ISO timestamp or Date as relative time (e.g. "12s ago", "4m ago").
 */
export function formatRelativeTime(input: string | Date): string {
  const date = typeof input === "string" ? new Date(input) : input;
  const diffSeconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));

  if (diffSeconds < 60) return `${diffSeconds}s ago`;
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}
