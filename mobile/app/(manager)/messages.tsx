import { AppButton } from "@/components/ui/AppButton";
import { AppCard } from "@/components/ui/AppCard";
import { AppHeader } from "@/components/ui/AppHeader";
import { AppInput } from "@/components/ui/AppInput";
import { theme } from "@/constants/theme";
import { sendManagerBroadcast } from "@/lib/services/manager-ops";
import { managerMessageSchema } from "@/lib/validation/manager";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";

export default function ManagerMessagesScreen() {
  const [recipients, setRecipients] = useState("Available Morning Workers");
  const [message, setMessage] = useState("Urgent coverage needed for 6:00 AM Coburg shift. Reply YES if available.");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const onSend = async () => {
    const parsed = managerMessageSchema.safeParse({ recipients, message });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check message details.");
      return;
    }
    try {
      setLoading(true);
      setError("");
      await sendManagerBroadcast(parsed.data);
      Alert.alert("Sent", "Operational message has been sent.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to send message.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Operational Messaging" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
        <AppCard style={{ gap: 8 }}>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>Sick cover assistant</Text>
          <Text style={{ color: theme.colors.textSecondary }}>
            Auto-find workers who are free, notify them in Alerts, and let the first Accept take the shift — others are cleared automatically.
          </Text>
          <AppButton label="Open sick cover assistant" variant="secondary" onPress={() => router.push("/(manager)/sick-cover")} />
        </AppCard>
        <AppCard style={{ gap: 10 }}>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>Urgent Broadcast</Text>
          <AppInput value={recipients} onChangeText={setRecipients} placeholder="Recipients / group" />
          <AppInput value={message} onChangeText={setMessage} placeholder="Message body" />
          {error ? <Text style={{ color: theme.colors.danger }}>{error}</Text> : null}
          <AppButton label={loading ? "Sending..." : "Send Broadcast"} onPress={onSend} disabled={loading} />
        </AppCard>
      </ScrollView>
    </View>
  );
}
