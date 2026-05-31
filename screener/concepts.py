from __future__ import annotations

from typing import Any, Callable


Concept = Callable[[list[dict[str, Any]], dict[str, Any]], dict[str, Any]]


def run_concepts(
    records: list[dict[str, Any]],
    financials: dict[str, Any],
    weights: dict[str, float],
) -> tuple[float, dict[str, dict[str, Any]]]:
    """Runs only the concepts mounted in screener_config.json."""

    results = {name: CONCEPTS[name](records, financials) for name in weights if name in CONCEPTS}
    total_weight = sum(weights[name] for name in results)
    if not total_weight:
        return 0.0, results
    score = sum(results[name]["score"] * weights[name] for name in results) / total_weight
    return round(score, 4), results


def event_trigger(records: list[dict[str, Any]], financials: dict[str, Any]) -> dict[str, Any]:
    """Temporary legal/regulatory downturn signal."""

    strict = {"litigation", "lawsuit", "settlement", "sanction", "complaint"}
    keywords = {word for record in records for word in record["matched_keywords"]}
    sources = {record["source"] for record in records}
    score = min(1.0, 0.25 + 0.12 * len(records) + 0.15 * len(sources) + 0.08 * len(keywords & strict))
    return {"score": round(score, 4), "records": len(records), "sources": sorted(sources)}


def margin_of_safety(records: list[dict[str, Any]], financials: dict[str, Any]) -> dict[str, Any]:
    """Cheapness proxy using free-cash-flow yield."""

    fcf_yield = _ratio(financials.get("free_cash_flow"), financials.get("market_cap"))
    return {"score": round(min(1.0, max(0.0, (fcf_yield or 0) / 0.08)), 4), "fcf_yield": fcf_yield}


def value_trap(records: list[dict[str, Any]], financials: dict[str, Any]) -> dict[str, Any]:
    """Basic survivability check: liquidity, leverage, cash generation."""

    current_ratio = _ratio(financials.get("current_assets"), financials.get("current_liabilities"))
    debt_to_equity = _ratio(financials.get("total_debt"), financials.get("total_equity"))
    checks = {
        "current_ratio_ok": current_ratio is not None and current_ratio >= 1.0,
        "debt_to_equity_ok": debt_to_equity is not None and debt_to_equity <= 1.5,
        "cash_flow_positive": (financials.get("operating_cash_flow") or 0) > 0,
    }
    return {
        "score": round(sum(checks.values()) / len(checks), 4),
        "current_ratio": current_ratio,
        "debt_to_equity": debt_to_equity,
        **checks,
    }


def _ratio(left: float | None, right: float | None) -> float | None:
    return None if left is None or right in (None, 0) else left / right


CONCEPTS: dict[str, Concept] = {
    "event_trigger": event_trigger,
    "margin_of_safety": margin_of_safety,
    "value_trap": value_trap,
}
