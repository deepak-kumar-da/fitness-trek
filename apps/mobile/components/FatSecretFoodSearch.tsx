import { useEffect, useMemo, useRef, useState } from "react";
import {
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { colors, radius, spacing } from "@/theme/colors";
import {
  derivePer100g,
  extractServingNutrients,
  NUTRIENT_ROWS,
  numberOrNull,
  scaleNutrition,
  servingWeightGrams,
  type FatSecretServing,
  type NutritionValues,
} from "@/lib/foodNutrition";
import { addFoodToLocalTracker } from "@/lib/trackerStorage";

type FoodSearchItem = {
  food_id: string;
  food_name: string;
  food_type?: string;
  brand_name?: string;
  food_description?: string;
  provider?: "FatSecret" | "USDA";
};
type FoodDetail = {
  food_id?: string;
  food_name?: string;
  food_type?: string;
  brand_name?: string;
  servings?: { serving?: FatSecretServing | FatSecretServing[] };
  provider?: "FatSecret" | "USDA";
  source_url?: string;
};
type SearchPayload = { data?: FoodSearchItem[] | FoodSearchItem; page?: number; total?: number; provider?: "FatSecret" | "USDA"; fallback_reason?: string };

const asArray = <T,>(value: T | T[] | null | undefined): T[] =>
  value == null ? [] : Array.isArray(value) ? value : [value];

const POPULAR_SEARCHES = [
  "Paneer", "Dosa", "Idli", "Toor dal", "Chapati",
  "Oats", "Rice", "Pasta", "Tofu", "Chicken",
];

const baseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || "";
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "";
const endpoint = baseUrl.replace(/\/$/, "") + "/functions/v1/fatsecret";
const ready = Boolean(baseUrl && anonKey);

function functionHeaders(): Record<string, string> {
  return {
    "Content-Type": "application/json",
    apikey: anonKey,
    // New publishable keys belong only in apikey. Keep Authorization for legacy JWT anon keys.
    ...(anonKey.startsWith("sb_publishable_") ? {} : { Authorization: "Bearer " + anonKey }),
  };
}

function displayAmount(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function NutritionList({ values }: { values: NutritionValues }) {
  const rows = NUTRIENT_ROWS.filter(([key]) => typeof values[key] === "number");
  if (!rows.length) {
    return <Text style={styles.muted}>No nutrient values were supplied for this serving.</Text>;
  }

  return (
    <View style={styles.nutrientList}>
      {rows.map(([key, label, unit]) => {
        const value = values[key] as number;
        const digits = unit === "kcal" ? 0 : unit === "mg" || unit === "mcg" ? 0 : 1;
        return (
          <View key={key} style={styles.nutrientRow}>
            <Text style={styles.nutrientLabel}>{label}</Text>
            <Text style={styles.nutrientValue}>{value.toFixed(digits)} {unit}</Text>
          </View>
        );
      })}
    </View>
  );
}

export default function FatSecretFoodSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<FoodSearchItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [searchProvider, setSearchProvider] = useState<"FatSecret" | "USDA" | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [sourceNotice, setSourceNotice] = useState("");
  const [detailError, setDetailError] = useState("");
  const [detail, setDetail] = useState<FoodDetail | null>(null);
  const [servingIndex, setServingIndex] = useState(0);
  const [quantity, setQuantity] = useState("1");
  const [logging, setLogging] = useState(false);
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState("");
  const searchRequestRef = useRef(0);
  const detailRequestRef = useRef(0);

  const updateQuery = (value: string) => {
    searchRequestRef.current += 1;
    detailRequestRef.current += 1;
    setLoadingMore(false);
    setDetailLoading(false);
    setQuery(value);
  };

  useEffect(() => {
    const requestId = ++searchRequestRef.current;
    detailRequestRef.current += 1;
    setLoadingMore(false);
    setDetailLoading(false);
    let active = true;
    const searchText = query.trim();

    if (searchText.length < 2) {
      setResults([]);
      setTotal(0);
      setPage(0);
      setSearchProvider(null);
      setSearchError("");
      setSourceNotice("");
      setDetail(null);
      setDetailError("");
      setSearchLoading(false);
      return () => { active = false; };
    }

    if (!ready) {
      setResults([]);
      setTotal(0);
      setSearchLoading(false);
      setSourceNotice("");
      setDetailError("");
      setSearchError(
        "Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to apps/mobile/.env to use the secure food database connection.",
      );
      return () => { active = false; };
    }

    setResults([]);
    setTotal(0);
    setPage(0);
    setSearchProvider(null);
    setDetail(null);
    setDetailError("");
    setSaved(false);
    setSearchError("");
    setSourceNotice("");

    const timer = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: functionHeaders(),
          body: JSON.stringify({ action: "search", query: searchText, page: 0 }),
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.error || "Food search failed.");
        const data = payload as SearchPayload;
        if (data.provider !== "FatSecret" && data.provider !== "USDA") {
          throw new Error("The food database did not identify its data source. Please try again.");
        }
        if (active && requestId === searchRequestRef.current) {
          const foods = asArray<FoodSearchItem>(data.data).map((food) => ({ ...food, provider: data.provider }));
          setResults(foods);
          setTotal(numberOrNull(data.total) ?? foods.length);
          setPage(0);
          setSearchProvider(data.provider);
          setSourceNotice(
            data.provider === "USDA"
              ? data.fallback_reason
                ? "FatSecret returned no match or was unavailable. Showing USDA FoodData Central generic-food results instead."
                : "Showing generic-food results from USDA FoodData Central."
              : "",
          );
        }
      } catch (error: unknown) {
        if (active && requestId === searchRequestRef.current) {
          setResults([]);
          setSearchError(error instanceof Error ? error.message : "Could not reach the food database.");
        }
      } finally {
        if (active && requestId === searchRequestRef.current) setSearchLoading(false);
      }
    }, 500);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  const loadMore = async () => {
    if (!ready || !searchProvider || loadingMore || searchLoading || results.length >= total) return;
    const requestId = searchRequestRef.current;
    const requestedQuery = query.trim();
    const requestedProvider = searchProvider;
    const nextPage = page + 1;
    setLoadingMore(true);
    setSearchError("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: functionHeaders(),
        body: JSON.stringify({ action: "search", query: requestedQuery, page: nextPage, provider: requestedProvider }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Could not load more foods.");
      if (requestId !== searchRequestRef.current || requestedQuery !== query.trim() || requestedProvider !== searchProvider) return;
      const data = payload as SearchPayload;
      if (data.provider !== requestedProvider) {
        throw new Error("The food source changed while loading more results. Start a new search to continue.");
      }
      const foods = asArray<FoodSearchItem>(data.data).map((food) => ({ ...food, provider: requestedProvider }));
      setResults((previous) => [...previous, ...foods.filter((food) => !previous.some((item) => item.food_id === food.food_id))]);
      setTotal(numberOrNull(data.total) ?? total);
      setPage(nextPage);
    } catch (error: unknown) {
      if (requestId === searchRequestRef.current) setSearchError(error instanceof Error ? error.message : "Could not load more foods.");
    } finally {
      if (requestId === searchRequestRef.current) setLoadingMore(false);
    }
  };

  const openFood = async (food: FoodSearchItem) => {
    if (!ready) return;
    const requestId = ++detailRequestRef.current;
    setDetailLoading(true);
    setDetail(null);
    setDetailError("");
    setMessage("");
    setSaved(false);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: anonKey,
          Authorization: "Bearer " + anonKey,
        },
        body: JSON.stringify({ action: "detail", foodId: food.food_id }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Could not load food details.");
      if (!payload.data) throw new Error("The food database returned no serving details for this item.");
      if (payload.data.provider && payload.data.provider !== food.provider) {
        throw new Error("The food provider did not match the selected result. Please search again.");
      }
      if (requestId !== detailRequestRef.current) return;
      setDetail(payload.data as FoodDetail);
      setServingIndex(0);
      setQuantity("1");
    } catch (error: unknown) {
      if (requestId === detailRequestRef.current) setDetailError(error instanceof Error ? error.message : "Could not load food details.");
    } finally {
      if (requestId === detailRequestRef.current) setDetailLoading(false);
    }
  };

  const servings = useMemo(
    () => asArray<FatSecretServing>(detail?.servings?.serving),
    [detail],
  );
  const selectedServing = servings[servingIndex] || null;
  const selectedServingNutrients = useMemo(
    () => extractServingNutrients(selectedServing),
    [selectedServing],
  );
  const per100gData = useMemo(
    () => derivePer100g(servings, detail?.provider === "USDA" ? "USDA FoodData Central" : "FatSecret"),
    [servings, detail?.provider],
  );
  const canUseGrams = Object.keys(per100gData.nutrients).length > 0;
  const servingGrams = servingWeightGrams(selectedServing);
  const selectedServingLabel = String(selectedServing?.serving_description || "Serving as listed");

  useEffect(() => {
    if (!selectedServing) return;
    setQuantity(canUseGrams ? displayAmount(servingGrams ?? 100) : "1");
    setSaved(false);
    setMessage("");
  }, [selectedServing, canUseGrams]);

  const quantityValue = Number(quantity.replace(",", "."));
  const quantityValid =
    Number.isFinite(quantityValue) &&
    quantityValue > 0 &&
    quantityValue <= (canUseGrams ? 10000 : 50);

  const calculated = useMemo(() => {
    if (!quantityValid) return {};
    return canUseGrams
      ? scaleNutrition(per100gData.nutrients, quantityValue / 100)
      : scaleNutrition(selectedServingNutrients, quantityValue);
  }, [quantityValid, canUseGrams, per100gData, quantityValue, selectedServingNutrients]);

  const quantityLabel = canUseGrams
    ? `${displayAmount(quantityValue || 0)} g`
    : `${displayAmount(quantityValue || 0)} × ${selectedServingLabel}`;

  const logFood = async () => {
    if (!detail || !quantityValid || !Object.keys(calculated).length || logging || saved) return;
    setLogging(true);
    setMessage("");
    try {
      const foodName = detail.food_name || "Food item";
      const result = await addFoodToLocalTracker({
        name: `${foodName} (${quantityLabel})`,
        quantityLabel,
        servingDescription: selectedServingLabel,
        nutrients: calculated,
        source: detail.provider || "FatSecret",
        sourceId: detail.food_id ? String(detail.food_id) : undefined,
        servingId: selectedServing?.serving_id !== undefined && selectedServing?.serving_id !== null ? String(selectedServing.serving_id) : undefined,
        quantityMode: canUseGrams ? "grams" : "servings",
        quantityGrams: canUseGrams ? quantityValue : undefined,
        servingsCount: canUseGrams ? undefined : quantityValue,
      });
      setSaved(true);
      setMessage(`Added to ${result.mealType} in Tracker.`);
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "Could not save this food. Please try again.");
    } finally {
      setLogging(false);
    }
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.heading}>
        <View style={{ flex: 1 }}>
          <Text style={styles.kicker}>FOOD DATABASE</Text>
          <Text style={styles.title}>Search foods</Text>
          <Text style={styles.sub}>Find a food, review its listed serving and log the amount you actually ate.</Text>
        </View>
        <Text style={styles.provider}>Food search</Text>
      </View>

      <TextInput
        value={query}
        onChangeText={(value) => { updateQuery(value); setSearchError(""); }}
        placeholder="Search paneer, dal, oats, milk, pasta…"
        placeholderTextColor={colors.muted}
        style={styles.search}
        returnKeyType="search"
        autoCorrect={false}
        maxLength={100}
      />

      <Text style={styles.section}>Popular searches</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.suggestions}>
        {POPULAR_SEARCHES.map((term) => (
          <Pressable key={term} onPress={() => updateQuery(term)} style={styles.suggestion}>
            <Text style={styles.suggestionText}>{term}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {!ready ? (
        <Text style={styles.note}>
          Secure food search is not configured yet. Add the public Supabase URL and publishable/anon key to apps/mobile/.env. FatSecret credentials stay inside Supabase.
        </Text>
      ) : null}

      {searchLoading ? <Text style={styles.muted}>Searching the food database…</Text> : null}
      {searchError ? <Text style={styles.error}>{searchError}</Text> : null}
      {sourceNotice ? <Text style={styles.note}>{sourceNotice}</Text> : null}

      {results.map((food) => (
        <Pressable key={food.food_id} onPress={() => openFood(food)} style={styles.result}>
          <View style={styles.foodIcon}><Text style={styles.foodIconText}>F</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.foodName}>{food.food_name}</Text>
            <Text style={styles.meta}>
              {food.brand_name ? food.brand_name + " · " : ""}
              {food.food_type ? food.food_type + " · " : ""}{food.provider || "Food"}
            </Text>
            {food.food_description ? <Text style={styles.description} numberOfLines={2}>{food.food_description}</Text> : null}
          </View>
          <Text style={styles.arrow}>›</Text>
        </Pressable>
      ))}

      {query.trim().length >= 2 && !searchLoading && !searchError && results.length === 0 ? (
        <Text style={styles.muted}>No matching foods found. Try another spelling or enter nutrition manually in Tracker.</Text>
      ) : null}

      {results.length > 0 && results.length < total ? (
        <Pressable onPress={loadMore} disabled={loadingMore} style={styles.moreButton}>
          <Text style={styles.moreText}>{loadingMore ? "Loading…" : `Load more foods · ${Math.max(0, total - results.length)} remaining`}</Text>
        </Pressable>
      ) : null}

      {detailLoading ? <Text style={styles.muted}>Loading serving and nutrition details…</Text> : null}
      {detailError ? <Text style={styles.error}>{detailError}</Text> : null}

      {detail ? (
        <View style={styles.detail}>
          <View style={styles.detailHead}>
            <View style={{ flex: 1 }}>
              <Text style={styles.kicker}>SELECTED FOOD</Text>
              <Text style={styles.foodTitle}>{detail.food_name || "Food item"}</Text>
              <Text style={styles.meta}>
                {detail.provider === "USDA" ? "USDA FoodData Central" : detail.brand_name || detail.food_type || "FatSecret food record"}
              </Text>
              {detail.provider === "USDA" ? (
                <Pressable onPress={() => { void Linking.openURL(detail.source_url || "https://fdc.nal.usda.gov/"); }}>
                  <Text style={styles.sourceLink}>Source: USDA FoodData Central · CC0 1.0 ↗</Text>
                </Pressable>
              ) : null}
            </View>
            <Pressable onPress={() => { detailRequestRef.current += 1; setDetailLoading(false); setDetail(null); setMessage(""); setSaved(false); }} style={styles.closeButton}>
              <Text style={styles.close}>✕</Text>
            </Pressable>
          </View>

          {servings.length ? (
            <>
              <Text style={styles.section}>Choose a declared serving</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.servingOptions}>
                {servings.map((item, index) => (
                  <Pressable
                    key={String(item.serving_id ?? index)}
                    onPress={() => setServingIndex(index)}
                    style={[styles.servingChip, servingIndex === index && styles.servingChipActive]}
                  >
                    <Text style={[styles.servingChipText, servingIndex === index && styles.servingChipTextActive]} numberOfLines={2}>
                      {String(item.serving_description || `Serving ${index + 1}`)}
                    </Text>
                    {servingWeightGrams(item) !== null ? (
                      <Text style={[styles.servingChipSub, servingIndex === index && styles.servingChipTextActive]}>
                        {servingWeightGrams(item)?.toFixed(0)} g
                      </Text>
                    ) : null}
                  </Pressable>
                ))}
              </ScrollView>
              <Text style={styles.meta}>
                Selected serving: {selectedServingLabel}
                {servingGrams !== null ? ` · ${servingGrams.toFixed(1)} g` : " · gram weight not supplied"}
              </Text>
            </>
          ) : (
            <Text style={styles.note}>This food record does not contain a declared serving list. It cannot be logged until serving nutrition is available.</Text>
          )}

          <View style={styles.nutritionSection}>
            <Text style={styles.section}>Nutrition per 100 g</Text>
            {Object.keys(per100gData.nutrients).length ? (
              <>
                <NutritionList values={per100gData.nutrients} />
                <Text style={styles.note}>{per100gData.basis}</Text>
              </>
            ) : (
              <Text style={styles.muted}>{per100gData.basis} No conversion from ml or cups is assumed.</Text>
            )}
          </View>

          <View style={styles.nutritionSection}>
            <Text style={styles.section}>Nutrition per selected serving</Text>
            <NutritionList values={selectedServingNutrients} />
            <Text style={styles.note}>{detail.provider === "USDA" ? "USDA per-100-g values are scaled using the gram weight supplied for this portion. Missing nutrients remain blank." : "Values are shown for the selected serving as returned by FatSecret. Missing nutrients remain blank."}</Text>
          </View>

          {selectedServing ? (
            <View style={styles.quantityCard}>
              <Text style={styles.section}>Your amount</Text>
              <Text style={styles.meta}>
                {canUseGrams ? "Enter the weight you ate. Nutrition is scaled from the per-100-g values." : "Enter how many of the declared servings you ate. Gram conversion is unavailable."}
              </Text>
              <View style={styles.quantityRow}>
                <TextInput
                  value={quantity}
                  onChangeText={(value) => { setQuantity(value.replace(",", ".").replace(/[^0-9.]/g, "")); setSaved(false); setMessage(""); }}
                  keyboardType="decimal-pad"
                  style={styles.quantityInput}
                  selectTextOnFocus
                />
                <Text style={styles.quantityUnit}>{canUseGrams ? "grams" : "servings"}</Text>
              </View>
              {!quantityValid ? <Text style={styles.error}>Enter an amount greater than zero.</Text> : null}
              <Text style={styles.section}>Calculated nutrition · {quantityLabel}</Text>
              <NutritionList values={calculated} />
              <Pressable disabled={!quantityValid || !Object.keys(calculated).length || logging || saved} onPress={logFood} style={[styles.logButton, (logging || saved) && styles.logButtonDisabled]}>
                <Text style={styles.logText}>{logging ? "Adding…" : saved ? "✓ Added to Tracker" : "＋ Log food to Tracker"}</Text>
              </Pressable>
              {message ? <Text style={saved ? styles.success : styles.error}>{message}</Text> : null}
            </View>
          ) : null}
        </View>
      ) : null}

      <View style={styles.coverageNote}>
        <Text style={styles.noteTitle}>Database coverage</Text>
        <Text style={styles.note}>
          Food search tries FatSecret first and falls back to USDA FoodData Central generic foods when FatSecret has no match or is unavailable. FatSecret Basic and Premier Free datasets are US-only, and USDA records also have limited regional Indian dish coverage. If an exact record is missing, use Tracker → Add food with values from a verified package label or recipe. FitnessTrek never fills missing nutrition with guesses.
        </Text>
      </View>

      {results.some((food) => food.provider === "USDA") || detail?.provider === "USDA" ? (
        <Pressable onPress={() => { void Linking.openURL("https://fdc.nal.usda.gov/"); }}>
          <Text style={styles.sourceLink}>USDA FoodData Central · Public domain (CC0 1.0) ↗</Text>
        </Pressable>
      ) : null}
      {results.some((food) => food.provider === "FatSecret") || detail?.provider === "FatSecret" ? (
        <Pressable onPress={() => { void Linking.openURL("https://platform.fatsecret.com"); }} style={styles.attribution}>
          <Image
            source={{ uri: "https://platform.fatsecret.com/api/static/images/powered_by_fatsecret_horizontal_brand.png" }}
            style={styles.attributionImage}
            resizeMode="contain"
            accessibilityLabel="Nutrition information provided by FatSecret Platform API"
          />
        </Pressable>
      ) : null}
      <Text style={styles.disclaimer}>Nutrition data is attributed to the provider shown for each food. Values may be incomplete; check the package or recipe where applicable.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: spacing.md, gap: 11 },
  heading: { flexDirection: "row", alignItems: "center", gap: 8 },
  kicker: { fontSize: 9, fontWeight: "800", letterSpacing: 1, color: colors.muted },
  title: { fontSize: 20, fontWeight: "800", color: colors.text, marginTop: 2 },
  sub: { fontSize: 10, color: colors.muted, lineHeight: 15, marginTop: 3 },
  provider: { fontSize: 10, fontWeight: "800", color: colors.primary, backgroundColor: colors.lilac, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 12 },
  search: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 12, color: colors.text, fontSize: 13, backgroundColor: colors.background },
  section: { fontSize: 12, fontWeight: "800", color: colors.text },
  suggestions: { flexDirection: "row", gap: 7, paddingRight: 4 },
  suggestion: { borderWidth: 1, borderColor: colors.border, borderRadius: 18, paddingHorizontal: 11, paddingVertical: 7, backgroundColor: colors.background },
  suggestionText: { fontSize: 10, color: colors.primary, fontWeight: "700" },
  note: { fontSize: 10, color: colors.muted, lineHeight: 15, backgroundColor: colors.surfaceMuted, padding: 9, borderRadius: 8 },
  error: { fontSize: 10, color: "#A65B19", lineHeight: 15 },
  muted: { fontSize: 10, color: colors.muted, lineHeight: 15 },
  result: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: colors.border },
  foodIcon: { width: 34, height: 34, borderRadius: 9, backgroundColor: colors.lilac, alignItems: "center", justifyContent: "center" },
  foodIconText: { fontWeight: "900", color: colors.primary },
  foodName: { fontSize: 12, fontWeight: "800", color: colors.text },
  meta: { fontSize: 9, color: colors.muted, lineHeight: 14 },
  description: { fontSize: 9, color: colors.muted, lineHeight: 13, marginTop: 2 },
  arrow: { fontSize: 22, color: colors.primary },
  moreButton: { borderWidth: 1, borderColor: colors.border, borderRadius: 9, padding: 10, alignItems: "center" },
  moreText: { fontSize: 10, color: colors.primary, fontWeight: "800" },
  detail: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 11, gap: 10, backgroundColor: colors.background },
  detailHead: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  foodTitle: { fontSize: 17, fontWeight: "800", color: colors.text, marginVertical: 3 },
  closeButton: { width: 30, height: 30, borderRadius: 9, backgroundColor: colors.surfaceMuted, alignItems: "center", justifyContent: "center" },
  close: { fontSize: 16, color: colors.muted },
  servingOptions: { flexDirection: "row", gap: 7, paddingRight: 4 },
  servingChip: { minWidth: 104, maxWidth: 150, borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: colors.surface, gap: 3 },
  servingChipActive: { borderColor: colors.primary, backgroundColor: colors.lilac },
  servingChipText: { color: colors.text, fontSize: 10, fontWeight: "700" },
  servingChipTextActive: { color: colors.primary },
  servingChipSub: { color: colors.muted, fontSize: 9 },
  nutritionSection: { gap: 6 },
  nutrientList: { borderTopWidth: 1, borderTopColor: colors.border },
  nutrientRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.border },
  nutrientLabel: { flex: 1, color: colors.muted, fontSize: 10 },
  nutrientValue: { color: colors.text, fontSize: 10, fontWeight: "700" },
  quantityCard: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 10, gap: 8, backgroundColor: colors.surface },
  quantityRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  quantityInput: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 9, padding: 10, color: colors.text, backgroundColor: colors.background, fontSize: 16, fontWeight: "800" },
  quantityUnit: { width: 74, color: colors.muted, fontSize: 11, fontWeight: "700" },
  logButton: { backgroundColor: colors.primary, padding: 12, borderRadius: 9, alignItems: "center", marginTop: 3 },
  logButtonDisabled: { opacity: 0.55 },
  logText: { color: "#FFF", fontSize: 11, fontWeight: "800" },
  success: { fontSize: 10, color: "#2E8061", fontWeight: "700" },
  coverageNote: { gap: 5 },
  noteTitle: { fontSize: 11, color: colors.text, fontWeight: "800" },
  sourceLink: { color: colors.primary, fontSize: 10, fontWeight: "700" },
  attribution: { alignItems: "flex-start", paddingVertical: 2 },
  attributionImage: { width: 190, height: 30 },
  disclaimer: { fontSize: 9, color: colors.muted, lineHeight: 14 },
});
