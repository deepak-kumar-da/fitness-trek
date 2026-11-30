from datetime import date
from database.client import get_supabase_client


def add_meal(user_id: str, meal: dict):
    """Insert one validated food diary entry for the authenticated user."""
    if not user_id:
        raise ValueError("A signed-in user is required.")
    if not str(meal.get("food_name", "")).strip():
        raise ValueError("Food name is required.")

    allowed_fields = {
        "meal_date", "meal_type", "food_name", "serving_size_g",
        "quantity_g", "servings", "calories", "protein_g", "carbs_g",
        "fat_g", "fiber_g", "sugar_g", "saturated_fat_g", "salt_g",
    }
    payload = {key: value for key, value in meal.items() if key in allowed_fields}
    payload["user_id"] = user_id
    return get_supabase_client().table("meals").insert(payload).execute()


def get_meals_for_date(user_id: str, selected_date: date):
    """Fetch only the current user's diary entries for a date."""
    if not user_id:
        raise ValueError("A signed-in user is required.")
    return (
        get_supabase_client()
        .table("meals")
        .select("*")
        .eq("user_id", user_id)
        .eq("meal_date", selected_date.isoformat())
        .order("created_at")
        .execute()
    )


def delete_meal(user_id: str, meal_id: str):
    """Delete a diary entry; RLS also enforces ownership."""
    if not user_id or not meal_id:
        raise ValueError("User and meal identifiers are required.")
    return (
        get_supabase_client()
        .table("meals")
        .delete()
        .eq("id", meal_id)
        .eq("user_id", user_id)
        .execute()
    )
