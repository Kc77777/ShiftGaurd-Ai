import { ClientRosterSummary } from "@/components/clients/ClientRosterSummary";
import { AppCard } from "@/components/ui/AppCard";
import { AppHeader } from "@/components/ui/AppHeader";
import { ListRow } from "@/components/ui/ListRow";
import { theme } from "@/constants/theme";
import { listManagerCoverageShifts } from "@/lib/services/manager-ops";
import { router } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";

export default function ManagerCoverageBoardScreen() {
  const [shifts, setShifts] = useState<Awaited<ReturnType<typeof listManagerCoverageShifts>>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await listManagerCoverageShifts();
      setShifts(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load coverage.");
      setShifts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load();
    }, [load])
  );

  function formatStart(row: (typeof shifts)[0]) {
    if (/^\d{4}-\d{2}-\d{2}T/.test(row.start_at)) {
      return new Date(row.start_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    }
    return row.start_at;
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Live Coverage Board" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
        <AppCard style={{ gap: 6 }}>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>Roster & offers</Text>
          <Text style={{ color: theme.colors.textSecondary }}>Add open shifts, then tap a row below to send a friendly offer to a worker.</Text>
          <ListRow label="Add shift to roster" onPress={() => router.push("/(manager)/create-shift")} />
          <ListRow label="Sick cover assistant" onPress={() => router.push("/(manager)/sick-cover")} />
        </AppCard>
        {loading ? <ActivityIndicator color={theme.colors.primary} style={{ marginTop: 16 }} /> : null}
        {error ? (
          <AppCard style={{ borderColor: "#FECACA" }}>
            <Text style={{ color: theme.colors.danger }}>{error}</Text>
          </AppCard>
        ) : null}
        {shifts.map((shift) => (
          <AppCard key={shift.id} style={{ gap: 6 }}>
            <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>
              {formatStart(shift)} · {shift.clients?.full_name ?? "Client"} ({shift.clients?.suburb ?? "—"})
            </Text>
            <Text style={{ color: theme.colors.textSecondary }}>
              Worker: {shift.worker?.full_name ?? "Unassigned"} · Status: {shift.status.replaceAll("_", " ")}
            </Text>
            <Text style={{ color: shift.urgency === "critical" ? theme.colors.danger : theme.colors.warning, fontWeight: "600" }}>
              Urgency: {shift.urgency.toUpperCase()}
            </Text>
            <View
              style={{
                marginTop: 8,
                paddingTop: 10,
                borderTopWidth: 1,
                borderTopColor: theme.colors.border,
              }}
            >
              <Text style={{ color: theme.colors.primary, fontWeight: "700", fontSize: 12, marginBottom: 6 }}>CLIENT & SITE</Text>
              <ClientRosterSummary client={shift.clients} variant="compact" />
            </View>
            <AppCard style={{ paddingVertical: 6 }}>
              {!shift.worker?.full_name ? (
                <ListRow
                  label="Send shift offer"
                  onPress={() => router.push({ pathname: "/(manager)/send-offer", params: { shiftId: shift.id } })}
                />
              ) : null}
              {shift.client_id ? (
                <ListRow
                  label="Open client record"
                  onPress={() => router.push({ pathname: "/(manager)/client-detail", params: { id: shift.client_id! } })}
                />
              ) : null}
              <ListRow label="Assign / Reassign worker" onPress={() => router.push("/(manager)/edit-shift")} />
              <ListRow label="Find replacement candidates" onPress={() => router.push("/(manager)/workers")} />
              <ListRow label="Send urgent message" onPress={() => router.push("/(manager)/messages")} />
            </AppCard>
          </AppCard>
        ))}
      </ScrollView>
    </View>
  );
}
