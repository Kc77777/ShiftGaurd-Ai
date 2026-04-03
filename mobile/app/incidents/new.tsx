import { AppHeader } from "../../components/ui/AppHeader";
import { AppButton } from "../../components/ui/AppButton";
import { Chip } from "../../components/ui/Chip";
import { theme } from "../../constants/theme";
import { createWorkerIncident } from "@/lib/services/worker-backend";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, Text, TextInput, View } from "react-native";

const TYPES = ["Medical", "Behavior", "Safety", "Other"];
const SEVERITIES = ["Low", "Medium", "High", "Critical"];

function toSeverity(s: string): "low" | "medium" | "high" | "critical" {
  const x = s.toLowerCase();
  if (x === "low" || x === "medium" || x === "high" || x === "critical") return x;
  return "medium";
}

export default function IncidentScreen() {
  const { shiftId, clientId } = useLocalSearchParams<{ shiftId?: string; clientId?: string }>();
  const [step, setStep] = useState(1);
  const [type, setType] = useState("");
  const [severity, setSeverity] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const canContinue = useMemo(() => {
    if (step === 1) return !!type;
    if (step === 2) return !!severity;
    if (step === 3) return description.trim().length >= 12;
    return true;
  }, [step, type, severity, description]);

  const next = () => {
    if (!canContinue) {
      Alert.alert("Missing details", "Please complete this step before continuing.");
      return;
    }
    if (step < 4) return setStep(step + 1);
    void submitIncident();
  };

  async function submitIncident() {
    setSubmitting(true);
    try {
      await createWorkerIncident({
        shiftId: shiftId && shiftId !== "undefined" ? shiftId : undefined,
        clientId: clientId && clientId !== "undefined" ? clientId : undefined,
        incidentType: type,
        severity: toSeverity(severity),
        description: description.trim(),
      });
      Alert.alert("Submitted", "Incident saved to your organisation.", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Submit failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Report Incident" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <Text style={{ color: theme.colors.textSecondary, fontWeight: "600" }}>{`Step ${step} of 4`}</Text>
        <View style={{ height: 6, backgroundColor: "#E2E8F0", borderRadius: 999 }}>
          <View style={{ height: 6, width: `${(step / 4) * 100}%`, borderRadius: 999, backgroundColor: theme.colors.primary }} />
        </View>

        {step === 1 ? (
          <>
            <Text style={{ color: theme.colors.textPrimary, fontWeight: "700", fontSize: 18 }}>Select incident type</Text>
            <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap" }}>
              {TYPES.map((t) => (
                <Chip key={t} label={t} active={type === t} onPress={() => setType(t)} />
              ))}
            </View>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <Text style={{ color: theme.colors.textPrimary, fontWeight: "700", fontSize: 18 }}>Select severity</Text>
            <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap" }}>
              {SEVERITIES.map((s) => (
                <Chip key={s} label={s} active={severity === s} onPress={() => setSeverity(s)} />
              ))}
            </View>
          </>
        ) : null}

        {step === 3 ? (
          <>
            <Text style={{ color: theme.colors.textPrimary, fontWeight: "700", fontSize: 18 }}>Describe what happened</Text>
            <TextInput
              multiline
              value={description}
              onChangeText={setDescription}
              placeholder="Provide clear details so coordinator can act quickly."
              placeholderTextColor={theme.colors.muted}
              style={{
                minHeight: 130,
                borderWidth: 1.5,
                borderColor: theme.colors.border,
                borderRadius: 12,
                padding: 12,
                backgroundColor: "#fff",
                textAlignVertical: "top",
              }}
            />
          </>
        ) : null}

        {step === 4 ? (
          <View style={{ backgroundColor: "#fff", borderRadius: 16, borderWidth: 1, borderColor: theme.colors.border, padding: 14, gap: 6 }}>
            <Text style={{ color: theme.colors.textPrimary, fontWeight: "700", fontSize: 18 }}>Review</Text>
            <Text style={{ color: theme.colors.textSecondary }}>{`Type: ${type}`}</Text>
            <Text style={{ color: theme.colors.textSecondary }}>{`Severity: ${severity}`}</Text>
            <Text style={{ color: theme.colors.textSecondary }}>{`Description: ${description}`}</Text>
          </View>
        ) : null}
      </ScrollView>
      <View style={{ borderTopWidth: 1, borderTopColor: theme.colors.border, padding: 16, paddingBottom: 20 }}>
        {submitting ? (
          <ActivityIndicator color={theme.colors.primary} />
        ) : (
          <AppButton label={step === 4 ? "Submit Incident" : "Continue"} onPress={next} disabled={submitting} />
        )}
      </View>
    </View>
  );
}
