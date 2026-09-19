import type { Security } from "../../portfolio/domain";
import SecurityCardView from "./SecurityCardView";

export interface CategorySectionProps {
  category: string;
  securities: Security[];
  onDelete: (id: string) => void;
}

export default function CategorySection({ category, securities, onDelete }: CategorySectionProps) {
  return (
    <div className="category-section">
      <div className="category-label">
        {category} <span className="count">· {securities.length}</span>
      </div>
      <div className="security-list">
        {securities.map((security) => (
          <SecurityCardView key={security.id} security={security} onDelete={onDelete} />
        ))}
      </div>
    </div>
  );
}
