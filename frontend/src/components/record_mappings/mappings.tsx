interface BaseConfig {
  name: string;
}

interface BooleanConfig extends BaseConfig {
  type: "boolean";
  value_key: string;
}
interface DefaultConfig extends BaseConfig {
  type: "default";
}

type MetricConfig = DefaultConfig | BooleanConfig;

export const metricsDataMap: Record<string, MetricConfig> = {
  /*Key Metrics*/
  epv: {
    type: "default",
    name: "Earnings Power Value",
  },
  ev: {
    type: "default",
    name: "Enterprise Value",
  },
  roic: {
    type: "default",
    name: "ROIC",
  },
  oroic: {
    type: "default",
    name: "OROIC",
  },
  margin_of_safety: {
    type: "default",
    name: "Margin of Safety",
  },
  /*Boolean Metrics*/
  sufficient_current_ratio: {
    type: "boolean",
    name: "Sufficient Current Ratio",
    value_key: "sufficient_current_ratio_value",
  },
  reasonable_price_to_earnings_ratio: {
    type: "boolean",
    name: "Reasonable Price to Earnings Ratio",
    value_key: "reasonable_price_to_earnings_ratio_value",
  },
  conservatively_financed: {
    type: "boolean",
    name: "Conservatively Financed",
    value_key: "conservatively_financed_value",
  },
  no_losses: {
    type: "boolean",
    name: "No Losses",
    value_key: "no_losses_value",
  },
  sufficient_earnings_yield: {
    type: "boolean",
    name: "Sufficient Earnings Yield",
    value_key: "sufficient_earnings_yield_value",
  },
  share_buy_backs: {
    type: "boolean",
    name: "Stock Repurchase",
    value_key: "share_buy_backs_value",
  },
  /*Overall Metrics*/
  current_market_cap: {
    type: "default",
    name: "Current Market Cap",
  },
  invested_capital: {
    type: "default",
    name: "Invested Capital",
  },
  estimated_intangibles: {
    type: "default",
    name: "Estimated Intangibles",
  },
  average_interest_expense: {
    type: "default",
    name: "Average Interest Expense",
  },
  average_ebit: {
    type: "default",
    name: "Average EBIT",
  },
  average_debt: {
    type: "default",
    name: "Average Debt",
  },
  adjusted_assets: {
    type: "default",
    name: "Adjusted Assets",
  },
  total_liabilities: {
    type: "default",
    name: "Total Liabilities",
  },
  prevailing_equity: {
    type: "default",
    name: "Prevailing Equity",
  },
  prevailing_cash: {
    type: "default",
    name: "Prevailing Cash",
  },
  prevailing_debt: {
    type: "default",
    name: "Prevailing Debt",
  },
  net_ppe: {
    type: "default",
    name: "Net PPE",
  },
  net_working_capital: {
    type: "default",
    name: "Net Working Capital",
  },
  owners_earnings: {
    type: "default",
    name: "Owners Earnings",
  },
  maintenance_capex: {
    type: "default",
    name: "Maintenance Capex",
  },
  estimated_reproduction_value: {
    type: "default",
    name: "Estimated Reproduction Value",
  },
  market_value: {
    type: "default",
    name: "Market Value",
  },
  average_gross_margins: {
    type: "default",
    name: "Average Gross Margins",
  },
  return_on_equity: {
    type: "default",
    name: "Return on Equity",
  },
  average_eps_growth: {
    type: "default",
    name: "Average EPS Growth",
  },
  average_dividend_yield: {
    type: "default",
    name: "Average Dividend Yield",
  },
  /*Qualitative Metrics*/
  company_name: {
    type: "default",
    name: "Company Name",
  },
  description: {
    type: "default",
    name: "Description",
  },
  sector: {
    type: "default",
    name: "Sector",
  },
};
