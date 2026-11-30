"""Conservative nutrition-table extraction from browser OCR text.

Values are suggestions only. Users must review the printed label before calculating.
"""
from __future__ import annotations

import re


NUMBER = r"(\\d+(?:[.,]\\d+)?)"
PATTERNS = {
    "calories": [
        rf"(?:energy|calories?)\\s*[:：-]?\\s*{NUMBER}\\s*(kcal|cal)?",
    ],
    "protein_g": [rf"protein\\s*[:：-]?\\s*{NUMBER}\\s*g?"],
    "carbs_g": [
        rf"(?:total\\s+)?carbohydrates?\\s*[:：-]?\\s*{NUMBER}\\s*g?",
        rf"carbs?\\s*[:：-]?\\s*{NUMBER}\\s*g?",
    ],
    "fat_g": [rf"(?:total\\s+)?fat\\s*[:：-]?\\s*{NUMBER}\\s*g?"],
    "fiber_g": [rf"(?:dietary\\s+)?fib(?:er|re)\\s*[:：-]?\\s*{NUMBER}\\s*g?"],
    "sugar_g": [rf"(?:total\\s+)?sugars?\\s*[:：-]?\\s*{NUMBER}\\s*g?"],
    "saturated_fat_g": [
        rf"(?:saturated|sat\\.?\\s*fat)\\s*(?:fat)?\\s*[:：-]?\\s*{NUMBER}\\s*g?"
    ],
    "salt_g": [rf"salt\\s*[:：-]?\\s*{NUMBER}\\s*(mg|g)?"],
}


def extract_nutrition(text: str) -> dict[str, float]:
    """Extract likely label values; ambiguous or absent values are left blank."""
    normalized = str(text or "").lower().replace("|", " ")
    normalized = re.sub(r"[\\t ]+", " ", normalized)
    found: dict[str, float] = {}

    for key, patterns in PATTERNS.items():
        for pattern in patterns:
            match = re.search(pattern, normalized, re.I)
            if not match:
                continue
            try:
                value = float(match.group(1).replace(",", "."))
                unit = (match.group(2) or "").lower() if match.lastindex and match.lastindex >= 2 else ""
                if key == "calories" and unit == "kj":
                    value /= 4.184
                elif key == "salt_g" and unit == "mg":
                    value /= 1000
                if 0 <= value <= (10000 if key == "calories" else 1000):
                    found[key] = round(value, 2)
                    break
            except (TypeError, ValueError):
                continue

    # Some labels list sodium rather than salt. Convert sodium to salt equivalent.
    if "salt_g" not in found:
        sodium = re.search(rf"sodium\\s*[:：-]?\\s*{NUMBER}\\s*(mg|g)?", normalized, re.I)
        if sodium:
            try:
                amount = float(sodium.group(1).replace(",", "."))
                unit = (sodium.group(2) or "mg").lower()
                sodium_g = amount / 1000 if unit == "mg" else amount
                found["salt_g"] = round(sodium_g * 2.5, 2)
            except (TypeError, ValueError):
                pass

    return found
