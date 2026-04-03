import { ClientRosterSummary } from "@/components/clients/ClientRosterSummary";
import { AppCard } from "@/components/ui/AppCard";
import { AppHeader } from "@/components/ui/AppHeader";
import { StatusPill } from "@/components/ui/StatusPill";
import { theme } from "@/constants/theme";
import {
  listCoordinatorShifts,
  listRosterRegisteredMembers,
  type CoordinatorShiftRow,
  type RosterMemberRow,
} from "@/lib/services/coordinator-backend";
import { dbShiftStatusToPill } from "@/lib/shift-utils";
import { router } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";

function formatShiftRange(row: CoordinatorShiftRow) {
  if (/^\d{4}-\d{2}-\d{2}T/.test(row.start_at)) {
    const a = new Date(row.start_at);
    const b = new Date(row.end_at);
    return `${a.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} - ${b.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`;
  }
  return `${row.start_at} - ${row.end_at}`;
}

function formatMemberRole(role: string | null) {
  const r = (role ?? "member").toLowerCase();
  if (r === "org_admin") return "Org admin";
  return r.replaceAll("_", " ");
}

export default function CoordinatorRosterScreen() {
  const [shifts, setShifts] = useState<CoordinatorShiftRow[]>([]);
  const [members, setMembers] = useState<RosterMemberRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [shiftData, memberData] = await Promise.all([listCoordinatorShifts(), listRosterRegisteredMembers()]);
      setShifts(shiftData);
      setMembers(memberData);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load roster.");
      setShifts([]);
      setMembers([]);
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

  const unfilled = shifts.filter((s) => s.status === "unfilled" || !s.worker?.full_name).length;
  const inProg = shifts.filter((s) => s.status === "active").length;

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Coordinator Roster" />
      <ScrollView contentContainerStyle={{ padding: theme.spacing.md, gap: theme.spacing.sm }}>
        <AppCard style={{ gap: 6 }}>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>Roster tips</Text>
          <Text style={{ color: theme.colors.textSecondary }}>
            Use the <Text style={{ fontWeight: "700", color: theme.colors.textPrimary }}>New shift</Text> tab to add shifts with your phone&apos;s date &amp; time picker. Open slots can receive offers from shift details.
          </Text>
        </AppCard>
        <AppCard style={{ gap: 10 }}>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>Registered team</Text>
          <Text style={{ color: theme.colors.textSecondary }}>
            {loading ? "Loading…" : `${members.length} people in your organisation with a profile (workers and staff).`}
          </Text>
          {!loading && members.length === 0 ? (
            <Text style={{ color: theme.colors.warning, fontWeight: "600" }}>No profiles yet — add users in Supabase (auth + public.profiles).</Text>
          ) : null}
          {!loading &&
            members.map((m, i) => (
              <View
                key={m.id}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingVertical: 8,
                  borderBottomWidth: i === members.length - 1 ? 0 : 1,
                  borderBottomColor: theme.colors.border,
                }}
              >
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={{ color: theme.colors.textPrimary, fontWeight: "600" }}>{m.full_name?.trim() || "Name not set"}</Text>
                  {m.email ? <Text style={{ color: theme.colors.textSecondary, fontSize: 12, marginTop: 2 }}>{m.email}</Text> : null}
                </View>
                <Text style={{ color: theme.colors.primary, fontWeight: "600", fontSize: 12, textTransform: "capitalize" }}>
                  {formatMemberRole(m.role)}
                </Text>
              </View>
            ))}
        </AppCard>
        <AppCard>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>Upcoming roster</Text>
          <Text style={{ marginTop: 4, color: theme.colors.textSecondary }}>
            {loading ? "Loading…" : `${shifts.length} shift(s) loaded · ${unfilled} need worker · ${inProg} active.`}
          </Text>
        </AppCard>
        {error ? (
          <AppCard style={{ borderColor: "#FECACA" }}>
            <Text style={{ color: theme.colors.danger }}>{error}</Text>
          </AppCard>
        ) : null}
        {loading ? <ActivityIndicator color={theme.colors.primary} style={{ marginTop: 16 }} /> : null}
        {!loading &&
          shifts.map((shift) => (
            <Pressable key={shift.id} onPress={() => router.push({ pathname: "/(coordinator)/shift-detail", params: { id: shift.id } })}>
              <AppCard style={{ gap: 6 }}>
                <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>
                  {shift.clients?.full_name ?? "Client"} - {shift.clients?.suburb ?? "—"}
                </Text>
                <Text style={{ color: theme.colors.textSecondary }}>
                  {formatShiftRange(shift)} | {shift.worker?.full_name ?? "Unassigned"}
                </Text>
                <View style={{ alignSelf: "flex-start" }}>
                  <StatusPill status={dbShiftStatusToPill(shift.status)} />
                </View>
                <View
                  style={{
                    marginTop: 10,
                    paddingTop: 10,
                    borderTopWidth: 1,
                    borderTopColor: theme.colors.border,
                  }}
                >
                  <Text style={{ color: theme.colors.primary, fontWeight: "700", fontSize: 12, marginBottom: 6 }}>CLIENT ON ROSTER</Text>
                  <ClientRosterSummary client={shift.clients} variant="compact" />
                </View>
              </AppCard>
            </Pressable>
          ))}
      </ScrollView>
    </View>
  );
}
