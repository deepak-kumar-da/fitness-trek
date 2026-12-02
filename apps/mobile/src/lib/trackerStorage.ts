import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  derivePer100g,
  extractServingNutrients,
  mealTypeForHour,
  scaleNutrition,
  type FatSecretServing,
  type MealType,
  type NutritionValues,
} from "./foodNutrition";

export const TRACKER_STORAGE_KEY = "fitnesstrek.daily-tracker.v1";
const FATSECRET_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const FATSECRET_RETRY_MS = 60 * 60 * 1000;

function functionHeaders(anonKey: string): Record<string, string> {
  return {
    "Content-Type": "application/json",
    apikey: anonKey,
    // New publishable keys belong only in apikey. Keep Authorization for legacy JWT anon keys.
    ...(anonKey.startsWith("sb_publishable_") ? {} : { Authorization: "Bearer " + anonKey }),
  };
}

export interface LocalFoodMealInput {
  name: string;
  quantityLabel: string;
  servingDescription: string;
  nutrients: NutritionValues;
  source?: string;
  sourceId?: string;
  servingId?: string;
  quantityMode?: "grams" | "servings";
  quantityGrams?: number;
  servingsCount?: number;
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

function asArray<T>(value: T | T[] | null | undefined): T[] {
  return value == null ? [] : Array.isArray(value) ? value : [value];
}

function trackerNutrients(values: NutritionValues) {
  return {
    calories: finiteOrNull(values.calories) === null ? null : Math.round(values.calories as number),
    protein: finiteOrNull(values.protein),
    carbs: finiteOrNull(values.carbohydrate),
    fat: finiteOrNull(values.fat),
  };
}

/** Add a food to the existing device-local Tracker diary. No Supabase database writes occur. */
export async function addFoodToLocalTracker(
  input: LocalFoodMealInput,
  now: Date = new Date(),
): Promise<LocalFoodMealResult> {
  if (!input.name.trim()) throw new Error("Food name is required.");
  if (!Object.keys(input.nutrients).length) throw new Error("No nutrition values are available to log.");

  const source = input.source || "FatSecret";
  if (source === "FatSecret" && (!input.sourceId || !input.servingId)) {
    throw new Error("FatSecret food and serving IDs are required so nutrition can be refreshed within the provider's 24-hour cache limit.");
  }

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

  const quantityMode = input.quantityMode || "grams";
  const nutrientFields = trackerNutrients(input.nutrients);
  const isFatSecret = source === "FatSecret";
  const entry = {
    id: `food-${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
    name: input.name.trim(),
    meal: mealType,
    ...nutrientFields,
    source,
    quantityLabel: input.quantityLabel,
    servingDescription: input.servingDescription,
    ...(isFatSecret
      ? {
          foodId: input.sourceId,
          servingId: input.servingId,
          quantityMode,
          quantityGrams: finiteOrNull(input.quantityGrams),
          servingsCount: finiteOrNull(input.servingsCount),
          nutritionExpiresAt: now.getTime() + FATSECRET_CACHE_TTL_MS,
          nutritionRefreshFailed: false,
        }
      : {}),
  };

  const meals = Array.isArray(currentDay.meals) ? currentDay.meals : [];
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

/**
 * FatSecret permits non-ID response data to be cached for at most 24 hours.
 * Refresh expired local diary values from the API; keep only food_id/serving_id
 * and the user's own quantity indefinitely.
 */
export async function refreshExpiredFatSecretMeals(day: any, now: Date = new Date()): Promise<any> {
  const meals = Array.isArray(day?.meals) ? day.meals : [];
  const expired = meals.filter(
    (entry: any) =>
      entry?.source === "FatSecret" &&
      (!Number.isFinite(Number(entry.nutritionExpiresAt)) || Number(entry.nutritionExpiresAt) <= now.getTime()),
  );
  if (!expired.length) return day;

  const baseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || "";
  const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "";
  if (!baseUrl || !anonKey) {
    return {
      ...day,
      meals: meals.map((entry: any) =>
        entry?.source === "FatSecret" && expired.includes(entry)
          ? { ...entry, name: `FatSecret food (${entry.quantityLabel || "saved amount"})`, calories: null, protein: null, carbs: null, fat: null, servingDescription: undefined, nutritionRefreshFailed: true, nutritionExpiresAt: now.getTime() + FATSECRET_RETRY_MS }
          : entry,
      ),
    };
  }

  const endpoint = baseUrl.replace(/\/$/, "") + "/functions/v1/fatsecret";
  const refreshed = await Promise.all(
    meals.map(async (entry: any) => {
      if (entry?.source !== "FatSecret" || !expired.includes(entry)) return entry;
      try {
        if (!entry.foodId || !entry.servingId) throw new Error("Missing stored food or serving ID.");
        const response = await fetch(endpoint, {
          method: "POST",
          headers: functionHeaders(anonKey),
          body: JSON.stringify({ action: "detail", foodId: entry.foodId }),
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok || !payload.data) throw new Error(payload.error || "Could not refresh FatSecret nutrition.");
        const detail = payload.data;
        const servings = asArray<FatSecretServing>(detail.servings?.serving);
        const selected = servings.find((item) => String(item.serving_id) === String(entry.servingId));
        if (entry.quantityMode === "servings" && !selected) throw new Error("The saved serving is no longer available.");

        let values: NutritionValues = {};
        if (entry.quantityMode === "servings") {
          values = scaleNutrition(extractServingNutrients(selected), Number(entry.servingsCount) || 1);
        } else {
          const per100g = derivePer100g(servings, "FatSecret").nutrients;
          const grams = Number(entry.quantityGrams);
          if (!Object.keys(per100g).length || !Number.isFinite(grams) || grams <= 0) {
            throw new Error("A gram-based serving is no longer available.");
          }
          values = scaleNutrition(per100g, grams / 100);
        }
        if (!Object.keys(values).length) throw new Error("No nutrition values were returned for the saved serving.");

        return {
          ...entry,
          name: `${detail.food_name || "FatSecret food"} (${entry.quantityLabel || "saved amount"})`,
          ...trackerNutrients(values),
          servingDescription: String(selected?.serving_description || entry.servingDescription || ""),
          nutritionExpiresAt: now.getTime() + FATSECRET_CACHE_TTL_MS,
          nutritionRefreshFailed: false,
        };
      } catch {
        return {
          ...entry,
          name: `FatSecret food (${entry.quantityLabel || "saved amount"})`,
          calories: null,
          protein: null,
          carbs: null,
          fat: null,
          servingDescription: undefined,
          nutritionExpiresAt: now.getTime() + FATSECRET_RETRY_MS,
          nutritionRefreshFailed: true,
        };
      }
    }),
  );
  return { ...day, meals: refreshed };
}
