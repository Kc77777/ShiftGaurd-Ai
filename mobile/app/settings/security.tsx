import { AppCard } from "@/components/ui/AppCard";
import { AppHeader } from "@/components/ui/AppHeader";
import { AppInput } from "@/components/ui/AppInput";
import { AppButton } from "@/components/ui/AppButton";
import { theme } from "@/constants/theme";
import { ScrollView, View } from "react-native";

export default function SettingsSecurityScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Security" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <AppCard style={{ gap: 10 }}>
          <AppInput placeholder="Current password" secureTextEntry />
          <AppInput placeholder="New password" secureTextEntry />
          <AppInput placeholder="Confirm new password" secureTextEntry />
          <AppButton label="Update Password" onPress={() => {}} />
        </AppCard>
      </ScrollView>
    </View>
  );
}
