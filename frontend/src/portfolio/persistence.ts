import { Security, type SecurityInit } from "./domain";

const STORAGE_KEY = "arbisuits.portfolio.v1";

export function loadPortfolio(): Security[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: SecurityInit[] = JSON.parse(raw);
    return parsed.map((init) => new Security(init));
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
  localStorage.setItem(STORAGE_KEY, JSON.stringify(plain));
}
