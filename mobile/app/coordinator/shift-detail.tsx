import { ClientRosterSummary } from "@/components/clients/ClientRosterSummary";
import { AppCard } from "@/components/ui/AppCard";
import { AppHeader } from "@/components/ui/AppHeader";
import { ListRow } from "@/components/ui/ListRow";
import { StatusPill } from "@/components/ui/StatusPill";
import { theme } from "@/constants/theme";
import { getCoordinatorShiftById } from "@/lib/services/coordinator-backend";
import { listOffersForShift, type StaffOfferListItem } from "@/lib/services/shift-offers";
import { dbShiftStatusToPill } from "@/lib/shift-utils";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";

export default function CoordinatorShiftDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [shift, setShift] = useState<Awaited<ReturnType<typeof getCoordinatorShiftById>>>(null);
  const [offers, setOffers] = useState<StaffOfferListItem[]>([]);

  const loadOffers = useCallback(async (sid: string) => {
    try {
      const o = await listOffersForShift(sid);
      setOffers(o);
    } catch {
      setOffers([]);
    }
  }, []);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      setErr("Missing shift id.");
      return;
    }
    void (async () => {
      try {
        setErr(null);
        const row = await getCoordinatorShiftById(String(id));
        setShift(row);
        if (!row) setErr("Shift not found.");
        else void loadOffers(String(id));
      } catch (e) {
        setErr(e instanceof Error ? e.message : "Failed to load.");
      } finally {
        setLoading(false);
      }
    })();
  }, [id, loadOffers]);

  const timeLine = shift
    ? /^\d{4}-\d{2}-\d{2}T/.test(shift.start_at)
      ? `${new Date(shift.start_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} - ${new Date(shift.end_at).toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit",
        })}`
      : `${shift.start_at} - ${shift.end_at}`
    : "";

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Shift Detail" />
      <ScrollView contentContainerStyle={{ padding: theme.spacing.md, gap: theme.spacing.sm }}>
        {loading ? <ActivityIndicator color={theme.colors.primary} style={{ marginTop: 24 }} /> : null}
        {err ? (
          <AppCard style={{ borderColor: "#FECACA" }}>
            <Text style={{ color: theme.colors.danger }}>{err}</Text>
          </AppCard>
        ) : null}
        {shift ? (
          <>
            <AppCard style={{ gap: 6 }}>
              <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>Shift</Text>
              <Text style={{ color: theme.colors.textSecondary }}>
                {timeLine} · Worker: {shift.worker?.full_name ?? "Unassigned"}
              </Text>
              <View style={{ marginTop: 4, alignSelf: "flex-start" }}>
                <StatusPill status={dbShiftStatusToPill(shift.status)} />
              </View>
            </AppCard>

            <AppCard style={{ gap: 10 }}>
              <Text style={{ color: theme.colors.primary, fontWeight: "700", fontSize: 15 }}>Client & site</Text>
              <ClientRosterSummary
                client={shift.clients}
                onPressOpenProfile={
                  shift.client_id ? () => router.push({ pathname: "/(coordinator)/client-detail", params: { id: shift.client_id! } }) : undefined
                }
              />
            </AppCard>

            <AppCard style={{ gap: 6 }}>
              <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>Attendance and compliance</Text>
              <Text style={{ color: theme.colors.textSecondary }}>Clock events and compliance logs appear here when recorded in Supabase.</Text>
            </AppCard>

            {!shift.worker_id ? (
              <AppCard style={{ gap: 8 }}>
                <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>Fill this shift</Text>
                <Text style={{ color: theme.colors.textSecondary }}>
                  Send a friendly offer — your teammate chooses in their Shift offers tab. First acceptance wins the slot.
                </Text>
                <ListRow
                  label="Send shift offer"
                  onPress={() => router.push({ pathname: "/(coordinator)/send-offer", params: { shiftId: shift.id } })}
                />
              </AppCard>
            ) : null}

            {offers.length > 0 ? (
              <AppCard style={{ gap: 6 }}>
                <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>Offer activity</Text>
                {offers.slice(0, 8).map((o) => (
                  <Text key={o.id} style={{ color: theme.colors.textSecondary }}>
                    {o.worker?.full_name ?? "Team member"} · {o.status}
                  </Text>
                ))}
              </AppCard>
            ) : null}

            <AppCard style={{ paddingVertical: 6 }}>
              <ListRow label="Reassign worker" onPress={() => router.push("/(coordinator)/workers")} />
              <ListRow
                label="Client record (full details)"
                onPress={() => {
                  if (shift.client_id) router.push({ pathname: "/(coordinator)/client-detail", params: { id: shift.client_id } });
                }}
              />
              <ListRow label="Care plan editor" onPress={() => router.push("/(coordinator)/care-plan-editor")} />
            </AppCard>
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}
