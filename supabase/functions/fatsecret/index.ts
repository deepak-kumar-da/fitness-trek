// FatSecret server-side proxy for FitnessTrek.
// Keep FATSECRET_CLIENT_ID and FATSECRET_CLIENT_SECRET in Supabase Function secrets only.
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

async function getAccessToken() {
  if (cachedToken && Date.now() < tokenExpiresAt - 60_000) return cachedToken;

  const clientId = Deno.env.get("FATSECRET_CLIENT_ID");
  const clientSecret = Deno.env.get("FATSECRET_CLIENT_SECRET");
  if (!clientId || !clientSecret) throw new Error("FatSecret server credentials are not configured.");

  const basic = btoa(clientId + ":" + clientSecret);
  const body = new URLSearchParams({ grant_type: "client_credentials", scope: "basic" });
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

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  try {
    const input = await req.json().catch(() => ({}));
    const action = String(input.action || "");

    if (action === "search") {
      const query = String(input.query || "").trim();
      if (query.length < 2 || query.length > 100) return json({ error: "Search text must be 2–100 characters." }, 400);
      const page = Math.max(0, Math.min(100, Number(input.page) || 0));
      const result = await callFatSecret({
        method: "foods.search.v4",
        search_expression: query,
        page_number: String(page),
        max_results: "20",
      });
      return json({ data: result.foods?.food || [], page, total: Number(result.foods?.total_results) || 0 });
    }

    if (action === "detail") {
      const foodId = String(input.foodId || "").trim();
      if (!/^\d+$/.test(foodId)) return json({ error: "A valid food ID is required." }, 400);
      const result = await callFatSecret({ method: "food.get.v5", food_id: foodId });
      return json({ data: result.food || null });
    }

    return json({ error: "Unsupported action. Use search or detail." }, 400);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected FatSecret error.";
    return json({ error: message }, 502);
  }
});
