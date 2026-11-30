import streamlit as st

from services.barcode_service import BarcodeLookupError, lookup_barcode
from services.browser_barcode import scan_barcode
from services.browser_ocr import scan_nutrition_label
from services.nutrition_label_ocr import extract_nutrition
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


def add_to_diary(name, nutrients, quantity_g, serving_size_g, servings, key):
    from services.session_diary import add_session_meal

    st.markdown("**Add this food to your diary**")
    meal_type = st.selectbox(
        "Meal",
        ["Breakfast", "Lunch", "Dinner", "Snack"],
        key=f"{key}_meal_type",
    )
    if st.button("＋ Add to meal diary", type="primary", use_container_width=True, key=f"{key}_save"):
        try:
            add_session_meal(
                name=name,
                meal_type=meal_type,
                nutrients=nutrients,
                quantity_g=quantity_g,
                serving_size_g=serving_size_g,
                servings=servings,
            )
            st.success(f"Added {name} to {meal_type}.")
        except Exception as exc:
            st.error(f"Could not add this food: {exc}")


st.title("Food scanner")
st.caption("Identify food, scan a barcode, or read a nutrition label from a photo.")

scanner_mode = st.radio(
    "Choose a method",
    ["Food", "Barcode", "Food label"],
    horizontal=True,
    label_visibility="collapsed",
    key="ft_scanner_mode_v2",
)

previous_mode = st.session_state.get("ft_previous_scanner_mode")
if scanner_mode == "Barcode" and previous_mode != "Barcode":
    st.session_state["ft_camera_session_id"] = st.session_state.get("ft_camera_session_id", 0) + 1
    for state_key in ("ft_detected_barcode", "ft_barcode_product", "ft_barcode_code", "ft_barcode_error"):
        st.session_state.pop(state_key, None)
st.session_state["ft_previous_scanner_mode"] = scanner_mode

if scanner_mode == "Food":
    st.subheader("Food photo")
    photo = st.file_uploader(
        "Choose a food photo",
        type=["png", "jpg", "jpeg", "webp"],
        key="food_photo_upload",
    )
    if photo:
        st.image(photo, caption="Photo preview", use_container_width=True)
        st.info("Food photo identification is still being developed. Use Food label to read a packaged food nutrition table, or choose Barcode for a product lookup.")
    else:
        st.caption("Food photo recognition is planned. For nutrition-table photos, choose Food label.")

elif scanner_mode == "Barcode":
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
    st.subheader("Food label scanner")
    st.caption("Take a photo of the nutrition table or upload one. FitnessTrek reads the text and pre-fills editable values for your review.")

    ocr_text = scan_nutrition_label(key="ft_nutrition_label_ocr_v2")
    if ocr_text and ocr_text != st.session_state.get("ft_manual_last_ocr_text"):
        extracted_values = extract_nutrition(ocr_text)
        st.session_state["ft_manual_last_ocr_text"] = ocr_text
        st.session_state["ft_manual_ocr_values"] = extracted_values
        for nutrient_key, amount in extracted_values.items():
            st.session_state[f"ft_manual_{nutrient_key}"] = float(amount)
        st.session_state["ft_manual_source_label"] = "Extracted from your nutrition-label photo — please verify"
        if extracted_values:
            st.session_state["ft_manual_ocr_notice"] = f"Read {len(extracted_values)} nutrition values. Review and correct them below."
        else:
            st.session_state["ft_manual_ocr_notice"] = "The photo was read, but nutrition values could not be identified reliably. Enter them manually below."

    if ocr_text:
        extracted_values = st.session_state.get("ft_manual_ocr_values", {})
        if extracted_values:
            st.success(st.session_state.get("ft_manual_ocr_notice", "Nutrition values extracted. Please review them."))
        else:
            st.warning(st.session_state.get("ft_manual_ocr_notice", "No nutrition values detected."))
        with st.expander("See text read from the photo"):
            st.text(ocr_text)
    else:
        st.info("Choose or take a clear, straight-on photo showing the complete nutrition table. Automatic reading starts after you select the image.")

    st.divider()
    st.subheader("Review and confirm nutrition")
    st.caption("Check the serving basis on the package. Correct any value before calculating.")
    food_name = st.text_input(
        "Food name",
        key="ft_manual_food_name",
        placeholder="e.g. Homemade paneer bhurji",
    )

    st.markdown("**Serving and quantity**")
    serving_default = float(st.session_state.get("ft_manual_selected_basis", 100.0))
    serving_size = st.number_input(
        "Nutrition basis / one serving (g)",
        min_value=0.1,
        value=serving_default,
        step=5.0,
        key="ft_manual_serving_size",
        help="Use 100 g when the nutrition values are listed per 100 g. If a product suggestion supplies a serving, use that basis.",
    )
    quantity_mode = st.radio(
        "How do you want to enter the amount eaten?",
        ["Number of servings", "Grams eaten"],
        horizontal=True,
        key="ft_manual_quantity_mode",
    )
    if quantity_mode == "Number of servings":
        servings_eaten = st.number_input(
            "Servings eaten",
            min_value=0.1,
            value=1.0,
            step=0.5,
            key="ft_manual_servings_eaten",
        )
        eaten_grams = serving_size * servings_eaten
        multiplier = servings_eaten
    else:
        eaten_grams = st.number_input(
            "Total grams eaten",
            min_value=0.1,
            value=serving_size,
            step=5.0,
            key="ft_manual_grams_eaten",
        )
        multiplier = eaten_grams / serving_size
        servings_eaten = multiplier

    st.markdown("**Nutrition values to confirm**")
    st.caption(st.session_state.get("ft_manual_source_label", "Enter values from the package label or select a food suggestion.") + " All fields remain editable.")
    c1, c2 = st.columns(2)
    nutrient_fields = [
        ("calories", "Calories (kcal)", 5.0),
        ("protein_g", "Protein (g)", 0.5),
        ("carbs_g", "Carbohydrates (g)", 0.5),
        ("fat_g", "Total fat (g)", 0.5),
        ("fiber_g", "Fiber (g)", 0.5),
        ("sugar_g", "Sugar (g)", 0.5),
        ("saturated_fat_g", "Saturated fat (g)", 0.5),
        ("salt_g", "Salt (g)", 0.1),
    ]
    entered = {}
    for index, (key, label, step) in enumerate(nutrient_fields):
        with (c1 if index % 2 == 0 else c2):
            entered[key] = st.number_input(
                label,
                min_value=0.0,
                value=float(st.session_state.get(f"ft_manual_{key}", 0.0)),
                step=step,
                key=f"ft_manual_{key}",
            )

    if st.button("Calculate nutrition", type="primary", use_container_width=True, key="ft_manual_calculate"):
        if not food_name.strip():
            st.error("Please enter the food name.")
        elif not any(entered.values()):
            st.error("Choose a food with nutrition data or enter at least one nutrient value.")
        else:
            totals = {key: round(value * multiplier, 2) for key, value in entered.items() if value > 0}
            st.session_state["ft_manual_calculation"] = {
                "name": food_name.strip(),
                "serving_size": serving_size,
                "servings_eaten": servings_eaten,
                "eaten_grams": eaten_grams,
                "nutrients": totals,
            }

    result = st.session_state.get("ft_manual_calculation")
    if result:
        st.divider()
        st.markdown(f"### {result['name']}")
        st.success(
            f"Calculated for {result['eaten_grams']:g} g "
            f"({result['servings_eaten']:g} serving equivalent)"
        )
        show_nutrients(result["nutrients"])
        add_to_diary(
            name=result["name"],
            nutrients=result["nutrients"],
            quantity_g=result["eaten_grams"],
            serving_size_g=result["serving_size"],
            servings=result["servings_eaten"],
            key="ft_manual_result",
        )
        st.caption("Saved entries are temporary until account login and permanent storage are enabled.")

st.divider()
st.caption("OCR is an assistive reader, not a guarantee. Always compare the extracted values with the printed label before calculating.")
