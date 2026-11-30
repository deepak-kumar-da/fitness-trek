"""Small, transparent nutrition calculations for FitnessTrek.

All source nutrients are interpreted as values per 100 g. The engine scales
those values to the portion entered by the user; it does not guess portions.
"""
from __future__ import annotations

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
    """Scale available per-100g nutrients to a user-confirmed gram portion."""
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
        if number < 0:
            continue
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
    # OFF sometimes provides energy in kJ but not kcal.
    if "calories" not in values and nutriments.get("energy_100g") is not None:
        try:
            values["calories"] = round(float(nutriments["energy_100g"]) / 4.184, 2)
        except (TypeError, ValueError):
            pass
    return values
