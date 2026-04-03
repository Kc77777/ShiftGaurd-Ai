import { AppCard } from "@/components/ui/AppCard";
import { AppHeader } from "@/components/ui/AppHeader";
import { ListRow } from "@/components/ui/ListRow";
import { theme } from "@/constants/theme";
import { router } from "expo-router";
import { ScrollView, Text, View } from "react-native";

export default function SettingsScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Settings" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
        <AppCard>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700", marginBottom: 8 }}>Preferences</Text>
          <ListRow label="Profile" onPress={() => router.push("/settings/profile")} />
          <ListRow label="Notifications" onPress={() => router.push("/settings/notifications")} />
          <ListRow label="Security" onPress={() => router.push("/settings/security")} />
        </AppCard>
      </ScrollView>
    </View>
  );
}
