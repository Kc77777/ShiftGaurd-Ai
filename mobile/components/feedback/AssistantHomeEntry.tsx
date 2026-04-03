import { AppButton } from "@/components/ui/AppButton";
import { AppCard } from "@/components/ui/AppCard";
import { theme } from "@/constants/theme";
import { Text, View } from "react-native";

export function AssistantHomeEntry({
  onOpenAssistant,
  showIncidentHint,
  syncPendingCount,
}: {
  onOpenAssistant: () => void;
  showIncidentHint?: boolean;
  syncPendingCount?: number;
}) {
  return (
    <AppCard style={{ gap: 10 }}>
      <View style={{ gap: 4 }}>
        <Text style={{ color: theme.colors.textPrimary, fontWeight: "700", fontSize: 16 }}>AI assistant</Text>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 13, lineHeight: 18 }}>
          Chat with OpenAI about your shift or the app — your roster context is included automatically.
        </Text>
      </View>
      {showIncidentHint ? (
        <Text style={{ color: theme.colors.danger, fontSize: 12, fontWeight: "600" }}>
          Stress pattern flagged — open chat or use Report issue.
        </Text>
      ) : null}
      {syncPendingCount != null && syncPendingCount > 0 ? (
        <Text style={{ color: theme.colors.warning, fontSize: 12 }}>{`${syncPendingCount} action(s) waiting to sync.`}</Text>
      ) : null}
      <AppButton label="Open chat" variant="secondary" onPress={onOpenAssistant} />
    </AppCard>
  );
}
