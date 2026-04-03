import { AppCard } from "@/components/ui/AppCard";
import { AppHeader } from "@/components/ui/AppHeader";
import { SearchBar } from "@/components/ui/SearchBar";
import { theme } from "@/constants/theme";
import { listRosterRegisteredMembers, type RosterMemberRow } from "@/lib/services/coordinator-backend";
import { router } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";

export default function ManagerWorkersScreen() {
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

  const list = useMemo(
    () => workers.filter((w) => (w.full_name ?? "").toLowerCase().includes(query.trim().toLowerCase())),
    [workers, query]
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Staff directory" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
        <Text style={{ color: theme.colors.textSecondary, marginBottom: 4 }}>
          Everyone registered in your organisation (same list as roster). Search by name.
        </Text>
        <SearchBar value={query} onChangeText={setQuery} placeholder="Search by name" />
        {loading ? <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 16 }} /> : null}
        {error ? (
          <AppCard style={{ borderColor: "#FECACA" }}>
            <Text style={{ color: theme.colors.danger }}>{error}</Text>
          </AppCard>
        ) : null}
        {list.map((w) => (
          <Pressable key={w.id} onPress={() => router.push({ pathname: "/(manager)/worker-detail", params: { id: w.id } })}>
            <AppCard>
              <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>{w.full_name ?? "—"}</Text>
              <Text style={{ marginTop: 4, color: theme.colors.textSecondary }}>{w.email ?? "No email"}</Text>
              <Text style={{ marginTop: 4, color: theme.colors.textSecondary }}>Role: {w.role ?? "worker"}</Text>
            </AppCard>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
