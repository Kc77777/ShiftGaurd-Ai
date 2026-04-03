import { AppCard } from "@/components/ui/AppCard";
import { AppHeader } from "@/components/ui/AppHeader";
import { theme } from "@/constants/theme";
import { ScrollView, Text, View } from "react-native";

export default function SettingsNotificationsScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Notifications" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <AppCard style={{ gap: 8 }}>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>Alert channels</Text>
          <Text style={{ color: theme.colors.textSecondary }}>Push: Enabled</Text>
          <Text style={{ color: theme.colors.textSecondary }}>SMS: Enabled (urgent only)</Text>
          <Text style={{ color: theme.colors.textSecondary }}>Email: Enabled</Text>
        </AppCard>
      </ScrollView>
    </View>
  );
}
