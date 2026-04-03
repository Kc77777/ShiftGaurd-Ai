import { ClientRosterSummary } from "@/components/clients/ClientRosterSummary";
import { AppButton } from "@/components/ui/AppButton";
import { AppCard } from "@/components/ui/AppCard";
import { AppInput } from "@/components/ui/AppInput";
import { theme } from "@/constants/theme";
import { listCoordinatorWorkers, type CoordinatorWorkerRow } from "@/lib/services/coordinator-backend";
import {
  getShiftOpenForOffers,
  listOffersForShift,
  sendShiftOffer,
  type StaffOfferListItem,
} from "@/lib/services/shift-offers";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from "react-native";

type Props = { shiftId: string };

export function SendShiftOfferContent({ shiftId }: Props) {
  const [workers, setWorkers] = useState<CoordinatorWorkerRow[]>([]);
  const [shift, setShift] = useState<Awaited<ReturnType<typeof getShiftOpenForOffers>>>(null);
  const [existing, setExisting] = useState<StaffOfferListItem[]>([]);
  const [workerId, setWorkerId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    try {
      const [s, w, o] = await Promise.all([getShiftOpenForOffers(shiftId), listCoordinatorWorkers(), listOffersForShift(shiftId)]);
      setShift(s);
      setWorkers(w);
      setExisting(o);
    } catch (e) {
      setShift(null);
      setWorkers([]);
      setExisting([]);
      Alert.alert("Could not load", e instanceof Error ? e.message : "Try again.");
    } finally {
      setLoading(false);
    }
  }, [shiftId]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load();
    }, [load])
  );

  const onSend = async () => {
    if (!workerId) {
      Alert.alert("Pick a teammate", "Choose who should receive this offer.");
      return;
    }
    setSending(true);
    const res = await sendShiftOffer({ shiftId, workerId, personalMessage: message.trim() || undefined });
    setSending(false);
    if (!res.ok) Alert.alert("Not sent", res.error);
    else {
      Alert.alert("Offer sent", "They will see it in their Shift offers tab.");
      setMessage("");
      void load();
    }
  };

  if (loading) {
    return <ActivityIndicator color={theme.colors.primary} style={{ marginTop: 24 }} />;
  }

  if (!shift) {
    return (
      <AppCard style={{ margin: theme.spacing.md }}>
        <Text style={{ color: theme.colors.danger, fontWeight: "600" }}>Shift not found or you do not have access.</Text>
      </AppCard>
    );
  }

  const filled = shift.worker_id != null;
  const timeLine = /^\d{4}-\d{2}-\d{2}T/.test(shift.start_at)
    ? `${new Date(shift.start_at).toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} – ${new Date(shift.end_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`
    : `${shift.start_at} – ${shift.end_at}`;

  return (
    <ScrollView contentContainerStyle={{ padding: theme.spacing.md, gap: theme.spacing.sm, paddingBottom: 40 }}>
      <AppCard style={{ gap: 8 }}>
        <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>{shift.clients?.full_name ?? "Client"}</Text>
        <Text style={{ color: theme.colors.textSecondary }}>{timeLine}</Text>
        <View style={{ paddingTop: 4 }}>
          <Text style={{ color: theme.colors.primary, fontWeight: "700", fontSize: 11, marginBottom: 4 }}>Client details</Text>
          <ClientRosterSummary client={shift.clients} variant="compact" />
        </View>
        {filled ? (
          <Text style={{ color: theme.colors.warning, fontWeight: "600", marginTop: 4 }}>
            This shift already has someone assigned. Offers are only for open slots — create a new open shift or clear the assignment in Supabase.
          </Text>
        ) : (
          <Text style={{ color: theme.colors.textSecondary, marginTop: 4 }}>
            Choose a team member below. They can accept or decline without pressure; the first acceptance fills the shift.
          </Text>
        )}
      </AppCard>

      {existing.length > 0 ? (
        <AppCard style={{ gap: 8 }}>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>Recent offers</Text>
          {existing.map((o) => (
            <Text key={o.id} style={{ color: theme.colors.textSecondary }}>
              {o.worker?.full_name ?? "Worker"} · {o.status}
              {o.status === "pending" ? " · waiting for reply" : ""}
            </Text>
          ))}
        </AppCard>
      ) : null}

      <AppCard style={{ gap: theme.spacing.sm }}>
        <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>Send to</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {workers.map((w) => (
            <Pressable
              key={w.id}
              disabled={filled}
              onPress={() => setWorkerId(w.id)}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 12,
                borderWidth: 1,
                opacity: filled ? 0.45 : 1,
                borderColor: workerId === w.id ? theme.colors.primary : theme.colors.border,
                backgroundColor: workerId === w.id ? "#ECFEFF" : "#fff",
              }}
            >
              <Text style={{ color: theme.colors.textPrimary, fontWeight: "600", maxWidth: 140 }} numberOfLines={1}>
                {w.full_name ?? w.id.slice(0, 8)}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
        <Text style={{ color: theme.colors.textPrimary, fontWeight: "700", marginTop: 8 }}>Personal note (optional)</Text>
        <AppInput
          value={message}
          onChangeText={setMessage}
          placeholder="e.g. Close to your home — let us know either way. Thanks!"
          multiline
        />
        <AppButton label={sending ? "Sending…" : "Send offer"} onPress={() => void onSend()} disabled={sending || filled} />
      </AppCard>
    </ScrollView>
  );
}
