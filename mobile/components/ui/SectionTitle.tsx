import { theme } from "@/constants/theme";
import { Text } from "react-native";

export function SectionTitle({ children }: { children: string }) {
  return <Text style={{ fontSize: theme.type.section, fontWeight: "700", color: theme.colors.textPrimary }}>{children}</Text>;
}
