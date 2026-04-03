import { AppCard } from "@/components/ui/AppCard";
import { AppHeader } from "@/components/ui/AppHeader";
import { AppInput } from "@/components/ui/AppInput";
import { theme } from "@/constants/theme";
import { ScrollView, Text, View } from "react-native";

export default function SettingsProfileScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Profile" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <AppCard style={{ gap: 10 }}>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>Personal details</Text>
          <AppInput placeholder="Full name" />
          <AppInput placeholder="Email" />
          <AppInput placeholder="Phone" />
        </AppCard>
      </ScrollView>
    </View>
  );
}
