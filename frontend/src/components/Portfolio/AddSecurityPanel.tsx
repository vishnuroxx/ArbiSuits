import { useState } from "react";
import { getQuote } from "../../api";
import type { SecurityInit } from "../../portfolio/domain";
import CategoryPicker from "./CategoryPicker";
import { toast } from "../Toast";

export interface AddSecurityPanelProps {
  existingCategories: string[];
  onSubmit: (init: Omit<SecurityInit, "id">) => void;
  onClose: () => void;
}

type TickerStatus = "idle" | "checking" | "valid" | "invalid" | "unavailable";

const TICKER_SHAPE = /^[A-Za-z.-]{1,10}$/;

export default function AddSecurityPanel({ existingCategories, onSubmit, onClose }: AddSecurityPanelProps) {
  const [ticker, setTicker] = useState("");
  const [quantity, setQuantity] = useState("");
  const [pricePerShare, setPricePerShare] = useState("");
  const [category, setCategory] = useState(existingCategories[0] ?? "");
  const [livePrice, setLivePrice] = useState<number | null>(null);
  const [tickerStatus, setTickerStatus] = useState<TickerStatus>("idle");
  const [checkedTicker, setCheckedTicker] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  /** Validates the ticker and fetches its live price; `overwritePrice` forces it into "Price per share" (used by the manual button). */
  async function fetchQuote(overwritePrice: boolean): Promise<TickerStatus> {
    const symbol = ticker.trim().toUpperCase();
    if (!symbol) {
      setTickerStatus("idle");
      return "idle";
    }
    if (!TICKER_SHAPE.test(symbol)) {
      setCheckedTicker(symbol);
      setTickerStatus("invalid");
      setLivePrice(null);
      toast(`"${symbol}" is not a recognised ticker`);
      return "invalid";
    }
    setTickerStatus("checking");
    try {
      const price = await getQuote(symbol);
      setCheckedTicker(symbol);
      const status = price == null ? "invalid" : "valid";
      setTickerStatus(status);
      setLivePrice(price);
      if (price != null && (overwritePrice || !pricePerShare)) setPricePerShare(String(price));
      if (status === "invalid") toast(`"${symbol}" is not a recognised ticker`);
      return status;
    } catch {
      // The lookup itself failed, which says nothing about the ticker. Leave it unchecked so the next click retries.
      setCheckedTicker(null);
      setTickerStatus("unavailable");
      setLivePrice(null);
      toast(`Couldn't check the price for "${symbol}" right now. Please try again.`);
      return "unavailable";
    }
  }

  async function handleSubmit() {
    if (submitting) return;
    setSubmitting(true);
    try {
      const parsedQuantity = parseFloat(quantity);
      const parsedPrice = parseFloat(pricePerShare);
      const symbol = ticker.trim().toUpperCase();
      if (!symbol || !category) {
        setFormError("Enter a ticker and pick a category.");
        return;
      }
      let status = tickerStatus;
      if (checkedTicker !== symbol || status === "idle") status = await fetchQuote(false);
      if (status !== "valid") {
        setFormError(null);
        return;
      }
      if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
        setFormError("Quantity must be greater than 0.");
        return;
      }
      if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
        setFormError("Price per share must be greater than 0.");
        return;
      }
      setFormError(null);
      onSubmit({
        ticker: symbol,
        quantity: parsedQuantity,
        costBasis: parsedQuantity * parsedPrice,
        category,
        livePrice,
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="add-security-overlay" onClick={onClose}>
      <div className="add-security-panel" onClick={(e) => e.stopPropagation()}>
        <div className="add-security-header">
          <h2>Add Security</h2>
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
              onChange={(e) => {
                setTicker(e.target.value);
                setTickerStatus("idle");
              }}
            />
          </div>

          <label htmlFor="asp-qty">Quantity</label>
          <input
            id="asp-qty"
            type="number"
            min="0"
            step="any"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />

          <label htmlFor="asp-price">Price per share</label>
          <div className="add-security-search-row">
            <input
              id="asp-price"
              type="number"
              min="0"
              step="any"
              placeholder="Price you paid"
              value={pricePerShare}
              onChange={(e) => setPricePerShare(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-secondary"
              disabled={tickerStatus === "checking"}
              onClick={() => fetchQuote(true)}
            >
              {tickerStatus === "checking" ? "Checking…" : "Use current price"}
            </button>
          </div>

          <label>Category</label>
          <CategoryPicker categories={existingCategories} value={category} onChange={setCategory} />

          {formError && <p className="add-security-error">{formError}</p>}

          <div className="add-security-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={tickerStatus === "checking" || submitting}
              onClick={handleSubmit}
            >
              {tickerStatus === "checking" ? "Checking…" : "Add to portfolio"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
