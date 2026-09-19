import { create } from "zustand";
import { Security, totalValue, weightsByCategory, type SecurityInit } from "./domain";
import { loadPortfolio, savePortfolio } from "./persistence";

interface PortfolioState {
  securities: Security[];
  addSecurity: (init: Omit<SecurityInit, "id">) => void;
  removeSecurity: (id: string) => void;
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
}));

export const useSecurities = () => usePortfolioStore((s) => s.securities);
export const useTotalValue = () => usePortfolioStore((s) => totalValue(s.securities));
export const useCategoryWeights = () => usePortfolioStore((s) => weightsByCategory(s.securities));
