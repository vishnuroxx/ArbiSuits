import { useState } from "react";
import { formatNumber, formatScaled, type Unit } from "../utils/format";
import FinancialsChart, { type ChartSeries } from "./FinancialsChart";
import type { Financials } from "../api";

const TABS = [
  ["income", "Income"],
  ["balance", "Balance Sheet"],
  ["cashflow", "Cash Flow"],
] as const;

type Tab = (typeof TABS)[number][0];

const UNITS: Unit[] = ["auto", "K", "M", "B"];

const CHARTED: Record<Tab, [string, string][]> = {
  income: [
    ["Revenue", "var(--series-1)"],
    ["Net Income", "var(--series-2)"],
  ],
  balance: [
    ["Total Assets", "var(--series-1)"],
    ["Total Liabilities", "var(--series-2)"],
    ["Cash", "var(--series-3)"],
  ],
  cashflow: [
    ["Operating", "var(--series-1)"],
    ["Investing", "var(--series-2)"],
    ["Financing", "var(--series-3)"],
  ],
};

export default function FinancialsPanel({
  financials,
}: {
  financials: Financials | null | undefined;
}) {
  const [tab, setTab] = useState<Tab>("income");
  const [unit, setUnit] = useState<Unit>("auto");

  if (financials === undefined) {
    return (
      <section className="financials">
        <h2>Financials</h2>
        <div className="panel-loading"><span className="spinner" /> Loading financials…</div>
      </section>
    );
  }

  if (!financials?.years.length) {
    return (
      <section className="financials">
        <h2>Financials</h2>
        <p>No financial statements available.</p>
      </section>
    );
  }

  const { currency } = financials;
  const years = financials.years.slice().reverse();
  const statement = financials[tab];
  const ordered = (values: (number | null)[]) => values.slice().reverse();

  const series: ChartSeries[] = CHARTED[tab]
    .filter(([label]) => statement[label]?.some((v) => v != null))
    .map(([label, color]) => ({ label, color, values: ordered(statement[label]) }));

  return (
    <section className="financials">
      <div className="financials-header">
        <h2>Financials</h2>
        <div className="financials-tabs">
          {TABS.map(([key, label]) => (
            <button
              key={key}
              className={tab === key ? "active" : ""}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {series.length > 0 && (
        <FinancialsChart series={series} years={years} currency={currency} />
      )}

      <div className="financials-units">
        <span>Unit</span>
        {UNITS.map((u) => (
          <button
            key={u}
            className={unit === u ? "active" : ""}
            onClick={() => setUnit(u)}
          >
            {u === "auto" ? "Auto" : u}
          </button>
        ))}
      </div>

      <div className="financials-scroll">
        <table className="screener-table">
          <thead>
            <tr>
              <th>{currency}</th>
              {years.map((year) => (
                <th key={year}>{year}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Object.entries(statement).map(([label, values]) => (
              <tr key={label}>
                <td>{label}</td>
                {/* EPS is per-share — never scaled to K/M/B */}
                {ordered(values).map((value, i) => (
                  <td key={i}>
                    {value == null
                      ? "—"
                      : label === "EPS"
                        ? formatNumber(value)
                        : formatScaled(value, unit, currency)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
