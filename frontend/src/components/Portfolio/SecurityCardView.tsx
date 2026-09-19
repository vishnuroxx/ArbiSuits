import type { Security } from "../../portfolio/domain";
import { formatCurrency } from "../../utils/format";

export interface SecurityCardViewProps {
  security: Security;
  onDelete: (id: string) => void;
}

export default function SecurityCardView({ security, onDelete }: SecurityCardViewProps) {
  return (
    <div className="security-card">
      <span className="security-ticker">{security.ticker}</span>
      <div className="security-field">
        <span className="k">Qty</span>
        <span className="v">{security.quantity}</span>
      </div>
      <div className="security-field">
        <span className="k">Cost basis</span>
        <span className="v">{formatCurrency(security.costBasis)}</span>
      </div>
      <div className="security-field">
        <span className="k">Price</span>
        <span className="v">{security.livePrice != null ? formatCurrency(security.livePrice) : "—"}</span>
      </div>
      <div className="security-field">
        <span className="k">Market value</span>
        <span className="v">{formatCurrency(security.marketValue())}</span>
      </div>
      <button
        type="button"
        className="security-delete"
        aria-label={`Remove ${security.ticker}`}
        onClick={() => onDelete(security.id)}
      >
        ✕
      </button>
    </div>
  );
}
