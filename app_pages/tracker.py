import streamlit as st

st.title("Good morning 👋")
st.caption("Your fitness journey, all in one place.")

# These are deliberately empty-state values until authentication and database
# integration are connected. They are not presented as real user measurements.
st.markdown("""
<style>
.block-container {padding-top: 2rem; padding-bottom: 3rem; max-width: 1180px;}
.ft-hero {background: linear-gradient(115deg,#f2efff 0%,#edf5ff 100%); padding: 1.35rem 1.5rem; border-radius: 20px; border: 1px solid #e5e7f5; margin-bottom: 1rem;}
.ft-muted {color:#68718a; font-size:.92rem;}
.ft-card {background: white; border:1px solid #e8eaf2; border-radius:16px; padding:1rem 1.1rem; min-height:115px;}
.ft-kicker {color:#6c7290; font-size:.82rem; font-weight:600; text-transform:uppercase; letter-spacing:.04em;}
.ft-value {font-size:1.8rem; font-weight:750; color:#20243a; margin:.25rem 0;}
.ft-section {font-size:1.15rem; font-weight:700; margin:1.1rem 0 .55rem;}
div[data-testid="stMetric"] {background:#fff; border:1px solid #e8eaf2; padding:14px 16px; border-radius:15px;}
.stButton button, .stFormSubmitButton button {border-radius:10px;}
</style>
<div class="ft-hero">
  <div style="font-size:1.45rem;font-weight:750;color:#242641;">Small steps. Stronger you.</div>
  <div class="ft-muted">Your daily snapshot will appear here as you log meals, workouts and water.</div>
</div>
""", unsafe_allow_html=True)

st.subheader("Today's overview")
a,b,c,d = st.columns(4)
a.metric("Calories eaten", "—", help="Available after you log a meal")
b.metric("Calories remaining", "—", help="Calculated from your personal daily target")
c.metric("Protein", "—", help="Calculated from logged foods")
d.metric("Water", "—", help="Based on your hydration entries")

st.caption("No tracking data yet. Your personal totals will populate after your profile and logging features are connected.")

st.subheader("Nutrition at a glance")
m1,m2,m3 = st.columns(3)
with m1:
    st.markdown("**Protein**")
    st.progress(0)
    st.caption("No entries yet")
with m2:
    st.markdown("**Carbohydrates**")
    st.progress(0)
    st.caption("No entries yet")
with m3:
    st.markdown("**Fat**")
    st.progress(0)
    st.caption("No entries yet")

st.divider()
left,right = st.columns([1.15, .85], gap="large")
with left:
    st.subheader("Today's meals")
    st.info("Your meal list is empty. Food search, meal logging and the Smart Meal Builder will be connected in the nutrition phase.")
    with st.expander("Preview meal entry"):
        with st.form("meal_preview_form"):
            meal_type = st.selectbox("Meal", ["Breakfast", "Lunch", "Dinner", "Snack"])
            food_name = st.text_input("Food name")
            quantity = st.number_input("Quantity", min_value=0.0, value=1.0, step=0.5)
            unit = st.selectbox("Unit", ["serving", "g", "ml", "piece", "cup"])
            submitted = st.form_submit_button("Save meal")
            if submitted:
                st.warning("Meal saving will be enabled when the nutrition database and user accounts are connected.")
with right:
    st.subheader("Quick actions")
    st.write("Start with one small update.")
    st.button("📷  Scan food", use_container_width=True, disabled=True)
    st.button("🏋️  Log workout", use_container_width=True, disabled=True)
    st.button("💧  Add water", use_container_width=True, disabled=True)
    st.button("⚖️  Update weight", use_container_width=True, disabled=True)
    st.caption("These actions will be enabled as their modules are implemented.")
