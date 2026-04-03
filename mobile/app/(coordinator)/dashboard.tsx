import { AppCard } from "@/components/ui/AppCard";
import { AppHeader } from "@/components/ui/AppHeader";
import { StatCard } from "@/components/ui/StatCard";
import { InlineBanner } from "@/components/feedback/InlineBanner";
import { theme } from "@/constants/theme";
import { getCoordinatorDashboardCounts, getCoordinatorInsightLines } from "@/lib/services/coordinator-backend";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useWorkerFlowStore } from "@/state/worker-flow-store";

export default function CoordinatorDashboardScreen() {
  const { stressSignals } = useWorkerFlowStore();
  const [openShifts, setOpenShifts] = useState(0);
  const [activeShifts, setActiveShifts] = useState(0);
  const [openIncidents, setOpenIncidents] = useState(0);
  const [insights, setInsights] = useState<string[]>([]);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        setErr(null);
        const c = await getCoordinatorDashboardCounts();
        setOpenShifts(c.openShifts);
        setActiveShifts(c.activeShifts);
        setOpenIncidents(c.openIncidents);
        const lines = await getCoordinatorInsightLines(stressSignals);
        setInsights(lines);
      } catch (e) {
        setErr(e instanceof Error ? e.message : "Failed to load dashboard.");
      }
    })();
  }, []);

  const complianceGap = Math.max(0, 3 - stressSignals);

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Coordinator Dashboard" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
        {err ? (
          <AppCard style={{ borderColor: "#FECACA" }}>
            <Text style={{ color: theme.colors.danger }}>{err}</Text>
          </AppCard>
        ) : null}
        <View style={{ flexDirection: "row", gap: 10 }}>
          <StatCard label="Open shifts" value={String(openShifts)} />
          <StatCard label="Active workers" value={String(activeShifts)} />
        </View>
        <View style={{ flexDirection: "row", gap: 10 }}>
          <StatCard label="Open incidents" value={String(openIncidents)} />
          <StatCard label="Compliance gap" value={String(complianceGap)} />
        </View>
        <AppCard style={{ gap: 8 }}>
          <Text style={{ fontSize: 18, fontWeight: "700", color: theme.colors.textPrimary }}>Operations insights</Text>
          {insights.map((msg, i) => (
            <InlineBanner key={`${i}-${msg.slice(0, 40)}`} message={msg} />
          ))}
        </AppCard>
        <Pressable onPress={() => router.push("/(coordinator)/roster")}>
          <Text style={{ color: theme.colors.link, fontWeight: "600" }}>Open roster →</Text>
        </Pressable>
        <Pressable onPress={() => router.push("/(coordinator)/create-shift")}>
          <Text style={{ color: theme.colors.link, fontWeight: "600" }}>Create shift or open slot →</Text>
        </Pressable>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 13, marginTop: -4, marginBottom: 4 }}>
          Open slots can receive shift offers; workers reply from their Offers tab.
        </Text>
        <Pressable onPress={() => router.push("/(coordinator)/performance")}>
          <Text style={{ color: theme.colors.link, fontWeight: "600" }}>Open performance & risk →</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}
