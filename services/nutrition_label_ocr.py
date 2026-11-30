"""Conservative extraction of nutrition values from OCR text."""
from __future__ import annotations
import re

PATTERNS = {
    "calories": [r"calories?\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(?:kcal|cal)?"],
    "protein_g": [r"protein\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*g?"],
    "carbs_g": [r"(?:total\s+)?carbohydrates?\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*g?", r"carbs?\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*g?"],
    "fat_g": [r"(?:total\s+)?fat\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*g?"],
    "fiber_g": [r"(?:dietary\s+)?fibre?\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*g?"],
    "sugar_g": [r"(?:total\s+)?sugars?\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*g?"],
    "saturated_fat_g": [r"(?:saturated|sat\.?\s*fat)\s*(?:fat)?\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*g?"],
    "salt_g": [r"salt\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*g?"],
}

def extract_nutrition(text: str) -> dict[str, float]:
    """Extract likely nutrient amounts; user must verify before using."""
    normalized = re.sub(r"[|]", " ", str(text or "").lower())
    normalized = re.sub(r"\s+", " ", normalized)
    found = {}
    for key, patterns in PATTERNS.items():
        for pattern in patterns:
            match = re.search(pattern, normalized, re.I)
            if match:
                try:
                    value = float(match.group(1))
                    if 0 <= value <= (10000 if key == "calories" else 1000):
                        found[key] = value
                        break
                except (TypeError, ValueError):
                    pass
    return found
