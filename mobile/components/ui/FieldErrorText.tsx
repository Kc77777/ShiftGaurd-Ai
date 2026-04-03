import { theme } from "@/constants/theme";
import { Text } from "react-native";

export function FieldErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return <Text style={{ color: theme.colors.danger, fontSize: 12, marginTop: 4 }}>{message}</Text>;
}
