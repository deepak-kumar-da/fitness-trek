import streamlit as st

from services.barcode_service import BarcodeLookupError, lookup_barcode
from services.browser_barcode import scan_barcode
from services.browser_ocr import scan_nutrition_label
from services.nutrition_label_ocr import extract_nutrition
from services.nutrition_engine import (
    NUTRIENT_LABELS, nutrients_for_packet_serving,
    nutrients_from_off, scale_nutrients,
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
st.title("Food scanner")
st.caption("Scan packaged products or enter nutrition details.")

scanner_mode = st.radio(
    "Choose a scanning method",
    ["Food photo", "Barcode scanner", "Nutrition label", "Manual nutrition"],
    horizontal=True,
    label_visibility="collapsed",
    key="ft_scanner_mode",
)

previous_mode = st.session_state.get("ft_previous_scanner_mode")
if scanner_mode == "Barcode scanner" and previous_mode != "Barcode scanner":
    st.session_state["ft_camera_session_id"] = st.session_state.get("ft_camera_session_id", 0) + 1
    for state_key in (
        "ft_detected_barcode",
        "ft_barcode_product",
        "ft_barcode_code",
        "ft_barcode_error",
    ):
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
        st.info("Photo identification and portion estimation will be connected when the food-recognition model is ready.")
    else:
        st.caption("Upload a clear photo of your meal.")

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

        def show_nutrients(values):
            rows = []
            for key, value in values.items():
                label = NUTRIENT_LABELS.get(key, key)
                unit = "kcal" if key == "calories" else "g"
                rounded = round(float(value)) if key == "calories" else round(float(value), 1)
                rows.append({"Nutrient": label, "Amount": f"{rounded:g} {unit}"})
            if rows:
                st.table(rows)

        if serving_nutrients or per_100g or pack_nutrients:
            tab_labels = ["Per serving", "Per 100 g", "Whole packet"]
            serving_tab, base_tab, packet_tab = st.tabs(tab_labels)
            with serving_tab:
                st.caption(serving_label)
                if serving_nutrients:
                    show_nutrients(serving_nutrients)
                else:
                    st.info("Serving-size nutrition is not listed for this product.")
            with base_tab:
                if per_100g:
                    st.caption("Reference values for 100 g of the product")
                    show_nutrients(per_100g)
                else:
                    st.info("Per-100 g values are not available in this product listing.")
            with packet_tab:
                if pack_nutrients:
                    st.caption(f"Estimated nutrition for the entire {pack_weight:g} g packet")
                    show_nutrients(pack_nutrients)
                    st.caption("Calculated from the product's per-100 g values and declared net packet weight.")
                else:
                    st.info("The product listing does not include a readable net packet weight and per-100 g nutrition, so whole-pack totals cannot be calculated reliably.")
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

elif scanner_mode == "Nutrition label":
    st.subheader("Scan a nutrition label")
    st.caption("Photograph the nutrition table. OCR reads the text in your browser; always verify the extracted amounts against the packet.")

    if "ft_label_ocr_text" not in st.session_state:
        st.session_state["ft_label_ocr_text"] = None
    ocr_text = scan_nutrition_label(key="ft_nutrition_label_ocr")
    if ocr_text:
        st.session_state["ft_label_ocr_text"] = ocr_text

    if st.session_state.get("ft_label_ocr_text"):
        raw_text = st.session_state["ft_label_ocr_text"]
        extracted = extract_nutrition(raw_text)
        with st.expander("View text read from the image"):
            st.text(raw_text)
        if not extracted:
            st.warning("I couldn't confidently identify nutrient amounts. Try a sharper, straight-on photo with the full nutrition table visible, or enter the values manually.")
        else:
            st.success(f"Found {len(extracted)} possible nutrient values. Please check and correct them below.")
            label_food = st.text_input("Food name", key="ft_ocr_food_name", placeholder="e.g. Greek yogurt")
            st.caption("Enter the exact basis printed beside the label values. For example, use 30 g if the table says per 30 g, or 100 g if it says per 100 g.")
            base_amount = st.number_input("Label basis (g)", min_value=1.0, value=100.0, step=1.0, key="ft_ocr_base")
            portion_amount = st.number_input("Amount you ate (g)", min_value=1.0, value=100.0, step=5.0, key="ft_ocr_portion")
            edited = {}
            nutrient_order = list(NUTRIENT_LABELS)
            cols = st.columns(2)
            for index, nutrient in enumerate(nutrient_order):
                with cols[index % 2]:
                    default_value = float(extracted.get(nutrient, 0.0))
                    edited[nutrient] = st.number_input(
                        NUTRIENT_LABELS[nutrient],
                        min_value=0.0,
                        value=default_value,
                        step=1.0 if nutrient == "calories" else 0.1,
                        key=f"ft_ocr_{nutrient}",
                    )
            if st.button("Confirm values & calculate", type="primary", use_container_width=True, key="ft_ocr_confirm"):
                if not label_food.strip():
                    st.error("Enter the food name before confirming.")
                else:
                    factor = portion_amount / base_amount
                    calculated = {key: round(value * factor, 1) for key, value in edited.items() if value > 0}
                    st.session_state["ft_ocr_calculated"] = calculated
                    st.session_state["ft_ocr_calculated_name"] = label_food.strip()
                    st.session_state["ft_ocr_calculated_portion"] = portion_amount
            if st.session_state.get("ft_ocr_calculated"):
                st.markdown(f"**Nutrition for {st.session_state['ft_ocr_calculated_name']} · {st.session_state['ft_ocr_calculated_portion']:g} g**")
                show_values = st.session_state["ft_ocr_calculated"]
                st.table([{"Nutrient": NUTRIENT_LABELS[k], "Amount": f"{v:g} {'kcal' if k == 'calories' else 'g'}"} for k, v in show_values.items()])
                st.caption("Review complete. Meal saving will be connected with the account and meal-log database.")
        if st.button("Scan another label", key="ft_ocr_reset"):
            for state_key in ("ft_label_ocr_text", "ft_ocr_calculated", "ft_ocr_calculated_name", "ft_ocr_calculated_portion"):
                st.session_state.pop(state_key, None)
            st.rerun()

else:
    st.subheader("Enter nutrition from a food label")
    st.caption("Enter values printed on the package for the same base quantity.")
    with st.form("manual_nutrition_form"):
        food_name = st.text_input("Food name", placeholder="e.g. Plain curd")
        base_amount = st.number_input("Label serving size (g)", min_value=1.0, value=100.0, step=1.0)
        portion_amount = st.number_input("Amount you ate (g)", min_value=1.0, value=100.0, step=5.0)
        c1, c2 = st.columns(2)
        with c1:
            calories = st.number_input("Calories (kcal)", min_value=0.0, value=0.0, step=5.0)
            protein = st.number_input("Protein (g)", min_value=0.0, value=0.0, step=0.5)
            carbs = st.number_input("Carbohydrates (g)", min_value=0.0, value=0.0, step=0.5)
            fat = st.number_input("Fat (g)", min_value=0.0, value=0.0, step=0.5)
        with c2:
            fiber = st.number_input("Fiber (g)", min_value=0.0, value=0.0, step=0.5)
            sugar = st.number_input("Sugar (g)", min_value=0.0, value=0.0, step=0.5)
            saturated = st.number_input("Saturated fat (g)", min_value=0.0, value=0.0, step=0.5)
            salt = st.number_input("Salt (g)", min_value=0.0, value=0.0, step=0.1)
        calculate_manual = st.form_submit_button("Calculate nutrition", type="primary", use_container_width=True)
    if calculate_manual:
        if not food_name.strip():
            st.error("Enter a food name first.")
        else:
            ratio = portion_amount / base_amount
            manual_base = {
                "calories": calories, "protein_g": protein, "carbs_g": carbs, "fat_g": fat,
                "fiber_g": fiber, "sugar_g": sugar, "saturated_fat_g": saturated, "salt_g": salt,
            }
            calculated = {key: round(value * ratio, 2) for key, value in manual_base.items()}
            st.success(f"Nutrition calculated for {food_name.strip()} · {portion_amount:g} g")
            cols = st.columns(4)
            for index, (key, value) in enumerate(calculated.items()):
                with cols[index % 4]:
                    st.metric(NUTRIENT_LABELS[key], value)
            st.caption("Calculation preview only. Meal saving will be enabled after account and database integration.")

st.divider()
st.caption("Nutrition values are estimates from the selected source. Check package labels for accuracy.")
