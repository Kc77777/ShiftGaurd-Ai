import { AppButton } from "@/components/ui/AppButton";
import { AppCard } from "@/components/ui/AppCard";
import { theme } from "@/constants/theme";
import { signOut } from "@/lib/session";
import { router } from "expo-router";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

/** Shown when Auth has a user but `profiles.role` is missing (no row or empty role). */
export default function MissingProfileScreen() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={["top"]}>
      <View style={{ flex: 1, padding: 16, justifyContent: "center" }}>
        <AppCard>
          <Text style={{ fontSize: 22, fontWeight: "700", color: theme.colors.textPrimary }}>Finish account setup</Text>
          <Text style={{ marginTop: 12, color: theme.colors.textSecondary, lineHeight: 22 }}>
            You are signed in, but this account has no ShiftGuard profile yet (or your role could not be loaded). Ask your
            organisation admin to complete setup in the web portal and ensure a row exists in{" "}
            <Text style={{ fontWeight: "600" }}>public.profiles</Text> for your user id with{" "}
            <Text style={{ fontWeight: "600" }}>organization_id</Text> and <Text style={{ fontWeight: "600" }}>role</Text>.
          </Text>
          <View style={{ marginTop: 20 }}>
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
        </AppCard>
      </View>
    </SafeAreaView>
  );
}
