"""Open Food Facts barcode product lookup."""
from __future__ import annotations

import requests

API_URL = "https://world.openfoodfacts.org/api/v2/product/{barcode}.json"
FIELDS = "product_name,brands,quantity,serving_size,serving_quantity,nutriments,image_url,code,ingredients_text"


class BarcodeLookupError(Exception):
    """Raised when a barcode cannot be looked up."""


def lookup_barcode(barcode: str) -> dict:
    code = "".join(ch for ch in str(barcode).strip() if ch.isdigit())
    if len(code) not in (8, 12, 13, 14):
        raise BarcodeLookupError("A valid 8, 12, 13 or 14 digit barcode was not detected.")
    try:
        response = requests.get(
            API_URL.format(barcode=code),
            params={"fields": FIELDS},
            headers={"User-Agent": "FitnessTrek/0.1 (nutrition lookup)"},
            timeout=12,
        )
        response.raise_for_status()
        payload = response.json()
    except requests.RequestException as exc:
        raise BarcodeLookupError("The product database could not be reached. Please try again.") from exc
    except ValueError as exc:
        raise BarcodeLookupError("The product database returned an unreadable response.") from exc

    if payload.get("status") != 1 or not payload.get("product"):
        raise BarcodeLookupError(
            f"Barcode {code} was read, but no product was found. You can enter nutrition manually."
        )
    return payload["product"]
