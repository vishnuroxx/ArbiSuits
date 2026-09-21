import { browserStorage, type CacheStorage } from "./cache";
import { Security, type SecurityInit } from "./domain";
import { todayIso } from "./returnsChart";
import { normalizeStartDate } from "./startDate";

const STORAGE_KEY = "arbisuits.portfolio.v1";
const START_DATE_KEY = "arbisuits.portfolioStartDate.v1";

function isValidSecurityInit(value: unknown): value is SecurityInit {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.ticker === "string" &&
    Number.isFinite(v.quantity) &&
    (v.quantity as number) > 0 &&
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

/**
 * Returns the start date the user chose, or null for the default (today). See normalizeStartDate for how
 * old, future, and unreadable values are treated.
 *
 * @param storage Where the date is saved. Defaults to the browser's localStorage.
 * @param today The current date as YYYY-MM-DD.
 */
export function loadStartDate(storage: CacheStorage | null = browserStorage(), today: string = todayIso()): string | null {
  try {
    return normalizeStartDate(storage?.getItem(START_DATE_KEY), today);
  } catch {
    return null;
  }
}

/** Saves the chosen start date, or null for the default. Never throws; if storage is blocked the date resets next visit. */
export function saveStartDate(date: string | null, storage: CacheStorage | null = browserStorage()): void {
  try {
    storage?.setItem(START_DATE_KEY, date ?? "");
  } catch {
    // Storage is full or blocked; the default (today) applies next visit.
  }
}
