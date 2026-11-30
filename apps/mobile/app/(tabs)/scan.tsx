import { StyleSheet, Text, View } from "react-native";
import { colors } from "@/theme/colors";
export default function ScanScreen() {
  return <View style={s.page}><Text style={s.eyebrow}>SMART FOOD SCANNER</Text><Text style={s.title}>What are we scanning?</Text><Text style={s.body}>One camera will support food photos, automatic barcodes and nutrition labels.</Text><View style={s.card}><Text style={s.icon}>◎</Text><Text style={s.cardTitle}>Camera integration comes next</Text><Text style={s.body}>Food-photo recognition is not connected yet. Barcode data comes from Open Food Facts, and label OCR requires verification.</Text></View></View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:colors.background,padding:24,gap:12},eyebrow:{color:colors.muted,fontSize:11,fontWeight:"800",letterSpacing:1},title:{color:colors.text,fontSize:27,fontWeight:"800"},body:{color:colors.muted,fontSize:14,lineHeight:21},card:{marginTop:20,backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1,borderRadius:20,padding:24,alignItems:"center",gap:10},icon:{fontSize:40,color:colors.primary},cardTitle:{fontSize:17,fontWeight:"800",color:colors.text,textAlign:"center"}});
