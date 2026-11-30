import { useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { colors, radius, spacing } from "@/theme/colors";

const TRACKER_KEY = "fitnesstrek.daily-tracker.v1";
type Product = { name: string; brand: string; calories: number|null; protein: number|null; carbs: number|null; fat: number|null; serving: string };

export default function ScanScreen() {
  const [barcode, setBarcode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [product, setProduct] = useState<Product|null>(null);
  const [saved, setSaved] = useState(false);

  const lookup = async () => {
    const code = barcode.trim();
    if (!/^\\d{8,14}$/.test(code)) { setError("Enter a valid 8–14 digit barcode."); return; }
    setLoading(true); setError(""); setProduct(null); setSaved(false);
    try {
      const response = await fetch("https://world.openfoodfacts.org/api/v2/product/"+encodeURIComponent(code)+".json");
      if (!response.ok) throw new Error("Food database is temporarily unavailable.");
      const data = await response.json();
      if (data.status !== 1 || !data.product) throw new Error("No product found for this barcode. Try another code.");
      const p = data.product, n = p.nutriments || {};
      const pick = (...values: any[]) => { const v = values.find(x => x !== undefined && x !== null && x !== ""); return Number.isFinite(Number(v)) ? Number(v) : null; };
      setProduct({
        name: p.product_name || p.product_name_en || "Unknown product",
        brand: p.brands || "Brand not listed",
        calories: pick(n["energy-kcal_100g"], n["energy-kcal_value"], n["energy-kcal"]),
        protein: pick(n.proteins_100g), carbs: pick(n.carbohydrates_100g), fat: pick(n.fat_100g),
        serving: p.serving_size || "per 100 g",
      });
    } catch (e:any) { setError(e?.message || "Could not look up this barcode."); }
    finally { setLoading(false); }
  };

  const addToTracker = async () => {
    if (!product) return;
    try {
      const raw = await AsyncStorage.getItem(TRACKER_KEY);
      const all = raw ? JSON.parse(raw) : {};
      const d = new Date(), key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
      const current = all?.[key] && Array.isArray(all[key].meals) ? all[key] : { meals: [], water: 0, calorieGoal: 2000 };
      const entry = { id: "scan-"+Date.now(), name: product.name, meal: "Snack", calories: product.calories, protein: product.protein, carbs: product.carbs, fat: product.fat };
      await AsyncStorage.setItem(TRACKER_KEY, JSON.stringify({ ...all, [key]: { ...current, meals: [...current.meals, entry] } }));
      setSaved(true);
    } catch { setError("Could not save this product to Tracker."); }
  };

  return <ScrollView style={s.page} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
    <View style={s.header}><View><Text style={s.eyebrow}>SMART FOOD SCANNER</Text><Text style={s.title}>Scan your food</Text></View><View style={s.headerIcon}><Text style={s.headerGlyph}>⌗</Text></View></View>
    <Text style={s.subtitle}>Identify packaged foods and add verified nutrition details to your daily diary.</Text>
    <View style={s.cameraCard}>
      <View style={s.cameraIcon}><Text style={s.cameraGlyph}>◎</Text></View>
      <Text style={s.cardTitle}>Food photo scanner</Text>
      <Text style={s.body}>Point your camera at a meal to estimate what's on your plate.</Text>
      <View style={s.soon}><Text style={s.soonText}>CAMERA INTEGRATION · COMING NEXT</Text></View>
    </View>
    <View style={s.sectionRow}><Text style={s.sectionTitle}>Barcode lookup</Text><Text style={s.source}>Open Food Facts</Text></View>
    <View style={s.lookupCard}>
      <Text style={s.body}>Enter the barcode number printed below the product barcode.</Text>
      <TextInput value={barcode} onChangeText={v=>{setBarcode(v);setError("");setProduct(null);setSaved(false);}} keyboardType="number-pad" placeholder="e.g. 8901030875212" placeholderTextColor={colors.muted} style={s.input}/>
      <Pressable onPress={lookup} disabled={loading} style={[s.primaryButton,loading&&{opacity:.6}]}><Text style={s.primaryText}>{loading?"Searching…":"Find product"}</Text></Pressable>
      {error?<Text style={s.error}>{error}</Text>:null}
    </View>
    {product?<View style={s.resultCard}>
      <Text style={s.eyebrow}>PRODUCT FOUND</Text><Text style={s.productName}>{product.name}</Text><Text style={s.body}>{product.brand} · values {product.serving}</Text>
      <View style={s.nutrients}>{[[product.calories,"Calories","kcal"],[product.protein,"Protein","g"],[product.carbs,"Carbs","g"],[product.fat,"Fat","g"]].map(([v,label,unit])=><View key={String(label)} style={s.nutrient}><Text style={s.nutrientValue}>{v===null?"—":Math.round(Number(v)*10)/10}</Text><Text style={s.nutrientLabel}>{label} · {unit}</Text></View>)}</View>
      <Text style={s.disclaimer}>Nutrition values are shown as provided by Open Food Facts, usually per 100 g. Check the product label and serving size before logging.</Text>
      <Pressable onPress={addToTracker} disabled={saved} style={[s.primaryButton,saved&&s.savedButton]}><Text style={s.primaryText}>{saved?"✓ Added to Tracker":"＋ Add as snack"}</Text></Pressable>
    </View>:null}
    <View style={s.info}><Text style={s.infoTitle}>Coming to your scanner</Text><Text style={s.body}>• Meal photo recognition with portion review</Text><Text style={s.body}>• Nutrition-label text extraction</Text><Text style={s.body}>• Barcode camera scanning without typing</Text><Text style={s.infoFoot}>These features will be enabled after camera permissions and the relevant recognition service are connected.</Text></View>
  </ScrollView>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:colors.background},content:{padding:spacing.lg,paddingBottom:48,gap:16,maxWidth:760,width:"100%",alignSelf:"center"},
 header:{flexDirection:"row",alignItems:"center",justifyContent:"space-between"},eyebrow:{color:colors.muted,fontSize:10,fontWeight:"800",letterSpacing:1.2},title:{color:colors.text,fontSize:29,fontWeight:"800",marginTop:4},subtitle:{color:colors.muted,fontSize:13,lineHeight:19},headerIcon:{width:44,height:44,borderRadius:15,backgroundColor:colors.lilac,alignItems:"center",justifyContent:"center"},headerGlyph:{fontSize:25,color:colors.primary},
 cameraCard:{backgroundColor:colors.ink,borderRadius:radius.xl,padding:22,alignItems:"center",gap:9},cameraIcon:{width:62,height:62,borderRadius:22,backgroundColor:"#51466F",alignItems:"center",justifyContent:"center"},cameraGlyph:{fontSize:34,color:"#FFF"},cardTitle:{fontSize:18,fontWeight:"800",color:"#FFF"},body:{fontSize:12,lineHeight:18,color:colors.muted},soon:{marginTop:5,backgroundColor:"#51466F",paddingHorizontal:12,paddingVertical:7,borderRadius:20},soonText:{fontSize:9,color:"#E5DFFF",fontWeight:"800",letterSpacing:.6},
 sectionRow:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},sectionTitle:{fontSize:17,fontWeight:"800",color:colors.text},source:{fontSize:10,color:colors.primary,fontWeight:"700"},lookupCard:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:radius.lg,padding:16,gap:11},input:{borderWidth:1,borderColor:colors.border,borderRadius:10,padding:13,color:colors.text,fontSize:14,backgroundColor:colors.background},primaryButton:{backgroundColor:colors.primary,borderRadius:10,padding:13,alignItems:"center"},primaryText:{color:"#FFF",fontSize:12,fontWeight:"800"},error:{color:"#B84E5B",fontSize:11},resultCard:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:radius.lg,padding:16,gap:10},productName:{fontSize:19,fontWeight:"800",color:colors.text},nutrients:{flexDirection:"row",flexWrap:"wrap",gap:8},nutrient:{width:"47%",flexGrow:1,backgroundColor:colors.surfaceMuted,borderRadius:10,padding:12,gap:4},nutrientValue:{fontSize:21,fontWeight:"800",color:colors.text},nutrientLabel:{fontSize:10,color:colors.muted},disclaimer:{fontSize:10,lineHeight:15,color:colors.muted},savedButton:{backgroundColor:"#477D65"},info:{backgroundColor:colors.surface,borderRadius:radius.lg,padding:16,gap:8,borderWidth:1,borderColor:colors.border},infoTitle:{fontSize:14,fontWeight:"800",color:colors.text},infoFoot:{fontSize:10,lineHeight:15,color:colors.muted,marginTop:3}
});