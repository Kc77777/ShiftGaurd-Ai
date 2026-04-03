import { ScheduleWhenPickers, formatShiftDateLocal, formatShiftTimeLocal } from "@/components/roster/ScheduleWhenPickers";
import { AppButton } from "@/components/ui/AppButton";
import { AppCard } from "@/components/ui/AppCard";
import { theme } from "@/constants/theme";
import {
  createCoordinatorShift,
  listCoordinatorClients,
  listCoordinatorWorkers,
  type CoordinatorClientRow,
  type CoordinatorWorkerRow,
} from "@/lib/services/coordinator-backend";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from "react-native";

type Props = {
  intro?: string;
};

export function CreateShiftForm({ intro }: Props) {
  const [clients, setClients] = useState<CoordinatorClientRow[]>([]);
  const [workers, setWorkers] = useState<CoordinatorWorkerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [clientId, setClientId] = useState<string | null>(null);
  const [workerId, setWorkerId] = useState<string | null>(null);
  const [openShift, setOpenShift] = useState(false);
  const [shiftDate, setShiftDate] = useState(() => new Date());
  const [startTime, setStartTime] = useState(() => {
    const d = new Date();
    d.setHours(9, 0, 0, 0);
    return d;
  });
  const [endTime, setEndTime] = useState(() => {
    const d = new Date();
    d.setHours(17, 0, 0, 0);
    return d;
  });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [c, w] = await Promise.all([listCoordinatorClients(), listCoordinatorWorkers()]);
      setClients(c);
      setWorkers(w);
    } catch {
      setClients([]);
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

  const onCreate = async () => {
    if (!clientId) {
      Alert.alert("Almost there", "Choose a client for this shift.");
      return;
    }
    if (!openShift && !workerId) {
      Alert.alert("Assign or leave open", 'Pick a team member now, or tap "Open shift — send offers later".');
      return;
    }
    setSaving(true);
    const res = await createCoordinatorShift({
      clientId,
      workerId: openShift ? null : workerId,
      date: formatShiftDateLocal(shiftDate),
      startLocal: formatShiftTimeLocal(startTime),
      endLocal: formatShiftTimeLocal(endTime),
    });
    setSaving(false);
    if (!res.ok) Alert.alert("Could not save", res.error);
    else {
      Alert.alert(
        "Saved",
        openShift
          ? "Open shift is on the roster. Open it to send offers to workers."
          : "The shift is scheduled and assigned."
      );
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: theme.spacing.md, gap: theme.spacing.sm }}>
      {loading ? <ActivityIndicator color={theme.colors.primary} /> : null}
      {intro ? (
        <Text style={{ color: theme.colors.textSecondary, fontSize: theme.type.body, lineHeight: 22 }}>{intro}</Text>
      ) : null}
      <AppCard style={{ gap: theme.spacing.sm }}>
        <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>Client</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {clients.map((c) => (
            <Pressable
              key={c.id}
              onPress={() => setClientId(c.id)}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: clientId === c.id ? theme.colors.primary : theme.colors.border,
                backgroundColor: clientId === c.id ? "#ECFEFF" : "#fff",
              }}
            >
              <Text style={{ color: theme.colors.textPrimary, fontWeight: "600", maxWidth: 140 }} numberOfLines={1}>
                {c.full_name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <Text style={{ color: theme.colors.textPrimary, fontWeight: "700", marginTop: 8 }}>Team member</Text>
        <Pressable
          onPress={() => {
            setOpenShift(true);
            setWorkerId(null);
          }}
          style={{
            paddingHorizontal: 12,
            paddingVertical: 10,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: openShift ? theme.colors.primary : theme.colors.border,
            backgroundColor: openShift ? "#ECFEFF" : "#fff",
            marginBottom: 8,
          }}
        >
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "600" }}>Open shift — send offers later</Text>
          <Text style={{ color: theme.colors.textSecondary, fontSize: 12, marginTop: 4 }}>
            We will leave the slot unassigned so you can invite people from shift details.
          </Text>
        </Pressable>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {workers.map((w) => (
            <Pressable
              key={w.id}
              onPress={() => {
                setOpenShift(false);
                setWorkerId(w.id);
              }}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: !openShift && workerId === w.id ? theme.colors.primary : theme.colors.border,
                backgroundColor: !openShift && workerId === w.id ? "#ECFEFF" : "#fff",
              }}
            >
              <Text style={{ color: theme.colors.textPrimary, fontWeight: "600", maxWidth: 140 }} numberOfLines={1}>
                {w.full_name ?? w.id.slice(0, 8)}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <ScheduleWhenPickers
          shiftDate={shiftDate}
          onShiftDateChange={setShiftDate}
          startTime={startTime}
          onStartTimeChange={setStartTime}
          endTime={endTime}
          onEndTimeChange={setEndTime}
        />
        <Text style={{ color: theme.colors.textSecondary, fontSize: theme.type.caption }}>
          Times use your device local timezone. Open shifts appear as &quot;unfilled&quot; until someone accepts an offer.
        </Text>
        <AppButton label={saving ? "Saving…" : "Save shift"} onPress={() => void onCreate()} disabled={saving} />
      </AppCard>
    </ScrollView>
  );
}
