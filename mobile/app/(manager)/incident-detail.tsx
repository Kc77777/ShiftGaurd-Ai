import { AppButton } from "@/components/ui/AppButton";
import { AppCard } from "@/components/ui/AppCard";
import { AppHeader } from "@/components/ui/AppHeader";
import { AppInput } from "@/components/ui/AppInput";
import { theme } from "@/constants/theme";
import { useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";

export default function ManagerIncidentDetailScreen() {
  const [note, setNote] = useState("Called worker and requested immediate safety check + follow-up update in 15 minutes.");
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Incident Detail" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
        <AppCard>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>Medication mismatch reported</Text>
          <Text style={{ marginTop: 4, color: theme.colors.textSecondary }}>Severity: CRITICAL · State: NEW</Text>
          <Text style={{ marginTop: 4, color: theme.colors.textSecondary }}>
            Client: John Smith · Worker: Taylor Morris · Reported: 5:42 AM
          </Text>
        </AppCard>
        <AppCard style={{ gap: 10 }}>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>Manager escalation notes</Text>
          <AppInput value={note} onChangeText={setNote} placeholder="Add manager actions and follow-up" />
          <AppButton label="Mark Under Review" onPress={() => Alert.alert("Updated", "Incident set to under review.")} />
          <AppButton label="Mark Resolved" onPress={() => Alert.alert("Resolved", "Incident closed with escalation log.")} />
        </AppCard>
      </ScrollView>
    </View>
  );
}
