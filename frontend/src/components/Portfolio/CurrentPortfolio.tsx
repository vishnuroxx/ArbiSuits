import { useState } from "react";
import { getQuote } from "../../api";
import { groupByCategory, orderedCategories } from "../../portfolio/domain";
import { usePortfolioStore } from "../../portfolio/store";
import { useStartPricing } from "../../portfolio/useStartPricing";
import AddSecurityPanel from "./AddSecurityPanel";
import CategorySection from "./CategorySection";
import StartDateField from "./StartDateField";

export interface CurrentPortfolioProps {
  /** Caps the section's height to match a sibling column; null/undefined leaves it to grow naturally. */
  maxHeight?: number | null;
}

export default function CurrentPortfolio({ maxHeight }: CurrentPortfolioProps) {
  const securities = usePortfolioStore((s) => s.securities);
  const addSecurity = usePortfolioStore((s) => s.addSecurity);
  const removeSecurity = usePortfolioStore((s) => s.removeSecurity);
  const updateLivePrice = usePortfolioStore((s) => s.updateLivePrice);
  const [isAddPanelOpen, setIsAddPanelOpen] = useState(false);
  const pricing = useStartPricing();

  const groups = groupByCategory(securities);
  const categories = orderedCategories(securities);

  async function handleRefreshPrice(id: string): Promise<boolean> {
    const security = securities.find((s) => s.id === id);
    if (!security) return false;
    try {
      const price = await getQuote(security.ticker);
      updateLivePrice(id, price);
      return price != null;
    } catch {
      // Leave the existing price as-is; the card's Gain/Loss already reflects last known state.
      return false;
    }
  }

  return (
    <section className="current-portfolio" style={maxHeight != null ? { height: maxHeight } : undefined}>
      <div className="current-portfolio-header">
        <h2>Current Portfolio</h2>
        <button type="button" className="btn btn-primary" onClick={() => setIsAddPanelOpen(true)}>
          + Add Security
        </button>
      </div>

      <StartDateField />

      <div className="current-portfolio-scroll">
        {categories.length === 0 && <p className="panel-loading">No holdings yet — add your first security.</p>}
        {categories.map((category) => (
          <CategorySection
            key={category}
            category={category}
            securities={groups.get(category) ?? []}
            allCategories={categories}
            pricing={pricing}
            onDelete={removeSecurity}
            onRefreshPrice={handleRefreshPrice}
          />
        ))}
      </div>

      {isAddPanelOpen && (
        <AddSecurityPanel
          existingCategories={categories}
          onClose={() => setIsAddPanelOpen(false)}
          onSubmit={(init) => {
            addSecurity(init);
            setIsAddPanelOpen(false);
          }}
        />
      )}
    </section>
  );
}
