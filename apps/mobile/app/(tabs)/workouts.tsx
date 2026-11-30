import { ScrollView, StyleSheet, Text, View } from "react-native";
import { colors, radius, spacing } from "@/theme/colors";

function FeatureCard({ icon, title, description }: { icon: string; title: string; description: string }) {
  return (
    <View style={styles.featureCard}>
      <View style={styles.featureIcon}><Text style={styles.featureIconText}>{icon}</Text></View>
      <View style={styles.featureCopy}>
        <Text style={styles.featureTitle}>{title}</Text>
        <Text style={styles.featureDescription}>{description}</Text>
      </View>
      <Text style={styles.chevron}>›</Text>
    </View>
  );
}

export default function WorkoutsScreen() {
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>TRAIN WITH PURPOSE</Text>
          <Text style={styles.title}>Workouts</Text>
        </View>
        <View style={styles.headerIcon}><Text style={styles.headerIconText}>⚒</Text></View>
      </View>

      <View style={styles.hero}>
        <Text style={styles.heroEyebrow}>YOUR TRAINING SPACE</Text>
        <Text style={styles.heroTitle}>Every rep counts.</Text>
        <Text style={styles.heroDescription}>Plan sessions, record your lifts and build a clear picture of your progress over time.</Text>
        <View style={styles.heroFooter}>
          <Text style={styles.heroFooterText}>Sessions logged</Text>
          <Text style={styles.heroFooterValue}>—</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Training</Text>
      <View style={styles.featureList}>
        <FeatureCard icon="🏋️" title="Strength training" description="Exercises, sets, reps, weights, rest and personal records" />
        <FeatureCard icon="🏃" title="Cardio sessions" description="Track duration, distance, intensity and estimated energy" />
        <FeatureCard icon="▤" title="Workout history" description="Review completed sessions and follow your consistency" />
        <FeatureCard icon="＋" title="Custom routines" description="Build and save workouts around your own training split" />
      </View>

      <View style={styles.notice}>
        <Text style={styles.noticeTitle}>Your training history starts with you</Text>
        <Text style={styles.noticeText}>Workout logging and exercise history will be connected in the next build phase. No sample sessions or estimated personal records are displayed.</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: 36, gap: spacing.lg, maxWidth: 760, width: "100%", alignSelf: "center" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: spacing.sm },
  eyebrow: { color: colors.muted, fontSize: 10, fontWeight: "800", letterSpacing: 1.3 },
  title: { color: colors.text, fontSize: 30, fontWeight: "800", marginTop: 4 },
  headerIcon: { width: 46, height: 46, borderRadius: 16, backgroundColor: colors.lilac, alignItems: "center", justifyContent: "center" },
  headerIconText: { fontSize: 24, color: colors.primary },
  hero: { padding: 22, borderRadius: radius.xl, backgroundColor: colors.ink },
  heroEyebrow: { color: "#D8D1F4", fontSize: 10, fontWeight: "800", letterSpacing: 1.2 },
  heroTitle: { color: "#FFFFFF", fontSize: 27, fontWeight: "800", marginTop: 10 },
  heroDescription: { color: "#D8D1F4", fontSize: 13, lineHeight: 20, marginTop: 7, maxWidth: 420 },
  heroFooter: { borderTopWidth: 1, borderTopColor: "#514B70", marginTop: 20, paddingTop: 13, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  heroFooterText: { color: "#D8D1F4", fontSize: 12, fontWeight: "600" },
  heroFooterValue: { color: "#FFFFFF", fontSize: 20, fontWeight: "800" },
  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: "800" },
  featureList: { gap: 10 },
  featureCard: { flexDirection: "row", alignItems: "center", gap: 13, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: 14 },
  featureIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.lilac, alignItems: "center", justifyContent: "center" },
  featureIconText: { fontSize: 21, color: colors.primary },
  featureCopy: { flex: 1, gap: 4 },
  featureTitle: { color: colors.text, fontSize: 14, fontWeight: "800" },
  featureDescription: { color: colors.muted, fontSize: 11, lineHeight: 16 },
  chevron: { color: colors.muted, fontSize: 24 },
  notice: { borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 16, backgroundColor: colors.surface, gap: 6 },
  noticeTitle: { color: colors.text, fontSize: 13, fontWeight: "800" },
  noticeText: { color: colors.muted, fontSize: 11, lineHeight: 17 }
});
