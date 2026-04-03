import { AppButton } from "@/components/ui/AppButton";
import { AppCard } from "@/components/ui/AppCard";
import { AppHeader } from "@/components/ui/AppHeader";
import { AppInput } from "@/components/ui/AppInput";
import { theme } from "@/constants/theme";
import { useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";

export default function CoordinatorCarePlanEditorScreen() {
  const [routine, setRoutine] = useState("Morning medication at 11:30 AM, followed by meal prep and mobility walk.");
  const [communication, setCommunication] = useState("Speak slowly and confirm instructions in short steps.");
  const [mobility, setMobility] = useState("Use rollator for outdoor movement and assist on stairs.");
  const [notes, setNotes] = useState("Escalate to coordinator if stress remains elevated for over 30 minutes.");

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Care Plan Editor" />
      <ScrollView contentContainerStyle={{ padding: theme.spacing.md, gap: theme.spacing.sm }}>
        <AppCard style={{ gap: theme.spacing.sm }}>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>John Smith - version 12</Text>
          <AppInput value={routine} onChangeText={setRoutine} placeholder="Daily routine" />
          <AppInput value={communication} onChangeText={setCommunication} placeholder="Communication needs" />
          <AppInput value={mobility} onChangeText={setMobility} placeholder="Mobility notes" />
          <AppInput value={notes} onChangeText={setNotes} placeholder="Important notes" />
          <AppButton
            label="Save Version"
            onPress={() => Alert.alert("Version saved", "Care plan v13 is now active and available to workers.")}
          />
        </AppCard>

        <AppCard>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>Version history</Text>
          <Text style={{ marginTop: 4, color: theme.colors.textSecondary }}>v12 · Updated 2 days ago by Rina Patel</Text>
          <Text style={{ marginTop: 4, color: theme.colors.textSecondary }}>v11 · Updated 9 days ago by Rina Patel</Text>
        </AppCard>
      </ScrollView>
    </View>
  );
}
