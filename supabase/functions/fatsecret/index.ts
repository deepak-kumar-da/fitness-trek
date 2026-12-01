// Food database proxy for FitnessTrek.
// FatSecret and USDA keys stay in Supabase Function secrets only.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

let cachedToken: string | null = null;
let tokenExpiresAt = 0;

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unexpected food database error.";
}

function fatSecretScope() {
  return Deno.env.get("FATSECRET_SCOPE")?.trim().toLowerCase() === "premier" ? "premier" : "basic";
}

async function getAccessToken() {
  if (cachedToken && Date.now() < tokenExpiresAt - 60_000) return cachedToken;

  const clientId = Deno.env.get("FATSECRET_CLIENT_ID");
  const clientSecret = Deno.env.get("FATSECRET_CLIENT_SECRET");
  if (!clientId || !clientSecret) throw new Error("FatSecret server credentials are not configured.");

  const basic = btoa(clientId + ":" + clientSecret);
  const scope = fatSecretScope();
  const body = new URLSearchParams({ grant_type: "client_credentials", scope });
  const response = await fetch("https://oauth.fatsecret.com/connect/token", {
    method: "POST",
    headers: {
      Authorization: "Basic " + basic,
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload.access_token) {
    throw new Error("FatSecret authentication failed. Check credentials, API access and the registered proxy IP settings.");
  }

  cachedToken = payload.access_token;
  tokenExpiresAt = Date.now() + Math.max(60, Number(payload.expires_in) || 3600) * 1000;
  return cachedToken;
}

async function callFatSecret(params: Record<string, string>) {
  const token = await getAccessToken();
  const body = new URLSearchParams({ ...params, format: "json" });
  const response = await fetch("https://platform.fatsecret.com/rest/server.api", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.error) {
    const apiError = payload.error;
    const message = typeof apiError === "string" ? apiError : apiError?.message;
    throw new Error(message || "FatSecret food service request failed (" + response.status + ").");
  }
  return payload;
}

async function searchFatSecret(query: string, page: number) {
  const premier = fatSecretScope() === "premier";
  const result = await callFatSecret({
    method: premier ? "foods.search.v6" : "foods.search",
    ...fatSecretRegionParams(),
    search_expression: query,
    page_number: String(page),
    max_results: "20",
  });
  const search = premier ? (result.foods_search ?? {}) : (result.foods ?? {});
  const raw = premier ? search.results?.food : search.food;
  const foods = raw == null ? [] : Array.isArray(raw) ? raw : [raw];
  return {
    data: foods.map((food: Record<string, unknown>) => ({ ...food, provider: "FatSecret" })),
    page,
    total: Number(search.total_results) || foods.length,
    provider: "FatSecret",
  };
}

function fatSecretRegionParams(): Record<string, string> {
  const region = Deno.env.get("FATSECRET_REGION")?.trim().toUpperCase();
  return region ? { region } : {};
}

function fdcApiKey() {
  return Deno.env.get("FDC_API_KEY") || "DEMO_KEY";
}

async function searchUsda(query: string, page: number) {
  const response = await fetch(
    "https://api.nal.usda.gov/fdc/v1/foods/search?api_key=" + encodeURIComponent(fdcApiKey()),
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        query,
        dataType: ["Foundation", "SR Legacy", "Survey (FNDDS)"],
        pageSize: 20,
        pageNumber: page + 1,
      }),
    },
  );
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message || "USDA FoodData Central request failed (" + response.status + ").");
  }
  const foods = Array.isArray(payload.foods) ? payload.foods : [];
  return {
    data: foods.map((food: Record<string, unknown>) => ({
      food_id: "fdc:" + String(food.fdcId),
      food_name: String(food.description || "Unnamed USDA food"),
      food_type: String(food.dataType || "USDA generic"),
      brand_name: String(food.brandOwner || ""),
      food_description: String(food.dataType || "USDA FoodData Central"),
      provider: "USDA",
    })),
    page,
    total: Number(payload.totalHits) || foods.length,
    provider: "USDA",
  };
}

function fdcNutrients(food: Record<string, any>) {
  const byId = new Map<number, number>();
  for (const row of Array.isArray(food.foodNutrients) ? food.foodNutrients : []) {
    const id = Number(row.nutrient?.id ?? row.nutrientId);
    const amount = Number(row.amount ?? row.value);
    if (Number.isFinite(id) && Number.isFinite(amount)) byId.set(id, amount);
  }

  const fields: Record<string, number> = {};
  const mapping: Record<string, number> = {
    calories: 1008,
    protein: 1003,
    carbohydrate: 1005,
    fat: 1004,
    saturated_fat: 1258,
    polyunsaturated_fat: 1293,
    monounsaturated_fat: 1292,
    trans_fat: 1257,
    cholesterol: 1253,
    sodium: 1093,
    potassium: 1092,
    fiber: 1079,
    sugar: 2000,
    calcium: 1087,
    iron: 1089,
    vitamin_a: 1106,
    vitamin_c: 1162,
    vitamin_d: 1114,
  };
  for (const [name, id] of Object.entries(mapping)) {
    const value = byId.get(id);
    if (value !== undefined && value >= 0) fields[name] = value;
  }
  return fields;
}

function scaleFdcServing(per100g: Record<string, number>, grams: number) {
  const result: Record<string, number> = {};
  for (const [key, value] of Object.entries(per100g)) {
    result[key] = Math.round(value * grams / 100 * 100) / 100;
  }
  return result;
}

async function getUsdaFood(fdcId: string) {
  const response = await fetch(
    "https://api.nal.usda.gov/fdc/v1/food/" + encodeURIComponent(fdcId) +
      "?api_key=" + encodeURIComponent(fdcApiKey()) + "&format=full",
    { headers: { Accept: "application/json" } },
  );
  const food = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(food.message || "USDA food details request failed (" + response.status + ").");
  }

  const per100g = fdcNutrients(food);
  const servings: Record<string, unknown>[] = [{
    serving_id: "fdc-100g",
    serving_description: "100 g",
    metric_serving_amount: "100",
    metric_serving_unit: "g",
    ...per100g,
  }];

  const portions = Array.isArray(food.foodPortions) ? food.foodPortions : [];
  portions.forEach((portion: Record<string, any>, index: number) => {
    const grams = Number(portion.gramWeight);
    if (!Number.isFinite(grams) || grams <= 0) return;
    const description = String(
      portion.portionDescription ||
      [portion.amount, portion.modifier, portion.measureUnit?.name].filter(Boolean).join(" ") ||
      "Declared portion",
    );
    servings.push({
      serving_id: "fdc-portion-" + String(portion.id ?? index),
      serving_description: description,
      metric_serving_amount: String(grams),
      metric_serving_unit: "g",
      ...scaleFdcServing(per100g, grams),
    });
  });

  return {
    food_id: "fdc:" + fdcId,
    food_name: String(food.description || "USDA food"),
    food_type: String(food.dataType || "USDA generic"),
    brand_name: "",
    provider: "USDA",
    source_url: "https://fdc.nal.usda.gov/food/" + fdcId,
    servings: { serving: servings },
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  try {
    const input = await req.json().catch(() => ({}));
    const action = String(input.action || "");

    if (action === "search") {
      const query = String(input.query || "").trim();
      if (query.length < 2 || query.length > 100) {
        return json({ error: "Search text must be 2–100 characters." }, 400);
      }
      const page = Math.max(0, Math.min(100, Number(input.page) || 0));
      const requestedProvider = String(input.provider || "");

      if (requestedProvider === "USDA") {
        return json(await searchUsda(query, page));
      }
      if (requestedProvider === "FatSecret") {
        try {
          return json(await searchFatSecret(query, page));
        } catch (error) {
          return json({ error: "FatSecret could not load the next results page: " + errorMessage(error) }, 502);
        }
      }

      let fatSecretError = "";
      try {
        const result = await searchFatSecret(query, page);
        if (result.data.length) return json(result);
        fatSecretError = "No FatSecret match was returned.";
      } catch (error) {
        fatSecretError = errorMessage(error);
      }

      try {
        const fallback = await searchUsda(query, page);
        return json({ ...fallback, fallback_reason: fatSecretError });
      } catch (error) {
        return json({
          error: "FatSecret search failed (" + fatSecretError + "). USDA fallback failed (" + errorMessage(error) + ").",
        }, 502);
      }
    }

    if (action === "detail") {
      const foodId = String(input.foodId || "").trim();
      if (foodId.startsWith("fdc:")) {
        const fdcId = foodId.slice(4);
        if (!/^\d+$/.test(fdcId)) return json({ error: "A valid USDA food ID is required." }, 400);
        return json({ data: await getUsdaFood(fdcId) });
      }
      if (!/^\d+$/.test(foodId)) return json({ error: "A valid FatSecret food ID is required." }, 400);
      const detailMethod = fatSecretScope() === "premier" ? "food.get.v6" : "food.get.v5";
      const result = await callFatSecret({ method: detailMethod, food_id: foodId, ...fatSecretRegionParams() });
      return json({
        data: result.food ? { ...result.food, provider: "FatSecret" } : null,
      });
    }

    return json({ error: "Unsupported action. Use search or detail." }, 400);
  } catch (error) {
    return json({ error: errorMessage(error) }, 502);
  }
});
