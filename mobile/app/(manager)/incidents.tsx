import { AppCard } from "@/components/ui/AppCard";
import { AppHeader } from "@/components/ui/AppHeader";
import { theme } from "@/constants/theme";
import { listManagerIncidents } from "@/lib/services/manager-ops";
import { router } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";

export default function ManagerIncidentsScreen() {
  const [rows, setRows] = useState<Awaited<ReturnType<typeof listManagerIncidents>>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await listManagerIncidents();
      setRows(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load incidents.");
      setRows([]);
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

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Incident & Escalation Center" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
        {loading ? <ActivityIndicator color={theme.colors.primary} style={{ marginTop: 16 }} /> : null}
        {error ? (
          <AppCard style={{ borderColor: "#FECACA" }}>
            <Text style={{ color: theme.colors.danger }}>{error}</Text>
          </AppCard>
        ) : null}
        {rows.map((inc) => (
          <Pressable key={inc.id} onPress={() => router.push({ pathname: "/(manager)/incident-detail", params: { id: inc.id } })}>
            <AppCard>
              <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>
                {inc.clientName ?? "Client"} · {inc.workerName ?? "Reporter"}
              </Text>
              <Text style={{ marginTop: 4, color: theme.colors.textSecondary }}>{inc.description}</Text>
              <Text style={{ marginTop: 6, color: inc.severity === "critical" ? theme.colors.danger : theme.colors.warning, fontWeight: "600" }}>
                {inc.severity.toUpperCase()} · {inc.status.replaceAll("_", " ").toUpperCase()}
              </Text>
            </AppCard>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
