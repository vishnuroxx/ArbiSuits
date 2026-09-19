import type { Security } from "../../portfolio/domain";
import { categoryColor } from "../../portfolio/categoryColor";
import SecurityCardView from "./SecurityCardView";

export interface CategorySectionProps {
  category: string;
  securities: Security[];
  allCategories: string[];
  onDelete: (id: string) => void;
  onRefreshPrice: (id: string) => Promise<boolean>;
}

export default function CategorySection({
  category,
  securities,
  allCategories,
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
          <SecurityCardView key={security.id} security={security} onDelete={onDelete} onRefreshPrice={onRefreshPrice} />
        ))}
      </div>
    </div>
  );
}
