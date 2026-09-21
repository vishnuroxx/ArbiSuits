export const PERCENTAGE_METRICS = [
  "Margin of Safety",
  "ROIC",
  "OROIC",
  "Consistent Growth",
  "Average Dividend Yield",
  "Average EPS Growth",
  "Average Gross Margins",
  "Return on Equity",
  "Margin of Safety",
  "Conservatively Financed",
];
export const NUMERIC_METRICS = [
  "Sufficient Current Ratio",
  "Reasonable Price to Earnings Ratio",
  "Conservatively Financed",
];

export const STRING_METRICS = ["No Losses", "Sufficient Earnings Yield"];

export function formatCurrency(value: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    notation: "compact",
  }).format(value);
}

export function formatPercentage(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "percent",
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value);
}

/** Formats a share quantity with up to 4 decimals and no trailing zeros, since rebalancing can make it fractional. */
export function formatQuantity(value: number) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 4,
  }).format(value);
}

export function formatRelativeTime(iso: string) {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diffSec = Math.round((then - Date.now()) / 1000);
  const abs = Math.abs(diffSec);
  if (abs < 60) return "just now";
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), "hour");
  return rtf.format(Math.round(diffSec / 86400), "day");
}

export type Unit = "auto" | "K" | "M" | "B";

const UNIT_DIVISOR: Record<Exclude<Unit, "auto">, number> = {
  K: 1e3,
  M: 1e6,
  B: 1e9,
};

export function formatScaled(value: number, unit: Unit, currency = "USD") {
  if (unit === "auto") return formatCurrency(value, currency);
  return `${formatNumber(value / UNIT_DIVISOR[unit])}${unit}`;
}
