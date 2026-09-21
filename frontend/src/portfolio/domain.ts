export type SecurityId = string;

export interface SecurityInit {
  id: SecurityId;
  ticker: string;
  quantity: number;
  costBasis: number;
  category: string;
  livePrice: number | null;
}

export class Security {
  readonly id: SecurityId;
  readonly ticker: string;
  readonly quantity: number;
  readonly costBasis: number;
  readonly category: string;
  readonly livePrice: number | null;

  constructor(init: SecurityInit) {
    this.id = init.id;
    this.ticker = init.ticker;
    this.quantity = init.quantity;
    this.costBasis = init.costBasis;
    this.category = init.category;
    this.livePrice = init.livePrice;
  }

  /** Falls back to cost basis when no live price is available. */
  marketValue(): number {
    return this.livePrice != null ? this.livePrice * this.quantity : this.costBasis;
  }

  /** Returns this holding with a new quantity. The cost per share is unchanged, so the cost basis scales with it. */
  withQuantity(quantity: number): Security {
    return new Security({
      id: this.id,
      ticker: this.ticker,
      quantity,
      costBasis: this.costBasis * (quantity / this.quantity),
      category: this.category,
      livePrice: this.livePrice,
    });
  }
}

export function totalValue(securities: Security[]): number {
  return securities.reduce((sum, s) => sum + s.marketValue(), 0);
}

export interface CategoryWeight {
  category: string;
  value: number;
  weight: number;
}

export function weightsByCategory(securities: Security[]): CategoryWeight[] {
  const byCategory = new Map<string, number>();
  for (const s of securities) {
    byCategory.set(s.category, (byCategory.get(s.category) ?? 0) + s.marketValue());
  }
  const total = totalValue(securities);
  return [...byCategory.entries()].map(([category, value]) => ({
    category,
    value,
    weight: total > 0 ? value / total : 0,
  }));
}

export function groupByCategory(securities: Security[]): Map<string, Security[]> {
  const groups = new Map<string, Security[]>();
  for (const s of securities) {
    if (!groups.has(s.category)) groups.set(s.category, []);
    groups.get(s.category)!.push(s);
  }
  return groups;
}

/** Categories in first-seen order, used for stable color assignment. */
export function orderedCategories(securities: Security[]): string[] {
  return [...new Set(securities.map((s) => s.category))];
}

/** How many shares of one ticker are held. This is what gets priced to draw the portfolio line. */
export interface Holding {
  ticker: string;
  quantity: number;
}

const TICKER_SHAPE = /^[A-Za-z.-]{1,10}$/;

/**
 * Returns the shares held per ticker: tickers upper-cased, repeated tickers summed, sorted by ticker.
 * Entries that cannot be priced (a malformed ticker, a quantity that is not a positive number) are left out.
 */
export function holdingsOf(securities: Security[]): Holding[] {
  const quantities = new Map<string, number>();
  for (const { ticker, quantity } of securities) {
    const symbol = ticker.trim().toUpperCase();
    if (!TICKER_SHAPE.test(symbol) || !Number.isFinite(quantity) || quantity <= 0) continue;
    quantities.set(symbol, (quantities.get(symbol) ?? 0) + quantity);
  }
  return [...quantities.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([ticker, quantity]) => ({ ticker, quantity }));
}

/** Returns a stable string that identifies a set of holdings, so cached data can tell when it is out of date. */
export function holdingsFingerprint(holdings: Holding[]): string {
  return JSON.stringify(holdings);
}

/** Returns the holdings that a fingerprint from holdingsFingerprint was made from. */
export function parseHoldings(fingerprint: string): Holding[] {
  return JSON.parse(fingerprint) as Holding[];
}
