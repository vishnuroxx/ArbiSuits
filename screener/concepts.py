from __future__ import annotations

from typing import Any, Callable


Concept = Callable[[list[dict[str, Any]], dict[str, Any]], dict[str, Any]]


def run_concepts(
    records: list[dict[str, Any]],
    price_signal: dict[str, Any],
    weights: dict[str, float],
) -> tuple[float, dict[str, dict[str, Any]]]:
    results = {name: CONCEPTS[name](records, price_signal) for name in weights if name in CONCEPTS}
    total_weight = sum(weights[name] for name in results)
    score = sum(results[name]["score"] * weights[name] for name in results) / total_weight if total_weight else 0.0
    return round(score, 4), results


def price_dislocation(_records: list[dict[str, Any]], price_signal: dict[str, Any]) -> dict[str, Any]:
    distance = price_signal.get("distance_from_52w_low")
    drawdown_30d = price_signal.get("drawdown_30d") or 0.0
    drawdown_5d = price_signal.get("drawdown_5d") or 0.0
    volume_ratio = price_signal.get("volume_ratio_30d") or 1.0

    near_low = 1.0 - min(1.0, max(0.0, distance if distance is not None else 1.0) / 0.25)
    month_drop = min(1.0, max(0.0, -drawdown_30d) / 0.20)
    week_drop = min(1.0, max(0.0, -drawdown_5d) / 0.08)
    volume_spike = min(1.0, max(0.0, volume_ratio - 1.0) / 2.0)

    return {
        "score": round(0.45 * near_low + 0.35 * month_drop + 0.15 * week_drop + 0.05 * volume_spike, 4),
        "current_price": price_signal.get("current_price"),
        "low_52w": price_signal.get("low_52w"),
        "distance_from_52w_low": distance,
        "drawdown_30d": price_signal.get("drawdown_30d"),
        "drawdown_5d": price_signal.get("drawdown_5d"),
        "volume_ratio_30d": price_signal.get("volume_ratio_30d"),
    }


def event_trigger(records: list[dict[str, Any]], _price_signal: dict[str, Any]) -> dict[str, Any]:
    if not records:
        return {"score": 0.0, "records": 0, "sources": []}

    strict = {
        "class action",
        "complaint",
        "investigation",
        "lawsuit",
        "litigation",
        "recall",
        "sanction",
        "settlement",
    }
    keywords = {word for record in records for word in record["matched_keywords"]}
    sources = {record["source"] for record in records}
    score = min(1.0, 0.15 + 0.12 * len(records) + 0.15 * len(sources) + 0.08 * len(keywords & strict))
    return {"score": round(score, 4), "records": len(records), "sources": sorted(sources)}


CONCEPTS: dict[str, Concept] = {
    "price_dislocation": price_dislocation,
    "event_trigger": event_trigger,
}
