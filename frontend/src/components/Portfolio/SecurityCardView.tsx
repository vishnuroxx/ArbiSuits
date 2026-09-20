import { useState } from "react";
import type { Security } from "../../portfolio/domain";
import { formatCurrency, formatPercentage } from "../../utils/format";

export interface SecurityCardViewProps {
  security: Security;
  onDelete: (id: string) => void;
  onRefreshPrice: (id: string) => Promise<boolean>;
}

export default function SecurityCardView({ security, onDelete, onRefreshPrice }: SecurityCardViewProps) {
  const gainLoss = security.gainLoss();
  const sign = gainLoss.amount > 0 ? "+" : "";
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
        <span className="v">{formatCurrency(security.avgCostPerShare())}</span>
      </div>
      <div className="security-field">
        <span className="k">Qty</span>
        <span className="v">{security.quantity}</span>
      </div>
      <div className="security-field">
        <span className="k">Value</span>
        <span className="v">{formatCurrency(security.marketValue())}</span>
      </div>
      <div className="security-field">
        <span className="k">Gain/Loss</span>
        <span className={`v ${gainLoss.amount === 0 ? "muted" : gainLoss.amount > 0 ? "positive" : "negative"}`}>
          {sign}
          {formatCurrency(gainLoss.amount)} ({sign}
          {formatPercentage(gainLoss.percent)})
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
