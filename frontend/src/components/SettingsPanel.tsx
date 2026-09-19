import { DEFAULT_SETTINGS } from "../api";
import { formatPercentage, formatNumber } from "../utils/format";
import Slider from "../utils/Slider";

export default function SettingsPanel({
  settings,
  setSettings,
  setSettingsOpen,
  handleSaveSettings,
  saving
}: any) {
  return (
    <div className="settings-panel">
      <div className="settings-panel-header">
        <div>
          <h2 className="settings-panel-title">Valuation assumptions</h2>
          <p className="settings-panel-subtitle">Adjust how conservatively ArbiSuits values a company.</p>
        </div>
        <button className="btn-secondary" onClick={() => setSettingsOpen(false)}>
          ✕
        </button>
      </div>
      <div className="settings-options">
        <Slider
          name="Tax Rate"
          min={0}
          max={0.5}
          step={0.005}
          data={settings}
          setData={setSettings}
          field="taxRate"
          formatter={formatPercentage}
          hint="Tax rate applied to owner earnings."
        />

        <Slider
          name="Cost of Equity"
          min={0.07}
          max={0.2}
          step={0.005}
          data={settings}
          setData={setSettings}
          field="costOfEquity"
          formatter={formatPercentage}
          hint="Required return on equity capital."
        />
        <Slider
          name="RND Multiplier"
          min={1}
          max={20}
          step={1}
          data={settings}
          setData={setSettings}
          field="RNDmultiplier"
          formatter={formatNumber}
          hint="How much past R&D spend is capitalised as intangible value."
        />
        <Slider
          name="SGA Multiplier"
          min={1}
          max={20}
          step={1}
          data={settings}
          setData={setSettings}
          field="SGAmultiplier"
          formatter={formatNumber}
          hint="How much past SG&A spend is capitalised as intangible value."
        />
        <Slider
          name="Max Current Ratio"
          min={1}
          max={5}
          step={0.1}
          data={settings}
          setData={setSettings}
          field="currentRatioSensitivity"
          formatter={formatNumber}
          hint="Minimum current assets ÷ current liabilities to pass."
        />
        <Slider
          name="Max Price to Earnings Ratio"
          min={5}
          max={50}
          step={1}
          data={settings}
          setData={setSettings}
          field="priceToEarningsRatioSensitivity"
          formatter={formatNumber}
          hint="Maximum price relative to earnings to pass."
        />
        <Slider
          name="Max Debt to Assets Ratio"
          min={0}
          max={0.5}
          step={0.005}
          data={settings}
          setData={setSettings}
          field="debtToAssetsRatio"
          formatter={formatNumber}
          hint="Maximum total debt relative to total assets to pass."
        />
      </div>
      <div className="settings-actions">
        <button onClick={handleSaveSettings} disabled={saving}>
          {saving ? <span className="spinner" /> : "Save"}
        </button>
        <button className="btn-secondary" onClick={() => setSettings({ ...DEFAULT_SETTINGS })}>
          Reset to defaults
        </button>
      </div>
    </div>
  );
}
