import { AppHeader } from "@/components/ui/AppHeader";
import { AppInput } from "@/components/ui/AppInput";
import { AppButton } from "@/components/ui/AppButton";
import { theme } from "@/constants/theme";
import { useMessageStore } from "@/state/message-store";
import { ScrollView, Text, View } from "react-native";

export default function MessagesScreen() {
  const { thread, draft, setDraft, sendFromWorker } = useMessageStore();
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Team Messages" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 8 }}>
        {thread.map((m) => (
          <View
            key={m.id}
            style={{
              alignSelf: m.sender === "worker" ? "flex-end" : "flex-start",
              backgroundColor: m.sender === "worker" ? "#E0F2FE" : "#FFFFFF",
              borderRadius: 12,
              borderWidth: 1,
              borderColor: theme.colors.border,
              padding: 10,
              maxWidth: "84%",
            }}
          >
            <Text style={{ color: theme.colors.textPrimary }}>{m.text}</Text>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 11, marginTop: 4 }}>{new Date(m.createdAt).toLocaleTimeString()}</Text>
          </View>
        ))}
      </ScrollView>
      <View style={{ borderTopWidth: 1, borderTopColor: theme.colors.border, padding: 16, paddingBottom: 20, gap: 8 }}>
        <AppInput placeholder="Type update to coordinator..." value={draft} onChangeText={setDraft} />
        <AppButton label="Send Update" onPress={sendFromWorker} disabled={!draft.trim()} />
      </View>
    </View>
  );
}
