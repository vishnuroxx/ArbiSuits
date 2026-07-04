import axios from "axios";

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
  category: string;
  datetime: number;
  headline: string;
  id: number;
  image: string;
  related: string;
  source: string;
  summary: string;
  url: string;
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
  const { data } = await api.post<AnalyseResponse & { analysed: boolean }>(
    "/analyseTicker",
    { ticker, settings },
  );
  return data.analysed ? data : null;
}

export async function getCompanyNews(ticker: string, days: number) {
  if (!ticker) return null;
  const { data } = await api.post<NewsItem[]>("/companyNews", { ticker, days });
  return data;
}

export async function getScreenerData() {
  const { data } = await api.get<ScreenerRow[]>("/getScreenerData");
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
