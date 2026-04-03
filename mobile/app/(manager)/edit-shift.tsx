import { AppButton } from "@/components/ui/AppButton";
import { AppCard } from "@/components/ui/AppCard";
import { AppHeader } from "@/components/ui/AppHeader";
import { AppInput } from "@/components/ui/AppInput";
import { theme } from "@/constants/theme";
import { updateManagerShift } from "@/lib/services/manager-ops";
import { managerEditShiftSchema } from "@/lib/validation/manager";
import { useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";

export default function ManagerEditShiftScreen() {
  const [worker, setWorker] = useState("Maya Singh");
  const [time, setTime] = useState("06:00-10:00");
  const [client, setClient] = useState("John Smith");
  const [urgent, setUrgent] = useState("YES");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const onSave = async () => {
    const parsed = managerEditShiftSchema.safeParse({ client, worker, time, urgent });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check all fields.");
      return;
    }
    try {
      setLoading(true);
      setError("");
      await updateManagerShift(parsed.data);
      Alert.alert("Shift updated", "Reassignment saved and notifications drafted for approval.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update shift.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Edit / Reassign Shift" />
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <AppCard style={{ gap: 10 }}>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>Reassignment in progress</Text>
          <AppInput value={client} onChangeText={setClient} placeholder="Client" />
          <AppInput value={worker} onChangeText={setWorker} placeholder="New worker" />
          <AppInput value={time} onChangeText={setTime} placeholder="Updated shift time" />
          <AppInput value={urgent} onChangeText={setUrgent} placeholder="Urgent? YES / NO" />
          {error ? <Text style={{ color: theme.colors.danger }}>{error}</Text> : null}
          <AppButton
            label={loading ? "Saving..." : "Save Changes + Notify Team"}
            onPress={onSave}
            disabled={loading}
          />
        </AppCard>
      </ScrollView>
    </View>
  );
}
