
import streamlit as st

st.set_page_config(
    page_title="FitnessTrek",
    page_icon="💪",
    layout="wide",
    initial_sidebar_state="collapsed"
)

tracker = st.Page(
    "app_pages/tracker.py",
    title="Tracker",
    icon=":material/home:",
    default=True
)

food = st.Page(
    "app_pages/food_scanner.py",
    title="Food Scanner",
    icon=":material/photo_camera:"
)

fitness = st.Page(
    "app_pages/fitness.py",
    title="Fitness",
    icon=":material/fitness_center:"
)

recipes = st.Page(
    "app_pages/recipes.py",
    title="Recipes",
    icon=":material/menu_book:"
)

progress = st.Page(
    "app_pages/progress.py",
    title="Progress",
    icon=":material/monitoring:"
)

page = st.navigation(
    [tracker, food, fitness, recipes, progress],
    position="hidden"
)

page.run()
