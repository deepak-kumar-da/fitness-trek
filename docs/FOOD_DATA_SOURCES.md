# FitnessTrek food database and nutrition calculations

## Active search source

Food search uses the FatSecret Platform API through the Supabase Edge Function at `supabase/functions/fatsecret`.

- Search method: `foods.search.v4`
- Food detail method: `food.get.v5`
- API credentials: `FATSECRET_CLIENT_ID` and `FATSECRET_CLIENT_SECRET` remain in Supabase Function secrets only.
- App credentials: only the public Supabase URL and publishable/anon key are used by the Expo client.
- Attribution: the Food Database component displays the official **Powered by fatsecret Platform API** badge and links to FatSecret.

Official references:
- [FatSecret Foods Search v4](https://platform.fatsecret.com/docs/v4/foods.search)
- [FatSecret Food Get v5](https://platform.fatsecret.com/docs/v5/food.get)
- [FatSecret API editions and dataset coverage](https://platform.fatsecret.com/api-editions)
- [FatSecret attribution policy](https://platform.fatsecret.com/attribution)

## Regional coverage limitation

FatSecret Basic and Premier Free currently provide the US dataset. Access to more than 62 country-specific datasets is listed under the Premier business offering. Therefore, search can return generic Indian foods or dishes that exist in the available dataset, but it cannot guarantee complete India-specific coverage or exact regional recipes. A missing result is not evidence that a food does not exist.

FitnessTrek does not fill this gap with invented nutrition values. If an exact record is unavailable, use the manual Tracker form with values from a verified package label or a documented recipe. Do not substitute a different dish just because its name looks similar.

The Indian Nutrient Databank (INDB) is a promising source for Indian cooked dishes, but its public download did not expose a clear redistribution licence during this implementation. It has not been copied into the app or repository. Obtain explicit reuse permission before bundling its data in a distributable product.

## Serving and quantity rules

1. Display nutrient values supplied for the selected FatSecret serving.
2. Display per-100-g values only when FatSecret supplies at least one serving with an explicit gram weight.
3. If the source has a 100 g serving, show it as source-provided. Otherwise, scale a source-declared gram serving to 100 g and label that calculation.
4. Do not convert ml, cups, fluid measures or other volume units into grams without a source-provided gram equivalent.
5. If no gram-based serving exists, let the user enter a number of declared servings. Do not show a fabricated per-100-g value.
6. Scale only nutrient fields present in the source. Missing values remain unavailable.
7. A quantity calculation is proportional to the selected source basis; it is not a measurement of the food on the user's plate.

## Tracker storage

Food search writes only the user's selected food entry to the existing device-local AsyncStorage diary at `fitnesstrek.daily-tracker.v1`. Meal type is selected from the device's local time. No food search or diary write is sent to Supabase, and login remains disabled. The Tracker reloads its local diary when the user returns to the tab.

The existing Tracker manual-entry form remains the fallback for foods that have no suitable database record.

## Attribution and publishing checklist

- Keep the official FatSecret badge visible wherever FatSecret nutrition content is displayed.
- The FatSecret attribution policy also requires the phrase **“Powered by fatsecret nutrition API” (www.fatsecret.com)** in the Apple App Store and Google Play app descriptions.
- If the web app is published, keep the attribution badge/snippet on the website as well.
- Do not remove or restyle the official badge asset in a way that changes its supplied branding.
