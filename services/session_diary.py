"""Temporary session-only meal diary used while authentication is disabled."""
from datetime import date
from uuid import uuid4

import streamlit as st

SESSION_KEY = "ft_session_meals"


def get_session_meals():
    return st.session_state.setdefault(SESSION_KEY, [])


def meal_type_for_hour(hour):
    """Choose a meal slot from the user's device-local capture hour."""
    hour = int(hour) % 24
    if 5 <= hour < 11:
        return "Breakfast"
    if 11 <= hour < 16:
        return "Lunch"
    if 16 <= hour < 22:
        return "Dinner"
    return "Snack"


def add_session_meal(name, meal_type, nutrients, quantity_g, serving_size_g, servings, meal_date=None):
    if not str(name).strip():
        raise ValueError("Food name is required.")
    if not nutrients or not any(float(value or 0) > 0 for value in nutrients.values()):
        raise ValueError("At least one nutrition value is required.")

    if isinstance(meal_date, str):
        meal_date_value = date.fromisoformat(meal_date).isoformat()
    else:
        meal_date_value = (meal_date or date.today()).isoformat()

    entry = {
        "id": str(uuid4()),
        "meal_date": meal_date_value,
        "meal_type": meal_type,
        "food_name": str(name).strip(),
        "quantity_g": round(float(quantity_g), 1),
        "serving_size_g": round(float(serving_size_g), 1),
        "servings": round(float(servings), 2),
    }
    for key in ("calories", "protein_g", "carbs_g", "fat_g", "fiber_g", "sugar_g", "saturated_fat_g", "salt_g"):
        if key in nutrients:
            entry[key] = round(float(nutrients[key]), 2)
    get_session_meals().append(entry)
    return entry


def delete_session_meal(meal_id):
    st.session_state[SESSION_KEY] = [
        meal for meal in get_session_meals() if meal.get("id") != meal_id
    ]
