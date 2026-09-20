import type { Security } from "../../portfolio/domain";
import { categoryColor } from "../../portfolio/categoryColor";
import { viewOf, type PricingState } from "../../portfolio/pricing";
import SecurityCardView from "./SecurityCardView";

export interface CategorySectionProps {
  category: string;
  securities: Security[];
  allCategories: string[];
  /** Where the start-date prices stand, which decides what each card shows for price and profit or loss. */
  pricing: PricingState;
  onDelete: (id: string) => void;
  onRefreshPrice: (id: string) => Promise<boolean>;
}

export default function CategorySection({
  category,
  securities,
  allCategories,
  pricing,
  onDelete,
  onRefreshPrice,
}: CategorySectionProps) {
  return (
    <div className="category-section">
      <div className="category-label">
        <span className="cat-dot" style={{ background: categoryColor(category, allCategories) }} />
        {category} <span className="count">· {securities.length}</span>
      </div>
      <div className="security-list">
        {securities.map((security) => (
          <SecurityCardView
            key={security.id}
            security={security}
            view={viewOf(security, pricing)}
            onDelete={onDelete}
            onRefreshPrice={onRefreshPrice}
          />
        ))}
      </div>
    </div>
  );
}
