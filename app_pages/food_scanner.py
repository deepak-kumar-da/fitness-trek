import streamlit as st

st.title("Food scanner")
st.caption("Identify foods, review ingredients and confirm portions before nutrition is calculated.")

st.info("Food recognition is planned for a later phase. Predictions will be editable and portion estimates will always require your confirmation.")
image = st.file_uploader("Upload a food photo", type=["png", "jpg", "jpeg"])
if image:
    st.image(image, caption="Uploaded image — recognition is not connected yet.", use_container_width=True)

st.subheader("Manual entry")
with st.form("manual_food_preview"):
    name = st.text_input("Food name")
    amount = st.number_input("Quantity", min_value=0.0, value=100.0, step=10.0)
    unit = st.selectbox("Unit", ["g", "ml", "serving", "piece", "cup"])
    st.form_submit_button("Continue", disabled=True)
st.caption("Food search, barcode scanning, nutrition-label OCR and saving will be added with the nutrition engine.")
