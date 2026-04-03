import { AppButton } from "@/components/ui/AppButton";
import { AppCard } from "@/components/ui/AppCard";
import { theme } from "@/constants/theme";
import * as Linking from "expo-linking";
import { router } from "expo-router";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const WEB_PORTAL = process.env.EXPO_PUBLIC_WEB_PORTAL_URL?.trim() ?? "";

/** Self-serve signup was removed; accounts are provisioned via the web portal. */
export default function SignupRedirectScreen() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={["top"]}>
      <View style={{ flex: 1, padding: 20, justifyContent: "center" }}>
        <AppCard>
          <Text style={{ fontSize: 22, fontWeight: "700", color: theme.colors.textPrimary }}>Accounts are not created in this app</Text>
          <Text style={{ marginTop: 12, color: theme.colors.textSecondary, lineHeight: 22 }}>
            Support workers and organisation admins are invited or created through your organisation’s ShiftGuard web portal.
            Coordinators and roster managers always use the web app.
          </Text>
          {WEB_PORTAL ? (
            <View style={{ marginTop: 20 }}>
              <AppButton label="Open web portal" onPress={() => void Linking.openURL(WEB_PORTAL)} />
            </View>
          ) : null}
          <View style={{ marginTop: 16 }}>
            <AppButton label="Back to sign in" variant="secondary" onPress={() => router.replace("/login")} />
          </View>
        </AppCard>
      </View>
    </SafeAreaView>
  );
}
