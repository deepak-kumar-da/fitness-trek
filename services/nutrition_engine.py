"""Transparent nutrition calculations for FitnessTrek."""
from __future__ import annotations

import re
from typing import Mapping, Any

NUTRIENT_LABELS = {
    "calories": "Calories (kcal)",
    "protein_g": "Protein (g)",
    "carbs_g": "Carbohydrates (g)",
    "fat_g": "Fat (g)",
    "fiber_g": "Fiber (g)",
    "sugar_g": "Sugar (g)",
    "saturated_fat_g": "Saturated fat (g)",
    "salt_g": "Salt (g)",
}


def scale_nutrients(per_100g: Mapping[str, Any], portion_g: float) -> dict[str, float]:
    """Scale available per-100g nutrients to a confirmed gram portion."""
    if portion_g <= 0:
        raise ValueError("Portion must be greater than zero.")
    factor = float(portion_g) / 100.0
    result: dict[str, float] = {}
    for key in NUTRIENT_LABELS:
        value = per_100g.get(key)
        if value is None or value == "":
            continue
        try:
            number = float(value)
        except (TypeError, ValueError):
            continue
        if number >= 0:
            result[key] = round(number * factor, 2)
    return result


def nutrients_from_off(product: Mapping[str, Any]) -> dict[str, float]:
    """Extract Open Food Facts nutrient values expressed per 100 g."""
    nutriments = product.get("nutriments") or {}
    mapping = {
        "calories": ("energy-kcal_100g", "energy-kcal_value"),
        "protein_g": ("proteins_100g",),
        "carbs_g": ("carbohydrates_100g",),
        "fat_g": ("fat_100g",),
        "fiber_g": ("fiber_100g",),
        "sugar_g": ("sugars_100g",),
        "saturated_fat_g": ("saturated-fat_100g",),
        "salt_g": ("salt_100g",),
    }
    values: dict[str, float] = {}
    for target, candidates in mapping.items():
        for candidate in candidates:
            raw = nutriments.get(candidate)
            if raw is not None:
                try:
                    values[target] = float(raw)
                    break
                except (TypeError, ValueError):
                    pass
    if "calories" not in values and nutriments.get("energy_100g") is not None:
        try:
            values["calories"] = round(float(nutriments["energy_100g"]) / 4.184, 2)
        except (TypeError, ValueError):
            pass
    return values


def serving_size_grams(product: Mapping[str, Any]) -> float | None:
    """Read a declared serving quantity from Open Food Facts, never infer it."""
    quantity = product.get("serving_quantity")
    try:
        parsed = float(quantity)
        if parsed > 0:
            return parsed
    except (TypeError, ValueError):
        pass

    serving_text = str(product.get("serving_size") or "")
    match = re.search(r"(\d+(?:[.,]\d+)?)\s*(g|gram|grams)\b", serving_text, re.I)
    if match:
        try:
            parsed = float(match.group(1).replace(",", "."))
            return parsed if parsed > 0 else None
        except ValueError:
            return None
    return None


def packet_weight_grams(product: Mapping[str, Any]) -> float | None:
    """Parse the declared net pack quantity; supports g/kg and multipacks like 6 x 20 g."""
    quantity = str(product.get("quantity") or "").lower().replace(",", ".")
    # Multipack: e.g. 6 x 20 g = 120 g total.
    multi = re.search(r"(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)\s*(kg|g|grams?)\b", quantity)
    if multi:
        count, amount, unit = multi.groups()
        total = float(count) * float(amount)
        return total * 1000 if unit == "kg" else total

    # Single net quantity; avoid mistaking dimensions or serving text for pack size.
    match = re.search(r"(\d+(?:\.\d+)?)\s*(kg|g|grams?)\b", quantity)
    if match:
        amount, unit = match.groups()
        value = float(amount)
        return value * 1000 if unit == "kg" else value
    return None


def nutrients_for_packet_serving(product: Mapping[str, Any]) -> tuple[dict[str, float], str]:
    """Use source-provided per-serving values, else scale from declared serving grams."""
    nutriments = product.get("nutriments") or {}
    mapping = {
        "calories": ("energy-kcal_serving",),
        "protein_g": ("proteins_serving",),
        "carbs_g": ("carbohydrates_serving",),
        "fat_g": ("fat_serving",),
        "fiber_g": ("fiber_serving",),
        "sugar_g": ("sugars_serving",),
        "saturated_fat_g": ("saturated-fat_serving",),
        "salt_g": ("salt_serving",),
    }
    serving_values: dict[str, float] = {}
    for target, candidates in mapping.items():
        for candidate in candidates:
            raw = nutriments.get(candidate)
            if raw is not None:
                try:
                    serving_values[target] = float(raw)
                    break
                except (TypeError, ValueError):
                    pass

    size = serving_size_grams(product)
    if serving_values:
        serving_label = str(product.get("serving_size") or "")
        if not serving_label and size:
            serving_label = f"{size:g} g"
        return serving_values, f"Nutrition per packet serving ({serving_label or 'serving as listed'})"

    per_100g = nutrients_from_off(product)
    if size:
        return scale_nutrients(per_100g, size), f"Nutrition per packet serving ({size:g} g)"
    return per_100g, "Nutrition per 100 g (serving size not listed)"
