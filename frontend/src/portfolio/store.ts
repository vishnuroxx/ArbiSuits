import { create } from "zustand";
import {
  holdingsFingerprint,
  holdingsOf,
  Security,
  totalValue,
  weightsByCategory,
  type CategoryWeight,
  type SecurityInit,
} from "./domain";
import { loadPortfolio, savePortfolio } from "./persistence";

interface PortfolioState {
  securities: Security[];
  addSecurity: (init: Omit<SecurityInit, "id">) => void;
  removeSecurity: (id: string) => void;
  updateLivePrice: (id: string, livePrice: number | null) => void;
}

export const usePortfolioStore = create<PortfolioState>((set, get) => ({
  securities: loadPortfolio(),

  addSecurity: (init) => {
    const next = [...get().securities, new Security({ ...init, id: crypto.randomUUID() })];
    set({ securities: next });
    savePortfolio(next);
  },

  removeSecurity: (id) => {
    const next = get().securities.filter((s) => s.id !== id);
    set({ securities: next });
    savePortfolio(next);
  },

  updateLivePrice: (id, livePrice) => {
    const next = get().securities.map((s) =>
      s.id === id
        ? new Security({
            id: s.id,
            ticker: s.ticker,
            quantity: s.quantity,
            costBasis: s.costBasis,
            category: s.category,
            livePrice,
          })
        : s,
    );
    set({ securities: next });
    savePortfolio(next);
  },
}));

export const useSecurities = () => usePortfolioStore((s) => s.securities);
export const useTotalValue = () => usePortfolioStore((s) => totalValue(s.securities));

/** Identifies the current holdings. It is a string, so it only changes when the holdings do, not on every price refresh. */
export const useHoldingsFingerprint = () => usePortfolioStore((s) => holdingsFingerprint(holdingsOf(s.securities)));

const weightsCache = new WeakMap<Security[], CategoryWeight[]>();

export const useCategoryWeights = () =>
  usePortfolioStore((s) => {
    let weights = weightsCache.get(s.securities);
    if (!weights) {
      weights = weightsByCategory(s.securities);
      weightsCache.set(s.securities, weights);
    }
    return weights;
  });
