# FatSecret setup for FitnessTrek

This integration uses a Supabase Edge Function as a server-side proxy. **Never place FatSecret's Client Secret in Expo code, a browser bundle, GitHub, or an EXPO_PUBLIC_ variable.**

## 1. Rotate the exposed secret

The Client Secret was shared in a chat. For a public app, rotate it in the FatSecret developer dashboard before deployment.

## 2. Add credentials to Supabase secrets

From the repository root, run:

```powershell
supabase secrets set FATSECRET_CLIENT_ID="YOUR_CLIENT_ID" FATSECRET_CLIENT_SECRET="YOUR_ROTATED_CLIENT_SECRET" --project-ref YOUR_SUPABASE_PROJECT_REF
```

Do not paste the actual values into source files or commit them.

## 3. Deploy the function

Install the Supabase CLI if needed, sign in, then deploy:

```powershell
supabase login
supabase functions deploy fatsecret --project-ref YOUR_SUPABASE_PROJECT_REF
```

The function is available at:

```
https://YOUR_SUPABASE_PROJECT_REF.supabase.co/functions/v1/fatsecret
```

## 4. FatSecret proxy IP requirement

FatSecret's OAuth 2.0 guide says token requests must come through a proxy server and the application's allowed proxy IP addresses must be configured in the FatSecret dashboard. Supabase Edge Function egress IPs may not be a fixed single IP on every plan. Confirm that FatSecret accepts the egress IP/range available to your Supabase project before relying on this integration. If it does not, use a proxy with a supported static egress IP; that may not fit the ₹0/month constraint.

## 5. Supported requests

POST JSON to the function:

```json
{ "action": "search", "query": "paneer", "page": 0 }
```

```json
{ "action": "detail", "foodId": "12345" }
```

The function defaults to the FatSecret `basic` OAuth scope with `foods.search` v1 and `food.get.v5`. If `FATSECRET_SCOPE=premier` is set after Premier Free approval, it switches to `foods.search.v6` and `food.get.v6`. FatSecret documents the OAuth 2.0 search method as requiring the `premier` scope; if a Basic token is rejected, the USDA fallback handles the search. FatSecret Basic and Premier Free datasets are US-only; country-specific datasets beyond the US require the Premier business offering. This means Indian regional dish coverage may be incomplete. Some fields, images, food attributes, or newer API versions may require a higher FatSecret edition. Do not assume all 108 nutrients or images are available for every record.

## 6. App-side call

Once the function is deployed, the Expo app can call it with the Supabase project URL and the public Supabase anon key. Those are public client configuration values; the FatSecret secret remains server-side. Add the function URL and anon key to the app's existing Supabase client configuration, not the FatSecret credentials.


## 7. Serving calculations and attribution

The app displays the source-declared serving values and derives per-100-g values only when a gram-based serving is present. It does not convert cups or millilitres to grams. If the source has no gram serving, the user can log a number of declared servings instead. Missing nutrients stay unavailable.

The app displays the official FatSecret attribution badge in the Food Database component. Before publishing to app stores, include the required listing phrase: **Powered by fatsecret nutrition API (www.fatsecret.com)**. Keep the attribution badge/snippet on the published website too. See [FOOD_DATA_SOURCES.md](FOOD_DATA_SOURCES.md).


## 8. USDA fallback key (recommended)

The food search now falls back to USDA FoodData Central when FatSecret returns no results or its proxy/IP authentication is rejected. USDA data are public domain (CC0 1.0), and the fallback searches Foundation, SR Legacy and Survey (FNDDS) generic foods.

1. Get a free personal API key from [USDA FoodData Central](https://fdc.nal.usda.gov/api-key-signup/).
2. Store it as a Supabase Function secret (never in Expo or GitHub):

```powershell
supabase secrets set FDC_API_KEY="YOUR_USDA_API_KEY" --project-ref YOUR_SUPABASE_PROJECT_REF
```

3. Redeploy the function after pulling the latest repository changes:

```powershell
supabase functions deploy fatsecret --project-ref YOUR_SUPABASE_PROJECT_REF
```

If `FDC_API_KEY` is not set, the function uses USDA's shared `DEMO_KEY` for light testing only (30 requests/hour and 50/day per IP). A personal key is documented at 1,000 requests/hour. USDA's generic datasets are US-centric and do not guarantee complete Indian regional-dish coverage.

### Optional regional FatSecret dataset

If the FatSecret account is upgraded to the Premier business tier and includes the India dataset, set `FATSECRET_REGION=IN` as a Supabase Function secret. The function will pass it to both search and detail requests. Do not set this on Basic or Premier Free; those editions are US-only.

```powershell
supabase secrets set FATSECRET_REGION="IN" --project-ref YOUR_SUPABASE_PROJECT_REF
```

### Optional Premier Free OAuth scope

The FatSecret search method documentation currently marks the OAuth 2.0 search method as requiring the `premier` scope. Students are eligible to apply for Premier Free, which still uses the US dataset and requires attribution. If FatSecret reports a missing-scope error after your Premier Free approval, set:

```powershell
supabase secrets set FATSECRET_SCOPE="premier" --project-ref YOUR_SUPABASE_PROJECT_REF
```

Without this secret, the function requests the existing `basic` scope. The USDA FoodData Central fallback remains available if FatSecret search is rejected or returns no result.
