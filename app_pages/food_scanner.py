import queue
import threading

import cv2
import streamlit as st
import zxingcpp
from streamlit_webrtc import webrtc_streamer, WebRtcMode

from services.barcode_service import BarcodeLookupError, lookup_barcode
from services.nutrition_engine import NUTRIENT_LABELS, nutrients_from_off, scale_nutrients

st.title("Food scanner")
st.caption("Scan packaged products or enter nutrition details.")

# A single selector is used instead of st.tabs: Streamlit executes every tab's
# Python code, which was causing the camera to start even when Barcode wasn't selected.
scanner_mode = st.radio(
    "Choose a scanning method",
    ["Food photo", "Barcode scanner", "Manual nutrition"],
    horizontal=True,
    label_visibility="collapsed",
    key="ft_scanner_mode",
)

# Recreate the WebRTC component on each visit to Barcode scanner.
previous_mode = st.session_state.get("ft_previous_scanner_mode")
if scanner_mode == "Barcode scanner" and previous_mode != "Barcode scanner":
    st.session_state["ft_camera_session_id"] = st.session_state.get("ft_camera_session_id", 0) + 1
    # A fresh visit should always start a fresh scan, even if a previous result exists.
    for state_key in (
        "ft_detected_barcode",
        "ft_barcode_product",
        "ft_barcode_code",
        "ft_barcode_error",
        "ft_last_looked_up_barcode",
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
    st.caption("The camera opens automatically. Hold the product barcode steady in the frame.")

    if "ft_barcode_queue" not in st.session_state:
        st.session_state["ft_barcode_queue"] = queue.Queue(maxsize=1)
    scan_queue = st.session_state["ft_barcode_queue"]

    # Keep decoding lightweight: inspect one in every five frames at a smaller resolution.
    decode_state = {"frame_count": 0}
    decode_lock = threading.Lock()
    barcode_formats = (
        zxingcpp.BarcodeFormat.EAN13
        | zxingcpp.BarcodeFormat.EAN8
        | zxingcpp.BarcodeFormat.UPCA
        | zxingcpp.BarcodeFormat.UPCE
    )

    def video_frame_callback(frame):
        try:
            with decode_lock:
                decode_state["frame_count"] += 1
                if decode_state["frame_count"] % 5 != 0:
                    return frame

            image = frame.to_ndarray(format="bgr24")
            height, width = image.shape[:2]
            if width > 480:
                new_height = int(height * (480 / width))
                image = cv2.resize(image, (480, new_height), interpolation=cv2.INTER_AREA)

            results = zxingcpp.read_barcodes(image, formats=barcode_formats)
            for result in results:
                code = "".join(ch for ch in result.text if ch.isdigit())
                if len(code) in (8, 12, 13, 14):
                    try:
                        scan_queue.put_nowait(code)
                    except queue.Full:
                        pass
                    break
        except Exception:
            # A bad/blurred frame should not interrupt the camera stream.
            pass
        return frame

    # Start automatically on entry; set this to False after a successful barcode detection.
    webrtc_ctx = webrtc_streamer(
        key=f"fitnesstrek_live_barcode_{st.session_state.get('ft_camera_session_id', 0)}",
        mode=WebRtcMode.SENDRECV,
        video_frame_callback=video_frame_callback,
        media_stream_constraints={
            "video": {
                "facingMode": "environment",
                "width": {"ideal": 480},
                "height": {"ideal": 360},
                "frameRate": {"ideal": 10, "max": 12},
            },
            "audio": False,
        },
        rtc_configuration={"iceServers": [{"urls": ["stun:stun.l.google.com:19302"]}]},
        async_processing=True,
        desired_playing_state=not bool(st.session_state.get("ft_detected_barcode")),
    )

    @st.fragment(run_every="750ms")
    def show_live_scan_result():
        try:
            detected_code = scan_queue.get_nowait()
        except queue.Empty:
            detected_code = None

        if detected_code and not st.session_state.get("ft_detected_barcode"):
            st.session_state["ft_detected_barcode"] = detected_code
            st.rerun()

    if not st.session_state.get("ft_detected_barcode"):
        show_live_scan_result()

    # Fetch product details after the rerun has stopped the camera.
    detected_code = st.session_state.get("ft_detected_barcode")
    if detected_code and not st.session_state.get("ft_barcode_product") and not st.session_state.get("ft_barcode_error"):
        try:
            with st.spinner("Loading product nutrition…"):
                st.session_state["ft_barcode_product"] = lookup_barcode(detected_code)
                st.session_state["ft_barcode_code"] = detected_code
                st.session_state.pop("ft_barcode_error", None)
        except BarcodeLookupError as exc:
            st.session_state["ft_barcode_error"] = str(exc)

    detected_barcode = st.session_state.get("ft_detected_barcode")
    if detected_barcode:
        st.success(f"Barcode detected: {detected_barcode}")
        if st.button("Scan again", type="primary", use_container_width=True, key="ft_scan_again"):
            st.session_state["ft_camera_session_id"] = st.session_state.get("ft_camera_session_id", 0) + 1
            for state_key in (
                "ft_detected_barcode",
                "ft_barcode_product",
                "ft_barcode_code",
                "ft_barcode_error",
                "ft_last_looked_up_barcode",
            ):
                st.session_state.pop(state_key, None)
            while not scan_queue.empty():
                try:
                    scan_queue.get_nowait()
                except queue.Empty:
                    break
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
        per_100g = nutrients_from_off(product)
        if per_100g:
            st.markdown("**Nutrition per 100 g**")
            st.dataframe(
                [{"Nutrient": NUTRIENT_LABELS[k], "Amount": v} for k, v in per_100g.items()],
                hide_index=True,
                use_container_width=True,
            )
            portion = st.number_input(
                "Your portion (grams)", min_value=1.0, value=100.0, step=5.0,
                key="ft_live_barcode_portion_v2",
            )
            if st.button("Calculate my portion", type="primary", key="ft_live_barcode_calculate_v2"):
                scaled = scale_nutrients(per_100g, portion)
                cols = st.columns(min(4, max(1, len(scaled))))
                for index, (key, value) in enumerate(scaled.items()):
                    with cols[index % len(cols)]:
                        st.metric(NUTRIENT_LABELS[key], value)
        else:
            st.warning("No nutrition values are available for this product listing.")
        if product.get("ingredients_text"):
            with st.expander("Ingredients"):
                st.write(product["ingredients_text"])
        st.caption("Product data provided by Open Food Facts. Check the package label for accuracy.")

    with st.expander("Camera issue? Enter barcode manually"):
        with st.form("barcode_lookup_form_v2"):
            manual_barcode = st.text_input("Barcode number", placeholder="Enter 8, 12, 13 or 14 digits")
            manual_lookup = st.form_submit_button("Look up product", use_container_width=True)
        if manual_lookup:
            try:
                st.session_state["ft_barcode_product"] = lookup_barcode(manual_barcode)
                st.session_state["ft_barcode_code"] = manual_barcode
                st.session_state["ft_detected_barcode"] = manual_barcode
                st.session_state["ft_last_looked_up_barcode"] = manual_barcode
                st.session_state.pop("ft_barcode_error", None)
                st.rerun()
            except BarcodeLookupError as exc:
                st.error(str(exc))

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
