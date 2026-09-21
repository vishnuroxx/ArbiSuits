// Tests for the api client: each call hits the right endpoint with the right payload.
import { beforeEach, describe, expect, it, vi } from "vitest";

// Stub the axios instance so we can assert what the API layer sends, without a network call.
const { post, get, put } = vi.hoisted(() => ({ post: vi.fn(), get: vi.fn(), put: vi.fn() }));
vi.mock("axios", () => ({ default: { create: () => ({ post, get, put }) } }));

import {
  analyseTicker,
  getCompanyNews,
  getMe,
  getPortfolioHistory,
  getQuote,
  getStartPrices,
  getScreenerData,
  getSettings,
  login,
  logout,
  register,
  saveSettings,
  validateTicker,
  type Settings,
} from "../api";

const settings: Settings = {
  taxRate: 0.38,
  costOfEquity: 0.1,
  RNDmultiplier: 10,
  SGAmultiplier: 5,
  currentRatioSensitivity: 1.5,
  priceToEarningsRatioSensitivity: 30,
  debtToAssetsRatio: 0.25,
};

beforeEach(() => {
  post.mockReset();
  get.mockReset();
  put.mockReset();
});

describe("api client", () => {
  it("login posts credentials and returns the user", async () => {
    post.mockResolvedValue({ data: { id: "1", email: "a@b.com", username: null } });
    const user = await login("a@b.com", "pw");
    expect(post).toHaveBeenCalledWith("/auth/login", { email: "a@b.com", password: "pw" });
    expect(user.email).toBe("a@b.com");
  });

  it("register passes the username through", async () => {
    post.mockResolvedValue({ data: { id: "1", email: "a@b.com", username: "ann" } });
    await register("a@b.com", "pw", "ann");
    expect(post).toHaveBeenCalledWith("/auth/register", {
      email: "a@b.com",
      password: "pw",
      username: "ann",
    });
  });

  it("validateTicker asks the backend and returns the verdict", async () => {
    get.mockResolvedValue({ data: { valid: false } });
    expect(await validateTicker("ZZZZQ")).toBe(false);
    expect(get).toHaveBeenCalledWith("/validateTicker/ZZZZQ");
  });

  it("getQuote URL-encodes the ticker, so stray path characters in stored data can't reshape the request", async () => {
    get.mockResolvedValue({ data: { price: 100 } });
    await getQuote("AA/PL?x=1");
    expect(get).toHaveBeenCalledWith("/portfolio/quote/AA%2FPL%3Fx%3D1", expect.objectContaining({ timeout: expect.any(Number) }));
  });

  it("getPortfolioHistory posts the holdings and returns the combined history", async () => {
    const history = { dates: ["2026-09-18"], closes: [5182.65] };
    post.mockResolvedValue({ data: history });
    const holdings = [
      { ticker: "AAPL", quantity: 10 },
      { ticker: "TSLA", quantity: 5 },
    ];

    expect(await getPortfolioHistory(holdings)).toEqual(history);
    expect(post).toHaveBeenCalledWith("/portfolio/history", { holdings }, expect.objectContaining({ timeout: expect.any(Number) }));
  });

  it("getStartPrices posts the tickers and date, and returns just the prices", async () => {
    const prices = { AAPL: { startDate: "2024-03-18", startPrice: 173.72, latestDate: "2026-09-18", latestPrice: 336.13 }, ZZZZ: null };
    post.mockResolvedValue({ data: { prices } });

    expect(await getStartPrices(["AAPL", "ZZZZ"], "2024-03-18")).toEqual(prices);
    expect(post).toHaveBeenCalledWith(
      "/portfolio/prices",
      { tickers: ["AAPL", "ZZZZ"], date: "2024-03-18" },
      expect.objectContaining({ timeout: expect.any(Number) }),
    );
  });

  it("register defaults a missing username to null", async () => {
    post.mockResolvedValue({ data: {} });
    await register("a@b.com", "pw");
    expect(post).toHaveBeenCalledWith("/auth/register", {
      email: "a@b.com",
      password: "pw",
      username: null,
    });
  });

  it("analyseTicker posts the ticker and settings", async () => {
    post.mockResolvedValue({ data: { keyMetrics: {} } });
    await analyseTicker("AAPL", settings);
    expect(post).toHaveBeenCalledWith("/analyseTicker", { ticker: "AAPL", settings });
  });

  it("getCompanyNews posts the ticker and day range", async () => {
    post.mockResolvedValue({ data: [{ headline: "hi" }] });
    const news = await getCompanyNews("AAPL", 3);
    expect(post).toHaveBeenCalledWith("/companyNews", { ticker: "AAPL", days: 3 }, { timeout: 20000 });
    expect(news?.[0].headline).toBe("hi");
  });

  it("getCompanyNews short-circuits when no ticker is given", async () => {
    const news = await getCompanyNews("", 3);
    expect(news).toBeNull();
    expect(post).not.toHaveBeenCalled();
  });

  it("getScreenerData fetches the screener rows", async () => {
    get.mockResolvedValue({
      data: [{ ticker_id: "AAPL", company_name: "Apple", margin_of_safety: 0.25 }],
    });
    const rows = await getScreenerData();
    expect(get).toHaveBeenCalledWith("/getScreenerData");
    expect(rows[0].ticker_id).toBe("AAPL");
  });

  it("getMe reads the current user", async () => {
    get.mockResolvedValue({ data: { id: "1", email: "a@b.com", username: null } });
    const user = await getMe();
    expect(get).toHaveBeenCalledWith("/auth/me");
    expect(user.id).toBe("1");
  });

  it("logout posts to the logout endpoint", async () => {
    post.mockResolvedValue({ data: undefined });
    await logout();
    expect(post).toHaveBeenCalledWith("/auth/logout");
  });

  it("getSettings reads the user's saved settings", async () => {
    get.mockResolvedValue({ data: { ...settings, taxRate: 0.2 } });
    const saved = await getSettings();
    expect(get).toHaveBeenCalledWith("/settings");
    expect(saved.taxRate).toBe(0.2);
  });

  it("saveSettings puts the settings to the backend", async () => {
    put.mockResolvedValue({ data: settings });
    await saveSettings(settings);
    expect(put).toHaveBeenCalledWith("/settings", settings);
  });
});
