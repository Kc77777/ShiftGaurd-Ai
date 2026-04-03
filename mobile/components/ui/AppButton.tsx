import { theme } from "@/constants/theme";
import { Pressable, Text } from "react-native";

type Variant = "primary" | "secondary" | "danger";

export function AppButton({
  label,
  onPress,
  variant = "primary",
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
}) {
  const palette = {
    primary: { bg: theme.colors.primary, border: theme.colors.primary, text: theme.colors.card },
    secondary: { bg: theme.colors.card, border: theme.colors.primary, text: theme.colors.primary },
    danger: { bg: theme.colors.danger, border: theme.colors.danger, text: theme.colors.card },
  }[variant];

  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        height: theme.spacing.lg + 32,
        borderRadius: theme.radius.button,
        borderWidth: 1,
        borderColor: palette.border,
        backgroundColor: palette.bg,
        alignItems: "center",
        justifyContent: "center",
        opacity: disabled ? 0.5 : pressed ? 0.9 : 1,
        transform: [{ scale: pressed ? 0.99 : 1 }],
      })}
    >
      <Text style={{ color: palette.text, fontWeight: "600", fontSize: theme.type.body + 2 }}>{label}</Text>
    </Pressable>
  );
}
