import { AppCard } from "@/components/ui/AppCard";
import { AppHeader } from "@/components/ui/AppHeader";
import { StatCard } from "@/components/ui/StatCard";
import { theme } from "@/constants/theme";
import { listCoordinatorShifts } from "@/lib/services/coordinator-backend";
import { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";

export default function CoordinatorPerformanceScreen() {
  const [completed, setCompleted] = useState(0);
  const [total, setTotal] = useState(0);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        setErr(null);
        const shifts = await listCoordinatorShifts();
        setTotal(shifts.length);
        setCompleted(shifts.filter((s) => s.status === "completed").length);
      } catch (e) {
        setErr(e instanceof Error ? e.message : "Failed to load.");
      }
    })();
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Performance & Risk" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        {err ? (
          <AppCard style={{ borderColor: "#FECACA" }}>
            <Text style={{ color: theme.colors.danger }}>{err}</Text>
          </AppCard>
        ) : null}
        <View style={{ flexDirection: "row", gap: 10 }}>
          <StatCard label="Completed (window)" value={String(completed)} />
          <StatCard label="Total shifts loaded" value={String(total)} />
        </View>
        <AppCard>
          <Text style={{ color: theme.colors.textSecondary }}>
            Figures are derived from roster data in Supabase for your organisation. Extend this view with KPIs from reporting tables when available.
          </Text>
        </AppCard>
      </ScrollView>
    </View>
  );
}
