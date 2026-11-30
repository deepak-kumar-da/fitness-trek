import { StyleSheet, Text, View } from "react-native";
import { colors } from "@/theme/colors";
export default function RecipesScreen() {
  return <View style={s.page}><Text style={s.eyebrow}>DISCOVER</Text><Text style={s.title}>Recipes</Text><Text style={s.body}>Find meals, check nutrition and save your favourites.</Text><View style={s.card}><Text style={s.icon}>♡</Text><Text style={s.cardTitle}>Your recipe collection is coming</Text><Text style={s.body}>Recipe search, dietary filters and smart meal building will live here.</Text></View></View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:colors.background,padding:24,gap:12},eyebrow:{color:colors.muted,fontSize:11,fontWeight:"800",letterSpacing:1},title:{color:colors.text,fontSize:27,fontWeight:"800"},body:{color:colors.muted,fontSize:14,lineHeight:21},card:{marginTop:20,backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1,borderRadius:20,padding:24,alignItems:"center",gap:10},icon:{fontSize:38,color:colors.primary},cardTitle:{fontSize:17,fontWeight:"800",color:colors.text}});
