export type MealType = "Breakfast" | "Lunch" | "Dinner" | "Snack";
export type NutritionValues = Partial<Record<string, number>>;
export type FatSecretServing = Record<string, unknown>;

export const NUTRIENT_ROWS = [
  ["calories", "Calories", "kcal"],
  ["protein", "Protein", "g"],
  ["carbohydrate", "Carbohydrates", "g"],
  ["fat", "Total fat", "g"],
  ["saturated_fat", "Saturated fat", "g"],
  ["polyunsaturated_fat", "Polyunsaturated fat", "g"],
  ["monounsaturated_fat", "Monounsaturated fat", "g"],
  ["trans_fat", "Trans fat", "g"],
  ["cholesterol", "Cholesterol", "mg"],
  ["sodium", "Sodium", "mg"],
  ["potassium", "Potassium", "mg"],
  ["fiber", "Dietary fibre", "g"],
  ["sugar", "Sugars", "g"],
  ["added_sugars", "Added sugars", "g"],
  ["vitamin_a", "Vitamin A", "mcg"],
  ["vitamin_c", "Vitamin C", "mg"],
  ["vitamin_d", "Vitamin D", "mcg"],
  ["calcium", "Calcium", "mg"],
  ["iron", "Iron", "mg"],
] as const;

const API_NUTRIENTS: Record<string, string> = {
  calories: "calories",
  protein: "protein",
  carbohydrate: "carbohydrate",
  fat: "fat",
  saturated_fat: "saturated_fat",
  polyunsaturated_fat: "polyunsaturated_fat",
  monounsaturated_fat: "monounsaturated_fat",
  trans_fat: "trans_fat",
  cholesterol: "cholesterol",
  sodium: "sodium",
  potassium: "potassium",
  fiber: "fiber",
  sugar: "sugar",
  added_sugars: "added_sugars",
  vitamin_a: "vitamin_a",
  vitamin_c: "vitamin_c",
  vitamin_d: "vitamin_d",
  calcium: "calcium",
  iron: "iron",
};

export function numberOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function servingWeightGrams(serving: FatSecretServing | null | undefined): number | null {
  if (!serving) return null;

  const amount = numberOrNull(serving.metric_serving_amount);
  const unit = String(serving.metric_serving_unit ?? "").trim().toLowerCase();
  if (amount !== null && amount > 0 && unit === "g") return amount;

  // Only accept an explicitly printed gram amount. Never convert ml/cups to grams.
  const description = String(serving.serving_description ?? "");
  const matches = [...description.matchAll(/(\d+(?:[.,]\d+)?)\s*(?:g|grams?)\b/gi)];
  if (matches.length) {
    const parsed = Number(matches[matches.length - 1][1].replace(",", "."));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }
  return null;
}

export function extractServingNutrients(serving: FatSecretServing | null | undefined): NutritionValues {
  if (!serving) return {};
  const values: NutritionValues = {};
  for (const [key, apiField] of Object.entries(API_NUTRIENTS)) {
    const value = numberOrNull(serving[apiField]);
    if (value !== null && value >= 0) values[key] = value;
  }
  return values;
}

export function scaleNutrition(values: NutritionValues, factor: number): NutritionValues {
  if (!Number.isFinite(factor) || factor < 0) return {};
  const scaled: NutritionValues = {};
  for (const [key, value] of Object.entries(values)) {
    if (typeof value === "number" && Number.isFinite(value)) {
      scaled[key] = Math.round(value * factor * 100) / 100;
    }
  }
  return scaled;
}

export function derivePer100g(servings: FatSecretServing[], sourceName = "FatSecret"): {
  nutrients: NutritionValues;
  basis: string;
} {
  const candidates = servings
    .map((serving) => ({
      serving,
      grams: servingWeightGrams(serving),
      nutrients: extractServingNutrients(serving),
    }))
    .filter((item) => item.grams !== null && item.grams > 0 && Object.keys(item.nutrients).length > 0);

  if (!candidates.length) {
    return {
      nutrients: {},
      basis: `${sourceName} did not provide a gram-based serving, so per-100-g values are unavailable.`,
    };
  }

  const exact100 = candidates.find((item) => Math.abs((item.grams ?? 0) - 100) < 0.01);
  const selected = exact100 ?? candidates[0];
  const grams = selected.grams as number;
  const nutrients = scaleNutrition(selected.nutrients, 100 / grams);
  const label = String(selected.serving.serving_description ?? `${grams} g serving`);

  return {
    nutrients,
    basis: exact100
      ? `Per 100 g, as listed by ${sourceName}.`
      : `Per 100 g, calculated from ${sourceName}'s declared “${label}” (${grams.toFixed(1)} g) serving.`,
  };
}

export function mealTypeForHour(hour: number): MealType {
  const localHour = ((Math.floor(hour) % 24) + 24) % 24;
  if (localHour >= 5 && localHour < 11) return "Breakfast";
  if (localHour >= 11 && localHour < 16) return "Lunch";
  if (localHour >= 19 && localHour < 23) return "Dinner";
  return "Snack";
}
