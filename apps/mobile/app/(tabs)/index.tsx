import { useCallback, useEffect, useMemo, useState } from "react";
import { refreshExpiredFatSecretMeals } from "@/lib/trackerStorage";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Link, useFocusEffect } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { colors, radius, spacing } from "@/theme/colors";

type MealType = "Breakfast" | "Lunch" | "Dinner" | "Snack";
type FoodEntry = { id: string; name: string; meal: MealType; calories: number|null; protein: number|null; carbs: number|null; fat: number|null; source?: string; quantityLabel?: string; servingDescription?: string; nutritionRefreshFailed?: boolean };
type DayData = { meals: FoodEntry[]; water: number; calorieGoal: number };
const STORAGE_KEY = "fitnesstrek.daily-tracker.v1";
const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
};
const emptyDay = (): DayData => ({ meals: [], water: 0, calorieGoal: 2000 });
const numberValue = (value: string) => Math.max(0, Number(value) || 0);

export default function TrackerScreen() {
  const [day, setDay] = useState<DayData>(emptyDay);
  const [loaded, setLoaded] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [mealType, setMealType] = useState<MealType>("Breakfast");
  const [name, setName] = useState("");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
  const [goalInput, setGoalInput] = useState("2000");
  const [formError, setFormError] = useState("");

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoaded(false);
      const load = async () => {
        try {
          const raw = await AsyncStorage.getItem(STORAGE_KEY);
          if (!active) return;
          const all = raw ? JSON.parse(raw) : {};
          const saved = all && all[todayKey()];
          if (saved && Array.isArray(saved.meals)) {
            const next = {
              ...emptyDay(),
              ...saved,
              meals: saved.meals.filter((m: any) => m && typeof m.id === "string" && typeof m.name === "string"),
            };
            const refreshed = await refreshExpiredFatSecretMeals(next);
            if (!active) return;
            setDay(refreshed);
            setGoalInput(String(refreshed.calorieGoal || 2000));
          } else {
            setDay(emptyDay());
            setGoalInput("2000");
          }
        } catch (error) {
          console.warn("Could not load daily tracker data", error);
        } finally {
          if (active) setLoaded(true);
        }
      };
      load();
      return () => { active = false; };
    }, [])
  );

  useEffect(() => {
    if (!loaded) return;
    const save = async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        const all = raw ? JSON.parse(raw) : {};
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ ...(all && typeof all === "object" ? all : {}), [todayKey()]: day }));
      } catch (error) {
        console.warn("Could not save daily tracker data", error);
      }
    };
    save();
  }, [day, loaded]);

  const totals = useMemo(() => day.meals.reduce((a, m) => ({
    calories: a.calories + (m.calories ?? 0),
    protein: a.protein + (m.protein ?? 0),
    carbs: a.carbs + (m.carbs ?? 0),
    fat: a.fat + (m.fat ?? 0),
  }), { calories: 0, protein: 0, carbs: 0, fat: 0 }), [day.meals]);
  const remaining = Math.max(0, day.calorieGoal - totals.calories);
  const progress = day.calorieGoal > 0 ? Math.min(100, totals.calories / day.calorieGoal * 100) : 0;
  const dateLabel = new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });

  const addMeal = () => {
    if (!name.trim()) { setFormError("Enter a food name first."); return; }
    if (!calories.trim() || !Number.isFinite(Number(calories))) { setFormError("Enter the calories for this food."); return; }
    const entry: FoodEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2,7)}`,
      name: name.trim(), meal: mealType, calories: numberValue(calories),
      protein: numberValue(protein), carbs: numberValue(carbs), fat: numberValue(fat),
    };
    setDay(v => ({ ...v, meals: [...v.meals, entry] }));
    setName(""); setCalories(""); setProtein(""); setCarbs(""); setFat("");
    setFormError(""); setShowForm(false);
  };
  const updateGoal = () => {
    const value = Number(goalInput);
    if (Number.isFinite(value) && value > 0) setDay(v => ({ ...v, calorieGoal: Math.round(value) }));
    else setGoalInput(String(day.calorieGoal));
  };
  const mealTypes: MealType[] = ["Breakfast", "Lunch", "Dinner", "Snack"];

  return (
    <ScrollView style={s.page} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <View style={s.header}>
        <View><Text style={s.eyebrow}>YOUR DAILY OVERVIEW</Text><Text style={s.title}>Today</Text><Text style={s.date}>{dateLabel}</Text></View>
        <Link href="/profile" asChild><Pressable style={s.avatar}><Text style={s.avatarText}>FT</Text></Pressable></Link>
      </View>

      <View style={s.hero}>
        <Text style={s.heroEyebrow}>CALORIES REMAINING</Text>
        <Text style={s.heroNumber}>{loaded ? remaining.toLocaleString() : "—"} <Text style={s.heroUnit}>kcal</Text></Text>
        <Text style={s.heroHint}>{totals.calories.toLocaleString()} eaten · {day.calorieGoal.toLocaleString()} kcal goal</Text>
        <View style={s.track}><View style={[s.fill, { width: `${progress}%` }]} /></View>
        <View style={s.legend}><Text style={s.legendText}>{Math.round(progress)}% of daily goal</Text><View style={s.goalEditor}><TextInput value={goalInput} onChangeText={setGoalInput} onBlur={updateGoal} onSubmitEditing={updateGoal} keyboardType="number-pad" style={s.goalInput}/><Text style={s.legendText}>kcal goal</Text></View></View>
      </View>

      <View style={s.sectionRow}><Text style={s.section}>Nutrition</Text><Text style={s.meta}>Today's totals</Text></View>
      <View style={s.grid}>
        <View style={[s.metric,{backgroundColor:colors.lilac}]}><Text style={s.metricLabel}>Protein</Text><Text style={s.metricValue}>{Math.round(totals.protein)} <Text style={s.unit}>g</Text></Text></View>
        <View style={[s.metric,{backgroundColor:colors.blue}]}><Text style={s.metricLabel}>Carbs</Text><Text style={s.metricValue}>{Math.round(totals.carbs)} <Text style={s.unit}>g</Text></Text></View>
        <View style={[s.metric,{backgroundColor:colors.peach}]}><Text style={s.metricLabel}>Fat</Text><Text style={s.metricValue}>{Math.round(totals.fat)} <Text style={s.unit}>g</Text></Text></View>
        <View style={[s.metric,{backgroundColor:colors.mint}]}><Text style={s.metricLabel}>Food entries</Text><Text style={s.metricValue}>{day.meals.length}</Text></View>
      </View>

      <View style={s.sectionRow}><Text style={s.section}>Water intake</Text><Text style={s.meta}>{(day.water/1000).toFixed(2)} / 2.5 L</Text></View>
      <View style={s.waterCard}>
        <View style={s.waterTrack}><View style={[s.waterFill,{width:`${Math.min(100,day.water/2500*100)}%`}]} /></View>
        <View style={s.waterActions}><Text style={s.waterAmount}>{day.water.toLocaleString()} ml</Text><View style={s.waterButtons}><Pressable style={s.waterButton} onPress={()=>setDay(v=>({...v,water:Math.max(0,v.water-250)}))}><Text style={s.waterButtonText}>−</Text></Pressable><Pressable style={s.waterButton} onPress={()=>setDay(v=>({...v,water:v.water+250}))}><Text style={s.waterButtonText}>+ 250 ml</Text></Pressable></View></View>
      </View>

      <View style={s.sectionRow}><Text style={s.section}>Today's meals</Text><Pressable style={s.addButton} onPress={()=>setShowForm(v=>!v)}><Text style={s.addButtonText}>{showForm ? "Close" : "＋ Add food"}</Text></Pressable></View>
      {showForm ? <View style={s.form}>
        <Text style={s.formTitle}>Add a food entry</Text>
        <View style={s.typeRow}>{mealTypes.map(type=><Pressable key={type} onPress={()=>setMealType(type)} style={[s.typeChip,mealType===type&&s.typeChipOn]}><Text style={[s.typeText,mealType===type&&s.typeTextOn]}>{type}</Text></Pressable>)}</View>
        <TextInput value={name} onChangeText={setName} placeholder="Food name (e.g. 2 chapati)" placeholderTextColor={colors.muted} style={s.input}/>
        <View style={s.inputGrid}>
          <TextInput value={calories} onChangeText={setCalories} keyboardType="decimal-pad" placeholder="Calories *" placeholderTextColor={colors.muted} style={s.inputHalf}/>
          <TextInput value={protein} onChangeText={setProtein} keyboardType="decimal-pad" placeholder="Protein (g)" placeholderTextColor={colors.muted} style={s.inputHalf}/>
          <TextInput value={carbs} onChangeText={setCarbs} keyboardType="decimal-pad" placeholder="Carbs (g)" placeholderTextColor={colors.muted} style={s.inputHalf}/>
          <TextInput value={fat} onChangeText={setFat} keyboardType="decimal-pad" placeholder="Fat (g)" placeholderTextColor={colors.muted} style={s.inputHalf}/>
        </View>
        <Text style={s.formHint}>Enter nutrition from a food label or a trusted source. Values are saved on this device.</Text>
        {formError ? <Text style={s.error}>{formError}</Text> : null}
        <Pressable style={s.saveButton} onPress={addMeal}><Text style={s.saveButtonText}>Save food entry</Text></Pressable>
      </View> : null}

      {day.meals.length===0 ? <View style={s.empty}><Text style={s.emptyIcon}>✳</Text><Text style={s.emptyTitle}>Your food diary starts here</Text><Text style={s.emptyText}>Add a food manually or use the Scan tab for barcode lookups. Meal photo recognition will be added after camera integration.</Text></View> :
        mealTypes.map(type => {
          const entries = day.meals.filter(m=>m.meal===type);
          if (!entries.length) return null;
          return <View key={type} style={s.mealGroup}><Text style={s.mealHeading}>{type}</Text>{entries.map(item=><View key={item.id} style={s.foodRow}><View style={s.foodCopy}><Text style={s.foodName}>{item.name}</Text><Text style={s.foodMeta}>{`${item.calories==null?"Calories unavailable":item.calories+" kcal"} · P ${item.protein??"—"}g · C ${item.carbs??"—"}g · F ${item.fat??"—"}g${item.source ? " · " + item.source : ""}${item.nutritionRefreshFailed ? " · refresh needed" : ""}`}</Text></View><Pressable onPress={()=>setDay(v=>({...v,meals:v.meals.filter(m=>m.id!==item.id)}))} style={s.removeButton}><Text style={s.removeText}>×</Text></Pressable></View>)}</View>;
        })
      }

      <Link href="/fasting" asChild><Pressable style={s.lifestyleCard}><View style={s.fastingIcon}><Text style={s.fastingIconText}>◷</Text></View><View style={s.fastingCopy}><Text style={s.fastingTitle}>Fasting tracker</Text><Text style={s.fastingHint}>Start a fast and review your fasting history</Text></View><Text style={s.chevron}>›</Text></Pressable></Link>
      <Text style={s.note}>Daily entries are stored locally on this device. Cloud backup and food database integration will be added after login is built.</Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page:{flex:1,backgroundColor:colors.background},content:{padding:spacing.lg,paddingBottom:40,gap:spacing.lg,maxWidth:760,width:"100%",alignSelf:"center"},
  header:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginTop:spacing.sm},eyebrow:{color:colors.muted,fontSize:10,fontWeight:"800",letterSpacing:1.3},title:{color:colors.text,fontSize:30,fontWeight:"800",marginTop:4},date:{color:colors.muted,fontSize:11,marginTop:3},avatar:{width:42,height:42,borderRadius:21,backgroundColor:colors.lilac,alignItems:"center",justifyContent:"center"},avatarText:{color:colors.primary,fontWeight:"800"},
  hero:{padding:22,borderRadius:radius.xl,backgroundColor:colors.ink},heroEyebrow:{color:"#D8D1F4",fontSize:11,fontWeight:"800",letterSpacing:1},heroNumber:{color:"#FFF",fontSize:43,fontWeight:"800",marginTop:8},heroUnit:{fontSize:15,fontWeight:"600",color:"#D8D1F4"},heroHint:{color:"#D8D1F4",fontSize:13,marginTop:3},track:{height:8,backgroundColor:"#514B70",borderRadius:9,marginTop:20,overflow:"hidden"},fill:{height:"100%",backgroundColor:"#B9A7FF"},legend:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginTop:10},legendText:{color:"#D8D1F4",fontSize:10},goalEditor:{flexDirection:"row",alignItems:"center",gap:5},goalInput:{color:"#FFF",fontSize:11,fontWeight:"800",minWidth:42,textAlign:"right",padding:0,borderBottomWidth:1,borderBottomColor:"#8F83C5"},
  section:{color:colors.text,fontSize:18,fontWeight:"800"},sectionRow:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:8},meta:{color:colors.muted,fontSize:10},grid:{flexDirection:"row",flexWrap:"wrap",gap:10},metric:{width:"48%",flexGrow:1,minHeight:88,borderRadius:radius.lg,padding:14,justifyContent:"space-between"},metricLabel:{color:colors.muted,fontSize:11,fontWeight:"700"},metricValue:{color:colors.text,fontSize:25,fontWeight:"800"},unit:{color:colors.muted,fontSize:12,fontWeight:"500"},
  waterCard:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:radius.lg,padding:15,gap:13},waterTrack:{height:9,backgroundColor:colors.surfaceMuted,borderRadius:8,overflow:"hidden"},waterFill:{height:"100%",backgroundColor:"#69A9D5"},waterActions:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},waterAmount:{color:colors.text,fontSize:17,fontWeight:"800"},waterButtons:{flexDirection:"row",gap:7},waterButton:{backgroundColor:colors.lilac,borderRadius:9,paddingHorizontal:12,paddingVertical:8},waterButtonText:{color:colors.primary,fontWeight:"800",fontSize:12},
  addButton:{backgroundColor:colors.primary,borderRadius:9,paddingHorizontal:12,paddingVertical:9},addButtonText:{color:"#FFF",fontSize:11,fontWeight:"800"},form:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:radius.lg,padding:14,gap:11},formTitle:{color:colors.text,fontSize:15,fontWeight:"800"},typeRow:{flexDirection:"row",flexWrap:"wrap",gap:6},typeChip:{borderWidth:1,borderColor:colors.border,borderRadius:18,paddingHorizontal:10,paddingVertical:7},typeChipOn:{backgroundColor:colors.lilac,borderColor:colors.primary},typeText:{color:colors.muted,fontSize:10,fontWeight:"700"},typeTextOn:{color:colors.primary},input:{backgroundColor:colors.background,borderWidth:1,borderColor:colors.border,borderRadius:9,padding:11,color:colors.text,fontSize:12},inputGrid:{flexDirection:"row",flexWrap:"wrap",gap:8},inputHalf:{width:"48%",flexGrow:1,backgroundColor:colors.background,borderWidth:1,borderColor:colors.border,borderRadius:9,padding:11,color:colors.text,fontSize:12},formHint:{color:colors.muted,fontSize:10,lineHeight:15},error:{color:"#B84E5B",fontSize:11},saveButton:{backgroundColor:colors.primary,borderRadius:10,padding:12,alignItems:"center"},saveButtonText:{color:"#FFF",fontSize:12,fontWeight:"800"},
  empty:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:radius.lg,padding:22,alignItems:"center",gap:5},emptyIcon:{color:colors.primary,fontSize:28},emptyTitle:{color:colors.text,fontSize:15,fontWeight:"800",marginTop:5},emptyText:{color:colors.muted,fontSize:11,textAlign:"center",lineHeight:17,marginTop:3,maxWidth:320},
  mealGroup:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:radius.lg,padding:13,gap:8},mealHeading:{color:colors.text,fontSize:13,fontWeight:"800"},foodRow:{flexDirection:"row",alignItems:"center",gap:8,borderTopWidth:1,borderTopColor:colors.border,paddingTop:9},foodCopy:{flex:1,gap:3},foodName:{color:colors.text,fontSize:12,fontWeight:"700"},foodMeta:{color:colors.muted,fontSize:10},removeButton:{width:28,height:28,borderRadius:8,backgroundColor:colors.surfaceMuted,alignItems:"center",justifyContent:"center"},removeText:{color:"#B84E5B",fontSize:20,lineHeight:22},
  lifestyleCard:{flexDirection:"row",alignItems:"center",gap:13,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:radius.lg,padding:15},fastingIcon:{width:42,height:42,borderRadius:14,backgroundColor:colors.lilac,alignItems:"center",justifyContent:"center"},fastingIconText:{fontSize:24,color:colors.primary},fastingCopy:{flex:1,gap:3},fastingTitle:{fontSize:14,fontWeight:"800",color:colors.text},fastingHint:{fontSize:11,color:colors.muted},chevron:{fontSize:25,color:colors.muted},note:{color:colors.muted,fontSize:10,lineHeight:16,textAlign:"center"}
});
