import streamlit as st

from database.auth import current_user, sign_out

st.set_page_config(
    page_title="FitnessTrek",
    page_icon="💪",
    layout="wide",
    initial_sidebar_state="collapsed"
)

user = current_user()

if user is None:
    login_page = st.Page(
        "app_pages/login.py",
        title="Welcome",
        icon=":material/lock:",
        default=True,
    )
    st.navigation([login_page], position="hidden").run()
else:
    display_name = (getattr(user, "user_metadata", None) or {}).get("display_name")
    st.sidebar.caption(f"Signed in as {display_name or user.email or 'FitnessTrek member'}")
    if st.sidebar.button("Log out", use_container_width=True):
        sign_out()
        st.rerun()

    tracker = st.Page("app_pages/tracker.py", title="Tracker", icon=":material/home:", default=True)
    food = st.Page("app_pages/food_scanner.py", title="Food Scanner", icon=":material/photo_camera:")
    fitness = st.Page("app_pages/fitness.py", title="Fitness", icon=":material/fitness_center:")
    recipes = st.Page("app_pages/recipes.py", title="Recipes", icon=":material/menu_book:")
    progress = st.Page("app_pages/progress.py", title="Progress", icon=":material/monitoring:")

    st.navigation(
        [tracker, food, fitness, recipes, progress],
        position="top"
    ).run()
