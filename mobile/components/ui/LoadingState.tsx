import { theme } from "@/constants/theme";
import { ActivityIndicator, Text, View } from "react-native";

export function LoadingState({ label = "Loading..." }: { label?: string }) {
  return (
    <View style={{ alignItems: "center", justifyContent: "center", paddingVertical: 32 }}>
      <ActivityIndicator size="small" color={theme.colors.primary} />
      <Text style={{ marginTop: 8, color: theme.colors.textSecondary }}>{label}</Text>
    </View>
  );
}
