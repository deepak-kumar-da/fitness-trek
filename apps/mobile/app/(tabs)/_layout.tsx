import { Tabs } from "expo-router";
import { Text } from "react-native";
import { colors } from "@/theme/colors";

const glyph = (symbol: string, focused: boolean) => (
  <Text style={{ fontSize: 21, color: focused ? colors.primary : colors.muted }}>{symbol}</Text>
);

export default function TabLayout() {
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: colors.muted,
      tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, height: 68, paddingTop: 7, paddingBottom: 8 },
      tabBarLabelStyle: { fontSize: 10, fontWeight: "600" },
    }}>
      <Tabs.Screen name="index" options={{ title: "Tracker", tabBarIcon: ({ focused }) => glyph("⌂", focused) }} />
      <Tabs.Screen name="workouts" options={{ title: "Workouts", tabBarIcon: ({ focused }) => glyph("⚒", focused) }} />
      <Tabs.Screen name="scan" options={{ title: "Scan", tabBarIcon: ({ focused }) => glyph("◎", focused) }} />
      <Tabs.Screen name="recipes" options={{ title: "Recipes", tabBarIcon: ({ focused }) => glyph("♡", focused) }} />
      <Tabs.Screen name="progress" options={{ title: "Progress", tabBarIcon: ({ focused }) => glyph("⌁", focused) }} />
      <Tabs.Screen name="ai" options={{ title: "AI Coach", tabBarIcon: ({ focused }) => glyph("✦", focused) }} />
      <Tabs.Screen name="fasting" options={{ href: null }} />
      <Tabs.Screen name="profile" options={{ href: null }} />
    </Tabs>
  );
}