import streamlit as st

st.markdown("""
<style>
.block-container {max-width: 1180px; padding-top: 1.8rem; padding-bottom: 3rem;}
.ft-eyebrow {color:#777f98; font-size:.78rem; font-weight:700; letter-spacing:.08em; text-transform:uppercase;}
.ft-hero {background:linear-gradient(112deg,#f1edff 0%,#edf5ff 100%); border:1px solid #e5e8f5; border-radius:20px; padding:1.35rem 1.5rem; margin:.6rem 0 1.3rem;}
.ft-hero-title {font-size:1.45rem; font-weight:800; color:#242641; margin-bottom:.25rem;}
.ft-subtle {color:#747b91; font-size:.9rem;}
.ft-stat {border:1px solid #e7e9f2; border-radius:16px; padding:1rem 1.05rem; min-height:112px; background:#fff;}
.ft-stat-label {font-size:.82rem; color:#606981; font-weight:600;}
.ft-stat-value {font-size:1.8rem; line-height:1.35; color:#252943; font-weight:800; margin:.18rem 0;}
.ft-panel {border:1px solid #e7e9f2; border-radius:17px; padding:1rem 1.1rem; background:#fff; min-height:145px;}
.ft-panel-title {font-size:1.02rem; font-weight:750; color:#292d49; margin-bottom:.25rem;}
.ft-icon {font-size:1.35rem; margin-right:.35rem;}
div[data-testid="stMetric"] {border:1px solid #e7e9f2; border-radius:15px; padding:12px 15px; background:#fff;}
div.stButton > button {border-radius:11px; min-height:2.6rem;}
[data-testid="stProgressBar"] {margin-top:.45rem;}

/* Mobile layout: stack Streamlit columns instead of squeezing cards */
@media (max-width: 640px) {
  .block-container {padding-left:1rem; padding-right:1rem; padding-top:1rem;}
  [data-testid="stHorizontalBlock"] {flex-wrap:wrap !important; gap:.65rem !important;}
  [data-testid="stHorizontalBlock"] > [data-testid="column"] {
    flex:1 1 100% !important;
    width:100% !important;
    min-width:100% !important;
  }
  .ft-hero {padding:1rem 1.05rem; border-radius:16px;}
  .ft-hero-title {font-size:1.25rem;}
  .ft-stat {min-height:unset; padding:.9rem 1rem;}
  div[data-testid="stMetric"] {padding:10px 12px;}
}
</style>
""", unsafe_allow_html=True)

st.title("Good morning 👋")
st.caption("Your fitness journey, all in one place.")

st.markdown("""
<div class="ft-hero">
  <div class="ft-eyebrow">A fresh start, every day</div>
  <div class="ft-hero-title">Small steps. Stronger you.</div>
  <div class="ft-subtle">Build healthy habits one meal, one workout and one glass of water at a time.</div>
</div>
""", unsafe_allow_html=True)

st.subheader("Today's overview")
a, b, c, d = st.columns(4)
for col, label, value, hint in [
    (a, "Calories eaten", "—", "From your logged meals"),
    (b, "Calories remaining", "—", "Based on your daily goal"),
    (c, "Protein", "—", "Your daily protein total"),
    (d, "Water", "—", "Your hydration progress"),
]:
    with col:
        st.markdown(
            f'<div class="ft-stat"><div class="ft-stat-label">{label}</div>'
            f'<div class="ft-stat-value">{value}</div><div class="ft-subtle">{hint}</div></div>',
            unsafe_allow_html=True,
        )
st.caption("Your personal totals will appear here after your profile and tracking data are connected.")

st.subheader("Nutrition at a glance")
p1, p2, p3 = st.columns(3)
for col, label in [(p1, "Protein"), (p2, "Carbohydrates"), (p3, "Fat")]:
    with col:
        with st.container(border=True):
            st.markdown(f"**{label}**")
            st.progress(0)
            st.caption("No meals logged yet · Daily target will be set in your profile")

st.divider()
left, right = st.columns([1.2, .8], gap="large")
with left:
    st.subheader("Today's meals")
    with st.container(border=True):
        st.markdown("### 🍽️ Your food diary")
        st.markdown("No meals logged yet. Your meals will appear here with portions, calories and nutrition details.")
        st.button("＋  Add a meal", key="tracker_add_meal", use_container_width=True, disabled=True)
        st.caption("Meal search, manual entry and Smart Meal Builder will be enabled in the nutrition phase.")

with right:
    st.subheader("Hydration")
    with st.container(border=True):
        st.markdown("### 💧 Water tracker")
        st.markdown("Track each glass and build a consistent hydration habit.")
        st.progress(0)
        st.caption("No water entries yet · Your daily goal will be customizable")
        st.button("＋  Log water", key="tracker_log_water", use_container_width=True, disabled=True)

st.divider()
st.subheader("Movement & wellbeing")
w1, w2, w3 = st.columns(3)
with w1:
    with st.container(border=True):
        st.markdown("### 🏋️ Workout")
        st.markdown("Your strength and cardio sessions will show here.")
        st.caption("No workout logged today")
        st.button("＋  Log workout", key="tracker_log_workout", use_container_width=True, disabled=True)
with w2:
    with st.container(border=True):
        st.markdown("### ⚖️ Body weight")
        st.markdown("Follow your trend over time, not day-to-day fluctuations.")
        st.caption("No weight entries yet")
        st.button("＋  Update weight", key="tracker_update_weight", use_container_width=True, disabled=True)
with w3:
    with st.container(border=True):
        st.markdown("### 🙂 Daily check-in")
        st.markdown("Record your mood and how you're feeling today.")
        st.caption("No check-in recorded")
        st.button("＋  Check in", key="tracker_checkin", use_container_width=True, disabled=True)

st.divider()
st.subheader("Database connection")
try:
    from database.client import get_supabase_client

    supabase = get_supabase_client()
    # A limited read verifies the credentials, network connection and meals table.
    supabase.table("meals").select("id").limit(1).execute()
    st.success("Supabase connected · Meal diary table is reachable.")
except Exception as exc:
    st.error("Supabase connection check failed.")
    st.caption("Check the Streamlit secrets and confirm that the initial SQL schema ran successfully.")
    st.code(str(exc), language="text")

st.caption("FitnessTrek preview · Your information will be private to your account once sign-in and database storage are connected.")
