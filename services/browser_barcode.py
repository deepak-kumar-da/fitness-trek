"""Browser-native barcode scanner Streamlit component."""
from pathlib import Path

import streamlit.components.v1 as components

_FRONTEND = (
    Path(__file__).resolve().parents[1]
    / "components"
    / "barcode_scanner"
    / "frontend"
)

_browser_scanner = components.declare_component(
    "fitnesstrek_browser_barcode_scanner",
    path=str(_FRONTEND),
)


def scan_barcode(*, key: str) -> str | None:
    """Open the device camera in the browser and return a detected barcode."""
    value = _browser_scanner(key=key, default=None)
    if isinstance(value, str) and value.isdigit() and len(value) in (8, 12, 13, 14):
        return value
    return None
