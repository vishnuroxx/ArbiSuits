import { useState } from "react";
import { groupByCategory, orderedCategories } from "../../portfolio/domain";
import { usePortfolioStore } from "../../portfolio/store";
import AddSecurityPanel from "./AddSecurityPanel";
import CategorySection from "./CategorySection";

export default function CurrentPortfolio() {
  const securities = usePortfolioStore((s) => s.securities);
  const addSecurity = usePortfolioStore((s) => s.addSecurity);
  const removeSecurity = usePortfolioStore((s) => s.removeSecurity);
  const [isAddPanelOpen, setIsAddPanelOpen] = useState(false);

  const groups = groupByCategory(securities);
  const categories = orderedCategories(securities);

  return (
    <section className="current-portfolio">
      <div className="current-portfolio-header">
        <h2>Current portfolio</h2>
        <button type="button" className="btn btn-primary" onClick={() => setIsAddPanelOpen(true)}>
          + Add security
        </button>
      </div>

      <div className="current-portfolio-scroll">
        {categories.length === 0 && <p className="panel-loading">No holdings yet — add your first security.</p>}
        {categories.map((category) => (
          <CategorySection
            key={category}
            category={category}
            securities={groups.get(category) ?? []}
            onDelete={removeSecurity}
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
