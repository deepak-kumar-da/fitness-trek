import { useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { colors, radius, spacing } from "@/theme/colors";

type Muscle = "Chest" | "Back" | "Biceps" | "Triceps" | "Shoulders" | "Abs" | "Legs" | "Glutes" | "Forearms" | "Calves";
type Exercise = { id: string; name: string; muscle: Muscle; equipment: string; level: string; image: string; steps: string[]; tips: string };
type SetRow = { reps: string; kg: string; done: boolean };
type RoutineExercise = Exercise & { sets: SetRow[] };
type Routine = { id: string; name: string; exercises: RoutineExercise[] };
type Program = { id: string; name: string; routines: Routine[] };

const imageBase = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/";
const PROGRAMS_STORAGE_KEY = "fitnesstrek.workout-programs.v1";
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
  { id:"wrist",name:"Wrist Curl",muscle:"Forearms",equipment:"Dumbbell",level:"Beginner",image:imageBase+"Wrist_Curls/0.jpg",steps:["Sit and rest forearms on thighs or a bench.","Hold dumbbells with palms facing up.","Curl wrists upward without lifting forearms.","Lower slowly to the starting position."],tips:"Use a light load and keep the movement at the wrist." },
  { id:"pushup",name:"Push-Up",muscle:"Chest",equipment:"Bodyweight",level:"Beginner",image:imageBase+"Pushups/0.jpg",steps:["Start in a high plank with hands just wider than shoulders.","Keep your body in a straight line.","Lower your chest under control.","Push the floor away to return."],tips:"Use an incline if you cannot maintain a straight body line." },
  { id:"crossover",name:"Cable Crossover",muscle:"Chest",equipment:"Cable machine",level:"Intermediate",image:imageBase+"Cable_Crossover/0.jpg",steps:["Stand between two cable pulleys.","Step forward slightly with a soft bend in elbows.","Bring hands together in front of your chest.","Open arms slowly without overstretching."],tips:"Keep the movement controlled and avoid shrugging." },
  { id:"bentrow",name:"Bent-Over Barbell Row",muscle:"Back",equipment:"Barbell",level:"Intermediate",image:imageBase+"Bent_Over_Barbell_Row/0.jpg",steps:["Hinge at the hips with a neutral spine.","Hold the bar just outside your knees.","Pull toward your lower ribs.","Lower the bar slowly."],tips:"Keep your torso stable; do not jerk the weight." },
  { id:"facepull",name:"Cable Face Pull",muscle:"Shoulders",equipment:"Cable · Rope",level:"Beginner",image:imageBase+"Face_Pull/0.jpg",steps:["Set a rope attachment around face height.","Pull the rope toward your face with elbows high.","Separate the rope ends as you pull.","Return slowly."],tips:"Use a light load and avoid leaning back." },
  { id:"ezcurl",name:"EZ-Bar Curl",muscle:"Biceps",equipment:"EZ bar",level:"Beginner",image:imageBase+"EZ-Bar_Curl/0.jpg",steps:["Hold the EZ bar with a comfortable grip.","Keep elbows close to your sides.","Curl toward your shoulders.","Lower slowly."],tips:"Avoid swinging your back to lift the bar." },
  { id:"arnold",name:"Arnold Press",muscle:"Shoulders",equipment:"Dumbbells",level:"Intermediate",image:imageBase+"Arnold_Dumbbell_Press/0.jpg",steps:["Start seated with dumbbells in front of shoulders.","Rotate palms outward as you press overhead.","Finish with arms extended comfortably.","Reverse the motion slowly."],tips:"Use a manageable weight and avoid arching your back." },
  { id:"legextension",name:"Leg Extension",muscle:"Legs",equipment:"Leg extension machine",level:"Beginner",image:imageBase+"Leg_Extensions/0.jpg",steps:["Align knees with the machine pivot.","Place the pad above your ankles.","Extend knees smoothly.","Lower slowly without letting the stack slam."],tips:"Use a comfortable range and avoid snapping knees straight." },
  { id:"lunge",name:"Dumbbell Lunge",muscle:"Legs",equipment:"Dumbbells",level:"Beginner",image:imageBase+"Dumbbell_Lunges/0.jpg",steps:["Stand tall holding light dumbbells.","Step forward and lower under control.","Keep the front knee tracking with toes.","Push through the front foot to return."],tips:"Start with bodyweight until balance feels steady." },
  { id:"rdl",name:"Romanian Deadlift",muscle:"Legs",equipment:"Dumbbells or barbell",level:"Intermediate",image:imageBase+"Romanian_Deadlift/0.jpg",steps:["Stand tall holding weights in front of thighs.","Hinge hips backward with knees softly bent.","Lower weights along your legs with a neutral back.","Drive hips forward to stand."],tips:"This is a hip hinge, not a deep squat." },
  { id:"hangingraise",name:"Hanging Knee Raise",muscle:"Abs",equipment:"Pull-up bar",level:"Intermediate",image:imageBase+"Hanging_Knee_Raises/0.jpg",steps:["Hang from a secure bar with shoulders engaged.","Brace your abdomen.","Raise knees toward your chest without swinging.","Lower slowly."],tips:"Use a captain's chair variation if hanging is uncomfortable." },
  { id:"seatedcalf",name:"Seated Calf Raise",muscle:"Calves",equipment:"Seated calf machine",level:"Beginner",image:imageBase+"Seated_Calf_Raises/0.jpg",steps:["Sit with balls of feet on the platform.","Lower heels to a comfortable stretch.","Raise heels as high as you can control.","Pause and lower slowly."],tips:"Avoid bouncing at the bottom." },
  { id:"inclinebench",name:"Incline Barbell Bench Press",muscle:"Chest",equipment:"Barbell · Incline bench",level:"Intermediate",image:imageBase+"Incline_Bench_Press/0.jpg",steps:["Set a low incline and position yourself under the bar.","Grip slightly wider than shoulders and unrack safely.","Lower toward the upper chest with control.","Press up without bouncing."],tips:"Keep shoulder blades stable and use a spotter." },
  { id:"declinebench",name:"Decline Barbell Bench Press",muscle:"Chest",equipment:"Barbell · Decline bench",level:"Intermediate",image:imageBase+"Decline_Bench_Press/0.jpg",steps:["Secure your legs on the decline bench.","Grip the bar evenly and unrack with control.","Lower toward the lower chest.","Press back to the start."],tips:"Use a spotter and avoid an excessive range." },
  { id:"machinechest",name:"Machine Chest Press",muscle:"Chest",equipment:"Chest press machine",level:"Beginner",image:imageBase+"Chest_Press/0.jpg",steps:["Adjust the seat so handles align with mid-chest.","Set shoulders against the pad.","Press handles forward smoothly.","Return slowly."],tips:"Keep wrists straight and shoulders down." },
  { id:"pecdeck",name:"Pec Deck Fly",muscle:"Chest",equipment:"Pec deck machine",level:"Beginner",image:imageBase+"Butterfly/0.jpg",steps:["Adjust the seat so elbows align with chest.","Place forearms on pads.","Bring arms together in front of your chest.","Open slowly."],tips:"Keep a soft bend in elbows and avoid overstretching." },
  { id:"dips",name:"Chest Dips",muscle:"Chest",equipment:"Dip station",level:"Intermediate",image:imageBase+"Dips_-_Chest_Version/0.jpg",steps:["Grip parallel bars and support your body.","Lean slightly forward.","Lower under control.","Press back up."],tips:"Use an assisted dip machine if needed." },
  { id:"deadlift",name:"Conventional Deadlift",muscle:"Back",equipment:"Barbell",level:"Advanced",image:imageBase+"Barbell_Deadlift/0.jpg",steps:["Stand with bar over mid-foot.","Hinge down and grip outside your legs.","Brace, push the floor away and stand tall.","Lower with control."],tips:"Learn the hip hinge with light loads and trainer guidance." },
  { id:"tbar",name:"T-Bar Row",muscle:"Back",equipment:"T-bar row machine",level:"Intermediate",image:imageBase+"T-Bar_Row/0.jpg",steps:["Set your stance and brace your torso.","Hold handles with arms extended.","Pull toward your torso.","Lower slowly."],tips:"Keep your spine neutral." },
  { id:"onearmrow",name:"Single-Arm Dumbbell Row",muscle:"Back",equipment:"Dumbbell · Bench",level:"Beginner",image:imageBase+"Dumbbell_Row/0.jpg",steps:["Support one hand on a bench.","Keep your back flat and hold a dumbbell.","Pull toward your hip.","Lower with control and switch sides."],tips:"Avoid twisting your torso." },
  { id:"closepulldown",name:"Close-Grip Lat Pulldown",muscle:"Back",equipment:"Cable machine",level:"Beginner",image:imageBase+"Close-Grip_Lat_Pulldown/0.jpg",steps:["Attach close-grip handle and sit securely.","Start with arms extended.","Pull toward upper chest.","Return slowly."],tips:"Keep chest lifted and torso steady." },
  { id:"cablepullover",name:"Straight-Arm Cable Pulldown",muscle:"Back",equipment:"Cable machine",level:"Intermediate",image:imageBase+"Straight_Arm_Pulldown/0.jpg",steps:["Face a high cable with arms extended.","Keep elbows softly bent.","Pull bar toward thighs.","Return slowly."],tips:"Keep your torso still." },
  { id:"shrug",name:"Dumbbell Shrug",muscle:"Shoulders",equipment:"Dumbbells",level:"Beginner",image:imageBase+"Dumbbell_Shrug/0.jpg",steps:["Stand tall holding dumbbells at your sides.","Raise shoulders toward ears.","Pause briefly.","Lower slowly."],tips:"Do not roll shoulders or swing weights." },
  { id:"frontraise",name:"Dumbbell Front Raise",muscle:"Shoulders",equipment:"Dumbbells",level:"Beginner",image:imageBase+"Front_Dumbbell_Raise/0.jpg",steps:["Stand with dumbbells in front of thighs.","Raise arms to shoulder height.","Pause without leaning back.","Lower slowly."],tips:"Use light weights and keep ribs down." },
  { id:"uprightrow",name:"Cable Upright Row",muscle:"Shoulders",equipment:"Cable machine",level:"Intermediate",image:imageBase+"Upright_Cable_Row/0.jpg",steps:["Hold cable attachment in front of thighs.","Pull upward with elbows leading comfortably.","Stop around lower chest height.","Lower slowly."],tips:"Use a pain-free range." },
  { id:"concentration",name:"Concentration Curl",muscle:"Biceps",equipment:"Dumbbell · Bench",level:"Beginner",image:imageBase+"Concentration_Curls/0.jpg",steps:["Sit and brace upper arm against inner thigh.","Start with arm extended comfortably.","Curl toward shoulder.","Lower slowly and switch arms."],tips:"Avoid swinging." },
  { id:"preacher",name:"Preacher Curl",muscle:"Biceps",equipment:"Preacher bench · EZ bar",level:"Beginner",image:imageBase+"Preacher_Curl/0.jpg",steps:["Set upper arms against preacher pad.","Grip the bar comfortably.","Curl toward shoulders.","Lower with control."],tips:"Do not bounce at the bottom." },
  { id:"cablecurl",name:"Cable Biceps Curl",muscle:"Biceps",equipment:"Cable machine",level:"Beginner",image:imageBase+"Cable_Curl/0.jpg",steps:["Stand facing a low cable.","Keep elbows close to sides.","Curl handle toward shoulders.","Lower slowly."],tips:"Keep your torso still." },
  { id:"skullcrusher",name:"Lying Triceps Extension",muscle:"Triceps",equipment:"EZ bar · Bench",level:"Intermediate",image:imageBase+"EZ-Bar_Skullcrusher/0.jpg",steps:["Lie on a bench holding EZ bar above chest.","Keep upper arms steady.","Bend elbows to lower bar carefully.","Extend elbows to return."],tips:"Start light and keep wrists comfortable." },
  { id:"kickback",name:"Dumbbell Triceps Kickback",muscle:"Triceps",equipment:"Dumbbells",level:"Beginner",image:imageBase+"Triceps_Kickback/0.jpg",steps:["Hinge forward with a flat back.","Keep upper arms close to torso.","Straighten elbows backward.","Return slowly."],tips:"Keep upper arms still." },
  { id:"closepushup",name:"Close-Grip Push-Up",muscle:"Triceps",equipment:"Bodyweight",level:"Beginner",image:imageBase+"Close_Grip_Push-Up/0.jpg",steps:["Set hands slightly narrower than shoulders.","Brace in a straight line.","Lower chest with elbows near torso.","Push back up."],tips:"Elevate hands to make it easier." },
  { id:"goblet",name:"Goblet Squat",muscle:"Legs",equipment:"Dumbbell or kettlebell",level:"Beginner",image:imageBase+"Goblet_Squat/0.jpg",steps:["Hold dumbbell close to chest.","Stand with feet around shoulder width.","Squat while keeping chest lifted.","Drive through feet to stand."],tips:"Keep knees tracking with toes." },
  { id:"split",name:"Bulgarian Split Squat",muscle:"Legs",equipment:"Dumbbells · Bench",level:"Intermediate",image:imageBase+"Bulgarian_Split_Squat/0.jpg",steps:["Place rear foot on a stable bench.","Set front foot for balance.","Lower hips under control.","Push through front foot and switch sides."],tips:"Start with bodyweight." },
  { id:"hack",name:"Hack Squat",muscle:"Legs",equipment:"Hack squat machine",level:"Intermediate",image:imageBase+"Hack_Squat/0.jpg",steps:["Set shoulders under pads and feet on platform.","Release safety handles.","Lower to a comfortable depth.","Press through feet to return."],tips:"Keep back against pad." },
  { id:"goodmorning",name:"Good Morning",muscle:"Legs",equipment:"Light barbell",level:"Intermediate",image:imageBase+"Good_Morning/0.jpg",steps:["Position a light bar across upper back.","Unlock knees and brace core.","Hinge hips backward with neutral spine.","Drive hips forward to stand."],tips:"Learn with very light resistance." },
  { id:"glutebridge",name:"Glute Bridge",muscle:"Glutes",equipment:"Mat · Optional weight",level:"Beginner",image:imageBase+"Glute_Bridge/0.jpg",steps:["Lie on back with knees bent.","Brace abdomen and press through feet.","Lift hips until body aligns.","Lower slowly."],tips:"Avoid arching your lower back." },
  { id:"kickbackglute",name:"Cable Glute Kickback",muscle:"Glutes",equipment:"Cable · Ankle strap",level:"Beginner",image:imageBase+"Glute_Kickback/0.jpg",steps:["Attach ankle strap to low cable.","Hold machine for balance.","Extend leg backward.","Return slowly and switch sides."],tips:"Keep hips square." },
  { id:"sideplank",name:"Side Plank",muscle:"Abs",equipment:"Mat",level:"Beginner",image:imageBase+"Side_Plank/0.jpg",steps:["Lie on side with elbow below shoulder.","Lift hips into a straight line.","Brace core and breathe steadily.","Lower and switch sides."],tips:"Bend knees for an easier variation." },
  { id:"reversecrunch",name:"Reverse Crunch",muscle:"Abs",equipment:"Mat",level:"Beginner",image:imageBase+"Reverse_Crunch/0.jpg",steps:["Lie on back with knees bent.","Bring knees toward chest.","Curl hips slightly off floor.","Lower slowly."],tips:"Avoid momentum." },
  { id:"bicycle",name:"Bicycle Crunch",muscle:"Abs",equipment:"Mat",level:"Beginner",image:imageBase+"Bicycle_Crunch/0.jpg",steps:["Lie on back with hands lightly by head.","Bring opposite elbow toward knee.","Extend other leg.","Alternate sides slowly."],tips:"Do not pull on your neck." },
  { id:"backextension",name:"Back Extension",muscle:"Back",equipment:"Back extension bench",level:"Beginner",image:imageBase+"Back_Extensions/0.jpg",steps:["Set pad just below hip crease.","Brace and hinge forward.","Raise torso until aligned with legs.","Lower slowly."],tips:"Do not hyperextend your back." },
  { id:"reversefly",name:"Reverse Dumbbell Fly",muscle:"Shoulders",equipment:"Dumbbells",level:"Intermediate",image:imageBase+"Bent_Over_Reverse_Fly/0.jpg",steps:["Hinge forward with neutral spine.","Let dumbbells hang below shoulders.","Raise arms out to sides.","Lower slowly."],tips:"Use light weights and avoid shrugging."}
];
const bodyParts = ["All","Chest","Back","Biceps","Triceps","Shoulders","Abs","Legs","Glutes","Forearms","Calves"];
const muscleDescription = (e: Exercise) => {
  const details: Record<Muscle,string> = {
    Chest:"Main: chest (pectoralis major). Also works the front shoulders and triceps.",
    Back:"Main: lats and mid-back. Also works biceps, rear shoulders and spinal stabilisers.",
    Biceps:"Main: biceps. Also works brachialis and forearm muscles.",
    Triceps:"Main: triceps at the back of the upper arm. Also uses shoulder stabilisers.",
    Shoulders:"Main: deltoids (front, side or rear depending on the movement). Also uses traps and rotator-cuff stabilisers.",
    Abs:"Main: abdominal muscles. Also works obliques and deep core stabilisers.",
    Legs:"Main: quads, hamstrings or adductors depending on the movement. Also works glutes and calves.",
    Glutes:"Main: gluteus maximus. Also works gluteus medius, hamstrings and core.",
    Forearms:"Main: forearm and wrist muscles. Also trains grip and finger flexors.",
    Calves:"Main: gastrocnemius and soleus. Also uses foot and ankle stabilisers."
  };
  return details[e.muscle];
};
const blankSet = (): SetRow => ({ reps:"", kg:"", done:false });
const uid = () => Math.random().toString(36).slice(2,9);

export default function WorkoutsScreen() {
  const [programs,setPrograms] = useState<Program[]>([]);
  const [programsLoaded,setProgramsLoaded] = useState(false);
  const [storageError,setStorageError] = useState(false);
  const [screen,setScreen] = useState<"home"|"createProgram"|"program"|"createRoutine"|"tutorial">("home");
  const [programName,setProgramName] = useState("");
  const [programNameDraft,setProgramNameDraft] = useState("");
  const [editingRoutineId,setEditingRoutineId] = useState("");
  const [selectedProgram,setSelectedProgram] = useState("");
  const [filter,setFilter] = useState("All");
  const [search,setSearch] = useState("");
  const [draft,setDraft] = useState<RoutineExercise[]>([]);
  const [tutorialId,setTutorialId] = useState("bench");
  const [menuId,setMenuId] = useState("");
  const [toast,setToast] = useState("");
  const [deleteProgramId,setDeleteProgramId] = useState("");
  const [confirmDeleteId,setConfirmDeleteId] = useState("");
  const [imageErrors,setImageErrors] = useState<string[]>([]);
  useEffect(() => {
    let active = true;
    const loadPrograms = async () => {
      try {
        const saved = await AsyncStorage.getItem(PROGRAMS_STORAGE_KEY);
        if (!active) return;
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) setPrograms(parsed as Program[]);
        }
      } catch (error) {
        console.warn("Could not load saved workout programs", error);
        if (active) setStorageError(true);
      } finally {
        if (active) setProgramsLoaded(true);
      }
    };
    loadPrograms();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!programsLoaded) return;
    AsyncStorage.setItem(PROGRAMS_STORAGE_KEY, JSON.stringify(programs))
      .then(() => setStorageError(false))
      .catch(error => {
        console.warn("Could not save workout programs", error);
        setStorageError(true);
      });
  }, [programs, programsLoaded]);

  const selected = programs.find(p=>p.id===selectedProgram);
  const tutorial = library.find(e=>e.id===tutorialId) || library[0];
  const visible = useMemo(()=>library.filter(e=>!!e.image&&(filter==="All"||e.muscle===filter)&&e.name.toLowerCase().includes(search.toLowerCase())),[filter,search]);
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
    if(draft.length===0) return;
    const groups=[...new Set(draft.map(e=>e.muscle))];
    const baseName=groups.length<=2?groups.join(" & ")+" Routine":"Mixed Muscle Routine";
    setPrograms(v=>v.map(p=>{
      if(p.id!==selectedProgram) return p;
      if(editingRoutineId) return {...p,routines:p.routines.map(r=>r.id===editingRoutineId?{...r,exercises:draft}:r)};
      const routine={id:uid(),name:baseName+" "+(p.routines.length+1),exercises:draft};
      return {...p,routines:[...p.routines,routine]};
    }));
    setDraft([]); setEditingRoutineId(""); setScreen("program");
  };
  const removeExercise = (id:string) => setDraft(v=>v.filter(e=>e.id!==id));
  const goCreateRoutine = (routine?:Routine) => {setEditingRoutineId(routine?.id||"");setDraft(routine?routine.exercises.map(e=>({...e,sets:e.sets.map(s=>({...s}))})):[]);setFilter("All");setSearch("");setScreen("createRoutine");};
  const saveProgramName = () => {const value=programNameDraft.trim();if(!value||!selectedProgram)return;setPrograms(v=>v.map(p=>p.id===selectedProgram?{...p,name:value}:p));};

  return <ScrollView style={s.page} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
    <View style={s.header}><View><Text style={s.eyebrow}>TRAIN WITH PURPOSE</Text><Text style={s.title}>Workouts</Text></View><Text style={s.headerIcon}>✦</Text></View>
    {screen==="home" ? <>
      <View style={s.hero}><View style={{flex:1}}><Text style={s.eyebrowLight}>BUILD YOUR TRAINING</Text><Text style={s.heroTitle}>Plan every session.</Text><Text style={s.heroText}>Create a program, add routines, then choose exercises with photo tutorials and form guidance.</Text></View></View>
      <View style={s.sectionHead}><View><Text style={s.section}>Your Programs</Text><Text style={s.meta}>{programs.length} programs · {totalExercises} exercises saved</Text></View><Pressable style={s.smallPrimary} onPress={()=>setScreen("createProgram")}><Text style={s.smallPrimaryText}>＋ Create program</Text></Pressable></View>
      <Text style={s.meta}>Hold a program folder to reveal its delete option.</Text>
      {programs.length===0?<View style={s.emptyCard}><Text style={s.folderIcon}>📁</Text><Text style={s.exercise}>No programs yet</Text><Text style={s.meta}>Create your first program, then add workout routines and exercises inside it.</Text><Pressable style={s.primary} onPress={()=>setScreen("createProgram")}><Text style={s.primaryText}>Create your first program</Text></Pressable></View>:programs.map(p=><View key={p.id} style={s.programWrap}>
        <Pressable delayLongPress={450} onLongPress={()=>{setDeleteProgramId(p.id);setConfirmDeleteId("");}} onPress={()=>{if(deleteProgramId!==p.id){setSelectedProgram(p.id);setScreen("program");}}} style={s.programRow}><Text style={s.folderIcon}>📁</Text><View style={{flex:1}}><Text style={s.exercise}>{p.name}</Text><Text style={s.meta}>{p.routines.length} routines · {p.routines.reduce((n,r)=>n+r.exercises.length,0)} exercises</Text></View><Text style={s.chevron}>›</Text></Pressable>
        {deleteProgramId===p.id?<View style={s.deleteBar}>{confirmDeleteId===p.id?<><Text style={s.deletePrompt}>Delete “{p.name}” and its routines?</Text><Pressable style={s.cancelDelete} onPress={()=>{setConfirmDeleteId("");setDeleteProgramId("");}}><Text style={s.cancelDeleteText}>Cancel</Text></Pressable><Pressable style={s.deleteButton} onPress={()=>{setPrograms(v=>v.filter(x=>x.id!==p.id));setDeleteProgramId("");setConfirmDeleteId("");if(selectedProgram===p.id){setSelectedProgram("");setScreen("home");}}}><Text style={s.deleteButtonText}>Confirm delete</Text></Pressable></>:<><Text style={s.deletePrompt}>Program selected</Text><Pressable style={s.deleteButton} onPress={()=>setConfirmDeleteId(p.id)}><Text style={s.deleteButtonText}>Delete</Text></Pressable><Pressable style={s.cancelDelete} onPress={()=>setDeleteProgramId("")}><Text style={s.cancelDeleteText}>Cancel</Text></Pressable></>}</View>:null}
      </View>)}
    </>:null}
    {screen==="createProgram"?<View style={s.panel}>
      <Pressable onPress={()=>setScreen("home")}><Text style={s.back}>← Back to programs</Text></Pressable><Text style={s.section}>Create a program</Text><Text style={s.meta}>A program is your folder. Add separate workout routines inside it.</Text>
      <Text style={s.fieldLabel}>PROGRAM NAME</Text><TextInput value={programName} onChangeText={setProgramName} placeholder="e.g. My Muscle Building Plan" placeholderTextColor={colors.muted} style={s.search}/>
      <View style={s.examplePills}>{["Push / Pull / Legs","Full Body","Strength Plan"].map(x=><Pressable key={x} style={s.chip} onPress={()=>setProgramName(x)}><Text style={s.chipText}>{x}</Text></Pressable>)}</View>
      <Pressable disabled={!programName.trim()} style={[s.primary,!programName.trim()&&s.disabled]} onPress={createProgram}><Text style={s.primaryText}>Create program folder</Text></Pressable>
    </View>:null}
    {screen==="program"&&selected?<View style={s.panel}>
      <Pressable onPress={()=>setScreen("home")}><Text style={s.back}>← All workouts</Text></Pressable>
      <View style={s.programHero}><Text style={s.folderLarge}>📁</Text><View style={{flex:1}}><Text style={s.eyebrowLight}>WORKOUT PROGRAM</Text><TextInput value={programNameDraft||selected.name} onChangeText={setProgramNameDraft} onFocus={()=>setProgramNameDraft(selected.name)} placeholder="Program name" placeholderTextColor="#D8D1F4" style={s.programNameInput}/><Text style={s.heroText}>{selected.routines.length} routines inside this program</Text><Pressable onPress={saveProgramName} style={s.renameButton}><Text style={s.renameButtonText}>Save program name</Text></Pressable></View></View>
      <View style={s.sectionHead}><Text style={s.section}>Workout routines</Text><Pressable style={s.smallPrimary} onPress={goCreateRoutine}><Text style={s.smallPrimaryText}>＋ Add routine</Text></Pressable></View>
      {selected.routines.length===0?<View style={s.emptyCard}><Text style={s.folderIcon}>＋</Text><Text style={s.exercise}>This program is empty</Text><Text style={s.meta}>Add a routine, choose a body part, then add exercises and sets.</Text><Pressable style={s.primary} onPress={goCreateRoutine}><Text style={s.primaryText}>Create first routine</Text></Pressable></View>:selected.routines.map(r=><View key={r.id} style={s.routineCard}><View style={s.rowBetween}><View style={{flex:1}}><Text style={s.exercise}>{r.name}</Text><Text style={s.meta}>{r.exercises.length} exercises</Text></View><Pressable style={s.smallPrimary} onPress={()=>goCreateRoutine(r)}><Text style={s.smallPrimaryText}>Edit routine</Text></Pressable></View>{r.exercises.map(e=><Pressable key={e.id} style={s.savedExercise} onPress={()=>{setTutorialId(e.id);setScreen("tutorial");}}><Text style={s.exercise}>{e.name}</Text><Text style={s.meta}>{e.sets.length} sets · {e.muscle} · View tutorial →</Text></Pressable>)}</View>)}
    </View>:null}
    {screen==="createRoutine"?<View style={s.panel}>
      <Pressable onPress={()=>setScreen("program")}><Text style={s.back}>← Back to {selected?.name||"program"}</Text></Pressable><Text style={s.section}>{editingRoutineId?"Edit workout routine":"Build workout routine"}</Text><Text style={s.meta}>Add, remove or update exercises and sets. Routine names are generated automatically.</Text>
      <View style={s.rowBetween}><View><Text style={s.section}>Your exercises</Text><Text style={s.meta}>{draft.length} selected · edit sets here</Text></View><Pressable disabled={draft.length===0} style={[s.smallPrimary,draft.length===0&&s.disabled]} onPress={saveRoutine}><Text style={s.smallPrimaryText}>Save routine</Text></Pressable></View>
      {draft.length===0?<Text style={s.empty}>Your selected exercises will appear here with their sets. Add exercises below to start building this routine.</Text>:draft.map((e,index)=><View key={e.id} style={s.card}>
        <View style={s.rowBetween}><View style={{flex:1}}><Text style={s.exercise}>{index+1}. {e.name}</Text><Text style={s.meta}>{e.muscle} · {e.equipment}</Text><Text style={s.description}>{muscleDescription(e)}</Text></View><Pressable onPress={()=>setMenuId(menuId===e.id?"":e.id)} style={s.more}><Text style={s.moreText}>•••</Text></Pressable></View>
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
      {visible.map(e=><View key={e.id} style={s.pickRow}><Image source={{uri:e.image}} style={s.thumb} onError={()=>setImageErrors(v=>v.includes(e.id)?v:[...v,e.id])}/><View style={{flex:1}}><Text style={s.exercise}>{e.name}</Text><Text style={s.meta}>{e.muscle} · {e.equipment}</Text><Text style={s.description}>{muscleDescription(e)}</Text><Pressable onPress={()=>{setTutorialId(e.id);setScreen("tutorial");}}><Text style={s.tutorialLink}>Photo tutorial</Text></Pressable></View><Pressable onPress={()=>addToRoutine(e)} style={[s.add,e.id&&draft.some(x=>x.id===e.id)&&s.added]}><Text style={s.addText}>{draft.some(x=>x.id===e.id)?"Added":"＋ Add"}</Text></Pressable></View>)}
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
    <Text style={s.localNote}>{!programsLoaded?"Loading your saved programs…":storageError?"Could not access local storage. Your latest changes may not be saved.":"Programs and routines are saved on this device. Cloud sync across devices will be added later."}</Text>
  </ScrollView>;
}

const s=StyleSheet.create({
 page:{flex:1,backgroundColor:colors.background},content:{padding:spacing.lg,paddingBottom:48,gap:14,maxWidth:900,width:"100%",alignSelf:"center"},
 header:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginTop:spacing.sm,marginBottom:3},eyebrow:{color:colors.muted,fontSize:10,fontWeight:"800",letterSpacing:1.2},title:{color:colors.text,fontSize:30,fontWeight:"800",marginTop:4},headerIcon:{fontSize:25,color:colors.primary,backgroundColor:colors.lilac,overflow:"hidden",borderRadius:15,padding:10},
 hero:{backgroundColor:colors.ink,borderRadius:radius.xl,padding:20,gap:8},eyebrowLight:{color:"#D8D1F4",fontSize:10,fontWeight:"800",letterSpacing:1},heroTitle:{color:"#FFF",fontSize:25,fontWeight:"800",marginTop:5},heroText:{color:"#D8D1F4",fontSize:12,lineHeight:18,marginTop:5},
 sectionHead:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:8},section:{color:colors.text,fontSize:17,fontWeight:"800"},meta:{color:colors.muted,fontSize:10,marginTop:3,lineHeight:15},smallPrimary:{backgroundColor:colors.primary,borderRadius:10,paddingHorizontal:12,paddingVertical:10},smallPrimaryText:{color:"#FFF",fontSize:11,fontWeight:"800"},
 search:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:11,padding:12,color:colors.text,fontSize:13},filters:{flexDirection:"row",gap:7,paddingVertical:2},chip:{paddingHorizontal:12,paddingVertical:8,borderWidth:1,borderColor:colors.border,borderRadius:20,backgroundColor:colors.surface},chipOn:{backgroundColor:colors.lilac,borderColor:colors.primary},chipText:{color:colors.muted,fontSize:11,fontWeight:"700"},chipTextOn:{color:colors.primary},
 libraryGrid:{flexDirection:"row",flexWrap:"wrap",gap:10},exerciseCard:{width:"48.5%",flexGrow:1,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:radius.lg,overflow:"hidden"},exerciseImage:{width:"100%",height:128,backgroundColor:colors.surfaceMuted},exerciseInfo:{padding:10,minHeight:75},exercise:{color:colors.text,fontSize:12,fontWeight:"800"},tutorialLink:{color:colors.primary,fontSize:10,fontWeight:"800",marginTop:6},addExerciseButton:{borderTopWidth:1,borderTopColor:colors.border,padding:10,alignItems:"center"},addExerciseText:{color:colors.primary,fontSize:11,fontWeight:"800"},
 emptyCard:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:radius.lg,padding:18,alignItems:"center",gap:7},empty:{backgroundColor:colors.surfaceMuted,borderRadius:11,padding:13,color:colors.muted,fontSize:11,lineHeight:17},folderIcon:{fontSize:24,marginBottom:3},programWrap:{gap:6},programRow:{flexDirection:"row",alignItems:"center",gap:12,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:13,padding:14},deleteBar:{flexDirection:"row",alignItems:"center",flexWrap:"wrap",gap:8,backgroundColor:colors.surfaceMuted,borderRadius:10,padding:10},deletePrompt:{flex:1,minWidth:130,color:colors.text,fontSize:11,fontWeight:"700"},deleteButton:{backgroundColor:"#B84E5B",paddingHorizontal:12,paddingVertical:8,borderRadius:8},deleteButtonText:{color:"#FFF",fontSize:10,fontWeight:"800"},cancelDelete:{paddingHorizontal:10,paddingVertical:8},cancelDeleteText:{color:colors.muted,fontSize:10,fontWeight:"700"},chevron:{fontSize:25,color:colors.muted},
 panel:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:radius.xl,padding:15,gap:13},back:{color:colors.primary,fontSize:12,fontWeight:"800",paddingVertical:4},fieldLabel:{color:colors.muted,fontSize:9,fontWeight:"800",letterSpacing:1,marginTop:4},examplePills:{flexDirection:"row",flexWrap:"wrap",gap:7},primary:{backgroundColor:colors.primary,padding:14,borderRadius:12,alignItems:"center"},primaryText:{color:"#FFF",fontWeight:"800",fontSize:12},disabled:{opacity:0.45},
 programHero:{backgroundColor:colors.ink,borderRadius:15,padding:16,flexDirection:"row",alignItems:"center",gap:13},programNameInput:{color:"#FFF",fontSize:19,fontWeight:"800",paddingVertical:3,borderBottomWidth:1,borderBottomColor:"#8F83C5"},renameButton:{alignSelf:"flex-start",backgroundColor:"#51477A",paddingHorizontal:10,paddingVertical:6,borderRadius:8,marginTop:6},renameButtonText:{color:"#FFF",fontSize:10,fontWeight:"800"},folderLarge:{fontSize:36},programTitle:{color:"#FFF",fontSize:20,fontWeight:"800",marginTop:4},routineCard:{borderWidth:1,borderColor:colors.border,borderRadius:13,padding:13,gap:9},rowBetween:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:8},savedExercise:{borderTopWidth:1,borderTopColor:colors.border,paddingTop:8},
 pickRow:{flexDirection:"row",alignItems:"center",gap:10,paddingVertical:9,borderBottomWidth:1,borderBottomColor:colors.border},description:{color:colors.muted,fontSize:10,lineHeight:15,marginTop:4},thumb:{width:58,height:58,borderRadius:9,backgroundColor:colors.surfaceMuted},add:{backgroundColor:colors.lilac,paddingHorizontal:11,paddingVertical:8,borderRadius:9},added:{backgroundColor:colors.surfaceMuted},addText:{color:colors.primary,fontSize:10,fontWeight:"800"},
 card:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:13,padding:12,gap:10},more:{paddingHorizontal:10,paddingVertical:7,backgroundColor:colors.surfaceMuted,borderRadius:8},moreText:{color:colors.text,fontWeight:"900",fontSize:12},menu:{backgroundColor:colors.surfaceMuted,borderRadius:9,padding:10,gap:10},menuItem:{color:colors.primary,fontSize:11,fontWeight:"700"},remove:{color:"#B45A64",fontSize:11,fontWeight:"800"},
 setHead:{flexDirection:"row",alignItems:"center",gap:6},setNum:{width:30,color:colors.muted,fontSize:10,fontWeight:"800"},setLabel:{flex:1,color:colors.muted,fontSize:9,fontWeight:"800"},doneLabel:{width:42,textAlign:"center",color:colors.muted,fontSize:9,fontWeight:"800"},setRow:{flexDirection:"row",alignItems:"center",gap:8},setInput:{flex:1,minWidth:64,textAlign:"center",backgroundColor:colors.background,borderWidth:1,borderColor:colors.border,borderRadius:8,padding:9,color:colors.text,fontSize:12},doneButton:{width:42,height:38,flexShrink:0,borderWidth:1,borderColor:colors.border,borderRadius:8,alignItems:"center",justifyContent:"center"},doneOn:{backgroundColor:colors.mint,borderColor:"#A8D9C0"},doneText:{color:colors.muted,fontSize:15},doneTextOn:{color:"#24764D",fontWeight:"800"},addSet:{color:colors.primary,fontSize:11,fontWeight:"800",paddingVertical:4},
 tutorialImages:{flexDirection:"row",gap:8},tutorialFrame:{flex:1,backgroundColor:colors.surfaceMuted,borderRadius:12,overflow:"hidden"},tutorialImageHalf:{width:"100%",height:170},photoCaption:{color:colors.muted,fontSize:8,fontWeight:"900",textAlign:"center",paddingBottom:8,letterSpacing:0.6},stepRow:{flexDirection:"row",alignItems:"flex-start",gap:10},stepNumber:{width:24,height:24,textAlign:"center",textAlignVertical:"center",overflow:"hidden",borderRadius:12,backgroundColor:colors.lilac,color:colors.primary,fontSize:11,fontWeight:"800",paddingTop:4},stepText:{flex:1,color:colors.text,fontSize:12,lineHeight:18,paddingTop:2},tipBox:{backgroundColor:colors.lilac,borderRadius:12,padding:13,gap:5},tipTitle:{color:colors.primary,fontSize:9,fontWeight:"900",letterSpacing:1},tipText:{color:colors.text,fontSize:11,lineHeight:17},disclaimer:{color:colors.muted,fontSize:10,lineHeight:15},
 toast:{position:"absolute",alignSelf:"center",bottom:18,backgroundColor:colors.ink,paddingHorizontal:16,paddingVertical:10,borderRadius:20},toastText:{color:"#FFF",fontSize:11,fontWeight:"700"},credit:{color:colors.muted,fontSize:9,textAlign:"center",marginTop:3},localNote:{color:colors.muted,fontSize:9,lineHeight:14,textAlign:"center",marginTop:5}
});
