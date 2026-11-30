"""Search Open Food Facts for live food/product suggestions."""
from __future__ import annotations

import requests

SEARCH_URL = "https://world.openfoodfacts.org/cgi/search.pl"
FIELDS = "code,product_name,brands,quantity,serving_size,serving_quantity,nutriments,image_url"


def search_food_suggestions(query: str, limit: int = 8) -> list[dict]:
    """Return matching products with any available nutrition data."""
    query = str(query or "").strip()
    if len(query) < 2:
        return []
    try:
        response = requests.get(
            SEARCH_URL,
            params={
                "search_terms": query,
                "search_simple": 1,
                "action": "process",
                "json": 1,
                "page_size": max(1, min(int(limit), 12)),
                "fields": FIELDS,
            },
            headers={"User-Agent": "FitnessTrek/0.1 (food suggestions)"},
            timeout=8,
        )
        response.raise_for_status()
        payload = response.json()
    except (requests.RequestException, ValueError):
        return []

    results = []
    for product in payload.get("products", []):
        name = str(product.get("product_name") or "").strip()
        if not name:
            continue
        brand = str(product.get("brands") or "").strip()
        results.append({
            "name": name,
            "brand": brand,
            "label": f"{name} — {brand}" if brand else name,
            "product": product,
        })
    return results
