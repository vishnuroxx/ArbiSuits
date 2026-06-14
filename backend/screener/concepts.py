from __future__ import annotations

from typing import Any, Callable

from ..models.screenerModels import EventRecord, PriceSignal


Concept = Callable[[list[EventRecord], PriceSignal], dict[str, Any]]


def run_concepts(
    records: list[EventRecord],
    price_signal: PriceSignal,
    weights: dict[str, float],
) -> tuple[float, dict[str, dict[str, Any]]]:
    """Run configured concept checks and return a weighted total score."""
    results = {name: CONCEPTS[name](records, price_signal) for name in weights if name in CONCEPTS}
    total_weight = sum(weights[name] for name in results)
    score = sum(results[name]["score"] * weights[name] for name in results) / total_weight if total_weight else 0.0
    return round(score, 4), results


def clamp(value: float, upper: float) -> float:
    """Clamp a positive ratio to the 0.0-1.0 scoring range."""
    return min(1.0, max(0.0, value) / upper)


def price_dislocation(_records: list[EventRecord], price_signal: PriceSignal) -> dict[str, Any]:
    """Score how severe the ticker's recent price dislocation is."""
    distance = price_signal.distance_from_52w_low
    drawdown_30d = price_signal.drawdown_30d or 0.0
    drawdown_5d = price_signal.drawdown_5d or 0.0
    volume_ratio = price_signal.volume_ratio_30d or 1.0

    near_low = 1.0 - clamp(distance if distance is not None else 1.0, 0.25)
    month_drop = clamp(-drawdown_30d, 0.20)
    week_drop = clamp(-drawdown_5d, 0.08)
    volume_spike = clamp(volume_ratio - 1.0, 2.0)

    return {
        "score": round(0.45 * near_low + 0.35 * month_drop + 0.15 * week_drop + 0.05 * volume_spike, 4),
        "current_price": price_signal.current_price,
        "low_52w": price_signal.low_52w,
        "distance_from_52w_low": distance,
        "drawdown_30d": price_signal.drawdown_30d,
        "drawdown_5d": price_signal.drawdown_5d,
        "volume_ratio_30d": price_signal.volume_ratio_30d,
    }


def event_trigger(records: list[EventRecord], _price_signal: PriceSignal) -> dict[str, Any]:
    """Score the strength of negative SEC/news event evidence."""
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
    keywords = {word for record in records for word in record.matched_keywords}
    sources = {record.source for record in records}
    score = min(1.0, 0.15 + 0.12 * len(records) + 0.15 * len(sources) + 0.08 * len(keywords & strict))
    return {"score": round(score, 4), "records": len(records), "sources": sorted(sources)}


CONCEPTS: dict[str, Concept] = {
    "price_dislocation": price_dislocation,
    "event_trigger": event_trigger,
}
