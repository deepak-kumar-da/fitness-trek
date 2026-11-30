"""Unified live camera for Food, Barcode and Food label modes."""
from pathlib import Path

import streamlit.components.v1 as components


# Resolve from this module's location so deployment working-directory changes
# cannot make the component frontend path point at the wrong folder.
_FRONTEND = (
    Path(__file__).resolve().parent.parent
    / "components"
    / "unified_camera"
    / "frontend"
).resolve()
_INDEX = _FRONTEND / "index.html"

if not _INDEX.is_file():
    raise FileNotFoundError(
        "FitnessTrek camera frontend is missing: "
        f"{_INDEX}. Ensure components/unified_camera/frontend/index.html "
        "is committed to the deployed GitHub branch."
)

_camera = components.declare_component(
    "fitnesstrek_unified_camera",
    path=str(_FRONTEND),
)


def open_camera(*, key: str):
    """Return a captured event: food photo, barcode, or nutrition-label OCR."""
    value = _camera(key=key, default=None)
    return value if isinstance(value, dict) else None
