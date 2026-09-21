import { useState } from "react";
import type { Security } from "../../portfolio/domain";
import type { SecurityView } from "../../portfolio/pricing";
import { formatCurrency, formatPercentage, formatQuantity } from "../../utils/format";

export interface SecurityCardViewProps {
  security: Security;
  /** The price on the portfolio's start date and the profit or loss since then. */
  view: SecurityView;
  onDelete: (id: string) => void;
  onRefreshPrice: (id: string) => Promise<boolean>;
}

export default function SecurityCardView({ security, view, onDelete, onRefreshPrice }: SecurityCardViewProps) {
  const { gainLoss } = view;
  const sign = gainLoss && gainLoss.amount > 0 ? "+" : "";
  const tone = !gainLoss || gainLoss.amount === 0 ? "muted" : gainLoss.amount > 0 ? "positive" : "negative";
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshFailed, setRefreshFailed] = useState(false);

  async function handleRefresh() {
    setIsRefreshing(true);
    try {
      const ok = await onRefreshPrice(security.id);
      setRefreshFailed(!ok);
    } finally {
      setIsRefreshing(false);
    }
  }

  return (
    <div className="security-card">
      <span className="security-ticker">{security.ticker}</span>
      <div className="security-field">
        <span className="k">Entry Price</span>
        <span className="v" title={view.entryDate ? `Close on ${view.entryDate}` : (view.note ?? undefined)}>
          {view.entryPrice === null ? "—" : formatCurrency(view.entryPrice)}
        </span>
      </div>
      <div className="security-field">
        <span className="k">Qty</span>
        <span className="v">{formatQuantity(security.quantity)}</span>
      </div>
      <div className="security-field">
        <span className="k">Value</span>
        <span className="v">{formatCurrency(security.marketValue())}</span>
      </div>
      <div className="security-field">
        <span className="k">Gain/Loss</span>
        <span className={`v ${tone}`} title={gainLoss ? undefined : (view.note ?? undefined)}>
          {gainLoss
            ? `${sign}${formatCurrency(gainLoss.amount)} (${sign}${formatPercentage(gainLoss.percent)})`
            : "—"}
        </span>
      </div>
      <div className="security-actions">
        <button
          type="button"
          className="security-refresh"
          aria-label={`Refresh price for ${security.ticker}`}
          onClick={handleRefresh}
          disabled={isRefreshing}
        >
          {isRefreshing ? <span className="spinner" /> : "↻"}
        </button>
        <button
          type="button"
          className="security-delete"
          aria-label={`Remove ${security.ticker}`}
          onClick={() => onDelete(security.id)}
        >
          ✕
        </button>
      </div>
      {refreshFailed && <p className="security-refresh-error">Price unavailable — still showing the last known value.</p>}
    </div>
  );
}
