import { AppButton } from "@/components/ui/AppButton";
import { AppCard } from "@/components/ui/AppCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { theme } from "@/constants/theme";
import { acceptShiftOffer, declineShiftOffer, listPendingOffersForWorker, type ShiftOfferRow } from "@/lib/services/shift-offers";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function formatRange(row: NonNullable<ShiftOfferRow["shifts"]>) {
  if (/^\d{4}-\d{2}-\d{2}T/.test(row.start_at)) {
    const a = new Date(row.start_at);
    const b = new Date(row.end_at);
    return `${a.toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} – ${b.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`;
  }
  return `${row.start_at} – ${row.end_at}`;
}

export default function WorkerOffersScreen() {
  const tabBarHeight = useBottomTabBarHeight();
  const [rows, setRows] = useState<ShiftOfferRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const list = await listPendingOffersForWorker();
      setRows(list);
    } catch (e) {
      setRows([]);
      Alert.alert("Could not load offers", e instanceof Error ? e.message : "Try again.");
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

  const onAccept = async (id: string) => {
    setActing(id);
    const res = await acceptShiftOffer(id);
    setActing(null);
    if (!res.ok) Alert.alert("Unable to accept", res.error);
    else {
      Alert.alert("You are on the roster", "This shift is now yours. See My shifts for details.");
      void load();
    }
  };

  const onDecline = async (id: string) => {
    Alert.alert("Decline this offer?", "No problem — the team will keep looking for cover.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Decline",
        style: "destructive",
        onPress: () => {
          void (async () => {
            setActing(id);
            const res = await declineShiftOffer(id);
            setActing(null);
            if (!res.ok) Alert.alert("Could not update", res.error);
            else void load();
          })();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: tabBarHeight + 24 }}>
        <Text style={{ fontSize: 22, fontWeight: "700", color: theme.colors.textPrimary }}>Shift offers</Text>
        <Text style={{ color: theme.colors.textSecondary, lineHeight: 22 }}>
          When scheduling sends an offer, it shows up here. Accept if it works for you, or decline — no pressure.
        </Text>
        {loading ? <ActivityIndicator color={theme.colors.primary} style={{ marginTop: 16 }} /> : null}
        {!loading && rows.length === 0 ? (
          <EmptyState title="You are all caught up" subtitle="New shift invitations will appear here." />
        ) : null}
        {!loading &&
          rows.map((o) => {
            const s = o.shifts;
            const client = s?.clients?.full_name ?? "Client visit";
            const suburb = s?.clients?.suburb;
            const busy = acting === o.id;
            return (
              <AppCard key={o.id} style={{ gap: 10 }}>
                <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>{client}{suburb ? ` · ${suburb}` : ""}</Text>
                {s ? <Text style={{ color: theme.colors.textSecondary }}>{formatRange(s)}</Text> : null}
                {o.personal_message ? (
                  <AppCard style={{ backgroundColor: "#F0FDFA", borderColor: "#99F6E4" }}>
                    <Text style={{ color: theme.colors.textPrimary, fontWeight: "600" }}>Note from scheduling</Text>
                    <Text style={{ color: theme.colors.textSecondary, marginTop: 4 }}>{o.personal_message}</Text>
                  </AppCard>
                ) : null}
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <AppButton label={busy ? "…" : "Accept"} onPress={() => void onAccept(o.id)} disabled={busy} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <AppButton label="Decline" variant="secondary" onPress={() => void onDecline(o.id)} disabled={busy} />
                  </View>
                </View>
              </AppCard>
            );
          })}
      </ScrollView>
    </SafeAreaView>
  );
}
