import { AppCard } from "@/components/ui/AppCard";
import { theme } from "@/constants/theme";
import { Text } from "react-native";

export function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <AppCard style={{ flex: 1 }}>
      <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>{label}</Text>
      <Text style={{ color: theme.colors.textPrimary, fontWeight: "700", fontSize: 20, marginTop: 4 }}>{value}</Text>
    </AppCard>
  );
}
