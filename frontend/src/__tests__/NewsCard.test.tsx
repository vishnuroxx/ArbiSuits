// Tests for NewsCard: renders headline + source·time, and omits the image when absent.
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import NewsCard from "../components/news/NewsCard";

const base = {
  headline: "Tesla beats Q3 delivery estimates",
  source: "Reuters",
  url: "https://ex.com/a",
  datetime: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
  image: "https://ex.com/thumb.jpg",
};

describe("NewsCard", () => {
  it("renders the headline and source · relative time", () => {
    render(<NewsCard news={base} />);
    expect(screen.getByText(base.headline)).toBeInTheDocument();
    expect(screen.getByText(/Reuters · 3 hours ago/)).toBeInTheDocument();
  });

  it("renders the thumbnail when present", () => {
    const { container } = render(<NewsCard news={base} />);
    expect(container.querySelector("img.news-image")).not.toBeNull();
  });

  it("renders no image element when the article has none", () => {
    const { container } = render(<NewsCard news={{ ...base, image: null }} />);
    expect(container.querySelector("img")).toBeNull();
  });
});
