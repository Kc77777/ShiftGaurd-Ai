import { AppCard } from "@/components/ui/AppCard";
import { AppButton } from "@/components/ui/AppButton";
import { ListRow } from "@/components/ui/ListRow";
import { theme } from "@/constants/theme";
import { signOut } from "@/lib/session";
import { getWorkerProfile } from "@/lib/services/worker-backend";
import { useWorkerFlowStore } from "@/state/worker-flow-store";
import { router } from "expo-router";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function MoreTab() {
  const tabBarHeight = useBottomTabBarHeight();
  const { currentShiftId } = useWorkerFlowStore();
  const [teamLine, setTeamLine] = useState<string>("");

  useFocusEffect(
    useCallback(() => {
      void (async () => {
        try {
          const p = await getWorkerProfile();
          const team = p.team_name?.trim() || "Your team";
          setTeamLine(team);
        } catch {
          setTeamLine("Your team");
        }
      })();
    }, [])
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={["top"]}>
      <View style={{ flex: 1, padding: 16, paddingBottom: tabBarHeight + 16, gap: 12 }}>
        <AppCard>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>ShiftGuard Care</Text>
          <Text style={{ color: theme.colors.textSecondary, marginTop: 4 }}>{teamLine}</Text>
        </AppCard>
        <AppCard style={{ paddingVertical: 6 }}>
          <ListRow label="Shift offers" onPress={() => router.push("/(worker-tabs)/offers")} />
          <ListRow label="AI assistant" onPress={() => router.push("/(worker-tabs)/ai-assistant")} />
          <ListRow
            label="Compliance Notes"
            onPress={() => router.push({ pathname: "/compliance/[id]", params: { id: currentShiftId ?? "none" } })}
          />
          <ListRow label="Incidents" onPress={() => router.push("/incidents/new")} />
          <ListRow
            label="Care Plans"
            onPress={() =>
              currentShiftId ? router.push({ pathname: "/shifts/[id]", params: { id: currentShiftId } }) : router.push("/(worker-tabs)/shifts")
            }
          />
          <ListRow label="Invoices" onPress={() => router.push("/messages")} />
          <ListRow label="Reports" onPress={() => router.push("/(worker-tabs)/shifts")} />
          <ListRow label="Settings" onPress={() => router.push("/settings")} />
          <ListRow label="Messages" onPress={() => router.push("/messages")} />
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
