"""Barcode decoding from camera images and Open Food Facts lookup."""
from __future__ import annotations

from io import BytesIO
import requests
import zxingcpp
from PIL import Image, ImageOps

API_URL = "https://world.openfoodfacts.org/api/v2/product/{barcode}.json"
FIELDS = "product_name,brands,quantity,nutriments,image_url,code,ingredients_text"


class BarcodeLookupError(Exception):
    """Raised when a barcode cannot be decoded or looked up."""


def decode_barcode_image(image_bytes: bytes) -> str:
    """Decode the first supported barcode from a camera image."""
    try:
        image = Image.open(BytesIO(image_bytes))
        image = ImageOps.exif_transpose(image).convert("RGB")
        results = zxingcpp.read_barcodes(image)
    except Exception as exc:
        raise BarcodeLookupError("The camera image could not be read. Please try again.") from exc

    for result in results:
        code = "".join(ch for ch in result.text if ch.isdigit())
        if len(code) in (8, 12, 13, 14):
            return code
    raise BarcodeLookupError(
        "No supported product barcode was detected. Hold the barcode steady, keep it in focus "
        "and try again in good light."
    )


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
