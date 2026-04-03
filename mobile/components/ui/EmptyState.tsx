import { Text, View } from "react-native";
import { AppCard } from "@/components/ui/AppCard";
import { theme } from "@/constants/theme";

export function EmptyState({ title, subtitle, icon }: { title: string; subtitle: string; icon?: string }) {
  return (
    <AppCard style={{ alignItems: "center", paddingVertical: 28 }}>
      {icon ? <Text style={{ fontSize: 28, marginBottom: 8 }}>{icon}</Text> : null}
      <Text style={{ fontSize: 16, fontWeight: "600", color: theme.colors.textPrimary }}>{title}</Text>
      <Text style={{ marginTop: 6, fontSize: 14, color: theme.colors.textSecondary, textAlign: "center" }}>{subtitle}</Text>
    </AppCard>
  );
}
