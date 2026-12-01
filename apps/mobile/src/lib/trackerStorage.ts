import AsyncStorage from "@react-native-async-storage/async-storage";
import { mealTypeForHour, type MealType, type NutritionValues } from "./foodNutrition";

export const TRACKER_STORAGE_KEY = "fitnesstrek.daily-tracker.v1";

export interface LocalFoodMealInput {
  name: string;
  quantityLabel: string;
  servingDescription: string;
  nutrients: NutritionValues;
  source?: string;
}

export interface LocalFoodMealResult {
  mealType: MealType;
  dateKey: string;
}

function localDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function finiteOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/** Add a food to the existing device-local Tracker diary. No Supabase writes occur here. */
export async function addFoodToLocalTracker(
  input: LocalFoodMealInput,
  now: Date = new Date(),
): Promise<LocalFoodMealResult> {
  if (!input.name.trim()) throw new Error("Food name is required.");
  if (!Object.keys(input.nutrients).length) throw new Error("No nutrition values are available to log.");

  const dateKey = localDateKey(now);
  const mealType = mealTypeForHour(now.getHours());
  const raw = await AsyncStorage.getItem(TRACKER_STORAGE_KEY);

  let allDays: Record<string, any> = {};
  if (raw) {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      allDays = parsed as Record<string, any>;
    } else {
      throw new Error("Saved Tracker data has an unexpected format. Existing entries were not changed.");
    }
  }

  const savedDay = allDays[dateKey];
  const currentDay =
    savedDay && typeof savedDay === "object" && !Array.isArray(savedDay)
      ? savedDay
      : { meals: [], water: 0, calorieGoal: 2000 };
  const meals = Array.isArray(currentDay.meals) ? currentDay.meals : [];

  const entry = {
    id: `food-${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
    name: input.name.trim(),
    meal: mealType,
    calories: finiteOrNull(input.nutrients.calories) === null
      ? null
      : Math.round(input.nutrients.calories as number),
    protein: finiteOrNull(input.nutrients.protein),
    carbs: finiteOrNull(input.nutrients.carbohydrate),
    fat: finiteOrNull(input.nutrients.fat),
    source: input.source || "FatSecret",
    quantityLabel: input.quantityLabel,
    servingDescription: input.servingDescription,
  };

  const nextDay = {
    ...currentDay,
    meals: [...meals, entry],
    water: finiteOrNull(currentDay.water) ?? 0,
    calorieGoal: finiteOrNull(currentDay.calorieGoal) ?? 2000,
  };

  await AsyncStorage.setItem(
    TRACKER_STORAGE_KEY,
    JSON.stringify({ ...allDays, [dateKey]: nextDay }),
  );

  return { mealType, dateKey };
}
