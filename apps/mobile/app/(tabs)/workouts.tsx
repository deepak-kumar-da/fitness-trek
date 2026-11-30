import { useMemo, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { colors, radius, spacing } from "@/theme/colors";

type Muscle = "Chest" | "Back" | "Biceps" | "Triceps" | "Shoulders" | "Abs" | "Legs" | "Glutes" | "Forearms" | "Calves";
type Exercise = { id: string; name: string; muscle: Muscle; equipment: string; level: string; image: string; steps: string[]; tips: string };
type SetRow = { reps: string; kg: string; done: boolean };
type RoutineExercise = Exercise & { sets: SetRow[] };
type Routine = { id: string; name: string; exercises: RoutineExercise[] };
type Program = { id: string; name: string; routines: Routine[] };

const imageBase = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/";
const library: Exercise[] = [
  { id:"bench",name:"Barbell Bench Press",muscle:"Chest",equipment:"Barbell · Bench",level:"Beginner",image:imageBase+"Barbell_Bench_Press_-_Medium/0.jpg",steps:["Lie flat with your eyes under the bar and feet planted.","Grip slightly wider than shoulder width and unrack safely.","Lower the bar under control to mid-chest.","Press up until your arms extend without bouncing."],tips:"Keep shoulder blades gently pulled back and wrists stacked over elbows." },
  { id:"incline",name:"Incline Dumbbell Press",muscle:"Chest",equipment:"Dumbbells · Incline bench",level:"Beginner",image:imageBase+"Incline_Dumbbell_Press/0.jpg",steps:["Set the bench to a low incline.","Start with dumbbells beside your upper chest.","Press up while keeping wrists over elbows.","Lower slowly until you feel a comfortable chest stretch."],tips:"Avoid setting the bench too steep; keep your lower back comfortably supported." },
  { id:"fly",name:"Dumbbell Fly",muscle:"Chest",equipment:"Dumbbells · Bench",level:"Intermediate",image:imageBase+"Dumbbell_Flyes/0.jpg",steps:["Lie on a flat bench with dumbbells above your chest.","Keep a soft bend in your elbows.","Open your arms in a wide arc until you feel a gentle stretch.","Bring the dumbbells together using a controlled arc."],tips:"Use light weights and do not let elbows travel far below your torso." },
  { id:"pulldown",name:"Wide-Grip Lat Pulldown",muscle:"Back",equipment:"Cable machine",level:"Beginner",image:imageBase+"Wide-Grip_Lat_Pulldown/0.jpg",steps:["Sit tall and secure your thighs under the pads.","Take a wide, comfortable overhand grip.","Pull the bar toward your upper chest by driving elbows down.","Return slowly until arms are extended."],tips:"Do not swing your torso or pull the bar behind your neck." },
  { id:"row",name:"Seated Cable Row",muscle:"Back",equipment:"Cable machine",level:"Beginner",image:imageBase+"Seated_Cable_Rows/0.jpg",steps:["Sit with knees slightly bent and chest lifted.","Hold the handle with arms extended.","Pull toward your lower ribs while drawing elbows back.","Extend arms slowly without rounding your back."],tips:"Keep your torso steady; avoid leaning back to move the weight." },
  { id:"pullup",name:"Pull-Up",muscle:"Back",equipment:"Pull-up bar",level:"Intermediate",image:imageBase+"Pullups/0.jpg",steps:["Take a secure overhand grip on the bar.","Start from a controlled hang with shoulders engaged.","Pull your chest toward the bar.","Lower with control to the starting position."],tips:"Use an assisted machine or band if you cannot complete clean reps." },
  { id:"curl",name:"Dumbbell Biceps Curl",muscle:"Biceps",equipment:"Dumbbells",level:"Beginner",image:imageBase+"Alternate_Incline_Dumbbell_Curl/0.jpg",steps:["Stand tall with a dumbbell in each hand.","Keep elbows close to your sides.","Curl the weights without swinging your torso.","Lower slowly until arms are almost straight."],tips:"Keep elbows still and avoid using momentum." },
  { id:"hammer",name:"Hammer Curl",muscle:"Biceps",equipment:"Dumbbells",level:"Beginner",image:imageBase+"Hammer_Curls/0.jpg",steps:["Hold dumbbells with palms facing each other.","Keep upper arms close to your torso.","Curl both weights toward your shoulders.","Lower slowly while maintaining the neutral grip."],tips:"Keep wrists straight throughout the movement." },
  { id:"pushdown",name:"Cable Triceps Pushdown",muscle:"Triceps",equipment:"Cable · Rope or bar",level:"Beginner",image:imageBase+"Triceps_Pushdown/0.jpg",steps:["Set the cable around upper-chest height.","Keep elbows tucked beside your torso.","Push the handle down until arms extend.","Return slowly without letting elbows drift forward."],tips:"Move only your forearms; keep shoulders relaxed." },
  { id:"overhead",name:"Overhead Dumbbell Triceps Extension",muscle:"Triceps",equipment:"Dumbbell",level:"Beginner",image:imageBase+"Standing_Overhead_Dumbbell_Triceps_Extension/0.jpg",steps:["Hold one dumbbell securely overhead.","Keep elbows pointing mostly forward.","Bend elbows to lower the weight behind your head.","Extend elbows to return overhead."],tips:"Use a comfortable range and keep your ribs from flaring." },
  { id:"shoulderpress",name:"Dumbbell Shoulder Press",muscle:"Shoulders",equipment:"Dumbbells",level:"Beginner",image:imageBase+"Dumbbell_Shoulder_Press/0.jpg",steps:["Sit or stand tall with dumbbells at shoulder height.","Brace your midsection and press overhead.","Stop before forcefully locking your elbows.","Lower slowly to shoulder height."],tips:"Avoid arching your lower back; use a manageable load." },
  { id:"lateral",name:"Dumbbell Lateral Raise",muscle:"Shoulders",equipment:"Dumbbells",level:"Beginner",image:imageBase+"Side_Lateral_Raise/0.jpg",steps:["Stand with dumbbells by your sides and elbows soft.","Raise arms out to the sides to about shoulder height.","Pause briefly without shrugging.","Lower slowly to your sides."],tips:"Choose light weights and lead with elbows, not momentum." },
  { id:"crunch",name:"Crunch",muscle:"Abs",equipment:"Mat",level:"Beginner",image:imageBase+"Crunches/0.jpg",steps:["Lie on your back with knees bent and feet planted.","Place hands lightly beside your head or across your chest.","Lift shoulder blades using your abdominal muscles.","Lower slowly without pulling on your neck."],tips:"Think ribs toward hips; this is a small controlled movement." },
  { id:"plank",name:"Forearm Plank",muscle:"Abs",equipment:"Mat",level:"Beginner",image:imageBase+"Plank/0.jpg",steps:["Place forearms on the floor with elbows under shoulders.","Step feet back and form a straight line from head to heels.","Brace your abdomen and squeeze your glutes.","Hold while breathing steadily; stop when form breaks."],tips:"Do not let your lower back sag or hips rise too high." },
  { id:"squat",name:"Barbell Squat",muscle:"Legs",equipment:"Barbell · Rack",level:"Intermediate",image:imageBase+"Barbell_Squat/0.jpg",steps:["Set the bar securely and position it across your upper back.","Stand with feet around shoulder width.","Brace, sit hips down and bend knees comfortably.","Drive through your feet to stand tall."],tips:"Use safeties and a load you can control; keep knees tracking with toes." },
  { id:"legpress",name:"Leg Press",muscle:"Legs",equipment:"Leg press machine",level:"Beginner",image:imageBase+"Leg_Press/0.jpg",steps:["Sit with your back supported and feet on the platform.","Unlock the safety handles.","Lower the platform until knees bend comfortably.","Press through the whole foot without snapping knees straight."],tips:"Do not let your lower back curl off the pad at the bottom." },
  { id:"legcurl",name:"Lying Leg Curl",muscle:"Legs",equipment:"Leg curl machine",level:"Beginner",image:imageBase+"Lying_Leg_Curls/0.jpg",steps:["Align knees with the machine pivot.","Position the pad just above your heels.","Curl the pad toward your glutes smoothly.","Lower slowly without letting the stack slam."],tips:"Keep hips against the pad and avoid jerking." },
  { id:"hipthrust",name:"Hip Thrust",muscle:"Glutes",equipment:"Bench · Barbell",level:"Beginner",image:imageBase+"Barbell_Hip_Thrust/0.jpg",steps:["Rest upper back against a stable bench.","Position feet so shins are near vertical at the top.","Drive hips upward and squeeze glutes.","Lower hips with control."],tips:"Keep ribs down and avoid overextending your lower back." },
  { id:"calf",name:"Standing Calf Raise",muscle:"Calves",equipment:"Machine or dumbbells",level:"Beginner",image:imageBase+"Standing_Calf_Raises/0.jpg",steps:["Stand with balls of feet on a stable raised surface if available.","Lower heels gently to a comfortable stretch.","Rise onto your toes as high as you can control.","Pause, then lower slowly."],tips:"Use a full controlled range; avoid bouncing." },
  { id:"wrist",name:"Wrist Curl",muscle:"Forearms",equipment:"Dumbbell",level:"Beginner",image:imageBase+"Wrist_Curls/0.jpg",steps:["Sit and rest forearms on thighs or a bench.","Hold dumbbells with palms facing up.","Curl wrists upward without lifting forearms.","Lower slowly to the starting position."],tips:"Use a light load and keep the movement at the wrist." }
];
const bodyParts = ["All","Chest","Back","Biceps","Triceps","Shoulders","Abs","Legs","Glutes","Forearms","Calves"];
const blankSet = (): SetRow => ({ reps:"", kg:"", done:false });
const uid = () => Math.random().toString(36).slice(2,9);

export default function WorkoutsScreen() {
  const [programs,setPrograms] = useState<Program[]>([]);
  const [screen,setScreen] = useState<"home"|"createProgram"|"program"|"createRoutine"|"tutorial">("home");
  const [programName,setProgramName] = useState("");
  const [routineName,setRoutineName] = useState("");
  const [selectedProgram,setSelectedProgram] = useState("");
  const [filter,setFilter] = useState("All");
  const [search,setSearch] = useState("");
  const [draft,setDraft] = useState<RoutineExercise[]>([]);
  const [tutorialId,setTutorialId] = useState("bench");
  const [menuId,setMenuId] = useState("");
  const [toast,setToast] = useState("");
  const selected = programs.find(p=>p.id===selectedProgram);
  const tutorial = library.find(e=>e.id===tutorialId) || library[0];
  const visible = useMemo(()=>library.filter(e=>(filter==="All"||e.muscle===filter)&&e.name.toLowerCase().includes(search.toLowerCase())),[filter,search]);
  const totalExercises = programs.reduce((n,p)=>n+p.routines.reduce((m,r)=>m+r.exercises.length,0),0);
  const createProgram = () => {
    const value=programName.trim(); if(!value) return;
    const p={id:uid(),name:value,routines:[]}; setPrograms(v=>[...v,p]); setSelectedProgram(p.id); setProgramName(""); setScreen("program");
  };
  const addToRoutine = (e:Exercise) => {
    setDraft(v=>v.some(x=>x.id===e.id)?v:[...v,{...e,sets:[blankSet(),blankSet(),blankSet()]}]);
    setToast(e.name+" added"); setTimeout(()=>setToast(""),1200);
  };
  const updateSet = (exerciseId:string,index:number,field:"reps"|"kg"|"done",value:string|boolean) => setDraft(v=>v.map(e=>e.id!==exerciseId?e:{...e,sets:e.sets.map((x,i)=>i===index?{...x,[field]:value}:x)}));
  const saveRoutine = () => {
    if(!routineName.trim()||draft.length===0) return;
    const routine={id:uid(),name:routineName.trim(),exercises:draft};
    setPrograms(v=>v.map(p=>p.id===selectedProgram?{...p,routines:[...p.routines,routine]}:p));
    setRoutineName(""); setDraft([]); setScreen("program");
  };
  const removeExercise = (id:string) => setDraft(v=>v.filter(e=>e.id!==id));
  const goCreateRoutine = () => {setDraft([]);setRoutineName("");setFilter("All");setSearch("");setScreen("createRoutine");};

  return <ScrollView style={s.page} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
    <View style={s.header}><View><Text style={s.eyebrow}>TRAIN WITH PURPOSE</Text><Text style={s.title}>Workouts</Text></View><Text style={s.headerIcon}>✦</Text></View>
    {screen==="home" ? <>
      <View style={s.hero}><View style={{flex:1}}><Text style={s.eyebrowLight}>YOUR TRAINING SPACE</Text><Text style={s.heroTitle}>Build your routine.</Text><Text style={s.heroText}>Explore exercises, learn proper form and organise your training into programs.</Text></View></View>
      <View style={s.sectionHead}><View><Text style={s.section}>Exercise library</Text><Text style={s.meta}>Browse movements by body part</Text></View><Pressable style={s.smallPrimary} onPress={()=>setScreen("createProgram")}><Text style={s.smallPrimaryText}>＋ Create program</Text></Pressable></View>
      <TextInput value={search} onChangeText={setSearch} placeholder="Search exercises..." placeholderTextColor={colors.muted} style={s.search}/>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filters}>{bodyParts.map(x=><Pressable key={x} onPress={()=>setFilter(x)} style={[s.chip,filter===x&&s.chipOn]}><Text style={[s.chipText,filter===x&&s.chipTextOn]}>{x}</Text></Pressable>)}</ScrollView>
      <View style={s.libraryGrid}>{visible.map(e=><View key={e.id} style={s.exerciseCard}>
        <Pressable onPress={()=>{setTutorialId(e.id);setScreen("tutorial");}}><Image source={{uri:e.image}} style={s.exerciseImage} resizeMode="cover"/><View style={s.exerciseInfo}><Text style={s.exercise}>{e.name}</Text><Text style={s.meta}>{e.muscle} · {e.equipment}</Text><Text style={s.tutorialLink}>View photo tutorial →</Text></View></Pressable>
        <Pressable style={s.addExerciseButton} onPress={()=>{setTutorialId(e.id);setScreen("tutorial");}}><Text style={s.addExerciseText}>View exercise</Text></Pressable>
      </View>)}</View>
      <View style={s.sectionHead}><View><Text style={s.section}>Your programs</Text><Text style={s.meta}>{programs.length} programs · {totalExercises} exercises saved</Text></View></View>
      {programs.length===0?<View style={s.emptyCard}><Text style={s.folderIcon}>▰</Text><Text style={s.exercise}>No programs yet</Text><Text style={s.meta}>Create a program to organise routines like Push Day, Pull Day or Leg Day.</Text></View>:programs.map(p=><Pressable key={p.id} style={s.programRow} onPress={()=>{setSelectedProgram(p.id);setScreen("program");}}><Text style={s.folderIcon}>📁</Text><View style={{flex:1}}><Text style={s.exercise}>{p.name}</Text><Text style={s.meta}>{p.routines.length} routines</Text></View><Text style={s.chevron}>›</Text></Pressable>)}
      <Text style={s.credit}>Exercise images and movement references: Free Exercise DB (Unlicense).</Text>
    </>:null}
    {screen==="createProgram"?<View style={s.panel}>
      <Pressable onPress={()=>setScreen("home")}><Text style={s.back}>← Back to exercises</Text></Pressable><Text style={s.section}>Create a program</Text><Text style={s.meta}>A program is your folder. Add separate workout routines inside it.</Text>
      <Text style={s.fieldLabel}>PROGRAM NAME</Text><TextInput value={programName} onChangeText={setProgramName} placeholder="e.g. My Muscle Building Plan" placeholderTextColor={colors.muted} style={s.search}/>
      <View style={s.examplePills}>{["Push / Pull / Legs","Full Body","Strength Plan"].map(x=><Pressable key={x} style={s.chip} onPress={()=>setProgramName(x)}><Text style={s.chipText}>{x}</Text></Pressable>)}</View>
      <Pressable disabled={!programName.trim()} style={[s.primary,!programName.trim()&&s.disabled]} onPress={createProgram}><Text style={s.primaryText}>Create program folder</Text></Pressable>
    </View>:null}
    {screen==="program"&&selected?<View style={s.panel}>
      <Pressable onPress={()=>setScreen("home")}><Text style={s.back}>← All workouts</Text></Pressable>
      <View style={s.programHero}><Text style={s.folderLarge}>📁</Text><View style={{flex:1}}><Text style={s.eyebrowLight}>WORKOUT PROGRAM</Text><Text style={s.programTitle}>{selected.name}</Text><Text style={s.heroText}>{selected.routines.length} routines inside this program</Text></View></View>
      <View style={s.sectionHead}><Text style={s.section}>Workout routines</Text><Pressable style={s.smallPrimary} onPress={goCreateRoutine}><Text style={s.smallPrimaryText}>＋ Add routine</Text></Pressable></View>
      {selected.routines.length===0?<View style={s.emptyCard}><Text style={s.folderIcon}>＋</Text><Text style={s.exercise}>This program is empty</Text><Text style={s.meta}>Add a routine, choose a body part, then add exercises and sets.</Text><Pressable style={s.primary} onPress={goCreateRoutine}><Text style={s.primaryText}>Create first routine</Text></Pressable></View>:selected.routines.map(r=><View key={r.id} style={s.routineCard}><View style={s.rowBetween}><View style={{flex:1}}><Text style={s.exercise}>{r.name}</Text><Text style={s.meta}>{r.exercises.length} exercises</Text></View><Text style={s.meta}>Tap an exercise to view its tutorial</Text></View>{r.exercises.map(e=><Pressable key={e.id} style={s.savedExercise} onPress={()=>{setTutorialId(e.id);setScreen("tutorial");}}><Text style={s.exercise}>{e.name}</Text><Text style={s.meta}>{e.sets.length} sets · {e.muscle} · View tutorial →</Text></Pressable>)}</View>)}
    </View>:null}
    {screen==="createRoutine"?<View style={s.panel}>
      <Pressable onPress={()=>setScreen("program")}><Text style={s.back}>← Back to {selected?.name||"program"}</Text></Pressable><Text style={s.section}>Build workout routine</Text><Text style={s.meta}>Name this workout, select a body part and add exercises.</Text>
      <Text style={s.fieldLabel}>ROUTINE NAME</Text><TextInput value={routineName} onChangeText={setRoutineName} placeholder="e.g. Chest & Triceps" placeholderTextColor={colors.muted} style={s.search}/>
      <View style={s.rowBetween}><View><Text style={s.section}>Your exercises</Text><Text style={s.meta}>{draft.length} selected · edit sets here</Text></View><Pressable disabled={!routineName.trim()||draft.length===0} style={[s.smallPrimary,(!routineName.trim()||draft.length===0)&&s.disabled]} onPress={saveRoutine}><Text style={s.smallPrimaryText}>Save routine</Text></Pressable></View>
      {draft.length===0?<Text style={s.empty}>Your selected exercises will appear here with their sets. Add exercises below to start building this routine.</Text>:draft.map((e,index)=><View key={e.id} style={s.card}>
        <View style={s.rowBetween}><View style={{flex:1}}><Text style={s.exercise}>{index+1}. {e.name}</Text><Text style={s.meta}>{e.muscle} · {e.equipment}</Text></View><Pressable onPress={()=>setMenuId(menuId===e.id?"":e.id)} style={s.more}><Text style={s.moreText}>•••</Text></Pressable></View>
        {menuId===e.id?<View style={s.menu}>
          <Pressable onPress={()=>{setTutorialId(e.id);setScreen("tutorial");setMenuId("");}}><Text style={s.menuItem}>View tutorial</Text></Pressable>
          <Pressable onPress={()=>setDraft(v=>v.map(x=>x.id===e.id?{...x,sets:[...x.sets,blankSet()]}:x))}><Text style={s.menuItem}>Add a set</Text></Pressable>
          <Pressable onPress={()=>setDraft(v=>v.map(x=>x.id===e.id?{...x,sets:x.sets.length>1?x.sets.slice(0,-1):x.sets}:x))}><Text style={s.menuItem}>Remove last set</Text></Pressable>
          <Pressable onPress={()=>{removeExercise(e.id);setMenuId("");}}><Text style={s.remove}>Remove exercise</Text></Pressable>
        </View>:null}
        <View style={s.setHead}><Text style={s.setNum}>SET</Text><Text style={s.setLabel}>REPS</Text><Text style={s.setLabel}>WEIGHT (KG)</Text><Text style={s.doneLabel}>DONE</Text></View>
        {e.sets.map((set,i)=><View key={i} style={s.setRow}><Text style={s.setNum}>{i+1}</Text><TextInput value={set.reps} onChangeText={v=>updateSet(e.id,i,"reps",v)} keyboardType="number-pad" placeholder="Reps" placeholderTextColor={colors.muted} style={s.setInput}/><TextInput value={set.kg} onChangeText={v=>updateSet(e.id,i,"kg",v)} keyboardType="decimal-pad" placeholder="kg" placeholderTextColor={colors.muted} style={s.setInput}/><Pressable onPress={()=>updateSet(e.id,i,"done",!set.done)} style={[s.doneButton,set.done&&s.doneOn]}><Text style={[s.doneText,set.done&&s.doneTextOn]}>{set.done?"✓":"○"}</Text></Pressable></View>)}
        <Pressable onPress={()=>setDraft(v=>v.map(x=>x.id===e.id?{...x,sets:[...x.sets,blankSet()]}:x))}><Text style={s.addSet}>＋ Add set</Text></Pressable>
      </View>)}
      <View style={s.rowBetween}><Text style={s.section}>Add exercises</Text><Text style={s.meta}>Choose a body part below</Text></View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filters}>{bodyParts.map(x=><Pressable key={x} onPress={()=>setFilter(x)} style={[s.chip,filter===x&&s.chipOn]}><Text style={[s.chipText,filter===x&&s.chipTextOn]}>{x}</Text></Pressable>)}</ScrollView>
      <TextInput value={search} onChangeText={setSearch} placeholder="Find an exercise..." placeholderTextColor={colors.muted} style={s.search}/>
      {visible.map(e=><View key={e.id} style={s.pickRow}><Image source={{uri:e.image}} style={s.thumb}/><View style={{flex:1}}><Text style={s.exercise}>{e.name}</Text><Text style={s.meta}>{e.muscle} · {e.equipment}</Text><Pressable onPress={()=>{setTutorialId(e.id);setScreen("tutorial");}}><Text style={s.tutorialLink}>Photo tutorial</Text></Pressable></View><Pressable onPress={()=>addToRoutine(e)} style={[s.add,e.id&&draft.some(x=>x.id===e.id)&&s.added]}><Text style={s.addText}>{draft.some(x=>x.id===e.id)?"Added":"＋ Add"}</Text></Pressable></View>)}
      <Pressable disabled={!routineName.trim()||draft.length===0} style={[s.primary,(!routineName.trim()||draft.length===0)&&s.disabled]} onPress={saveRoutine}><Text style={s.primaryText}>Save routine to program</Text></Pressable>
    </View>:null}
    {screen==="tutorial"?<View style={s.panel}>
      <Pressable onPress={()=>setScreen(selectedProgram&&selected?"createRoutine":"home")}><Text style={s.back}>← Back</Text></Pressable>
      <Text style={s.section}>{tutorial.name}</Text><Text style={s.meta}>{tutorial.muscle} · {tutorial.equipment} · {tutorial.level}</Text>
      <View style={s.tutorialImages}><View style={s.tutorialFrame}><Image source={{uri:tutorial.image}} style={s.tutorialImageHalf} resizeMode="contain"/><Text style={s.photoCaption}>START POSITION</Text></View><View style={s.tutorialFrame}><Image source={{uri:tutorial.image.replace("/0.jpg","/1.jpg")}} style={s.tutorialImageHalf} resizeMode="contain"/><Text style={s.photoCaption}>MOVEMENT</Text></View></View>
      <Text style={s.section}>How to perform</Text>
      {tutorial.steps.map((step,i)=><View key={i} style={s.stepRow}><Text style={s.stepNumber}>{i+1}</Text><Text style={s.stepText}>{step}</Text></View>)}
      <View style={s.tipBox}><Text style={s.tipTitle}>FORM TIP</Text><Text style={s.tipText}>{tutorial.tips}</Text></View>
      <Text style={s.disclaimer}>Use a controlled range of motion and stop if you feel pain. Ask a qualified trainer to check your form when learning a new movement.</Text>
      {selectedProgram&&selected?<Pressable style={s.primary} onPress={()=>{addToRoutine(tutorial);setScreen("createRoutine");}}><Text style={s.primaryText}>＋ Add to routine</Text></Pressable>:<Pressable style={s.primary} onPress={()=>setScreen("home")}><Text style={s.primaryText}>Back to exercise library</Text></Pressable>}
    </View>:null}
    {toast?<View style={s.toast}><Text style={s.toastText}>{toast}</Text></View>:null}
    <Text style={s.localNote}>Programs and routines are currently saved in this screen's local state only. Account sync will be connected after authentication and database setup.</Text>
  </ScrollView>;
}

const s=StyleSheet.create({
 page:{flex:1,backgroundColor:colors.background},content:{padding:spacing.lg,paddingBottom:48,gap:14,maxWidth:900,width:"100%",alignSelf:"center"},
 header:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginTop:spacing.sm,marginBottom:3},eyebrow:{color:colors.muted,fontSize:10,fontWeight:"800",letterSpacing:1.2},title:{color:colors.text,fontSize:30,fontWeight:"800",marginTop:4},headerIcon:{fontSize:25,color:colors.primary,backgroundColor:colors.lilac,overflow:"hidden",borderRadius:15,padding:10},
 hero:{backgroundColor:colors.ink,borderRadius:radius.xl,padding:20,gap:8},eyebrowLight:{color:"#D8D1F4",fontSize:10,fontWeight:"800",letterSpacing:1},heroTitle:{color:"#FFF",fontSize:25,fontWeight:"800",marginTop:5},heroText:{color:"#D8D1F4",fontSize:12,lineHeight:18,marginTop:5},
 sectionHead:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:8},section:{color:colors.text,fontSize:17,fontWeight:"800"},meta:{color:colors.muted,fontSize:10,marginTop:3,lineHeight:15},smallPrimary:{backgroundColor:colors.primary,borderRadius:10,paddingHorizontal:12,paddingVertical:10},smallPrimaryText:{color:"#FFF",fontSize:11,fontWeight:"800"},
 search:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:11,padding:12,color:colors.text,fontSize:13},filters:{flexDirection:"row",gap:7,paddingVertical:2},chip:{paddingHorizontal:12,paddingVertical:8,borderWidth:1,borderColor:colors.border,borderRadius:20,backgroundColor:colors.surface},chipOn:{backgroundColor:colors.lilac,borderColor:colors.primary},chipText:{color:colors.muted,fontSize:11,fontWeight:"700"},chipTextOn:{color:colors.primary},
 libraryGrid:{flexDirection:"row",flexWrap:"wrap",gap:10},exerciseCard:{width:"48.5%",flexGrow:1,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:radius.lg,overflow:"hidden"},exerciseImage:{width:"100%",height:128,backgroundColor:colors.surfaceMuted},exerciseInfo:{padding:10,minHeight:75},exercise:{color:colors.text,fontSize:12,fontWeight:"800"},tutorialLink:{color:colors.primary,fontSize:10,fontWeight:"800",marginTop:6},addExerciseButton:{borderTopWidth:1,borderTopColor:colors.border,padding:10,alignItems:"center"},addExerciseText:{color:colors.primary,fontSize:11,fontWeight:"800"},
 emptyCard:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:radius.lg,padding:18,alignItems:"center",gap:7},empty:{backgroundColor:colors.surfaceMuted,borderRadius:11,padding:13,color:colors.muted,fontSize:11,lineHeight:17},folderIcon:{fontSize:24,marginBottom:3},programRow:{flexDirection:"row",alignItems:"center",gap:12,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:13,padding:14},chevron:{fontSize:25,color:colors.muted},
 panel:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:radius.xl,padding:15,gap:13},back:{color:colors.primary,fontSize:12,fontWeight:"800",paddingVertical:4},fieldLabel:{color:colors.muted,fontSize:9,fontWeight:"800",letterSpacing:1,marginTop:4},examplePills:{flexDirection:"row",flexWrap:"wrap",gap:7},primary:{backgroundColor:colors.primary,padding:14,borderRadius:12,alignItems:"center"},primaryText:{color:"#FFF",fontWeight:"800",fontSize:12},disabled:{opacity:0.45},
 programHero:{backgroundColor:colors.ink,borderRadius:15,padding:16,flexDirection:"row",alignItems:"center",gap:13},folderLarge:{fontSize:36},programTitle:{color:"#FFF",fontSize:20,fontWeight:"800",marginTop:4},routineCard:{borderWidth:1,borderColor:colors.border,borderRadius:13,padding:13,gap:9},rowBetween:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:8},savedExercise:{borderTopWidth:1,borderTopColor:colors.border,paddingTop:8},
 pickRow:{flexDirection:"row",alignItems:"center",gap:10,paddingVertical:9,borderBottomWidth:1,borderBottomColor:colors.border},thumb:{width:58,height:58,borderRadius:9,backgroundColor:colors.surfaceMuted},add:{backgroundColor:colors.lilac,paddingHorizontal:11,paddingVertical:8,borderRadius:9},added:{backgroundColor:colors.surfaceMuted},addText:{color:colors.primary,fontSize:10,fontWeight:"800"},
 card:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:13,padding:12,gap:10},more:{paddingHorizontal:10,paddingVertical:7,backgroundColor:colors.surfaceMuted,borderRadius:8},moreText:{color:colors.text,fontWeight:"900",fontSize:12},menu:{backgroundColor:colors.surfaceMuted,borderRadius:9,padding:10,gap:10},menuItem:{color:colors.primary,fontSize:11,fontWeight:"700"},remove:{color:"#B45A64",fontSize:11,fontWeight:"800"},
 setHead:{flexDirection:"row",alignItems:"center",gap:6},setNum:{width:30,color:colors.muted,fontSize:10,fontWeight:"800"},setLabel:{flex:1,color:colors.muted,fontSize:9,fontWeight:"800"},doneLabel:{width:42,textAlign:"center",color:colors.muted,fontSize:9,fontWeight:"800"},setRow:{flexDirection:"row",alignItems:"center",gap:8},setInput:{flex:1,minWidth:64,textAlign:"center",backgroundColor:colors.background,borderWidth:1,borderColor:colors.border,borderRadius:8,padding:9,color:colors.text,fontSize:12},doneButton:{width:42,height:38,flexShrink:0,borderWidth:1,borderColor:colors.border,borderRadius:8,alignItems:"center",justifyContent:"center"},doneOn:{backgroundColor:colors.mint,borderColor:"#A8D9C0"},doneText:{color:colors.muted,fontSize:15},doneTextOn:{color:"#24764D",fontWeight:"800"},addSet:{color:colors.primary,fontSize:11,fontWeight:"800",paddingVertical:4},
 tutorialImages:{flexDirection:"row",gap:8},tutorialFrame:{flex:1,backgroundColor:colors.surfaceMuted,borderRadius:12,overflow:"hidden"},tutorialImageHalf:{width:"100%",height:170},photoCaption:{color:colors.muted,fontSize:8,fontWeight:"900",textAlign:"center",paddingBottom:8,letterSpacing:0.6},stepRow:{flexDirection:"row",alignItems:"flex-start",gap:10},stepNumber:{width:24,height:24,textAlign:"center",textAlignVertical:"center",overflow:"hidden",borderRadius:12,backgroundColor:colors.lilac,color:colors.primary,fontSize:11,fontWeight:"800",paddingTop:4},stepText:{flex:1,color:colors.text,fontSize:12,lineHeight:18,paddingTop:2},tipBox:{backgroundColor:colors.lilac,borderRadius:12,padding:13,gap:5},tipTitle:{color:colors.primary,fontSize:9,fontWeight:"900",letterSpacing:1},tipText:{color:colors.text,fontSize:11,lineHeight:17},disclaimer:{color:colors.muted,fontSize:10,lineHeight:15},
 toast:{position:"absolute",alignSelf:"center",bottom:18,backgroundColor:colors.ink,paddingHorizontal:16,paddingVertical:10,borderRadius:20},toastText:{color:"#FFF",fontSize:11,fontWeight:"700"},credit:{color:colors.muted,fontSize:9,textAlign:"center",marginTop:3},localNote:{color:colors.muted,fontSize:9,lineHeight:14,textAlign:"center",marginTop:5}
});
