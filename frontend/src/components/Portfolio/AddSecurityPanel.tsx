import { useState } from "react";
import { getQuote } from "../../api";
import type { SecurityInit } from "../../portfolio/domain";
import CategoryPicker from "./CategoryPicker";

export interface AddSecurityPanelProps {
  existingCategories: string[];
  onSubmit: (init: Omit<SecurityInit, "id">) => void;
  onClose: () => void;
}

export default function AddSecurityPanel({ existingCategories, onSubmit, onClose }: AddSecurityPanelProps) {
  const [ticker, setTicker] = useState("");
  const [quantity, setQuantity] = useState("");
  const [costBasis, setCostBasis] = useState("");
  const [category, setCategory] = useState(existingCategories[0] ?? "");
  const [livePrice, setLivePrice] = useState<number | null>(null);
  const [priceStatus, setPriceStatus] = useState<"idle" | "looking-up" | "unavailable">("idle");

  async function lookupPrice() {
    const symbol = ticker.trim();
    if (!symbol) return;
    setPriceStatus("looking-up");
    try {
      const price = await getQuote(symbol);
      setLivePrice(price);
      setPriceStatus(price == null ? "unavailable" : "idle");
    } catch {
      setLivePrice(null);
      setPriceStatus("unavailable");
    }
  }

  function handleSubmit() {
    const parsedQuantity = parseFloat(quantity);
    const parsedCostBasis = parseFloat(costBasis);
    if (!ticker.trim() || !category || !Number.isFinite(parsedQuantity) || !Number.isFinite(parsedCostBasis)) return;
    onSubmit({
      ticker: ticker.trim().toUpperCase(),
      quantity: parsedQuantity,
      costBasis: parsedCostBasis,
      category,
      livePrice,
    });
  }

  return (
    <div className="add-security-overlay" onClick={onClose}>
      <div className="add-security-panel" onClick={(e) => e.stopPropagation()}>
        <div className="add-security-header">
          <h2>Add security</h2>
          <button className="add-security-close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="add-security-form">
          <label htmlFor="asp-ticker">Ticker</label>
          <div className="add-security-search-row">
            <input
              id="asp-ticker"
              type="text"
              placeholder="e.g. AAPL"
              value={ticker}
              onChange={(e) => setTicker(e.target.value)}
            />
            <button type="button" className="btn btn-secondary" onClick={lookupPrice}>
              Look up price
            </button>
          </div>
          {priceStatus === "looking-up" && <p className="add-security-hint">Looking up live price…</p>}
          {priceStatus === "unavailable" && (
            <p className="add-security-hint">Price unavailable — enter cost basis manually.</p>
          )}
          {livePrice != null && <p className="add-security-hint">Live price: {livePrice}</p>}

          <label htmlFor="asp-qty">Quantity</label>
          <input
            id="asp-qty"
            type="number"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />

          <label htmlFor="asp-cost">Cost basis</label>
          <input
            id="asp-cost"
            type="number"
            value={costBasis}
            onChange={(e) => setCostBasis(e.target.value)}
          />

          <label>Category</label>
          <CategoryPicker categories={existingCategories} value={category} onChange={setCategory} />

          <div className="add-security-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={handleSubmit}>
              Add to portfolio
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
