import { Security, type SecurityInit } from "./domain";

const STORAGE_KEY = "arbisuits.portfolio.v1";

function isValidSecurityInit(value: unknown): value is SecurityInit {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.ticker === "string" &&
    Number.isFinite(v.quantity) &&
    Number.isFinite(v.costBasis) &&
    typeof v.category === "string" &&
    (v.livePrice === null || typeof v.livePrice === "number")
  );
}

export function loadPortfolio(): Security[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidSecurityInit).map((init) => new Security(init));
  } catch {
    return [];
  }
}

export function savePortfolio(securities: Security[]): void {
  const plain: SecurityInit[] = securities.map((s) => ({
    id: s.id,
    ticker: s.ticker,
    quantity: s.quantity,
    costBasis: s.costBasis,
    category: s.category,
    livePrice: s.livePrice,
  }));
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(plain));
  } catch (err) {
    console.warn("Failed to persist portfolio to localStorage:", err);
  }
}
