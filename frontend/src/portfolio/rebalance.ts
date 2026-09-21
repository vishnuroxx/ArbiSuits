import { totalValue, weightsByCategory, type CategoryWeight, type Security } from "./domain";

/** The share of the portfolio each category holds, by category name. The shares add up to 1. */
export type Weights = ReadonlyMap<string, number>;

/** No category can be dragged below this share, so a slider can never sell a whole category. */
export const MIN_CATEGORY_WEIGHT = 0.01;

const QUANTITY_DECIMALS = 4;
/** The smallest quantity a holding can be rebalanced down to, so it never rounds away to nothing. */
export const MIN_QUANTITY = 1 / 10 ** QUANTITY_DECIMALS;

const roundQuantity = (quantity: number) => Math.round(quantity * 10 ** QUANTITY_DECIMALS) / 10 ** QUANTITY_DECIMALS;

/** Returns the categories' shares as a map, in the order given. */
export function weightsOf(categoryWeights: CategoryWeight[]): Map<string, number> {
  return new Map(categoryWeights.map(({ category, weight }) => [category, weight]));
}

/**
 * Returns each share as a whole percent, rounded so they add up to 100 (largest remainder gets the
 * leftover point), instead of each category rounding independently and drifting off 100.
 */
export function roundWeightsToPercent(weights: Weights): Map<string, number> {
  const entries = [...weights].map(([category, weight]) => {
    const scaled = weight * 100;
    return { category, floor: Math.floor(scaled), remainder: scaled - Math.floor(scaled) };
  });
  const total = Math.round([...weights.values()].reduce((sum, w) => sum + w, 0) * 100);
  let leftover = total - entries.reduce((sum, e) => sum + e.floor, 0);
  for (const entry of [...entries].sort((a, b) => b.remainder - a.remainder)) {
    if (leftover <= 0) break;
    entry.floor += 1;
    leftover -= 1;
  }
  return new Map(entries.map((e) => [e.category, e.floor]));
}

/** Returns the shares as short text in the order given, e.g. "Gold 99% · Stock 1%". */
export function describeWeights(weights: Weights): string {
  const percents = roundWeightsToPercent(weights);
  return [...weights].map(([category]) => `${category} ${percents.get(category)}%`).join(" · ");
}

/**
 * Returns the lowest and highest share one category's slider may take.
 *
 * The highest share is the one that still leaves the smallest other category at the minimum once the
 * others shrink proportionally. A category that cannot be moved (it is the only one) gets 1 and 1.
 *
 * @param weights The current shares.
 * @param category The category whose slider this is.
 */
export function weightLimits(weights: Weights, category: string): { min: number; max: number } {
  const current = weights.get(category) ?? 0;
  const others = [...weights].filter(([name]) => name !== category).map(([, weight]) => weight);
  if (others.length === 0) return { min: 1, max: 1 };

  const smallest = Math.min(...others);
  const sum = others.reduce((total, weight) => total + weight, 0);
  const highest = smallest > 0 ? 1 - (MIN_CATEGORY_WEIGHT * sum) / smallest : 1;
  // A category already outside the limits (a tiny one) is never pushed further out just by existing.
  return { min: Math.min(MIN_CATEGORY_WEIGHT, current), max: Math.max(highest, current) };
}

/**
 * Returns the shares after `category` is set to `weight`, with every other category scaled
 * proportionally so the shares still add up to 1. The weight is held within the category's limits.
 *
 * @param weights The current shares.
 * @param category The category being dragged.
 * @param weight The share it is being set to, from 0 to 1.
 */
export function adjustWeights(weights: Weights, category: string, weight: number): Map<string, number> {
  const { min, max } = weightLimits(weights, category);
  const target = Number.isFinite(weight) ? Math.min(max, Math.max(min, weight)) : (weights.get(category) ?? min);
  const othersBefore = 1 - (weights.get(category) ?? 0);
  const scale = othersBefore > 0 ? (1 - target) / othersBefore : 0;
  return new Map([...weights].map(([name, share]) => [name, name === category ? target : share * scale]));
}

/**
 * Returns the holdings after rebalancing to the target shares, keeping the portfolio's total value.
 *
 * Each category's value moves to its target share of the total. Every holding in a category has its
 * quantity multiplied by the same factor, so their proportions within the category stay as they were.
 * The cost per share is unchanged: the cost basis scales with the quantity, whether shares are added
 * or removed. A category already at its target share is left exactly as it is.
 *
 * @param securities The current holdings.
 * @param target The shares to rebalance to. A category missing from it is left alone.
 */
export function rebalanceSecurities(securities: Security[], target: Weights): Security[] {
  const total = totalValue(securities);
  const values = new Map(weightsByCategory(securities).map(({ category, value }) => [category, value]));

  return securities.map((security) => {
    const value = values.get(security.category) ?? 0;
    const weight = target.get(security.category);
    if (weight === undefined || value <= 0) return security;

    const factor = (weight * total) / value;
    if (Math.abs(factor - 1) < 1e-9) return security;
    return security.withQuantity(Math.max(MIN_QUANTITY, roundQuantity(security.quantity * factor)));
  });
}
