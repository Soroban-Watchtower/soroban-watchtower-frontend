/**
 * BigInt-safe Stellar / Soroban formatting and clipboard utilities.
 */

export const STROOP_DECIMALS = 7;
export const STROOPS_PER_UNIT = BigInt(10_000_000);

const BIGINT_ZERO = BigInt(0);
const BIGINT_TEN = BigInt(10);

function pow10BigInt(exponent: number): bigint {
  let result = BigInt(1);
  for (let i = 0; i < exponent; i += 1) {
    result *= BIGINT_TEN;
  }
  return result;
}

export interface FormatStroopsOptions {
  /** Asset symbol appended after the amount (e.g. "XLM", "USDC"). Pass "" to omit. */
  symbol?: string;
  /** Number of decimal places in the token's smallest unit. Defaults to 7 (Stellar SAC/XLM/USDC). */
  decimals?: number;
  /** Minimum fraction digits to display (0..decimals). Defaults to 2. */
  minFractionDigits?: number;
  /** Maximum fraction digits to display (0..decimals). Defaults to 7. */
  maxFractionDigits?: number;
  /** Whether to include thousands separators on the integer part. Defaults to true. */
  useGrouping?: boolean;
}

function toBigIntSafe(value: bigint | number | string): bigint | null {
  if (typeof value === "bigint") return value;
  if (typeof value === "number") {
    if (!Number.isFinite(value) || !Number.isInteger(value)) return null;
    return BigInt(value);
  }
  const trimmed = value.trim();
  if (!/^-?\d+$/.test(trimmed)) return null;
  try {
    return BigInt(trimmed);
  } catch {
    return null;
  }
}

function addThousandsSeparators(integerDigits: string): string {
  return integerDigits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/**
 * Format stroops (10^-7 units by default) into a human-readable decimal string
 * using pure BigInt arithmetic so arbitrary-precision i128/u128 amounts never lose precision.
 */
export function formatStroops(
  stroops: bigint | number | string,
  symbolOrOptions: string | FormatStroopsOptions = "XLM",
  maxDecimalsArg?: number
): string {
  const options: FormatStroopsOptions =
    typeof symbolOrOptions === "string"
      ? {
          symbol: symbolOrOptions,
          ...(maxDecimalsArg !== undefined
            ? { maxFractionDigits: maxDecimalsArg }
            : {}),
        }
      : symbolOrOptions;

  const {
    symbol = "XLM",
    decimals = STROOP_DECIMALS,
    minFractionDigits = 2,
    maxFractionDigits = decimals,
    useGrouping = true,
  } = options;

  const raw = toBigIntSafe(stroops);
  const suffix = symbol ? ` ${symbol}` : "";

  if (raw === null) {
    const zeroFraction =
      minFractionDigits > 0 ? `.${"0".repeat(minFractionDigits)}` : "";
    return `0${zeroFraction}${suffix}`;
  }

  const isNegative = raw < BIGINT_ZERO;
  const abs = isNegative ? -raw : raw;
  const scale = pow10BigInt(decimals);
  const whole = abs / scale;
  const remainder = abs % scale;

  const wholeStr = useGrouping
    ? addThousandsSeparators(whole.toString())
    : whole.toString();

  const clampedMax = Math.max(0, Math.min(decimals, maxFractionDigits));
  const clampedMin = Math.max(0, Math.min(clampedMax, minFractionDigits));

  let fractionStr = "";
  if (clampedMax > 0) {
    const padded = remainder.toString().padStart(decimals, "0");
    const sliced = padded.slice(0, clampedMax);
    const trimmed = sliced.replace(/0+$/, "");
    fractionStr =
      trimmed.length < clampedMin
        ? trimmed.padEnd(clampedMin, "0")
        : trimmed;
  }

  const sign = isNegative && abs > BIGINT_ZERO ? "-" : "";
  const formattedNumber = fractionStr ? `${wholeStr}.${fractionStr}` : wholeStr;
  return `${sign}${formattedNumber}${suffix}`;
}

/**
 * Parse a decimal token amount string (e.g. "125.5") into BigInt stroops (7 decimals by default).
 * Returns null if the input is not a valid decimal number or exceeds allowed precision.
 */
export function parseDecimalToStroops(
  amount: string,
  decimals = STROOP_DECIMALS
): bigint | null {
  const trimmed = amount.trim().replace(/,/g, "");
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(trimmed);
  if (!match) return null;

  const [, sign, wholePart, fractionPart = ""] = match;
  if (fractionPart.length > decimals) return null;

  const scale = pow10BigInt(decimals);
  const whole = BigInt(wholePart) * scale;
  const fraction = BigInt(fractionPart.padEnd(decimals, "0") || "0");
  const total = whole + fraction;

  return sign === "-" ? -total : total;
}

/**
 * Shorten a Stellar StrKey address (C... contract or G... account) or tx hash
 * to a compact display form such as `CDLZ...CYSC`.
 */
export function shortenAddress(
  address: string,
  prefixLength = 4,
  suffixLength = 4
): string {
  const trimmed = address.trim();
  if (trimmed.length <= prefixLength + suffixLength + 3) {
    return trimmed;
  }
  return `${trimmed.slice(0, prefixLength)}...${trimmed.slice(-suffixLength)}`;
}

/**
 * Alias for `shortenAddress` for backward compatibility.
 */
export const truncateStellarAddress = shortenAddress;

/**
 * Copy text to the user's clipboard with a safe DOM fallback when
 * `navigator.clipboard` is unavailable (e.g. non-HTTPS local contexts).
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof window === "undefined") return false;

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy textarea fallback
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    textarea.style.pointerEvents = "none";
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}

/**
 * Format an ISO timestamp or Date as relative time (e.g. "12s ago", "4m ago").
 */
export function formatRelativeTime(input: string | Date): string {
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return "unknown";

  const diffSeconds = Math.max(
    0,
    Math.floor((Date.now() - date.getTime()) / 1000)
  );

  if (diffSeconds < 60) return `${diffSeconds}s ago`;
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

/**
 * Format an ISO timestamp or Date into a concise UTC display string.
 */
export function formatUtcTimestamp(input: string | Date): string {
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return "Invalid date";
  return date.toISOString().replace("T", " ").replace(/\.\d{3}Z$/, " UTC");
}
