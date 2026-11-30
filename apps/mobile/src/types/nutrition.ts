export type NutrientKey =
  | "calories"
  | "protein_g"
  | "carbs_g"
  | "fat_g"
  | "fiber_g"
  | "sugar_g"
  | "saturated_fat_g"
  | "salt_g";

export type NutritionValues = Partial<Record<NutrientKey, number>>;

export type MealType = "Breakfast" | "Lunch" | "Dinner" | "Snack";

export interface MealDraft {
  foodName: string;
  mealType: MealType;
  mealDate: string;
  quantityGrams: number;
  servingSizeGrams: number;
  servings: number;
  nutrients: NutritionValues;
  source: "manual" | "barcode" | "label_ocr" | "food_photo";
  sourceNote?: string;
}
