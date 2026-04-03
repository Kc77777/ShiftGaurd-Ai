import { AppCard } from "@/components/ui/AppCard";
import { theme } from "@/constants/theme";
import type { ShiftAssistantInsights } from "@/lib/services/ai-assistant";
import { Text, View } from "react-native";

const bands = theme.aiBands;

function Band({ type, title, lines }: { type: keyof typeof bands; title?: string; lines: string[] }) {
  if (lines.length === 0) return null;
  const c = bands[type];
  const label = title ?? c.label;
  return (
    <View
      style={{
        backgroundColor: c.bg,
        borderRadius: theme.radius.input,
        borderWidth: 1,
        borderColor: c.border,
        padding: theme.spacing.sm,
        gap: theme.spacing.xs,
      }}
    >
      <Text style={{ color: c.text, fontSize: theme.type.caption - 1, fontWeight: "700" }}>{label}</Text>
      {lines.map((line, i) => (
        <Text key={i} style={{ color: theme.colors.textPrimary, fontSize: theme.type.body, lineHeight: 20 }}>
          {lines.length > 1 ? `• ${line}` : line}
        </Text>
      ))}
    </View>
  );
}

export function AIAssistantPanel({
  insights,
  incidentSuggestion,
  syncPendingCount = 0,
}: {
  insights: ShiftAssistantInsights;
  incidentSuggestion?: string;
  syncPendingCount?: number;
}) {
  return (
    <AppCard style={{ gap: theme.spacing.sm }}>
      <View style={{ gap: 4 }}>
        <Text style={{ color: theme.colors.textPrimary, fontWeight: "700", fontSize: theme.type.body }}>AI shift assistant</Text>
        <Text style={{ color: theme.colors.textSecondary, fontSize: theme.type.caption, lineHeight: 18 }}>{insights.subtitle}</Text>
      </View>

      <Band type="info" lines={[insights.primaryAction]} />

      <Band type="tasks" lines={insights.taskReminders} />
      <Band type="meds" lines={insights.medicationPrompts} />
      <Band type="warning" lines={insights.reminders} />
      <Band type="tips" lines={insights.ifUnsure} />

      {incidentSuggestion ? <Band type="risk" title="INCIDENT CHECK" lines={[incidentSuggestion]} /> : null}

      <Band
        type="sync"
        lines={[
          syncPendingCount > 0 ? `${syncPendingCount} offline action(s) pending sync — stay online when you can.` : "All queued actions synced.",
        ]}
      />
    </AppCard>
  );
}
