import { AppButton } from "@/components/ui/AppButton";
import { AppCard } from "@/components/ui/AppCard";
import { AppHeader } from "@/components/ui/AppHeader";
import { AppInput } from "@/components/ui/AppInput";
import { theme } from "@/constants/theme";
import { listManagerCoverageShifts, type ManagerCoverageRow } from "@/lib/services/manager-ops";
import {
  filterCandidatesByAvailability,
  getShiftForSickCover,
  rpcListSickCoverCandidates,
  startSickCoverBroadcast,
} from "@/lib/services/sick-cover-agent";
import { draftSickCoverBroadcastMessage } from "@/lib/services/sick-cover-ai";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, Switch, Text, View } from "react-native";

function formatShiftLine(s: ManagerCoverageRow) {
  const a = new Date(s.start_at);
  const b = new Date(s.end_at);
  const t = `${a.toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} – ${b.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`;
  return `${s.clients?.full_name ?? "Client"} · ${t}`;
}

const DEFAULT_MSG =
  "A teammate can't make their shift. If you're available to cover, open Alerts and tap Accept. If not, tap Decline — no worries. First acceptance gets the shift; everyone else is notified automatically.";

export default function ManagerSickCoverScreen() {
  const [shifts, setShifts] = useState<ManagerCoverageRow[]>([]);
  const [loadingShifts, setLoadingShifts] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [requireAvail, setRequireAvail] = useState(false);
  const [previewNames, setPreviewNames] = useState<string[]>([]);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [message, setMessage] = useState(DEFAULT_MSG);
  const [sending, setSending] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  const loadShifts = useCallback(async () => {
    try {
      const rows = await listManagerCoverageShifts();
      setShifts(rows);
      setSelectedId((prev) => prev ?? rows[0]?.id ?? null);
    } catch {
      setShifts([]);
    } finally {
      setLoadingShifts(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoadingShifts(true);
      void loadShifts();
    }, [loadShifts])
  );

  const selected = shifts.find((s) => s.id === selectedId) ?? null;

  const onPreview = async () => {
    if (!selectedId) {
      Alert.alert("Pick a shift", "Select which shift needs cover.");
      return;
    }
    setPreviewLoading(true);
    try {
      const sh = await getShiftForSickCover(selectedId);
      if (!sh) {
        setPreviewNames([]);
        Alert.alert("Not found", "Could not load that shift.");
        return;
      }
      const raw = await rpcListSickCoverCandidates(selectedId, sh.worker_id);
      const filtered = filterCandidatesByAvailability(raw, new Date(sh.start_at), new Date(sh.end_at), requireAvail);
      setPreviewNames(filtered.map((c) => c.full_name ?? c.worker_id.slice(0, 8)));
      if (filtered.length === 0) {
        Alert.alert(
          "No matches",
          requireAvail
            ? "Nobody is both roster-free and matching saved weekly availability. Turn off the availability filter or widen your pool in Supabase (profiles.availability_weekly)."
            : "Nobody is free in that time window — check shifts in Supabase."
        );
      }
    } catch (e) {
      setPreviewNames([]);
      Alert.alert("Preview failed", e instanceof Error ? e.message : "Try again.");
    } finally {
      setPreviewLoading(false);
    }
  };

  const onDraftAi = async () => {
    if (!selectedId) {
      Alert.alert("Pick a shift", "Select a shift first.");
      return;
    }
    setAiLoading(true);
    try {
      const sh = await getShiftForSickCover(selectedId);
      if (!sh) {
        Alert.alert("Not found", "Could not load shift.");
        return;
      }
      const start = new Date(sh.start_at);
      const end = new Date(sh.end_at);
      const timeRange = `${start.toLocaleString([], { dateStyle: "medium", timeStyle: "short" })} – ${end.toLocaleTimeString([], { timeStyle: "short" })}`;
      const names =
        previewNames.length > 0
          ? previewNames.slice(0, 15).join(", ")
          : "Available workers (preview the list for exact names)";
      const { text, error } = await draftSickCoverBroadcastMessage({
        clientName: sh.clients?.full_name ?? "Client",
        suburb: sh.clients?.suburb ?? null,
        timeRange,
        candidateSummary: names,
      });
      if (text) setMessage(text);
      else Alert.alert("AI draft", error ?? "Add EXPO_PUBLIC_OPENAI_API_KEY for live drafting, or edit the message yourself.");
    } finally {
      setAiLoading(false);
    }
  };

  const onSend = async () => {
    if (!selectedId || !selected) {
      Alert.alert("Pick a shift", "Select which shift needs cover.");
      return;
    }
    if (!message.trim()) {
      Alert.alert("Message", "Add a short message for workers.");
      return;
    }
    setSending(true);
    try {
      const res = await startSickCoverBroadcast({
        shiftId: selectedId,
        excludeWorkerId: selected.worker_id,
        message: message.trim(),
        requireAvailabilityMatch: requireAvail,
      });
      if (!res.ok) Alert.alert("Not sent", res.error);
      else Alert.alert("Notifications sent", `Alerted ${res.notified} worker(s). First Accept assigns the shift; others get an automatic follow-up.`);
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Failed.");
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Sick cover assistant" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}>
        <AppCard style={{ gap: 8 }}>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>How it works</Text>
          <Text style={{ color: theme.colors.textSecondary, lineHeight: 22 }}>
            When someone calls in sick, pick their shift below. We find workers who don&apos;t already have a clashing shift. Optional: require saved weekly availability on their profile. Everyone gets an in-app alert; the{" "}
            <Text style={{ fontWeight: "700" }}>first person who taps Accept</Text> takes the shift — others are told the slot is filled (like a simple AI routing agent).
          </Text>
        </AppCard>

        {loadingShifts ? <ActivityIndicator color={theme.colors.primary} /> : null}

        <AppCard style={{ gap: 10 }}>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>Shift needing cover</Text>
          <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>Usually the sick worker is excluded automatically.</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {shifts.map((s) => (
              <Pressable
                key={s.id}
                onPress={() => setSelectedId(s.id)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  borderRadius: 12,
                  borderWidth: 1,
                  maxWidth: 280,
                  borderColor: selectedId === s.id ? theme.colors.primary : theme.colors.border,
                  backgroundColor: selectedId === s.id ? "#ECFEFF" : "#fff",
                }}
              >
                <Text style={{ color: theme.colors.textPrimary, fontWeight: "600" }} numberOfLines={3}>
                  {formatShiftLine(s)}
                </Text>
                <Text style={{ color: theme.colors.textSecondary, fontSize: 11, marginTop: 4 }}>
                  {s.worker?.full_name ?? "Unassigned"} · {s.status}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </AppCard>

        <AppCard style={{ gap: 12 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>Match weekly availability</Text>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12, marginTop: 4 }}>
                Uses <Text style={{ fontWeight: "600" }}>profiles.availability_weekly</Text> in Supabase. Leave off to message everyone who is roster-free.
              </Text>
            </View>
            <Switch value={requireAvail} onValueChange={setRequireAvail} trackColor={{ false: "#CBD5E1", true: "#99F6E4" }} thumbColor={requireAvail ? theme.colors.primary : "#f4f4f5"} />
          </View>
          <AppButton label={previewLoading ? "Loading…" : "Preview who will be messaged"} variant="secondary" onPress={() => void onPreview()} disabled={previewLoading} />
          {previewNames.length > 0 ? (
            <Text style={{ color: theme.colors.textSecondary }}>
              <Text style={{ fontWeight: "700", color: theme.colors.textPrimary }}>{previewNames.length}</Text> worker(s): {previewNames.join(", ")}
            </Text>
          ) : null}
        </AppCard>

        <AppCard style={{ gap: 10 }}>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>Message</Text>
          <AppInput
            value={message}
            onChangeText={setMessage}
            placeholder="Short, clear message"
            multiline
            style={{ minHeight: 120, height: 120, paddingTop: 12, textAlignVertical: "top" }}
          />
          <AppButton label={aiLoading ? "Drafting…" : "Draft with AI (optional)"} variant="secondary" onPress={() => void onDraftAi()} disabled={aiLoading} />
        </AppCard>

        <AppButton label={sending ? "Sending…" : "Send alerts to all candidates"} onPress={() => void onSend()} disabled={sending} />
      </ScrollView>
    </View>
  );
}
