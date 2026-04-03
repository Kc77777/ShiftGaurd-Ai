import { AppCard } from "@/components/ui/AppCard";
import { StatusPill } from "@/components/ui/StatusPill";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { EmptyState } from "@/components/ui/EmptyState";
import { theme } from "@/constants/theme";
import { useWorkerShiftsData } from "@/lib/hooks/useWorkerShiftsData";
import { dbShiftStatusToPill, shiftProgressFromStatus } from "@/lib/shift-utils";
import { router } from "expo-router";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ShiftsTab() {
  const tabBarHeight = useBottomTabBarHeight();
  const { shifts, loading, error, refresh } = useWorkerShiftsData("extended");
  const start = new Date();
  const weekStart = new Date(start);
  weekStart.setDate(start.getDate() - start.getDay() + 1);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  const weekRange = `${weekStart.toLocaleDateString("en-AU", { day: "numeric", month: "short" })} - ${weekEnd.toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
  })}`;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: tabBarHeight + 16 }}>
        <SectionTitle>Shifts</SectionTitle>
        <AppCard>
          <Text style={{ color: theme.colors.textSecondary }}>This week</Text>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700", marginTop: 2 }}>{weekRange}</Text>
        </AppCard>
        {loading ? (
          <AppCard>
            <Text style={{ color: theme.colors.textSecondary }}>Loading…</Text>
          </AppCard>
        ) : error ? (
          <AppCard style={{ borderColor: "#FECACA" }}>
            <Text style={{ color: theme.colors.danger }}>{error}</Text>
            <Pressable onPress={() => void refresh()} style={{ marginTop: 8 }}>
              <Text style={{ color: theme.colors.link, fontWeight: "600" }}>Tap to retry</Text>
            </Pressable>
          </AppCard>
        ) : shifts.length === 0 ? (
          <EmptyState icon="🗓️" title="No shifts in range" subtitle="Assigned shifts from the last week through the next 60 days appear here." />
        ) : (
          shifts.map((shift) => {
            const startTime = new Date(shift.start_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
            const endTime = new Date(shift.end_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
            const hours = (new Date(shift.end_at).getTime() - new Date(shift.start_at).getTime()) / (1000 * 60 * 60);
            const progress = shiftProgressFromStatus(shift.status);
            return (
              <Pressable
                key={shift.id}
                onPress={() => router.push({ pathname: "/shifts/[id]", params: { id: shift.id } })}
                style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.995 : 1 }] })}
              >
                <AppCard style={{ gap: 8 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <View>
                      <Text style={{ color: theme.colors.textPrimary, fontWeight: "700", fontSize: 16 }}>{shift.clients?.full_name ?? "Shift"}</Text>
                      <Text style={{ color: theme.colors.textSecondary }}>{`${startTime} - ${endTime}`}</Text>
                    </View>
                    <StatusPill status={dbShiftStatusToPill(shift.status)} />
                  </View>
                  <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>{`Duration ${hours.toFixed(1)}h`}</Text>
                  <View style={{ height: 6, borderRadius: 999, backgroundColor: "#E2E8F0" }}>
                    <View style={{ width: `${Math.max(6, progress * 100)}%`, height: 6, borderRadius: 999, backgroundColor: theme.colors.primary, opacity: 0.9 }} />
                  </View>
                </AppCard>
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
