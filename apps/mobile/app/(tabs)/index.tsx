import { Link } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { colors, radius, spacing } from "@/theme/colors";

function Metric({ label, tint }: { label: string; tint: string }) {
  return <View style={[styles.metric, { backgroundColor: tint }]}><Text style={styles.metricLabel}>{label}</Text><Text style={styles.metricValue}>— <Text style={styles.unit}>g</Text></Text></View>;
}

export default function TrackerScreen() {
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <View style={styles.header}><View><Text style={styles.eyebrow}>YOUR DAILY OVERVIEW</Text><Text style={styles.title}>Today</Text></View><View style={styles.avatar}><Text style={styles.avatarText}>FT</Text></View></View>
      <View style={styles.hero}>
        <Text style={styles.heroEyebrow}>CALORIES REMAINING</Text><Text style={styles.heroNumber}>— <Text style={styles.heroUnit}>kcal</Text></Text>
        <Text style={styles.heroHint}>Log a meal to start your daily tracker.</Text>
        <View style={styles.track}><View style={styles.fill}/></View>
        <View style={styles.legend}><Text style={styles.legendText}>Eaten —</Text><Text style={styles.legendText}>Daily goal —</Text></View>
      </View>
      <Text style={styles.section}>Nutrition</Text>
      <View style={styles.grid}><Metric label="Protein" tint={colors.lilac}/><Metric label="Carbs" tint={colors.blue}/><Metric label="Fat" tint={colors.peach}/><Metric label="Fiber" tint={colors.mint}/></View>
      <Text style={styles.section}>Lifestyle</Text>
      <Link href="/fasting" asChild>
        <Pressable style={styles.lifestyleCard}>
          <View style={styles.fastingIcon}><Text style={styles.fastingIconText}>◷</Text></View>
          <View style={styles.fastingCopy}><Text style={styles.fastingTitle}>Fasting tracker</Text><Text style={styles.fastingHint}>Start a fast and review your fasting history</Text></View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      </Link>
      <Text style={styles.section}>Today's meals</Text>
      <View style={styles.empty}><Text style={styles.emptyIcon}>✳</Text><Text style={styles.emptyTitle}>Your food diary starts here</Text><Text style={styles.emptyText}>Scan a meal, read a nutrition label or scan a barcode to log what you eat.</Text></View>
      <Text style={styles.note}>Nutrition values will appear after you add verified food entries. No sample totals are shown.</Text>
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  page:{flex:1,backgroundColor:colors.background},content:{padding:spacing.lg,paddingBottom:36,gap:spacing.lg,maxWidth:760,width:"100%",alignSelf:"center"},
  header:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginTop:spacing.sm},eyebrow:{color:colors.muted,fontSize:10,fontWeight:"800",letterSpacing:1.3},title:{color:colors.text,fontSize:30,fontWeight:"800",marginTop:4},
  avatar:{width:42,height:42,borderRadius:21,backgroundColor:colors.lilac,alignItems:"center",justifyContent:"center"},avatarText:{color:colors.primary,fontWeight:"800"},
  hero:{padding:22,borderRadius:radius.xl,backgroundColor:colors.ink},heroEyebrow:{color:"#D8D1F4",fontSize:11,fontWeight:"800",letterSpacing:1},heroNumber:{color:"#FFF",fontSize:43,fontWeight:"800",marginTop:8},heroUnit:{fontSize:15,fontWeight:"600",color:"#D8D1F4"},heroHint:{color:"#D8D1F4",fontSize:13,marginTop:3},
  track:{height:8,backgroundColor:"#514B70",borderRadius:9,marginTop:20,overflow:"hidden"},fill:{width:"0%",height:"100%",backgroundColor:"#B9A7FF"},legend:{flexDirection:"row",justifyContent:"space-between",marginTop:10},legendText:{color:"#D8D1F4",fontSize:11},
  section:{color:colors.text,fontSize:18,fontWeight:"800"},grid:{flexDirection:"row",flexWrap:"wrap",gap:10},metric:{width:"48%",flexGrow:1,minHeight:94,borderRadius:radius.lg,padding:15,justifyContent:"space-between"},metricLabel:{color:colors.muted,fontSize:12,fontWeight:"700"},metricValue:{color:colors.text,fontSize:26,fontWeight:"800"},unit:{color:colors.muted,fontSize:12,fontWeight:"500"},
  lifestyleCard:{flexDirection:"row",alignItems:"center",gap:13,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:radius.lg,padding:15},fastingIcon:{width:42,height:42,borderRadius:14,backgroundColor:colors.lilac,alignItems:"center",justifyContent:"center"},fastingIconText:{fontSize:24,color:colors.primary},fastingCopy:{flex:1,gap:3},fastingTitle:{fontSize:14,fontWeight:"800",color:colors.text},fastingHint:{fontSize:11,color:colors.muted},chevron:{fontSize:25,color:colors.muted},
  empty:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:radius.lg,padding:22,alignItems:"center"},emptyIcon:{color:colors.primary,fontSize:28},emptyTitle:{color:colors.text,fontSize:15,fontWeight:"800",marginTop:8},emptyText:{color:colors.muted,fontSize:12,textAlign:"center",lineHeight:19,marginTop:6,maxWidth:310},note:{color:colors.muted,fontSize:10,lineHeight:16,textAlign:"center"}
});
