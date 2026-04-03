import { AppCard } from "@/components/ui/AppCard";
import { AppHeader } from "@/components/ui/AppHeader";
import { SearchBar } from "@/components/ui/SearchBar";
import { theme } from "@/constants/theme";
import { listRosterRegisteredMembers, type RosterMemberRow } from "@/lib/services/coordinator-backend";
import { router } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";

export default function CoordinatorWorkersScreen() {
  const [query, setQuery] = useState("");
  const [workers, setWorkers] = useState<RosterMemberRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await listRosterRegisteredMembers();
      setWorkers(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load workers.");
      setWorkers([]);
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
    () => workers.filter((w) => (w.full_name ?? "").toLowerCase().includes(query.trim().toLowerCase())),
    [workers, query]
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Team directory" />
      <ScrollView contentContainerStyle={{ padding: theme.spacing.md, gap: theme.spacing.sm }}>
        <Text style={{ color: theme.colors.textSecondary, marginBottom: 4 }}>
          All registered members in your organisation. Workers first, then coordinators and managers.
        </Text>
        <SearchBar value={query} onChangeText={setQuery} placeholder="Search by name" />
        {loading ? <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 16 }} /> : null}
        {error ? (
          <AppCard style={{ borderColor: "#FECACA" }}>
            <Text style={{ color: theme.colors.danger }}>{error}</Text>
          </AppCard>
        ) : null}
        {filtered.map((worker) => (
          <Pressable key={worker.id} onPress={() => router.push({ pathname: "/(coordinator)/worker-detail", params: { id: worker.id } })}>
            <AppCard>
              <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>{worker.full_name ?? "—"}</Text>
              <Text style={{ marginTop: 4, color: theme.colors.textSecondary }}>{worker.email ?? "No email on profile"}</Text>
              <Text style={{ marginTop: 4, color: theme.colors.textSecondary }}>Role: {worker.role ?? "worker"}</Text>
            </AppCard>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
