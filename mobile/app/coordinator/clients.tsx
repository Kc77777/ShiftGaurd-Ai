import { AppCard } from "@/components/ui/AppCard";
import { AppHeader } from "@/components/ui/AppHeader";
import { SearchBar } from "@/components/ui/SearchBar";
import { theme } from "@/constants/theme";
import { listCoordinatorClients, type CoordinatorClientRow } from "@/lib/services/coordinator-backend";
import { router } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";

export default function CoordinatorClientsScreen() {
  const [query, setQuery] = useState("");
  const [clients, setClients] = useState<CoordinatorClientRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await listCoordinatorClients();
      setClients(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load clients.");
      setClients([]);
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

  const filtered = useMemo(
    () =>
      clients.filter(
        (c) =>
          c.full_name.toLowerCase().includes(query.trim().toLowerCase()) ||
          (c.ndis_number ?? "").toLowerCase().includes(query.trim().toLowerCase())
      ),
    [clients, query]
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Clients" />
      <ScrollView contentContainerStyle={{ padding: theme.spacing.md, gap: theme.spacing.sm }}>
        <SearchBar value={query} onChangeText={setQuery} placeholder="Search client or NDIS ID" />
        {loading ? <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 16 }} /> : null}
        {error ? (
          <AppCard style={{ borderColor: "#FECACA" }}>
            <Text style={{ color: theme.colors.danger }}>{error}</Text>
          </AppCard>
        ) : null}
        {filtered.map((client) => (
          <Pressable key={client.id} onPress={() => router.push({ pathname: "/(coordinator)/client-detail", params: { id: client.id } })}>
            <AppCard>
              <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>{client.full_name}</Text>
              <Text style={{ marginTop: 4, color: theme.colors.textSecondary }}>
                {client.ndis_number ?? "—"} · {client.suburb ?? "—"}
              </Text>
              <Text style={{ marginTop: 4, color: theme.colors.textSecondary }}>GPS radius {client.gps_radius_metres}m</Text>
            </AppCard>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
