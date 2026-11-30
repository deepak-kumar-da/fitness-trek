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

The function requests the FatSecret `basic` OAuth scope and returns the upstream food data. Some fields, images, food attributes, or newer API versions may require a higher FatSecret edition. Do not assume all 108 nutrients or images are available for every record.

## 6. App-side call

Once the function is deployed, the Expo app can call it with the Supabase project URL and the public Supabase anon key. Those are public client configuration values; the FatSecret secret remains server-side. Add the function URL and anon key to the app's existing Supabase client configuration, not the FatSecret credentials.
