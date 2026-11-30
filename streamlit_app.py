import streamlit as st

st.set_page_config(
    page_title="FitnessTrek",
    page_icon="💪",
    layout="wide",
    initial_sidebar_state="collapsed"
)

# Authentication is temporarily disabled while Supabase email verification
# limits are being resolved. Restore the login gate before enabling private,
# user-specific data writes.
tracker = st.Page("app_pages/tracker.py", title="Tracker", icon=":material/home:", default=True)
food = st.Page("app_pages/food_scanner.py", title="Food Scanner", icon=":material/photo_camera:")
fitness = st.Page("app_pages/fitness.py", title="Fitness", icon=":material/fitness_center:")
recipes = st.Page("app_pages/recipes.py", title="Recipes", icon=":material/menu_book:")
progress = st.Page("app_pages/progress.py", title="Progress", icon=":material/monitoring:")

st.navigation(
    [tracker, food, fitness, recipes, progress],
    position="top"
).run()
