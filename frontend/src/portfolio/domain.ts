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
