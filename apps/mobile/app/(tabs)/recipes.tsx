import { useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { colors, radius, spacing } from "@/theme/colors";

type MealType = "Breakfast" | "Lunch" | "Dinner" | "Snack";
type Recipe = { id:string; name:string; category:MealType; time:number; servings:number; calories:number; protein:number; carbs:number; fat:number; ingredients:string[]; steps:string[]; tag:string; emoji:string };
const TRACKER_KEY = "fitnesstrek.daily-tracker.v1";
const FAVORITES_KEY = "fitnesstrek.recipe-favorites.v1";
const todayKey = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
const recipes:Recipe[] = [
 {id:"oats",name:"Banana Peanut Oats",category:"Breakfast",time:10,servings:1,calories:420,protein:16,carbs:62,fat:13,ingredients:["½ cup rolled oats","1 banana","1 tbsp peanut butter","200 ml milk","Cinnamon"],steps:["Add oats and milk to a pan.","Cook gently until creamy.","Top with sliced banana, peanut butter and cinnamon."],tag:"High energy",emoji:"🥣"},
 {id:"paneer",name:"Paneer Bhurji",category:"Breakfast",time:15,servings:1,calories:340,protein:22,carbs:12,fat:23,ingredients:["100 g paneer","1 small onion","1 tomato","¼ capsicum","Spices and coriander"],steps:["Crumble the paneer.","Sauté onion, tomato and capsicum with spices.","Add paneer and cook for 3–4 minutes.","Finish with coriander."],tag:"Protein rich",emoji:"🍲"},
 {id:"chickpea",name:"Chickpea Power Bowl",category:"Lunch",time:15,servings:1,calories:460,protein:19,carbs:67,fat:12,ingredients:["1 cup cooked chickpeas","½ cucumber","1 tomato","½ onion","Lemon and herbs"],steps:["Rinse and drain cooked chickpeas.","Chop the vegetables.","Toss everything with lemon, herbs and seasoning."],tag:"Plant protein",emoji:"🥗"},
 {id:"dalrice",name:"Dal Rice Bowl",category:"Lunch",time:25,servings:1,calories:510,protein:20,carbs:82,fat:10,ingredients:["¾ cup cooked dal","1 cup cooked rice","½ tsp ghee","Cumin, turmeric and garlic"],steps:["Prepare dal with spices and garlic.","Cook rice separately.","Serve together with a small amount of ghee."],tag:"Everyday meal",emoji:"🍛"},
 {id:"tofu",name:"Tofu Veg Stir-Fry",category:"Dinner",time:20,servings:1,calories:390,protein:25,carbs:31,fat:17,ingredients:["150 g firm tofu","1 cup mixed vegetables","1 tsp oil","Soy sauce, garlic and pepper"],steps:["Pat tofu dry and cube it.","Sear tofu in a pan until lightly golden.","Add vegetables, garlic and seasoning.","Stir-fry until vegetables are tender-crisp."],tag:"High protein",emoji:"🥘"},
 {id:"chicken",name:"Chicken Rice Plate",category:"Dinner",time:25,servings:1,calories:540,protein:42,carbs:58,fat:14,ingredients:["120 g chicken breast","1 cup cooked rice","½ cup vegetables","1 tsp oil","Spices and lemon"],steps:["Season chicken with spices and lemon.","Cook thoroughly in a pan with oil.","Serve with rice and vegetables."],tag:"High protein",emoji:"🍗"},
 {id:"yogurt",name:"Yogurt Fruit Bowl",category:"Snack",time:5,servings:1,calories:230,protein:13,carbs:32,fat:5,ingredients:["200 g plain yogurt","1 seasonal fruit","1 tsp seeds","A little honey (optional)"],steps:["Add yogurt to a bowl.","Top with chopped fruit and seeds.","Add a little honey if desired."],tag:"Quick snack",emoji:"🍓"},
 {id:"sprouts",name:"Masala Sprouts Chaat",category:"Snack",time:10,servings:1,calories:190,protein:12,carbs:29,fat:3,ingredients:["1 cup steamed sprouts","½ tomato","½ onion","Lemon, chaat masala and coriander"],steps:["Steam sprouts until cooked to your preference.","Mix with chopped tomato and onion.","Add lemon, chaat masala and coriander."],tag:"Light snack",emoji:"🌱"}
];
const categories = ["All","Breakfast","Lunch","Dinner","Snack","Favorites"] as const;

export default function RecipesScreen() {
 const [search,setSearch]=useState("");
 const [category,setCategory]=useState<string>("All");
 const [favorites,setFavorites]=useState<string[]>([]);
 const [selected,setSelected]=useState<Recipe|null>(null);
 const [servings,setServings]=useState(1);
 const [mealType,setMealType]=useState<MealType>("Lunch");
 const [message,setMessage]=useState("");
 const [loaded,setLoaded]=useState(false);
 useEffect(()=>{let active=true;AsyncStorage.getItem(FAVORITES_KEY).then(raw=>{if(active&&raw){const parsed=JSON.parse(raw);if(Array.isArray(parsed))setFavorites(parsed.filter(x=>typeof x==="string"));}}).catch(e=>console.warn("Could not load recipe favorites",e)).finally(()=>{if(active)setLoaded(true);});return()=>{active=false;};},[]);
 useEffect(()=>{if(loaded)AsyncStorage.setItem(FAVORITES_KEY,JSON.stringify(favorites)).catch(e=>console.warn("Could not save recipe favorites",e));},[favorites,loaded]);
 const visible=useMemo(()=>recipes.filter(r=>(category==="All"||(category==="Favorites"?favorites.includes(r.id):r.category===category))&&r.name.toLowerCase().includes(search.toLowerCase())),[category,search,favorites]);
 const toggleFavorite=(id:string)=>setFavorites(v=>v.includes(id)?v.filter(x=>x!==id):[...v,id]);
 const openRecipe=(r:Recipe)=>{setSelected(r);setServings(1);setMealType(r.category);setMessage("");};
 const addToTracker=async()=>{
  if(!selected)return;
  try{
   const raw=await AsyncStorage.getItem(TRACKER_KEY);
   const all=raw?JSON.parse(raw):{};
   const key=todayKey();
   const current=all&&all[key]&&Array.isArray(all[key].meals)?all[key]:{meals:[],water:0,calorieGoal:2000};
   const entry={id:`recipe-${Date.now()}`,name:`${selected.name} (${servings} serving${servings===1?"":"s"})`,meal:mealType,calories:Math.round(selected.calories*servings),protein:Math.round(selected.protein*servings),carbs:Math.round(selected.carbs*servings),fat:Math.round(selected.fat*servings)};
   const next={...all,[key]:{...current,meals:[...current.meals,entry]}};
   await AsyncStorage.setItem(TRACKER_KEY,JSON.stringify(next));
   setMessage("Added to today's food diary!");
  }catch(e){console.warn("Could not add recipe to tracker",e);setMessage("Could not save this meal. Please try again.");}
 };
 const scale=(value:number)=>Math.round(value*servings);
 return <ScrollView style={s.page} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
  <View><Text style={s.eyebrow}>DISCOVER & PLAN</Text><Text style={s.title}>Recipes</Text><Text style={s.subtitle}>Simple meal ideas with nutrition estimates.</Text></View>
  <View style={s.searchWrap}><Text style={s.searchIcon}>⌕</Text><TextInput value={search} onChangeText={setSearch} placeholder="Search recipes..." placeholderTextColor={colors.muted} style={s.search}/></View>
  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filters}>{categories.map(c=><Pressable key={c} onPress={()=>setCategory(c)} style={[s.chip,category===c&&s.chipOn]}><Text style={[s.chipText,category===c&&s.chipTextOn]}>{c==="Favorites"?"♡ Favorites":c}</Text></Pressable>)}</ScrollView>
  <View style={s.sectionRow}><Text style={s.section}>{category==="Favorites"?"Your favorites":category==="All"?"Explore recipes":category}</Text><Text style={s.meta}>{visible.length} recipes</Text></View>
  {visible.length===0?<View style={s.empty}><Text style={s.emptyIcon}>⌕</Text><Text style={s.emptyTitle}>No recipes found</Text><Text style={s.emptyText}>Try another search or category.</Text></View>:<View style={s.grid}>{visible.map(r=><View key={r.id} style={s.card}>
    <Pressable style={s.favorite} onPress={()=>toggleFavorite(r.id)}><Text style={s.favoriteText}>{favorites.includes(r.id)?"♥":"♡"}</Text></Pressable>
    <Pressable onPress={()=>openRecipe(r)}><View style={s.foodArt}><Text style={s.foodEmoji}>{r.emoji}</Text><Text style={s.foodTag}>{r.tag}</Text></View><View style={s.cardBody}><Text style={s.recipeName}>{r.name}</Text><Text style={s.recipeMeta}>{r.time} min · {r.category}</Text><View style={s.calorieLine}><Text style={s.calories}>{r.calories}</Text><Text style={s.kcal}>kcal / serving</Text></View><Text style={s.protein}>{r.protein}g protein</Text><Text style={s.viewLink}>View recipe ›</Text></View></Pressable>
   </View>)}</View>}
  <Text style={s.disclaimer}>Nutrition values are estimates and vary with ingredients, brands and portion sizes. Check ingredient labels for accurate tracking.</Text>
  {selected?<View style={s.detailOverlay}><View style={s.detail}>
   <View style={s.detailTop}><Text style={s.detailEyebrow}>RECIPE DETAILS</Text><Pressable onPress={()=>setSelected(null)}><Text style={s.close}>✕</Text></Pressable></View>
   <ScrollView showsVerticalScrollIndicator={false}>
    <Text style={s.detailEmoji}>{selected.emoji}</Text><Text style={s.detailTitle}>{selected.name}</Text><Text style={s.detailMeta}>{selected.time} min · {selected.tag}</Text>
    <View style={s.nutritionGrid}>{[["Calories",scale(selected.calories),"kcal"],["Protein",scale(selected.protein),"g"],["Carbs",scale(selected.carbs),"g"],["Fat",scale(selected.fat),"g"]].map(([label,value,unit])=><View key={String(label)} style={s.nutritionCell}><Text style={s.nutritionValue}>{value}</Text><Text style={s.nutritionLabel}>{label} ({unit})</Text></View>)}</View>
    <View style={s.servingRow}><Text style={s.detailHeading}>Servings</Text><View style={s.servingControl}><Pressable style={s.stepButton} onPress={()=>setServings(v=>Math.max(1,v-1))}><Text style={s.stepText}>−</Text></Pressable><Text style={s.servingCount}>{servings}</Text><Pressable style={s.stepButton} onPress={()=>setServings(v=>Math.min(10,v+1))}><Text style={s.stepText}>＋</Text></Pressable></View></View>
    <Text style={s.detailHeading}>Ingredients</Text>{selected.ingredients.map((item,i)=><Text key={i} style={s.detailItem}>•  {item}</Text>)}
    <Text style={s.detailHeading}>Method</Text>{selected.steps.map((step,i)=><View key={i} style={s.methodRow}><Text style={s.methodNumber}>{i+1}</Text><Text style={s.detailItem}>{step}</Text></View>)}
    <Text style={s.detailHeading}>Add to food diary</Text><View style={s.typeRow}>{(["Breakfast","Lunch","Dinner","Snack"] as MealType[]).map(t=><Pressable key={t} onPress={()=>setMealType(t)} style={[s.typeChip,mealType===t&&s.typeChipOn]}><Text style={[s.typeText,mealType===t&&s.typeTextOn]}>{t}</Text></Pressable>)}</View>
    <Pressable style={s.addToTracker} onPress={addToTracker}><Text style={s.addToTrackerText}>＋ Add {scale(selected.calories)} kcal to Tracker</Text></Pressable>
    {message?<Text style={s.message}>{message}</Text>:null}
   </ScrollView>
  </View></View>:null}
 </ScrollView>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:colors.background},content:{padding:spacing.lg,paddingBottom:42,gap:spacing.md,maxWidth:900,width:"100%",alignSelf:"center"},eyebrow:{color:colors.muted,fontSize:10,fontWeight:"800",letterSpacing:1.2},title:{color:colors.text,fontSize:30,fontWeight:"800",marginTop:4},subtitle:{color:colors.muted,fontSize:12,marginTop:4},
 searchWrap:{flexDirection:"row",alignItems:"center",backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:12,paddingHorizontal:12},searchIcon:{fontSize:23,color:colors.muted},search:{flex:1,padding:12,color:colors.text,fontSize:13},filters:{flexDirection:"row",gap:7,paddingVertical:3},chip:{paddingHorizontal:13,paddingVertical:8,borderWidth:1,borderColor:colors.border,borderRadius:20,backgroundColor:colors.surface},chipOn:{backgroundColor:colors.lilac,borderColor:colors.primary},chipText:{color:colors.muted,fontSize:11,fontWeight:"700"},chipTextOn:{color:colors.primary},
 sectionRow:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},section:{color:colors.text,fontSize:17,fontWeight:"800"},meta:{color:colors.muted,fontSize:10},grid:{flexDirection:"row",flexWrap:"wrap",gap:11},card:{width:"48%",flexGrow:1,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:radius.lg,overflow:"hidden",position:"relative"},favorite:{position:"absolute",zIndex:2,right:9,top:9,width:31,height:31,borderRadius:16,backgroundColor:colors.surface,alignItems:"center",justifyContent:"center"},favoriteText:{fontSize:19,color:colors.primary},foodArt:{height:112,backgroundColor:colors.lilac,alignItems:"center",justifyContent:"center"},foodEmoji:{fontSize:48},foodTag:{position:"absolute",bottom:8,left:9,backgroundColor:colors.surface,borderRadius:10,paddingHorizontal:8,paddingVertical:4,color:colors.primary,fontSize:9,fontWeight:"800"},cardBody:{padding:11,gap:4},recipeName:{color:colors.text,fontSize:13,fontWeight:"800"},recipeMeta:{color:colors.muted,fontSize:10},calorieLine:{flexDirection:"row",alignItems:"baseline",gap:4,marginTop:5},calories:{color:colors.text,fontSize:21,fontWeight:"800"},kcal:{color:colors.muted,fontSize:9},protein:{color:colors.primary,fontSize:10,fontWeight:"800"},viewLink:{color:colors.primary,fontSize:10,fontWeight:"800",marginTop:4},
 empty:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:radius.lg,padding:25,alignItems:"center",gap:7},emptyIcon:{fontSize:30,color:colors.primary},emptyTitle:{color:colors.text,fontSize:15,fontWeight:"800"},emptyText:{color:colors.muted,fontSize:11},disclaimer:{color:colors.muted,fontSize:9,lineHeight:14,textAlign:"center",marginTop:5},
 detailOverlay:{position:"absolute",top:0,bottom:0,left:0,right:0,backgroundColor:"rgba(15,12,25,0.55)",justifyContent:"center",padding:12},detail:{maxHeight:"92%",backgroundColor:colors.surface,borderRadius:20,padding:17,gap:12},detailTop:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},detailEyebrow:{color:colors.muted,fontSize:9,fontWeight:"900",letterSpacing:1.2},close:{color:colors.muted,fontSize:20,padding:3},detailEmoji:{fontSize:42,marginTop:4},detailTitle:{color:colors.text,fontSize:22,fontWeight:"800"},detailMeta:{color:colors.muted,fontSize:11},nutritionGrid:{flexDirection:"row",flexWrap:"wrap",gap:7,marginVertical:10},nutritionCell:{width:"48%",flexGrow:1,backgroundColor:colors.surfaceMuted,borderRadius:10,padding:10},nutritionValue:{color:colors.text,fontSize:17,fontWeight:"800"},nutritionLabel:{color:colors.muted,fontSize:9,marginTop:2},servingRow:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginVertical:6},detailHeading:{color:colors.text,fontSize:14,fontWeight:"800",marginTop:13,marginBottom:7},servingControl:{flexDirection:"row",alignItems:"center",gap:14},stepButton:{backgroundColor:colors.lilac,borderRadius:8,paddingHorizontal:12,paddingVertical:6},stepText:{color:colors.primary,fontSize:17,fontWeight:"800"},servingCount:{color:colors.text,fontSize:14,fontWeight:"800"},detailItem:{color:colors.muted,fontSize:11,lineHeight:18,flex:1},methodRow:{flexDirection:"row",gap:9,marginBottom:8,alignItems:"flex-start"},methodNumber:{width:22,height:22,textAlign:"center",textAlignVertical:"center",backgroundColor:colors.lilac,borderRadius:11,color:colors.primary,fontSize:10,fontWeight:"800",overflow:"hidden",paddingTop:3},typeRow:{flexDirection:"row",flexWrap:"wrap",gap:6},typeChip:{borderWidth:1,borderColor:colors.border,borderRadius:18,paddingHorizontal:10,paddingVertical:7},typeChipOn:{backgroundColor:colors.lilac,borderColor:colors.primary},typeText:{color:colors.muted,fontSize:10,fontWeight:"700"},typeTextOn:{color:colors.primary},addToTracker:{backgroundColor:colors.primary,borderRadius:11,padding:13,alignItems:"center",marginTop:12},addToTrackerText:{color:"#FFF",fontSize:12,fontWeight:"800"},message:{color:colors.primary,fontSize:11,fontWeight:"700",textAlign:"center",marginTop:8}
});
