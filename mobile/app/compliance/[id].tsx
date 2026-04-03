import { AppHeader } from "../../components/ui/AppHeader";
import { AppButton } from "../../components/ui/AppButton";
import { Chip } from "../../components/ui/Chip";
import { theme } from "../../constants/theme";
import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { generateSmartLog, getComplianceChecklist, shouldSuggestIncident } from "@/lib/services/ai-assistant";
import { InlineBanner } from "@/components/feedback/InlineBanner";
import { useWorkerFlowStore } from "@/state/worker-flow-store";
import { startVoiceCapture, stopVoiceCapture, transcribeVoiceToStructuredNote } from "@/lib/services/voice-transcript";
import { upsertComplianceLog } from "@/lib/services/worker-backend";
import { router, useLocalSearchParams } from "expo-router";

const ACTIVITIES = ["Personal Care", "Meal Prep", "Medication", "Community Access", "Transport", "Social Support", "Cleaning", "Exercise"];

export default function ComplianceScreen() {
  const { id: shiftParam } = useLocalSearchParams<{ id: string }>();
  const shiftId = shiftParam && shiftParam !== "none" ? String(shiftParam) : "";
  const { stressSignals, addStressSignal, voiceDraft, setVoiceDraft } = useWorkerFlowStore();
  const [selected, setSelected] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [recording, setRecording] = useState(false);
  const [voiceSessionId, setVoiceSessionId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const aiDraft = generateSmartLog(selected, notes);
  const checklist = getComplianceChecklist({ hasNotes: notes.trim().length >= 10, hasActivities: selected.length > 0, hasIncidentReview: true });

  const toggle = (item: string) => {
    setSelected((prev) => (prev.includes(item) ? prev.filter((p) => p !== item) : [...prev, item]));
  };

  if (!shiftId) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
        <AppHeader title="Quick Log" />
        <View style={{ padding: 16, gap: 8 }}>
          <Text style={{ color: theme.colors.textSecondary }}>
            Open Quick Log from a shift (Home or Shifts → shift → Add Notes) so it is linked to a shift id.
          </Text>
          <AppButton label="Back" variant="secondary" onPress={() => router.back()} />
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Quick Log" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <Text style={{ color: theme.colors.textPrimary, fontWeight: "700", fontSize: 18 }}>Activities completed</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          {ACTIVITIES.map((a) => (
            <Chip key={a} label={a} active={selected.includes(a)} onPress={() => toggle(a)} />
          ))}
        </View>

        <Text style={{ color: theme.colors.textPrimary, fontWeight: "700", fontSize: 18, marginTop: 8 }}>Additional notes</Text>
        <TextInput
          multiline
          value={notes}
          onChangeText={setNotes}
          placeholder="Add anything important for follow-up support."
          placeholderTextColor={theme.colors.muted}
          style={{
            minHeight: 120,
            borderWidth: 1.5,
            borderColor: theme.colors.border,
            borderRadius: 12,
            padding: 12,
            backgroundColor: "#fff",
            textAlignVertical: "top",
          }}
        />
        <Text style={{ color: theme.colors.textPrimary, fontWeight: "700", fontSize: 18, marginTop: 8 }}>AI generated summary</Text>
        <InlineBanner message={aiDraft} />
        <Text style={{ color: theme.colors.textPrimary, fontWeight: "700", fontSize: 18, marginTop: 8 }}>Voice to note</Text>
        <InlineBanner message={voiceDraft || "Tap Start Voice Capture, then Stop & Transcribe to generate structured notes."} />
        <AppButton
          label={recording ? "Stop & Transcribe" : "Start Voice Capture"}
          onPress={async () => {
            if (!recording) {
              const session = startVoiceCapture();
              setVoiceSessionId(session.id);
              setRecording(true);
              return;
            }
            const ended = stopVoiceCapture({ id: voiceSessionId ?? `voice-${Date.now()}`, startedAt: new Date(Date.now() - 6000).toISOString() });
            const result = await transcribeVoiceToStructuredNote({ seedText: notes, durationSec: ended.durationSec });
            setVoiceDraft(result.structured);
            setNotes((prev) => (prev ? `${prev}\n${result.transcript}` : result.transcript));
            setRecording(false);
          }}
        />
        {shouldSuggestIncident(stressSignals) ? (
          <InlineBanner message="Stress pattern detected. Consider submitting an incident report." />
        ) : (
          <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>No incident risk signals detected.</Text>
        )}
        <AppButton label="Mark stress signal" variant="secondary" onPress={addStressSignal} />

        <Text style={{ color: theme.colors.textPrimary, fontWeight: "700", fontSize: 18, marginTop: 8 }}>Photo (optional)</Text>
        <Pressable
          onPress={() =>
            Alert.alert("Photos coming soon", "Attachment upload will be enabled in a future app update for store compliance testing.")
          }
          style={{
            height: 120,
            borderRadius: 12,
            borderWidth: 2,
            borderStyle: "dashed",
            borderColor: theme.colors.border,
            backgroundColor: "#fff",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ color: theme.colors.textSecondary }}>Tap to add photo</Text>
          <Text style={{ color: theme.colors.muted, fontSize: 12, marginTop: 4 }}>Not available in this build</Text>
        </Pressable>
      </ScrollView>
      <View style={{ borderTopWidth: 1, borderTopColor: theme.colors.border, padding: 16, paddingBottom: 20 }}>
        <View style={{ marginBottom: 8 }}>
          {checklist.map((item) => (
            <Text key={item.key} style={{ color: item.done ? theme.colors.success : theme.colors.warning, fontSize: 12 }}>
              {item.done ? "✓" : "•"} {item.label}
            </Text>
          ))}
        </View>
        <AppButton
          label={saving ? "Saving…" : "Submit & Finish"}
          disabled={saving}
          onPress={async () => {
            if (notes.trim().length < 10) {
              Alert.alert("More detail needed", "Please write at least a short note before submitting.");
              return;
            }
            setSaving(true);
            try {
              await upsertComplianceLog({
                shiftId,
                activities: selected,
                notes: notes.trim(),
                aiSummary: aiDraft,
                checklist: Object.fromEntries(checklist.map((c) => [c.key, c.done])),
              });
              Alert.alert("Saved", "Compliance log saved.", [
                { text: "OK", onPress: () => router.back() },
              ]);
            } catch (e) {
              Alert.alert("Could not save", e instanceof Error ? e.message : "Try again.");
            } finally {
              setSaving(false);
            }
          }}
        />
      </View>
    </View>
  );
}
