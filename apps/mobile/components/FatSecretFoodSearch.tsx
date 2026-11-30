import { useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { colors, radius, spacing } from "@/theme/colors";

const TRACKER_KEY = "fitnesstrek.daily-tracker.v1";
type FoodSearchItem = { food_id: string; food_name: string; food_type?: string; brand_name?: string; food_description?: string };
type Serving = Record<string, any>;
type FoodDetail = { food_id?: string; food_name?: string; food_type?: string; brand_name?: string; servings?: { serving?: Serving | Serving[] } };
const asArray = <T,>(value: T | T[] | null | undefined): T[] => value == null ? [] : Array.isArray(value) ? value : [value];
const numberOrNull = (value: unknown): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};
const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
};
const nutrientRows: [string,string,string][] = [
  ["calories","Calories","kcal"],["protein","Protein","g"],["carbohydrate","Carbohydrates","g"],["fat","Total fat","g"],
  ["saturated_fat","Saturated fat","g"],["polyunsaturated_fat","Polyunsaturated fat","g"],["monounsaturated_fat","Monounsaturated fat","g"],
  ["trans_fat","Trans fat","g"],["cholesterol","Cholesterol","mg"],["sodium","Sodium","mg"],["potassium","Potassium","mg"],
  ["fiber","Dietary fibre","g"],["sugar","Sugars","g"],["added_sugars","Added sugars","g"],["vitamin_a","Vitamin A","mcg"],
  ["vitamin_c","Vitamin C","mg"],["vitamin_d","Vitamin D","mcg"],["calcium","Calcium","mg"],["iron","Iron","mg"],
];
export default function FatSecretFoodSearch() {
  const [query,setQuery]=useState("");
  const [results,setResults]=useState<FoodSearchItem[]>([]);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const [detail,setDetail]=useState<FoodDetail|null>(null);
  const [servingIndex,setServingIndex]=useState(0);
  const [logging,setLogging]=useState(false);
  const [message,setMessage]=useState("");
  // Public project URL and publishable key are safe for client-side use.
  // Keep the FatSecret Client Secret exclusively in Supabase Edge Function secrets.
  const baseUrl=process.env.EXPO_PUBLIC_SUPABASE_URL||"https://owfjeeugahtwvbrtjzuu.supabase.co";
  const anonKey=process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY||"sb_publishable_bnT_50FQKUjbWY2wojhl_A_4FpmQozW";
  const ready=Boolean(baseUrl&&anonKey);
  const endpoint=baseUrl.replace(/\/$/,"")+"/functions/v1/fatsecret";

  useEffect(()=>{
    let active=true;
    const q=query.trim();
    if(q.length<2){setResults([]);setError("");setLoading(false);return()=>{active=false;};}
    if(!ready){setError("Configure EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in apps/mobile/.env to connect the secure FatSecret proxy.");setResults([]);return()=>{active=false;};}
    const timer=setTimeout(async()=>{
      setLoading(true);setError("");
      try{
        const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json",apikey:anonKey,Authorization:"Bearer "+anonKey},body:JSON.stringify({action:"search",query:q,page:0})});
        const payload=await response.json();
        if(!response.ok)throw new Error(payload.error||"Food search failed.");
        if(active)setResults(asArray<FoodSearchItem>(payload.data));
      }catch(e:any){if(active){setResults([]);setError(e?.message||"Could not reach FatSecret.");}}
      finally{if(active)setLoading(false);}
    },450);
    return()=>{active=false;clearTimeout(timer);};
  },[query,ready,endpoint,anonKey]);

  const servings=useMemo(()=>asArray<Serving>(detail?.servings?.serving),[detail]);
  const serving=servings[Math.min(servingIndex,Math.max(0,servings.length-1))]||null;
  const openFood=async(food:FoodSearchItem)=>{
    setLoading(true);setError("");setMessage("");
    try{
      const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json",apikey:anonKey,Authorization:"Bearer "+anonKey},body:JSON.stringify({action:"detail",foodId:food.food_id})});
      const payload=await response.json();
      if(!response.ok)throw new Error(payload.error||"Could not load food details.");
      setDetail(payload.data||null);setServingIndex(0);
    }catch(e:any){setError(e?.message||"Could not load food details.");}
    finally{setLoading(false);}
  };
  const logFood=async()=>{
    if(!detail||!serving)return;
    setLogging(true);setMessage("");
    try{
      const raw=await AsyncStorage.getItem(TRACKER_KEY);
      const all=raw?JSON.parse(raw):{};
      const key=todayKey();
      const current=all?.[key]&&Array.isArray(all[key].meals)?all[key]:{meals:[],water:0,calorieGoal:2000};
      const kcal=numberOrNull(serving.calories);
      const entry={id:"fatsecret-"+Date.now(),name:detail.food_name||"Food item",meal:"Snack",calories:kcal===null?null:Math.round(kcal),protein:numberOrNull(serving.protein),carbs:numberOrNull(serving.carbohydrate),fat:numberOrNull(serving.fat),source:"FatSecret"};
      await AsyncStorage.setItem(TRACKER_KEY,JSON.stringify({...all,[key]:{...current,meals:[...current.meals,entry]}}));
      setMessage(kcal===null?"Added to Tracker; calorie data was unavailable.":"Food added to Tracker.");
    }catch{setMessage("Could not save this food. Please try again.");}
    finally{setLogging(false);}
  };

  return <View style={styles.wrap}>
    <View style={styles.heading}><View style={{flex:1}}><Text style={styles.kicker}>FOOD DATABASE</Text><Text style={styles.title}>Search foods</Text><Text style={styles.sub}>Look up generic foods and branded products with serving-level nutrition.</Text></View><Text style={styles.provider}>FatSecret</Text></View>
    <TextInput value={query} onChangeText={setQuery} placeholder="Search paneer, oats, milk, dosa..." placeholderTextColor={colors.muted} style={styles.search}/>
    {!ready?<Text style={styles.note}>Secure connection setup is still required. Add the Supabase project URL and anon key to your local .env file after deploying the Edge Function.</Text>:null}
    {loading?<Text style={styles.muted}>Searching food database…</Text>:null}
    {error?<Text style={styles.error}>{error}</Text>:null}
    {results.map((food)=><Pressable key={food.food_id} onPress={()=>openFood(food)} style={styles.result}>
      <View style={styles.foodIcon}><Text style={styles.foodIconText}>F</Text></View>
      <View style={{flex:1}}><Text style={styles.foodName}>{food.food_name}</Text><Text style={styles.meta}>{food.brand_name?food.brand_name+" · ":""}{food.food_type||"Food"}{food.food_description?" · "+food.food_description:""}</Text></View>
      <Text style={styles.arrow}>›</Text>
    </Pressable>)}
    {query.trim().length>=2&&!loading&&!error&&results.length===0?<Text style={styles.muted}>No foods found for this search.</Text>:null}
    {detail?<View style={styles.detail}>
      <View style={styles.detailHead}><View style={{flex:1}}><Text style={styles.kicker}>FOOD DETAILS</Text><Text style={styles.foodTitle}>{detail.food_name}</Text><Text style={styles.meta}>{detail.brand_name||detail.food_type||"FatSecret food record"}</Text></View><Pressable onPress={()=>{setDetail(null);setMessage("");}}><Text style={styles.close}>✕</Text></Pressable></View>
      {servings.length>1?<View style={styles.servingRow}><Text style={styles.section}>Serving size</Text><View style={styles.servingButtons}><Pressable onPress={()=>setServingIndex(v=>Math.max(0,v-1))}><Text style={styles.control}>−</Text></Pressable><Text style={styles.meta}>{serving?.serving_description||"Serving"} ({servingIndex+1}/{servings.length})</Text><Pressable onPress={()=>setServingIndex(v=>Math.min(servings.length-1,v+1))}><Text style={styles.control}>＋</Text></Pressable></View></View>:<Text style={styles.meta}>Serving: {serving?.serving_description||"Standard serving"}</Text>}
      <Text style={styles.section}>Available nutrition</Text>
      {serving?nutrientRows.filter(([key])=>numberOrNull(serving[key])!==null).map(([key,label,unit])=><View key={key} style={styles.nutrient}><Text style={styles.meta}>{label}</Text><Text style={styles.nutrientValue}>{numberOrNull(serving[key])} {unit}</Text></View>):<Text style={styles.meta}>Serving nutrition is not available for this record.</Text>}
      <Text style={styles.note}>Only nutrient values returned by FatSecret are displayed. Missing values are not estimated. FatSecret records may not include all 108 nutrients or food images.</Text>
      <Pressable disabled={!serving||logging} onPress={logFood} style={styles.logButton}><Text style={styles.logText}>{logging?"Adding…":"＋ Log food to Tracker"}</Text></Pressable>
      {message?<Text style={styles.success}>{message}</Text>:null}
    </View>:null}
    <Text style={styles.disclaimer}>Nutrition and serving data are supplied by FatSecret. Verify the serving size and product label before logging.</Text>
  </View>;
}
const styles=StyleSheet.create({
 wrap:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:radius.lg,padding:spacing.md,gap:10},
 heading:{flexDirection:"row",alignItems:"center",gap:8},kicker:{fontSize:9,fontWeight:"800",letterSpacing:1,color:colors.muted},title:{fontSize:20,fontWeight:"800",color:colors.text,marginTop:2},sub:{fontSize:10,color:colors.muted,lineHeight:15,marginTop:3},provider:{fontSize:10,fontWeight:"800",color:colors.primary,backgroundColor:colors.lilac,paddingHorizontal:9,paddingVertical:6,borderRadius:12},
 search:{borderWidth:1,borderColor:colors.border,borderRadius:10,padding:11,color:colors.text,fontSize:12},note:{fontSize:10,color:colors.muted,lineHeight:15,backgroundColor:colors.surfaceMuted,padding:9,borderRadius:8},error:{fontSize:10,color:"#A65B19",lineHeight:15},muted:{fontSize:10,color:colors.muted},result:{flexDirection:"row",alignItems:"center",gap:10,paddingVertical:9,borderBottomWidth:1,borderBottomColor:colors.border},foodIcon:{width:34,height:34,borderRadius:9,backgroundColor:colors.lilac,alignItems:"center",justifyContent:"center"},foodIconText:{fontWeight:"900",color:colors.primary},foodName:{fontSize:12,fontWeight:"800",color:colors.text},meta:{fontSize:9,color:colors.muted,lineHeight:14},arrow:{fontSize:22,color:colors.primary},detail:{borderWidth:1,borderColor:colors.border,borderRadius:12,padding:11,gap:7,backgroundColor:colors.background},detailHead:{flexDirection:"row",alignItems:"flex-start",gap:8},foodTitle:{fontSize:17,fontWeight:"800",color:colors.text,marginVertical:3},close:{fontSize:18,color:colors.muted,padding:3},section:{fontSize:12,fontWeight:"800",color:colors.text},servingRow:{gap:5},servingButtons:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",borderWidth:1,borderColor:colors.border,borderRadius:8,paddingHorizontal:8,paddingVertical:4},control:{fontSize:19,fontWeight:"800",color:colors.primary,paddingHorizontal:8},nutrient:{flexDirection:"row",justifyContent:"space-between",paddingVertical:5,borderBottomWidth:1,borderBottomColor:colors.border},nutrientValue:{fontSize:10,fontWeight:"700",color:colors.text},logButton:{backgroundColor:colors.primary,padding:12,borderRadius:9,alignItems:"center",marginTop:4},logText:{color:"#fff",fontSize:11,fontWeight:"800"},success:{fontSize:10,color:colors.primary,fontWeight:"700"},disclaimer:{fontSize:9,color:colors.muted,lineHeight:14}
});
