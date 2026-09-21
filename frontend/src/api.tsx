import axios from "axios";
import type { Holding } from "./portfolio/domain";
import type { PriceHistory } from "./portfolio/priceHistory";
import type { StartPrices } from "./portfolio/startPrices";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "",
  withCredentials: true, // send/receive the httpOnly session cookie
});

export interface Settings {
  taxRate: number;
  costOfEquity: number;
  RNDmultiplier: number;
  SGAmultiplier: number;
  currentRatioSensitivity: number;
  priceToEarningsRatioSensitivity: number;
  debtToAssetsRatio: number;
}

export const DEFAULT_SETTINGS: Settings = {
  taxRate: 0.22,
  costOfEquity: 0.1,
  RNDmultiplier: 10,
  SGAmultiplier: 5,
  currentRatioSensitivity: 1.5,
  priceToEarningsRatioSensitivity: 30,
  debtToAssetsRatio: 0.25,
};

export interface KeyMetric {
  name: string;
  value: number;
  note: string;
}

export interface AnalyseResponse {
  keyMetrics: Record<string, KeyMetric>;
  overallMetrics: Record<string, number>;
  booleanMetrics: Record<string, [boolean, number | null]>;
  qualitativeMetrics: Record<string, string>;
}

export interface NewsItem {
  headline: string;
  source: string | null;
  url: string;
  image: string | null;
  datetime: string | null;
}

export type Statement = Record<string, (number | null)[]>;

export interface Financials {
  years: string[];
  currency: string;
  income: Statement;
  balance: Statement;
  cashflow: Statement;
}

export interface ScreenerRow {
  ticker_id: string;
  company_name: string;
  margin_of_safety: number;
}

export interface AuthUser {
  id: string;
  email: string;
  username: string | null;
}

export async function analyseTicker(ticker: string, settings: Settings) {
  const { data } = await api.post<AnalyseResponse>("/analyseTicker", {
    ticker,
    settings,
  });
  console.log(data);
  return data;
}

export async function validateTicker(ticker: string) {
  const { data } = await api.get<{ valid: boolean }>(`/validateTicker/${encodeURIComponent(ticker)}`);
  return data.valid;
}

const UPSTREAM_TIMEOUT = 20000;

export async function getCompanyNews(ticker: string, days: number) {
  if (!ticker) return null;
  const { data } = await api.post<NewsItem[]>("/companyNews", { ticker, days }, { timeout: UPSTREAM_TIMEOUT });
  return data;
}

export async function getFinancials(ticker: string) {
  if (!ticker) return null;
  const { data } = await api.get<Financials>(`/financials/${encodeURIComponent(ticker)}`, { timeout: UPSTREAM_TIMEOUT });
  return data;
}

export async function getSpyHistory() {
  const { data } = await api.get<PriceHistory>("/portfolio/spyHistory", { timeout: UPSTREAM_TIMEOUT });
  return data;
}

export async function getPortfolioHistory(holdings: Holding[]) {
  const { data } = await api.post<PriceHistory>("/portfolio/history", { holdings }, { timeout: UPSTREAM_TIMEOUT });
  return data;
}

export async function getStartPrices(tickers: string[], date: string) {
  const { data } = await api.post<{ prices: StartPrices }>("/portfolio/prices", { tickers, date }, { timeout: UPSTREAM_TIMEOUT });
  return data.prices;
}

export async function getQuote(ticker: string) {
  const { data } = await api.get<{ price: number | null }>(`/portfolio/quote/${encodeURIComponent(ticker)}`, {
    timeout: UPSTREAM_TIMEOUT,
  });
  return data.price;
}

export async function getScreenerData() {
  const { data } = await api.get<ScreenerRow[]>("/getScreenerData");
  return data;
}

export async function getSettings() {
  const { data } = await api.get<Settings>("/settings");
  return data;
}

export async function saveSettings(settings: Settings) {
  const { data } = await api.put<Settings>("/settings", settings);
  return data;
}

export async function register(
  email: string,
  password: string,
  username?: string,
) {
  const { data } = await api.post<AuthUser>("/auth/register", {
    email,
    password,
    username: username || null,
  });
  return data;
}

export async function login(email: string, password: string) {
  const { data } = await api.post<AuthUser>("/auth/login", { email, password });
  return data;
}

export async function logout() {
  await api.post("/auth/logout");
}

export async function getMe() {
  const { data } = await api.get<AuthUser>("/auth/me");
  return data;
}
