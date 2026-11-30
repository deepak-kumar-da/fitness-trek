from datetime import date

import streamlit as st

from services.session_diary import get_session_meals, delete_session_meal

st.markdown("""
<style>
.block-container {max-width:1180px;padding-top:1.8rem;padding-bottom:3rem;}
.ft-hero {background:linear-gradient(112deg,#f1edff 0%,#edf5ff 100%);border:1px solid #e5e8f5;border-radius:20px;padding:1.35rem 1.5rem;margin:.6rem 0 1.3rem;}
.ft-eyebrow {color:#777f98;font-size:.78rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;}
.ft-hero-title {font-size:1.45rem;font-weight:800;color:#242641;margin-bottom:.25rem;}
.ft-subtle {color:#747b91;font-size:.9rem;}
.ft-stat {border:1px solid #e7e9f2;border-radius:16px;padding:1rem 1.05rem;min-height:105px;background:#fff;}
.ft-stat-label {font-size:.82rem;color:#606981;font-weight:600;}
.ft-stat-value {font-size:1.8rem;line-height:1.35;color:#252943;font-weight:800;margin:.18rem 0;}
@media(max-width:640px){
.block-container{padding-left:1rem;padding-right:1rem;padding-top:1rem;}
[data-testid="stHorizontalBlock"]{flex-wrap:wrap!important;gap:.65rem!important;}
[data-testid="stHorizontalBlock"]>[data-testid="column"]{flex:1 1 100%!important;width:100%!important;min-width:100%!important;}
.ft-hero{padding:1rem 1.05rem;border-radius:16px;}
.ft-hero-title{font-size:1.25rem;}
}
</style>
""", unsafe_allow_html=True)

st.title("Your daily tracker")
st.caption("Your meals, nutrition and healthy habits — all in one place.")
st.markdown("""
<div class="ft-hero">
  <div class="ft-eyebrow">A fresh start, every day</div>
  <div class="ft-hero-title">Small steps. Stronger you.</div>
  <div class="ft-subtle">Log what you eat and watch your daily nutrition take shape.</div>
</div>
""", unsafe_allow_html=True)

device_date = st.session_state.get("ft_camera_last_date")
try:
    default_diary_date = date.fromisoformat(device_date) if device_date else date.today()
except ValueError:
    default_diary_date = date.today()
selected_date = st.date_input("Diary date", value=default_diary_date, key="ft_diary_date")
all_meals = get_session_meals()
meals = [m for m in all_meals if m.get("meal_date") == selected_date.isoformat()]

def total(key):
    return sum(float(m.get(key, 0) or 0) for m in meals)

st.subheader("Today's overview" if selected_date == date.today() else selected_date.strftime("%A, %d %B"))
a, b, c, d = st.columns(4)
stats = [
    (a, "Calories eaten", f"{total('calories'):.0f}", "kcal"),
    (b, "Protein", f"{total('protein_g'):.1f}", "g"),
    (c, "Carbohydrates", f"{total('carbs_g'):.1f}", "g"),
    (d, "Fat", f"{total('fat_g'):.1f}", "g"),
]
for col, label, value, unit in stats:
    with col:
        st.markdown(
            f'<div class="ft-stat"><div class="ft-stat-label">{label}</div>'
            f'<div class="ft-stat-value">{value} <span style="font-size:.85rem;font-weight:600">{unit}</span></div>'
            f'<div class="ft-subtle">From {len(meals)} logged item(s)</div></div>',
            unsafe_allow_html=True,
        )

st.subheader("Nutrition breakdown")
macro_cols = st.columns(3)
for col, label, key in zip(macro_cols, ["Protein", "Carbohydrates", "Fat"], ["protein_g", "carbs_g", "fat_g"]):
    with col:
        st.metric(label, f"{total(key):.1f} g")
st.caption("Daily targets will become editable when profile and goals are added.")

st.divider()
st.subheader("Food diary")
if not meals:
    st.info("No meals logged for this date yet. Open Food Scanner, calculate a food's nutrition, then add it to your diary.")
else:
    for meal_type in ["Breakfast", "Lunch", "Dinner", "Snack"]:
        group = [m for m in meals if m.get("meal_type") == meal_type]
        if not group:
            continue
        with st.expander(f"{meal_type} · {sum(float(m.get('calories', 0) or 0) for m in group):.0f} kcal", expanded=True):
            for meal in group:
                left, right = st.columns([5, 1])
                with left:
                    st.markdown(f"**{meal['food_name']}**")
                    st.caption(
                        f"{meal.get('quantity_g', 0):g} g · "
                        f"{float(meal.get('calories', 0) or 0):.0f} kcal · "
                        f"P {float(meal.get('protein_g', 0) or 0):.1f} g · "
                        f"C {float(meal.get('carbs_g', 0) or 0):.1f} g · "
                        f"F {float(meal.get('fat_g', 0) or 0):.1f} g"
                    )
                with right:
                    if st.button("Delete", key=f"ft_delete_{meal['id']}", use_container_width=True):
                        delete_session_meal(meal["id"])
                        st.rerun()

st.divider()
st.subheader("Movement & wellbeing")
w1, w2, w3 = st.columns(3)
with w1:
    st.markdown("### 🏋️ Workout")
    st.caption("Workout logging is coming in the fitness phase.")
with w2:
    st.markdown("### 💧 Hydration")
    st.caption("Water tracking is coming in the lifestyle phase.")
with w3:
    st.markdown("### ⚖️ Body weight")
    st.caption("Weight history is coming in the lifestyle phase.")

st.warning("Temporary mode: meal entries are stored only in this active app session and may disappear when the session resets. Permanent personal storage will be enabled when login is added.")
