import { AppCard } from "@/components/ui/AppCard";
import { AppHeader } from "@/components/ui/AppHeader";
import { ListRow } from "@/components/ui/ListRow";
import { theme } from "@/constants/theme";
import { router } from "expo-router";
import { ScrollView, Text, View } from "react-native";

export default function ManagerWorkerDetailScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Worker Operations Profile" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
        <AppCard>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700", fontSize: 18 }}>Maya Singh</Text>
          <Text style={{ marginTop: 4, color: theme.colors.textSecondary }}>Role: Support Worker · Phone: 0412 000 123</Text>
          <Text style={{ marginTop: 4, color: theme.colors.textSecondary }}>Attendance pattern: 1 late clock-in this week</Text>
          <Text style={{ marginTop: 4, color: theme.colors.textSecondary }}>Reliability indicator: 91/100</Text>
          <Text style={{ marginTop: 4, color: theme.colors.textSecondary }}>AI suitability: Strong fit for Coburg morning care shifts</Text>
        </AppCard>
        <AppCard style={{ paddingVertical: 6 }}>
          <ListRow label="Message worker now" onPress={() => router.push("/(manager)/messages")} />
          <ListRow label="Assign to urgent shift" onPress={() => router.push("/(manager)/edit-shift")} />
          <ListRow label="Open incident history" onPress={() => router.push("/(manager)/incidents")} />
        </AppCard>
      </ScrollView>
    </View>
  );
}
