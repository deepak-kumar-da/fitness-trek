# FitnessTrek food database and nutrition calculations

## Active search source

Food search uses the FatSecret Platform API first and falls back to USDA FoodData Central when FatSecret returns no match or is unavailable. Both calls run through the Supabase Edge Function at `supabase/functions/fatsecret`.

- Basic/default methods: `foods.search` v1 and `food.get.v5`. If `FATSECRET_SCOPE=premier` is set after approval, the Edge Function switches to `foods.search.v6` and `food.get.v6`. FatSecret documents the OAuth 2.0 search method as requiring the `premier` scope; if the default Basic token is rejected, the USDA fallback is used.
- API credentials: `FATSECRET_CLIENT_ID`, `FATSECRET_CLIENT_SECRET` and optional `FATSECRET_SCOPE` remain in Supabase Function secrets only. Scope defaults to `basic`; if FatSecret rejects the search call for missing Premier scope, a student-approved Premier Free account can set `FATSECRET_SCOPE=premier`. Optional `FATSECRET_REGION` can select a country dataset when the account tier permits it; without it, FatSecret defaults to the US dataset.
- App credentials: only the public Supabase URL and publishable/anon key are used by the Expo client.
- Attribution: the Food Database component displays the official **Powered by fatsecret Platform API** badge for FatSecret results. USDA results link to FoodData Central and identify its CC0 1.0 public-domain data.

USDA fallback:
- Search and detail endpoints: `https://api.nal.usda.gov/fdc/v1/foods/search` and `/food/{fdcId}`
- Data types searched: Foundation, SR Legacy and Survey (FNDDS); branded foods are not included in this generic-food fallback.
- Set the free personal `FDC_API_KEY` as a Supabase Function secret. If it is absent, the function uses USDA `DEMO_KEY` for light testing only (30 requests/hour and 50/day per IP). A personal key is documented at 1,000 requests/hour.
- USDA FoodData Central is public domain under CC0 1.0. Suggested citation: U.S. Department of Agriculture, Agricultural Research Service. FoodData Central, 2019. https://fdc.nal.usda.gov/.

Official references:
- [USDA FoodData Central API guide](https://fdc.nal.usda.gov/api-guide/)
- [FatSecret Foods Search v1](https://platform.fatsecret.com/docs/v1/foods.search)
- [FatSecret Food Get v5](https://platform.fatsecret.com/docs/v5/food.get)
- [FatSecret Foods Search v6](https://platform.fatsecret.com/docs/v6/foods.search)
- [FatSecret Food Get v6](https://platform.fatsecret.com/docs/v6/food.get)
- [FatSecret API editions and dataset coverage](https://platform.fatsecret.com/api-editions)
- [FatSecret attribution policy](https://platform.fatsecret.com/attribution)

## Regional coverage limitation

FatSecret Basic and Premier Free currently provide the US dataset. Access to more than 62 country-specific datasets is listed under the Premier business offering. If that tier is obtained, the Edge Function supports a `FATSECRET_REGION=IN` secret for India; setting this on Basic/Premier Free is not supported. USDA Foundation, SR Legacy and FNDDS are also US-centric generic-food datasets. These sources can return some common Indian ingredients or dishes, but neither guarantees complete India-specific coverage or exact regional recipes. A missing result is not evidence that a food does not exist.

FitnessTrek does not fill this gap with invented nutrition values. If an exact record is unavailable, use the manual Tracker form with values from a verified package label or a documented recipe. Do not substitute a different dish just because its name looks similar.

The Indian Nutrient Databank (INDB) is a promising source for Indian cooked dishes, but its public download did not expose a clear redistribution licence during this implementation. It has not been copied into the app or repository. Obtain explicit reuse permission before bundling its data in a distributable product.

## Serving and quantity rules

1. Display nutrient values supplied for the selected FatSecret serving or mapped from the selected USDA FoodData Central record.
2. Display per-100-g values only when the source provides them or supplies at least one serving with an explicit gram weight.
3. For FatSecret, if the source has a 100 g serving, show it as source-provided; otherwise scale a source-declared gram serving to 100 g and label that calculation. USDA generic-food records provide per-100-g values; household portions are scaled from the USDA gram weights.
4. Do not convert ml, cups, fluid measures or other volume units into grams without a source-provided gram equivalent.
5. If no gram-based serving exists, let the user enter a number of declared servings. Do not show a fabricated per-100-g value.
6. Scale only nutrient fields present in the source. Missing values remain unavailable.
7. A quantity calculation is proportional to the selected source basis; it is not a measurement of the food on the user's plate.

## Tracker storage

Food search writes only the user's selected food entry to the existing device-local AsyncStorage diary at `fitnesstrek.daily-tracker.v1`. Meal type is selected from the device's local time. No food search or diary write is sent to Supabase, and login remains disabled. The Tracker reloads its local diary when the user returns to the tab.

The existing Tracker manual-entry form remains the fallback for foods that have no suitable database record.

## Attribution and publishing checklist

- Keep the official FatSecret badge visible wherever FatSecret nutrition content is displayed.
- Credit USDA FoodData Central wherever its values are displayed; its data are CC0 1.0 public domain.
- The FatSecret attribution policy also requires the phrase **“Powered by fatsecret nutrition API” (www.fatsecret.com)** in the Apple App Store and Google Play app descriptions.
- If the web app is published, keep the attribution badge/snippet on the website as well.
- Do not remove or restyle the official badge asset in a way that changes its supplied branding.
