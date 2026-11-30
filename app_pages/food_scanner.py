import streamlit as st

from services.barcode_service import BarcodeLookupError, decode_barcode_image, lookup_barcode
from services.nutrition_engine import NUTRIENT_LABELS, nutrients_from_off, scale_nutrients

st.title("Food scanner")
st.caption("Look up packaged foods, review nutrition and confirm your portion.")

st.info(
    "Barcode lookup uses the public Open Food Facts database. Food-photo recognition "
    "and nutrition-label text scanning are not connected yet. Always review product data "
    "and enter or confirm your actual portion."
)

tab_photo, tab_barcode, tab_manual = st.tabs(
    ["📷 Food photo", "▦ Barcode lookup", "✍️ Manual nutrition"]
)

with tab_photo:
    st.subheader("Food photo")
    photo = st.file_uploader(
        "Choose a food photo",
        type=["png", "jpg", "jpeg", "webp"],
        key="food_photo_upload",
    )
    if photo:
        st.image(photo, caption="Photo preview", use_container_width=True)
        st.warning(
            "The image is uploaded for preview only. AI food identification and portion "
            "estimation will be added after the food-recognition model is integrated."
        )
    else:
        st.caption("Upload a clear photo of your meal. Recognition is coming in a later phase.")

with tab_barcode:
    st.subheader("Scan a product barcode")
    st.caption("Allow camera access, point your camera at the barcode and capture a clear image. FitnessTrek will read the digits automatically.")
    camera_image = st.camera_input("Open camera and scan barcode", key="barcode_camera")
    if camera_image is not None:
        with st.spinner("Reading barcode…"):
            try:
                detected_code = decode_barcode_image(camera_image.getvalue())
                st.success(f"Barcode detected: {detected_code}")
                st.session_state["ft_detected_barcode"] = detected_code
                if st.session_state.get("ft_last_looked_up_barcode") != detected_code:
                    with st.spinner("Finding product and nutrition…"):
                        st.session_state["ft_barcode_product"] = lookup_barcode(detected_code)
                        st.session_state["ft_barcode_code"] = detected_code
                        st.session_state["ft_last_looked_up_barcode"] = detected_code
                        st.session_state.pop("ft_barcode_error", None)
            except BarcodeLookupError as exc:
                st.warning(str(exc))
                st.session_state["ft_barcode_error"] = str(exc)

    if st.session_state.get("ft_barcode_error"):
        st.error(st.session_state["ft_barcode_error"])

    with st.expander("Barcode not scanning? Enter number manually"):
        with st.form("barcode_lookup_form"):
            barcode = st.text_input("Barcode number", placeholder="Enter 8, 12, 13 or 14 digits")
            search_barcode = st.form_submit_button("Look up product", use_container_width=True)
        if search_barcode:
            try:
                st.session_state["ft_barcode_product"] = lookup_barcode(barcode)
                st.session_state["ft_barcode_code"] = barcode
                st.session_state.pop("ft_barcode_error", None)
            except BarcodeLookupError as exc:
                st.error(str(exc))

    product = st.session_state.get("ft_barcode_product")
    if product:
        product_name = product.get("product_name") or "Unnamed product"
        st.markdown(f"### {product_name}")
        if product.get("image_url"):
            st.image(product["image_url"], width=150)
        meta = [x for x in [product.get("brands"), product.get("quantity")] if x]
        if meta:
            st.caption(" · ".join(meta))
        per_100g = nutrients_from_off(product)
        if not per_100g:
            st.warning("This product has no usable nutrition values in the database.")
        else:
            st.markdown("**Nutrition per 100 g**")
            st.dataframe(
                [{"Nutrient": NUTRIENT_LABELS[k], "Amount": v} for k, v in per_100g.items()],
                hide_index=True,
                use_container_width=True,
            )
            with st.form("barcode_portion_form"):
                portion = st.number_input("Your portion (grams)", min_value=1.0, value=100.0, step=5.0)
                calculate = st.form_submit_button("Calculate my portion", type="primary")
            if calculate:
                scaled = scale_nutrients(per_100g, portion)
                st.markdown(f"**Estimated nutrition for {portion:g} g**")
                cols = st.columns(min(4, max(1, len(scaled))))
                for index, (key, value) in enumerate(scaled.items()):
                    with cols[index % len(cols)]:
                        st.metric(NUTRIENT_LABELS[key], value)
                st.caption("Values are scaled from the product's database listing; labels and formulations can vary.")
        if product.get("ingredients_text"):
            with st.expander("Ingredients"):
                st.write(product["ingredients_text"])
        st.caption("Product data provided by Open Food Facts. FitnessTrek has not independently verified this listing.")

with tab_manual:
    st.subheader("Enter nutrition from a food label")
    st.caption("Use the nutrition values printed on the package. Enter values for the same base quantity.")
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
                "calories": calories,
                "protein_g": protein,
                "carbs_g": carbs,
                "fat_g": fat,
                "fiber_g": fiber,
                "sugar_g": sugar,
                "saturated_fat_g": saturated,
                "salt_g": salt,
            }
            calculated = {key: round(value * ratio, 2) for key, value in manual_base.items()}
            st.success(f"Nutrition calculated for {food_name.strip()} · {portion_amount:g} g")
            cols = st.columns(4)
            for index, (key, value) in enumerate(calculated.items()):
                with cols[index % 4]:
                    st.metric(NUTRIENT_LABELS[key], value)
            st.caption("This is a calculation preview only. Saving meals will be enabled after user accounts and database storage are connected.")

st.divider()
st.caption("Nutrition values are estimates from the selected source. Check package labels for the most accurate information.")
