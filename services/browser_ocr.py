"""Browser-side OCR component for nutrition labels."""
from pathlib import Path
import streamlit.components.v1 as components

_FRONTEND = Path(__file__).resolve().parents[1] / "components" / "nutrition_ocr" / "frontend"
_ocr = components.declare_component("fitnesstrek_nutrition_label_ocr", path=str(_FRONTEND))

def scan_nutrition_label(*, key: str) -> str | None:
    """Return OCR text extracted locally in the user's browser."""
    value = _ocr(key=key, default=None)
    if isinstance(value, str) and value.strip():
        return value.strip()
    return None
