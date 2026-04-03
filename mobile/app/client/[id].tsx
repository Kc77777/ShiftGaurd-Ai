import { AppCard } from "@/components/ui/AppCard";
import { AppHeader } from "@/components/ui/AppHeader";
import { ClientLocationMap, MapUnavailable } from "@/components/maps/ClientLocationMap";
import { theme } from "@/constants/theme";
import { getWorkerClientById } from "@/lib/services/worker-backend";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";

export default function ClientDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [client, setClient] = useState<Awaited<ReturnType<typeof getWorkerClientById>>>(null);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      setError("Missing client id.");
      return;
    }
    void (async () => {
      try {
        setError(null);
        const row = await getWorkerClientById(String(id));
        setClient(row);
        if (!row) setError("Client not found or you do not have access (no shift with this client).");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load client.");
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Client Details" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
        {loading ? <ActivityIndicator color={theme.colors.primary} style={{ marginTop: 24 }} /> : null}
        {error ? (
          <AppCard style={{ borderColor: "#FECACA" }}>
            <Text style={{ color: theme.colors.danger }}>{error}</Text>
          </AppCard>
        ) : null}
        {client ? (
          <>
            <AppCard>
              <Text style={{ fontSize: 20, fontWeight: "700", color: theme.colors.textPrimary }}>{client.full_name}</Text>
              <Text style={{ marginTop: 4, color: theme.colors.textSecondary }}>NDIS: {client.ndis_number ?? "—"}</Text>
              <Text style={{ marginTop: 8, color: theme.colors.textSecondary }}>
                {[client.address, client.suburb].filter(Boolean).join(", ") || "—"}
              </Text>
              <Text style={{ marginTop: 8, color: theme.colors.textSecondary }}>GPS radius: {client.gps_radius_metres}m</Text>
            </AppCard>
            {client.latitude != null && client.longitude != null ? (
              <ClientLocationMap
                latitude={client.latitude}
                longitude={client.longitude}
                radiusMetres={client.gps_radius_metres}
                title={client.full_name}
              />
            ) : (
              <MapUnavailable message="No map coordinates stored for this client." />
            )}
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}
