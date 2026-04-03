import { theme } from "@/constants/theme";
import { Text, View } from "react-native";

export function InlineBanner({ message }: { message: string }) {
  return (
    <View style={{ backgroundColor: "#EEF2FF", borderRadius: 12, padding: 10, borderWidth: 1, borderColor: "#C7D2FE" }}>
      <Text style={{ color: theme.colors.textPrimary }}>{message}</Text>
    </View>
  );
}
