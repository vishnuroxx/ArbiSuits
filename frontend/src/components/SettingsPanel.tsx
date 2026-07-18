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
        <button onClick={() => setSettingsOpen(false)}>✕</button>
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
        />
        <Slider
          name="RND Multiplier"
          min={5}
          max={50}
          step={5}
          data={settings}
          setData={setSettings}
          field="RNDmultiplier"
          formatter={formatNumber}
        />
        <Slider
          name="SGA Multiplier"
          min={5}
          max={50}
          step={5}
          data={settings}
          setData={setSettings}
          field="SGAmultiplier"
          formatter={formatNumber}
        />
        <Slider
          name="Max Current Ratio"
          min={1}
          max={5}
          step={0.05}
          data={settings}
          setData={setSettings}
          field="currentRatioSensitivity"
          formatter={formatNumber}
        />
        <Slider
          name="Max Price to Earnings Ratio"
          min={0}
          max={50}
          step={5}
          data={settings}
          setData={setSettings}
          field="priceToEarningsRatioSensitivity"
          formatter={formatNumber}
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
        />
      </div>
      <div className="settings-actions">
        <button onClick={handleSaveSettings} disabled={saving}>
          {saving ? <span className="spinner" /> : "Save"}
        </button>
        <button onClick={() => setSettings({ ...DEFAULT_SETTINGS })}>
          Reset to defaults
        </button>
      </div>
    </div>
  );
}
