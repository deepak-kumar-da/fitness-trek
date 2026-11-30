"""Unified live camera for Food, Barcode and Food label modes."""
from pathlib import Path
import streamlit.components.v1 as components

_FRONTEND = Path(__file__).resolve().parents[1] / "components" / "unified_camera" / "frontend"
_camera = components.declare_component("fitnesstrek_unified_camera", path=str(_FRONTEND))


def open_camera(*, key: str):
    """Return a captured event: food photo, barcode, or nutrition-label OCR."""
    value = _camera(key=key, default=None)
    return value if isinstance(value, dict) else None
