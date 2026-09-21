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
import { loadPortfolio, loadStartDate, savePortfolio, saveStartDate } from "./persistence";
import { rebalanceSecurities, type Weights } from "./rebalance";
import { normalizeStartDate } from "./startDate";

interface PortfolioState {
  securities: Security[];
  /** The date the portfolio starts on (YYYY-MM-DD), or null for the default: today. */
  startDate: string | null;
  setStartDate: (date: string | null) => void;
  addSecurity: (init: Omit<SecurityInit, "id">) => void;
  removeSecurity: (id: string) => void;
  updateLivePrice: (id: string, livePrice: number | null) => void;
  /** Rebalances the categories to the given shares of the portfolio, keeping its total value. See rebalanceSecurities. */
  rebalance: (target: Weights) => void;
}

export const usePortfolioStore = create<PortfolioState>((set, get) => ({
  securities: loadPortfolio(),
  startDate: loadStartDate(),

  setStartDate: (date) => {
    const next = normalizeStartDate(date);
    set({ startDate: next });
    saveStartDate(next);
  },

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

  rebalance: (target) => {
    const next = rebalanceSecurities(get().securities, target);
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
export const useStartDate = () => usePortfolioStore((s) => s.startDate);
export const useTotalValue = () => usePortfolioStore((s) => totalValue(s.securities));

/** Identifies the current holdings. It is a string, so it only changes when the holdings do, not on every price refresh. */
export const useHoldingsFingerprint = () => usePortfolioStore((s) => holdingsFingerprint(holdingsOf(s.securities)));

/** Identifies which tickers are held, ignoring quantities, because prices do not depend on how many shares. */
export const useTickersKey = () => usePortfolioStore((s) => JSON.stringify(holdingsOf(s.securities).map((h) => h.ticker)));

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
