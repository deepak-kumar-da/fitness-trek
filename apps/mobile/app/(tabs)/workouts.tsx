import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { colors, radius, spacing } from "@/theme/colors";

const library = [
  { id: "bench", name: "Bench Press", muscle: "Chest", equipment: "Barbell" },
  { id: "incline", name: "Incline Dumbbell Press", muscle: "Chest", equipment: "Dumbbells" },
  { id: "pulldown", name: "Lat Pulldown", muscle: "Back", equipment: "Cable" },
  { id: "row", name: "Seated Cable Row", muscle: "Back", equipment: "Cable" },
  { id: "shoulder", name: "Shoulder Press", muscle: "Shoulders", equipment: "Dumbbells" },
  { id: "lateral", name: "Lateral Raise", muscle: "Shoulders", equipment: "Dumbbells" },
  { id: "curl", name: "Biceps Curl", muscle: "Arms", equipment: "Dumbbells" },
  { id: "pushdown", name: "Triceps Pushdown", muscle: "Arms", equipment: "Cable" },
  { id: "squat", name: "Squat", muscle: "Legs", equipment: "Barbell" },
  { id: "legpress", name: "Leg Press", muscle: "Legs", equipment: "Machine" },
  { id: "legcurl", name: "Leg Curl", muscle: "Legs", equipment: "Machine" },
];
type SetRow = { reps: string; kg: string; done: boolean };
type AddedExercise = typeof library[number] & { sets: SetRow[] };
const emptySet = (): SetRow => ({ reps: "", kg: "", done: false });

export default function WorkoutsScreen() {
  const [active, setActive] = useState(false);
  const [finished, setFinished] = useState(false);
  const [name, setName] = useState("");
  const [filter, setFilter] = useState("All");
  const [items, setItems] = useState<AddedExercise[]>([]);
  const [cardio, setCardio] = useState(false);
  const [cardioType, setCardioType] = useState("Treadmill");
  const [minutes, setMinutes] = useState("");
  const [distance, setDistance] = useState("");
  const filters = ["All", "Chest", "Back", "Shoulders", "Arms", "Legs"];
  const visible = useMemo(() => library.filter(x => filter === "All" || x.muscle === filter), [filter]);
  const total = items.reduce((n, x) => n + x.sets.length, 0);
  const done = items.reduce((n, x) => n + x.sets.filter(s => s.done).length, 0);
  const addExercise = (exercise: typeof library[number]) => {
    if (items.some(x => x.id === exercise.id)) return;
    setItems(current => [...current, { ...exercise, sets: [emptySet(), emptySet(), emptySet()] }]);
  };
  const editSet = (id: string, index: number, field: "reps" | "kg" | "done", value: string | boolean) => {
    setItems(current => current.map(x => x.id !== id ? x : { ...x, sets: x.sets.map((s, i) => i === index ? { ...s, [field]: value } : s) }));
  };
  const reset = () => { setActive(false); setFinished(false); setName(""); setItems([]); setCardio(false); setMinutes(""); setDistance(""); };

  return <ScrollView style={s.page} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
    <View style={s.header}><View><Text style={s.eyebrow}>TRAIN WITH PURPOSE</Text><Text style={s.title}>Workouts</Text></View><Text style={s.headerIcon}>⚒</Text></View>
    {!active && !finished ? <View style={s.hero}>
      <Text style={s.eyebrowLight}>YOUR TRAINING SPACE</Text><Text style={s.heroTitle}>Every rep counts.</Text>
      <Text style={s.heroText}>Start a session, add exercises and record your sets as you train.</Text>
      <Pressable style={s.primary} onPress={() => setActive(true)}><Text style={s.primaryText}>＋  Start workout</Text></Pressable>
    </View> : null}
    {active ? <>
      <View style={s.rowBetween}><Text style={s.section}>Current session</Text><Text style={s.counter}>{done}/{total} sets done</Text></View>
      <TextInput value={name} onChangeText={setName} placeholder="Workout name (optional)" placeholderTextColor={colors.muted} style={s.input}/>
      <Text style={s.section}>Exercise library</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filters}>
        {filters.map(x => <Pressable key={x} onPress={() => setFilter(x)} style={[s.chip, filter === x && s.chipOn]}><Text style={[s.chipText, filter === x && s.chipTextOn]}>{x}</Text></Pressable>)}
      </ScrollView>
      <View style={s.library}>{visible.map(x => {
        const added = items.some(y => y.id === x.id);
        return <View key={x.id} style={s.libraryRow}><View style={{flex:1}}><Text style={s.exercise}>{x.name}</Text><Text style={s.meta}>{x.muscle} · {x.equipment}</Text></View><Pressable disabled={added} onPress={() => addExercise(x)} style={[s.add, added && s.added]}><Text style={s.addText}>{added ? "Added" : "+ Add"}</Text></Pressable></View>;
      })}</View>
      <View style={s.rowBetween}><Text style={s.section}>Your exercises</Text><Text style={s.meta}>{items.length} added</Text></View>
      {items.length === 0 ? <Text style={s.empty}>Choose an exercise above to add it to this session.</Text> : null}
      {items.map((x, index) => <View key={x.id} style={s.card}>
        <View style={s.rowBetween}><View><Text style={s.exercise}>{index + 1}. {x.name}</Text><Text style={s.meta}>{x.muscle} · {x.equipment}</Text></View><Pressable onPress={() => setItems(current => current.filter(y => y.id !== x.id))}><Text style={s.remove}>Remove</Text></Pressable></View>
        <View style={s.setHead}><Text style={s.setNum}>SET</Text><Text style={s.setLabel}>REPS</Text><Text style={s.setLabel}>WEIGHT (KG)</Text><Text style={s.doneLabel}>DONE</Text></View>
        {x.sets.map((set, i) => <View key={i} style={s.setRow}><Text style={s.setNum}>{i + 1}</Text><TextInput value={set.reps} onChangeText={v => editSet(x.id, i, "reps", v)} keyboardType="number-pad" placeholder="—" placeholderTextColor={colors.muted} style={s.setInput}/><TextInput value={set.kg} onChangeText={v => editSet(x.id, i, "kg", v)} keyboardType="decimal-pad" placeholder="—" placeholderTextColor={colors.muted} style={s.setInput}/><Pressable onPress={() => editSet(x.id, i, "done", !set.done)} style={[s.doneButton, set.done && s.doneOn]}><Text style={[s.doneText, set.done && s.doneTextOn]}>{set.done ? "✓" : "○"}</Text></Pressable></View>)}
        <Pressable onPress={() => setItems(current => current.map(y => y.id === x.id ? {...y, sets:[...y.sets, emptySet()]} : y))}><Text style={s.addSet}>＋ Add set</Text></Pressable>
      </View>)}
      <Pressable style={s.outline} onPress={() => setCardio(x => !x)}><Text style={s.outlineText}>{cardio ? "− Hide cardio" : "＋ Add cardio activity"}</Text></Pressable>
      {cardio ? <View style={s.card}><Text style={s.exercise}>Cardio activity</Text><View style={s.filters}>{["Treadmill","Cycling","Elliptical","Other"].map(x => <Pressable key={x} onPress={() => setCardioType(x)} style={[s.chip, cardioType === x && s.chipOn]}><Text style={[s.chipText, cardioType === x && s.chipTextOn]}>{x}</Text></Pressable>)}</View><View style={s.row}><View style={{flex:1}}><Text style={s.meta}>Duration (minutes)</Text><TextInput value={minutes} onChangeText={setMinutes} keyboardType="number-pad" placeholder="e.g. 20" placeholderTextColor={colors.muted} style={s.input}/></View><View style={{flex:1}}><Text style={s.meta}>Distance (km)</Text><TextInput value={distance} onChangeText={setDistance} keyboardType="decimal-pad" placeholder="Optional" placeholderTextColor={colors.muted} style={s.input}/></View></View><Text style={s.meta}>No exercise calories are estimated at this stage.</Text></View> : null}
      <Pressable style={s.primary} onPress={() => { setActive(false); setFinished(true); }}><Text style={s.primaryText}>Finish session</Text></Pressable>
      <Pressable style={s.cancel} onPress={reset}><Text style={s.meta}>Discard draft</Text></Pressable>
      <Text style={s.disclaimer}>This is an interactive local draft. It is not saved to your account yet; Supabase persistence comes after authentication is connected.</Text>
    </> : null}
    {finished ? <View style={s.card}><Text style={s.success}>✓</Text><Text style={s.section}>Session draft complete</Text><Text style={s.meta}>{name || "Workout"} · {items.length} exercises · {done}/{total} sets completed</Text><Text style={s.disclaimer}>This draft has not been saved to your account.</Text><Pressable style={s.primary} onPress={reset}><Text style={s.primaryText}>Start another workout</Text></Pressable></View> : null}
  </ScrollView>;
}

const s = StyleSheet.create({
  page:{flex:1,backgroundColor:colors.background},content:{padding:spacing.lg,paddingBottom:42,gap:14,maxWidth:760,width:"100%",alignSelf:"center"},
  header:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginTop:spacing.sm,marginBottom:5},eyebrow:{color:colors.muted,fontSize:10,fontWeight:"800",letterSpacing:1.2},title:{color:colors.text,fontSize:30,fontWeight:"800",marginTop:4},headerIcon:{fontSize:27,color:colors.primary,backgroundColor:colors.lilac,overflow:"hidden",borderRadius:15,padding:9},
  hero:{backgroundColor:colors.ink,borderRadius:radius.xl,padding:22,gap:9},eyebrowLight:{color:"#D8D1F4",fontSize:10,fontWeight:"800",letterSpacing:1},heroTitle:{color:"#FFF",fontSize:27,fontWeight:"800"},heroText:{color:"#D8D1F4",fontSize:13,lineHeight:20,marginBottom:9},
  primary:{backgroundColor:colors.primary,padding:15,borderRadius:13,alignItems:"center"},primaryText:{color:"#FFF",fontWeight:"800",fontSize:14},section:{color:colors.text,fontSize:17,fontWeight:"800"},rowBetween:{flexDirection:"row",alignItems:"center",justifyContent:"space-between"},row:{flexDirection:"row",gap:10},counter:{color:colors.primary,fontSize:12,fontWeight:"800",backgroundColor:colors.lilac,padding:9,borderRadius:10},
  input:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:11,padding:11,color:colors.text,fontSize:13},filters:{flexDirection:"row",flexWrap:"wrap",gap:7},chip:{paddingHorizontal:12,paddingVertical:8,borderWidth:1,borderColor:colors.border,borderRadius:20,backgroundColor:colors.surface},chipOn:{backgroundColor:colors.lilac,borderColor:colors.primary},chipText:{color:colors.muted,fontSize:11,fontWeight:"700"},chipTextOn:{color:colors.primary},
  library:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:radius.lg,paddingHorizontal:13},libraryRow:{flexDirection:"row",alignItems:"center",minHeight:58,borderBottomWidth:1,borderBottomColor:colors.border,gap:8},exercise:{color:colors.text,fontSize:13,fontWeight:"800"},meta:{color:colors.muted,fontSize:10,marginTop:3},add:{backgroundColor:colors.lilac,paddingHorizontal:12,paddingVertical:8,borderRadius:9},added:{backgroundColor:colors.surfaceMuted},addText:{color:colors.primary,fontSize:11,fontWeight:"800"},empty:{backgroundColor:colors.surface,borderRadius:12,padding:17,color:colors.muted,fontSize:12,textAlign:"center"},
  card:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:radius.lg,padding:14,gap:12},remove:{color:"#B45A64",fontSize:11,fontWeight:"700"},setHead:{flexDirection:"row",alignItems:"center",gap:7},setNum:{width:32,color:colors.muted,fontSize:10,fontWeight:"800"},setLabel:{flex:1,color:colors.muted,fontSize:9,fontWeight:"800"},doneLabel:{width:44,textAlign:"center",color:colors.muted,fontSize:9,fontWeight:"800"},setRow:{flexDirection:"row",alignItems:"center",gap:7},setInput:{flex:1,minWidth:0,textAlign:"center",backgroundColor:colors.background,borderWidth:1,borderColor:colors.border,borderRadius:8,padding:9,color:colors.text,fontSize:12},doneButton:{width:44,height:36,borderWidth:1,borderColor:colors.border,borderRadius:8,alignItems:"center",justifyContent:"center"},doneOn:{backgroundColor:colors.mint,borderColor:"#A8D9C0"},doneText:{color:colors.muted,fontSize:16},doneTextOn:{color:"#24764D",fontWeight:"800"},addSet:{color:colors.primary,fontSize:11,fontWeight:"800",paddingVertical:4},
  outline:{borderWidth:1,borderColor:colors.primary,borderRadius:12,padding:13,alignItems:"center"},outlineText:{color:colors.primary,fontSize:12,fontWeight:"800"},cancel:{padding:8,alignItems:"center"},disclaimer:{color:colors.muted,fontSize:10,lineHeight:16,textAlign:"center"},success:{color:"#24764D",backgroundColor:colors.mint,overflow:"hidden",borderRadius:24,padding:12,fontSize:25,fontWeight:"800"}
});
