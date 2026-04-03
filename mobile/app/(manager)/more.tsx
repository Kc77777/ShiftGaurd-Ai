import { AppButton } from "@/components/ui/AppButton";
import { AppCard } from "@/components/ui/AppCard";
import { ListRow } from "@/components/ui/ListRow";
import { theme } from "@/constants/theme";
import { signOut } from "@/lib/session";
import { router } from "expo-router";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ManagerMoreTab() {
  const tabBarHeight = useBottomTabBarHeight();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={["top"]}>
      <View style={{ flex: 1, padding: 16, paddingBottom: tabBarHeight + 16, gap: 12 }}>
        <AppCard>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>Manager account</Text>
          <Text style={{ color: theme.colors.textSecondary, marginTop: 4 }}>
            Settings and sign out apply to this device. Use the same options as field staff for profile, notifications, and security.
          </Text>
        </AppCard>
        <AppCard style={{ paddingVertical: 6 }}>
          <ListRow label="AI operations assistant" onPress={() => router.push("/(manager)/ai-assistant")} />
          <ListRow label="Settings" onPress={() => router.push("/settings")} />
          <ListRow label="Help" onPress={() => router.push("/settings")} />
        </AppCard>
        <AppButton
          label="Sign out"
          variant="danger"
          onPress={() => {
            void (async () => {
              await signOut();
              router.replace("/login");
            })();
          }}
        />
      </View>
    </SafeAreaView>
  );
}
