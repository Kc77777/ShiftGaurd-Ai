import { AppCard } from "@/components/ui/AppCard";
import { AppHeader } from "@/components/ui/AppHeader";
import { ListRow } from "@/components/ui/ListRow";
import { theme } from "@/constants/theme";
import { router } from "expo-router";
import { ScrollView, Text, View } from "react-native";

export default function ManagerClientDetailScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Client Continuity Risk" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
        <AppCard>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700", fontSize: 18 }}>John Smith</Text>
          <Text style={{ marginTop: 4, color: theme.colors.textSecondary }}>Risk notes: medication timing sensitive at 11:30 AM</Text>
          <Text style={{ marginTop: 4, color: theme.colors.textSecondary }}>Continuity issue: 3 different workers this week</Text>
          <Text style={{ marginTop: 4, color: theme.colors.textSecondary }}>Open incidents (7 days): 1 high, 1 medium</Text>
        </AppCard>
        <AppCard style={{ paddingVertical: 6 }}>
          <ListRow label="Open coverage board" onPress={() => router.push("/(manager)/coverage-board")} />
          <ListRow label="Open incident center" onPress={() => router.push("/(manager)/incidents")} />
          <ListRow label="Draft risk update to team" onPress={() => router.push("/(manager)/messages")} />
        </AppCard>
      </ScrollView>
    </View>
  );
}
