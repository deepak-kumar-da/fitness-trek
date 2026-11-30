import streamlit as st

from services.barcode_service import BarcodeLookupError, lookup_barcode
from services.browser_barcode import scan_barcode
from services.nutrition_engine import (
    NUTRIENT_LABELS,
    nutrients_for_packet_serving,
    nutrients_from_off,
    scale_nutrients,
)


def packet_weight_grams(product):
    """Read net pack weight in grams, including common multipack labels."""
    import re

    quantity = str(product.get("quantity") or "").lower().replace(",", ".")
    multi = re.search(r"(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)\s*(kg|g|grams?)\b", quantity)
    if multi:
        count, amount, unit = multi.groups()
        total = float(count) * float(amount)
        return total * 1000 if unit == "kg" else total
    match = re.search(r"(\d+(?:\.\d+)?)\s*(kg|g|grams?)\b", quantity)
    if match:
        amount, unit = match.groups()
        value = float(amount)
        return value * 1000 if unit == "kg" else value
    return None


def show_nutrients(values):
    rows = []
    for key, value in values.items():
        label = NUTRIENT_LABELS.get(key, key)
        unit = "kcal" if key == "calories" else "g"
        rounded = round(float(value)) if key == "calories" else round(float(value), 1)
        rows.append({"Nutrient": label, "Amount": f"{rounded:g} {unit}"})
    if rows:
        st.table(rows)


st.title("Food scanner")
st.caption("Scan a packaged product or enter its nutrition details manually.")

scanner_mode = st.radio(
    "Choose a method",
    ["Food photo", "Barcode scanner", "Manual entry"],
    horizontal=True,
    label_visibility="collapsed",
    key="ft_scanner_mode",
)

previous_mode = st.session_state.get("ft_previous_scanner_mode")
if scanner_mode == "Barcode scanner" and previous_mode != "Barcode scanner":
    st.session_state["ft_camera_session_id"] = st.session_state.get("ft_camera_session_id", 0) + 1
    for state_key in ("ft_detected_barcode", "ft_barcode_product", "ft_barcode_code", "ft_barcode_error"):
        st.session_state.pop(state_key, None)
st.session_state["ft_previous_scanner_mode"] = scanner_mode

if scanner_mode == "Food photo":
    st.subheader("Food photo")
    photo = st.file_uploader(
        "Choose a food photo",
        type=["png", "jpg", "jpeg", "webp"],
        key="food_photo_upload",
    )
    if photo:
        st.image(photo, caption="Photo preview", use_container_width=True)
        st.info("Automatic food identification is not connected yet. Use Manual entry to calculate nutrition for now.")
    else:
        st.caption("Food-photo recognition will be added in a later update.")

elif scanner_mode == "Barcode scanner":
    st.subheader("Live barcode scanner")
    st.caption("Your phone scans locally in the browser. The camera closes as soon as a barcode is detected.")

    session_id = st.session_state.get("ft_camera_session_id", 0)
    detected_code = st.session_state.get("ft_detected_barcode")

    if not detected_code:
        st.caption("Allow camera access when your browser asks. Keep the barcode inside the guide.")
        detected_code = scan_barcode(key=f"ft_browser_barcode_{session_id}")
        if detected_code:
            st.session_state["ft_detected_barcode"] = detected_code
            st.rerun()

    detected_code = st.session_state.get("ft_detected_barcode")
    if detected_code and not st.session_state.get("ft_barcode_product") and not st.session_state.get("ft_barcode_error"):
        try:
            with st.spinner("Loading product nutrition…"):
                st.session_state["ft_barcode_product"] = lookup_barcode(detected_code)
                st.session_state["ft_barcode_code"] = detected_code
        except BarcodeLookupError as exc:
            st.session_state["ft_barcode_error"] = str(exc)

    if detected_code:
        st.success(f"Barcode detected: {detected_code}")
        if st.button("Scan again", type="primary", use_container_width=True, key="ft_scan_again"):
            st.session_state["ft_camera_session_id"] = session_id + 1
            for state_key in ("ft_detected_barcode", "ft_barcode_product", "ft_barcode_code", "ft_barcode_error"):
                st.session_state.pop(state_key, None)
            st.rerun()

    if st.session_state.get("ft_barcode_error"):
        st.warning(st.session_state["ft_barcode_error"])

    product = st.session_state.get("ft_barcode_product")
    if product:
        st.markdown(f"### {product.get('product_name') or 'Unnamed product'}")
        if product.get("image_url"):
            st.image(product["image_url"], width=130)
        product_meta = [x for x in [product.get("brands"), product.get("quantity")] if x]
        if product_meta:
            st.caption(" · ".join(product_meta))
        serving_nutrients, serving_label = nutrients_for_packet_serving(product)
        per_100g = nutrients_from_off(product)
        pack_weight = packet_weight_grams(product)
        pack_nutrients = scale_nutrients(per_100g, pack_weight) if pack_weight and per_100g else {}

        if serving_nutrients or per_100g or pack_nutrients:
            serving_tab, base_tab, packet_tab = st.tabs(["Per serving", "Per 100 g", "Whole packet"])
            with serving_tab:
                st.caption(serving_label)
                show_nutrients(serving_nutrients) if serving_nutrients else st.info("Serving-size nutrition is not listed.")
            with base_tab:
                st.caption("Reference values for 100 g")
                show_nutrients(per_100g) if per_100g else st.info("Per-100 g values are not available.")
            with packet_tab:
                if pack_nutrients:
                    st.caption(f"Estimated nutrition for the entire {pack_weight:g} g packet")
                    show_nutrients(pack_nutrients)
                    st.caption("Calculated from per-100-g values and the declared net packet weight.")
                else:
                    st.info("Whole-pack totals cannot be calculated because packet weight or nutrition data is missing.")
        else:
            st.warning("No nutrition values are available for this product listing.")
        if product.get("ingredients_text"):
            with st.expander("Ingredients"):
                st.write(product["ingredients_text"])
        st.caption("Product data provided by Open Food Facts. Check the package label for accuracy.")

    with st.expander("Camera not working? Enter barcode manually"):
        with st.form("barcode_lookup_form_v3"):
            manual_barcode = st.text_input("Barcode number", placeholder="Enter 8, 12, 13 or 14 digits")
            manual_lookup = st.form_submit_button("Look up product", use_container_width=True)
        if manual_lookup:
            try:
                st.session_state["ft_barcode_product"] = lookup_barcode(manual_barcode)
                st.session_state["ft_barcode_code"] = manual_barcode
                st.session_state["ft_detected_barcode"] = "".join(ch for ch in manual_barcode if ch.isdigit())
                st.session_state.pop("ft_barcode_error", None)
                st.rerun()
            except BarcodeLookupError as exc:
                st.error(str(exc))

else:
    st.subheader("Manual nutrition entry")
    st.caption("Enter the nutrition printed on the packet for one serving, then choose how many servings you ate.")

    with st.form("manual_nutrition_form_v2"):
        food_name = st.text_input("Food name", placeholder="e.g. Paneer, oats, milk, peanut butter")
        food_details = st.text_input("Details (optional)", placeholder="e.g. Brand, flavour or preparation")

        st.markdown("**Serving information**")
        serving_size = st.number_input(
            "One serving size (g)",
            min_value=0.1,
            value=100.0,
            step=5.0,
            help="Enter the serving size shown on the label. If values are per 100 g, keep this at 100 g.",
        )
        servings_eaten = st.number_input(
            "How many servings did you eat?",
            min_value=0.1,
            value=1.0,
            step=0.5,
            help="Examples: 0.5 = half a serving, 1 = one serving, 2 = two servings.",
        )

        st.markdown("**Nutrition in one serving**")
        c1, c2 = st.columns(2)
        with c1:
            calories = st.number_input("Calories (kcal)", min_value=0.0, value=0.0, step=5.0)
            protein = st.number_input("Protein (g)", min_value=0.0, value=0.0, step=0.5)
            carbs = st.number_input("Carbohydrates (g)", min_value=0.0, value=0.0, step=0.5)
            fat = st.number_input("Total fat (g)", min_value=0.0, value=0.0, step=0.5)
        with c2:
            fiber = st.number_input("Fiber (g)", min_value=0.0, value=0.0, step=0.5)
            sugar = st.number_input("Sugar (g)", min_value=0.0, value=0.0, step=0.5)
            saturated = st.number_input("Saturated fat (g)", min_value=0.0, value=0.0, step=0.5)
            salt = st.number_input("Salt (g)", min_value=0.0, value=0.0, step=0.1)

        calculate_manual = st.form_submit_button("Calculate nutrition", type="primary", use_container_width=True)

    if calculate_manual:
        if not food_name.strip():
            st.error("Please enter the food name.")
        elif not any((calories, protein, carbs, fat, fiber, sugar, saturated, salt)):
            st.error("Enter at least one nutrition value.")
        else:
            eaten_grams = serving_size * servings_eaten
            per_serving = {
                "calories": calories,
                "protein_g": protein,
                "carbs_g": carbs,
                "fat_g": fat,
                "fiber_g": fiber,
                "sugar_g": sugar,
                "saturated_fat_g": saturated,
                "salt_g": salt,
            }
            calculated = {key: round(value * servings_eaten, 2) for key, value in per_serving.items() if value > 0}
            st.session_state["ft_manual_calculation"] = {
                "name": food_name.strip(),
                "details": food_details.strip(),
                "serving_size": serving_size,
                "servings_eaten": servings_eaten,
                "eaten_grams": eaten_grams,
                "nutrients": calculated,
            }

    result = st.session_state.get("ft_manual_calculation")
    if result:
        st.divider()
        st.markdown(f"### {result['name']}")
        if result["details"]:
            st.caption(result["details"])
        st.success(
            f"Nutrition for {result['servings_eaten']:g} serving(s) "
            f"· {result['eaten_grams']:g} g consumed"
        )
        show_nutrients(result["nutrients"])
        st.caption("This is a calculation preview. Saving it to your daily meal log will be connected with the meal database.")

st.divider()
st.caption("Use values from the same serving basis shown on the food label. Nutrition estimates may vary by brand and preparation.")
