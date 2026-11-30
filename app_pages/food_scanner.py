import base64

import streamlit as st

from services.barcode_service import BarcodeLookupError, lookup_barcode
from services.unified_camera import open_camera
from services.nutrition_engine import (
    NUTRIENT_LABELS,
    nutrients_for_packet_serving,
    nutrients_from_off,
    scale_nutrients,
)
from services.nutrition_label_ocr import extract_nutrition
from services.session_diary import add_session_meal, meal_type_for_hour


NUTRIENT_FIELDS = [
    ("calories", "Calories (kcal)", 5.0),
    ("protein_g", "Protein (g)", 0.5),
    ("carbs_g", "Carbohydrates (g)", 0.5),
    ("fat_g", "Total fat (g)", 0.5),
    ("fiber_g", "Fiber (g)", 0.5),
    ("sugar_g", "Sugar (g)", 0.5),
    ("saturated_fat_g", "Saturated fat (g)", 0.5),
    ("salt_g", "Salt (g)", 0.1),
]


def show_nutrients(values):
    rows = []
    for key, value in values.items():
        if key not in NUTRIENT_LABELS:
            continue
        unit = "kcal" if key == "calories" else "g"
        amount = round(float(value)) if key == "calories" else round(float(value), 1)
        rows.append({"Nutrient": NUTRIENT_LABELS[key], "Amount": f"{amount:g} {unit}"})
    if rows:
        st.table(rows)


def photo_bytes(data_url):
    if not isinstance(data_url, str) or "," not in data_url:
        return None
    try:
        return base64.b64decode(data_url.split(",", 1)[1])
    except (ValueError, TypeError):
        return None


def log_button(name, nutrients, quantity_g, basis_g, meal_hour, meal_date, key):
    meal_type = meal_type_for_hour(meal_hour)
    st.caption(f"This will be logged under **{meal_type}**, based on your device's capture time.")
    if st.button(f"＋ Log to {meal_type}", type="primary", use_container_width=True, key=key):
        try:
            add_session_meal(
                name=name,
                meal_type=meal_type,
                nutrients=nutrients,
                quantity_g=quantity_g,
                serving_size_g=basis_g,
                servings=(quantity_g / basis_g) if basis_g else 1,
                meal_date=meal_date,
            )
            st.success(f"{name} logged to {meal_type}.")
        except Exception as exc:
            st.error(f"Could not log this food: {exc}")


def render_barcode_product(product, meal_hour):
    name = product.get("product_name") or "Unnamed product"
    st.subheader(name)
    if product.get("image_url"):
        st.image(product["image_url"], width=150)
    meta = [x for x in (product.get("brands"), product.get("quantity")) if x]
    if meta:
        st.caption(" · ".join(meta))

    per_100g = nutrients_from_off(product)
    serving_values, serving_label = nutrients_for_packet_serving(product)
    if per_100g:
        st.markdown("**Nutrition reference**")
        reference_tab, serving_tab = st.tabs(["Per 100 g", "Per serving"])
        with reference_tab:
            show_nutrients(per_100g)
        with serving_tab:
            st.caption(serving_label)
            show_nutrients(serving_values) if serving_values else st.info("Serving values are not listed.")

        serving_g = None
        try:
            serving_g = float(product.get("serving_quantity") or 0)
        except (TypeError, ValueError):
            pass
        if not serving_g or serving_g <= 0:
            import re
            match = re.search(r"(\d+(?:[.,]\d+)?)\s*(g|grams?)\b", str(product.get("serving_size") or ""), re.I)
            if match:
                serving_g = float(match.group(1).replace(",", "."))
        default_amount = float(serving_g) if serving_g and serving_g > 0 else 100.0
        amount = st.number_input(
            "Amount consumed (g)",
            min_value=1.0,
            value=default_amount,
            step=5.0,
            key="ft_barcode_amount_g",
        )
        calculated = scale_nutrients(per_100g, amount)
        st.markdown(f"**Estimated nutrition for {amount:g} g**")
        show_nutrients(calculated)
        log_button(name, calculated, amount, 100.0, meal_hour, st.session_state.get("ft_camera_last_date"), "ft_barcode_log")
    else:
        st.warning("This product listing has no usable per-100-g nutrition data, so a gram-based diary entry cannot be calculated reliably.")
        if serving_values:
            st.caption(serving_label)
            show_nutrients(serving_values)
    if product.get("ingredients_text"):
        with st.expander("Ingredients"):
            st.write(product["ingredients_text"])
    st.caption("Source: Open Food Facts (community-contributed product data). Check the physical package for accuracy.")


st.title("Food Scanner")
st.caption("One live camera for food photos, product barcodes and nutrition labels.")

camera_event = open_camera(key="ft_unified_camera_v1")
if camera_event:
    event_id = str(camera_event.get("event_id") or "")
    if event_id and event_id != st.session_state.get("ft_camera_last_event_id"):
        st.session_state["ft_camera_last_event_id"] = event_id
        st.session_state["ft_camera_last_hour"] = int(camera_event.get("local_hour", 12)) % 24
        st.session_state["ft_camera_last_date"] = camera_event.get("local_date")
        if camera_event.get("local_date"):
            from datetime import date
            st.session_state["ft_diary_date"] = date.fromisoformat(camera_event["local_date"])
        mode = camera_event.get("mode")

        # Each capture replaces the previous result from another camera mode.
        for old_key in ("ft_camera_product", "ft_camera_product_error", "ft_food_photo", "ft_label_ocr_text", "ft_label_image", "ft_label_values"):
            st.session_state.pop(old_key, None)

        if mode == "barcode":
            code = camera_event.get("barcode", "")
            try:
                with st.spinner("Looking up product…"):
                    st.session_state["ft_camera_product"] = lookup_barcode(code)
                    st.session_state["ft_camera_product_code"] = code
                    st.session_state.pop("ft_camera_product_error", None)
                    from services.nutrition_engine import serving_size_grams
                    serving_g = serving_size_grams(st.session_state["ft_camera_product"])
                    st.session_state["ft_barcode_amount_g"] = float(serving_g or 100.0)
            except BarcodeLookupError as exc:
                st.session_state["ft_camera_product"] = None
                st.session_state["ft_camera_product_error"] = str(exc)
        elif mode == "label":
            text = camera_event.get("ocr_text", "")
            st.session_state["ft_label_ocr_text"] = text
            extracted = extract_nutrition(text)
            st.session_state["ft_label_values"] = extracted
            st.session_state["ft_label_image"] = camera_event.get("image_data")
            st.session_state["ft_label_name"] = st.session_state.get("ft_label_name", "")
            for nutrient_key, amount in extracted.items():
                st.session_state[f"ft_label_{nutrient_key}"] = float(amount)
            st.session_state["ft_label_amount_g"] = 100.0
            st.session_state["ft_label_basis_g"] = 100.0
        elif mode == "food":
            st.session_state["ft_food_photo"] = camera_event.get("image_data")
            st.session_state["ft_food_photo_hour"] = st.session_state["ft_camera_last_hour"]


# Food photo result
food_photo = st.session_state.get("ft_food_photo")
if food_photo:
    st.divider()
    st.subheader("Captured food photo")
    image = photo_bytes(food_photo)
    if image:
        st.image(image, use_container_width=True)
    st.info(
        "Your photo was captured successfully. The food-recognition model is the next integration; "
        "FitnessTrek will not invent a food name, portion size or nutrition result before that model is connected."
    )

# Barcode result
product_error = st.session_state.get("ft_camera_product_error")
if product_error:
    st.warning(product_error)
product = st.session_state.get("ft_camera_product")
if product:
    st.divider()
    render_barcode_product(product, st.session_state.get("ft_camera_last_hour", 12))

# Food label result
ocr_text = st.session_state.get("ft_label_ocr_text")
if ocr_text is not None:
    st.divider()
    st.subheader("Nutrition label results")
    label_image = photo_bytes(st.session_state.get("ft_label_image"))
    if label_image:
        with st.expander("Captured label photo"):
            st.image(label_image, use_container_width=True)
    extracted = st.session_state.get("ft_label_values", {})
    if extracted:
        st.success(f"Read {len(extracted)} possible nutrition values. Review every value against the printed label.")
    else:
        st.warning("The photo was captured, but nutrition values could not be identified reliably. Enter them manually below.")
    with st.expander("Text read from the label"):
        st.text(ocr_text)

    food_name = st.text_input(
        "Food / product name",
        key="ft_label_name",
        placeholder="e.g. Whole wheat bread",
    )
    st.markdown("**Nutrition basis and amount eaten**")
    basis_g = st.number_input(
        "The values below are for (g)",
        min_value=1.0,
        step=5.0,
        key="ft_label_basis_g",
        help="Enter 100 if the package lists values per 100 g, or the gram weight of one serving if listed per serving.",
    )
    amount_g = st.number_input(
        "Amount consumed (g)",
        min_value=1.0,
        step=5.0,
        key="ft_label_amount_g",
    )
    st.markdown("**Review and edit nutrition values**")
    left, right = st.columns(2)
    entered = {}
    for index, (key, label, step) in enumerate(NUTRIENT_FIELDS):
        with (left if index % 2 == 0 else right):
            entered[key] = st.number_input(
                label,
                min_value=0.0,
                step=step,
                key=f"ft_label_{key}",
                value=float(st.session_state.get(f"ft_label_{key}", 0.0)),
            )
    if food_name.strip() and basis_g > 0 and amount_g > 0 and any(entered.values()):
        totals = {key: round(value * amount_g / basis_g, 2) for key, value in entered.items() if value > 0}
        st.markdown(f"**Calculated nutrition for {amount_g:g} g**")
        show_nutrients(totals)
        log_button(
            food_name.strip(),
            totals,
            amount_g,
            basis_g,
            st.session_state.get("ft_camera_last_hour", 12),
            st.session_state.get("ft_camera_last_date"),
            "ft_label_log",
        )
    else:
        st.caption("Enter a food name and at least one nutrition value to calculate and log this item.")

st.divider()
st.caption("Food-label OCR is an assistive reader. Verify all extracted values. Barcode nutrition comes from Open Food Facts and may be incomplete. Food-photo recognition is not connected yet.")
