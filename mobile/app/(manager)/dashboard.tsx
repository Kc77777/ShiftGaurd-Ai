import { AppCard } from "@/components/ui/AppCard";
import { AppHeader } from "@/components/ui/AppHeader";
import { StatCard } from "@/components/ui/StatCard";
import { theme } from "@/constants/theme";
import { getManagerDashboardData, managerTipsFromStats } from "@/lib/services/manager-ops";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

export default function ManagerDashboardScreen() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [stats, setStats] = useState({
    shiftsToday: 0,
    uncovered: 0,
    openIncidents: 0,
    urgentNeeds: 0,
  });
  const [tips, setTips] = useState<string[]>([]);

  useEffect(() => {
    void (async () => {
      try {
        setLoading(true);
        const next = await getManagerDashboardData();
        setStats(next);
        setTips(managerTipsFromStats(next));
        setError("");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load dashboard.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const active = Math.max(stats.shiftsToday - stats.uncovered, 0);

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Manager Operations" showBack={false} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <AppCard>
          <Text style={{ color: theme.colors.textPrimary, fontSize: 20, fontWeight: "700" }}>Morning Control Center</Text>
          <Text style={{ marginTop: 4, color: theme.colors.textSecondary }}>Live staffing, attendance risk, and escalation workflow.</Text>
        </AppCard>
        <View style={{ flexDirection: "row", gap: 10 }}>
          <StatCard label="Shifts Today" value={String(stats.shiftsToday)} />
          <StatCard label="Uncovered" value={String(stats.uncovered)} />
        </View>
        <View style={{ flexDirection: "row", gap: 10 }}>
          <StatCard label="Active Coverage" value={String(active)} />
          <StatCard label="Open Incidents" value={String(stats.openIncidents)} />
        </View>
        {error ? (
          <AppCard style={{ borderColor: "#FECACA", backgroundColor: "#FEF2F2" }}>
            <Text style={{ color: "#991B1B", fontWeight: "700" }}>Data warning</Text>
            <Text style={{ marginTop: 4, color: "#7F1D1D" }}>{error}</Text>
          </AppCard>
        ) : null}
        <AppCard style={{ borderColor: "#FECACA", backgroundColor: "#FEF2F2" }}>
          <Text style={{ color: "#991B1B", fontWeight: "700" }}>
            Urgent staffing needs: {loading ? "…" : stats.urgentNeeds}
          </Text>
          <Text style={{ marginTop: 4, color: "#7F1D1D" }}>High/critical incidents still open — review the incident center.</Text>
        </AppCard>
        <AppCard style={{ gap: 6 }}>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>AI & operations tips</Text>
          {tips.map((line, i) => (
            <Text key={i} style={{ color: theme.colors.textSecondary }}>
              • {line}
            </Text>
          ))}
          <Pressable onPress={() => router.push("/(manager)/ai-assistant")}>
            <Text style={{ marginTop: 6, color: theme.colors.link, fontWeight: "600" }}>Open AI operations console →</Text>
          </Pressable>
        </AppCard>
        <View style={{ gap: 8 }}>
          <Pressable onPress={() => router.push("/(manager)/create-shift")}>
            <Text style={{ color: theme.colors.link, fontWeight: "600" }}>Add shift to roster →</Text>
          </Pressable>
          <Text style={{ color: theme.colors.textSecondary, fontSize: 13, marginTop: -4 }}>
            Leave a slot open to send offers from the coverage board or roster.
          </Text>
          <Pressable onPress={() => router.push("/(manager)/sick-cover")}>
            <Text style={{ color: theme.colors.link, fontWeight: "600" }}>Sick cover assistant (AI routing) →</Text>
          </Pressable>
          <Pressable onPress={() => router.push("/(manager)/coverage-board")}>
            <Text style={{ color: theme.colors.link, fontWeight: "600" }}>Coverage board →</Text>
          </Pressable>
          <Pressable onPress={() => router.push("/(manager)/workers")}>
            <Text style={{ color: theme.colors.link, fontWeight: "600" }}>Worker operations →</Text>
          </Pressable>
          <Pressable onPress={() => router.push("/(manager)/incidents")}>
            <Text style={{ color: theme.colors.link, fontWeight: "600" }}>Incident & escalation center →</Text>
          </Pressable>
          <Pressable onPress={() => router.push("/(manager)/messages")}>
            <Text style={{ color: theme.colors.link, fontWeight: "600" }}>Broadcast messaging →</Text>
          </Pressable>
          <Pressable onPress={() => router.push("/(manager)/clients")}>
            <Text style={{ color: theme.colors.link, fontWeight: "600" }}>Clients & sites →</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}
