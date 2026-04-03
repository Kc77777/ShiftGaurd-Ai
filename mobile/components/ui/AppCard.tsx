import { theme } from "@/constants/theme";
import { View, type ViewProps } from "react-native";

export function AppCard({ style, ...props }: ViewProps) {
  return (
    <View
      style={[
        {
          backgroundColor: theme.colors.card,
          borderRadius: theme.radius.card,
          padding: theme.spacing.md,
          borderWidth: 1,
          borderColor: theme.colors.border,
          ...theme.shadow,
        },
        style,
      ]}
      {...props}
    />
  );
}
