import streamlit as st

st.title("Recipes")
st.caption("Discover meals, review nutrition and build recipes from ingredients.")

query = st.text_input("Search recipes", placeholder="Search by recipe or ingredient")
c1,c2,c3 = st.columns(3)
with c1:
    category = st.selectbox("Meal type", ["All", "Breakfast", "Lunch", "Dinner", "Snack"])
with c2:
    dietary = st.selectbox("Dietary preference", ["Any", "Vegetarian", "Vegan", "High protein", "Gluten-free"])
with c3:
    max_time = st.selectbox("Cooking time", ["Any", "Under 15 min", "Under 30 min", "Under 60 min"])

st.info("The recipe catalogue is not connected yet. This page will support search, dietary and allergen filters, ingredients, servings, directions, favorites and meal logging.")
st.subheader("Your saved recipes")
st.caption("Recipes you create in Smart Meal Builder will appear here.")
