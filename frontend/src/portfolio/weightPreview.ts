import { useMemo } from "react";
import { create } from "zustand";
import { adjustWeights, weightsOf, type Weights } from "./rebalance";
import { useCategoryWeights, usePortfolioStore } from "./store";

/** A drag that ends within this share of where it started is not a change worth applying. */
const CHANGE_THRESHOLD = 0.0005;

interface Draft {
  /** Identifies the shares the draft was made from, so it is never shown against different holdings. */
  base: string;
  weights: Weights;
}

/** The split being dragged, kept outside the components so the weightage card and the chart can both see it. */
const useDraft = create<{ draft: Draft | null }>(() => ({ draft: null }));

/** Drops the split being dragged, if any. */
export function clearWeightPreview(): void {
  useDraft.setState({ draft: null });
}

function weightsKey(weights: Weights): string {
  return [...weights].map(([category, weight]) => `${category}:${weight.toFixed(6)}`).join("|");
}

function differ(a: Weights, b: Weights): boolean {
  return [...a].some(([category, weight]) => Math.abs(weight - (b.get(category) ?? 0)) > CHANGE_THRESHOLD);
}

export interface WeightPreview {
  /** The shares the holdings have now. */
  actual: Weights;
  /** The shares the sliders show: the dragged split while one is pending, else the current one. */
  shown: Weights;
  /** The dragged split, or null when nothing is being previewed or it is back where it started. */
  pending: Weights | null;
  /** Moves one category's share, taking the others proportionally, without touching the holdings. */
  drag: (category: string, weight: number) => void;
  /** Rebalances the holdings to the pending split. */
  apply: () => void;
  /** Drops the pending split. */
  reset: () => void;
}

/**
 * Returns the portfolio's category split as the sliders show it, together with the split that is being
 * dragged but not applied yet. Dragging only previews: the holdings change when `apply` is called.
 *
 * A draft made for old shares is ignored once the holdings change, so it is never applied to a
 * different portfolio.
 */
export function useWeightPreview(): WeightPreview {
  const categoryWeights = useCategoryWeights();
  const rebalance = usePortfolioStore((state) => state.rebalance);
  const draft = useDraft((state) => state.draft);

  const actual = useMemo(() => weightsOf(categoryWeights), [categoryWeights]);
  const baseKey = weightsKey(actual);
  const current = draft?.base === baseKey ? draft.weights : null;
  const pending = current && differ(current, actual) ? current : null;
  const shown = current ?? actual;

  return {
    actual,
    shown,
    pending,
    drag: (category, weight) => useDraft.setState({ draft: { base: baseKey, weights: adjustWeights(shown, category, weight) } }),
    apply: () => {
      if (!pending) return;
      rebalance(pending);
      clearWeightPreview();
    },
    reset: clearWeightPreview,
  };
}
