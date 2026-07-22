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

export function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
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
