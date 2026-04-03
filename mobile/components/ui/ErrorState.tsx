import { AppButton } from "@/components/ui/AppButton";
import { AppCard } from "@/components/ui/AppCard";
import { theme } from "@/constants/theme";
import { Text } from "react-native";

export function ErrorState({ title = "Something went wrong", subtitle = "Please try again.", onRetry }: { title?: string; subtitle?: string; onRetry?: () => void }) {
  return (
    <AppCard style={{ alignItems: "center", paddingVertical: 24, gap: 8 }}>
      <Text style={{ color: theme.colors.textPrimary, fontWeight: "700", fontSize: 16 }}>{title}</Text>
      <Text style={{ color: theme.colors.textSecondary, textAlign: "center" }}>{subtitle}</Text>
      {onRetry ? <AppButton label="Try Again" onPress={onRetry} /> : null}
    </AppCard>
  );
}
