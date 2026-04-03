import { theme } from "@/constants/theme";
import { Pressable, Text } from "react-native";

export function ListRow({ label, onPress, danger = false }: { label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 48,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingHorizontal: theme.spacing.xs,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.border,
        backgroundColor: pressed ? theme.colors.background : "transparent",
      })}
    >
      <Text style={{ color: danger ? theme.colors.danger : theme.colors.textPrimary, fontWeight: "500", fontSize: theme.type.body }}>
        {label}
      </Text>
      <Text style={{ color: theme.colors.muted }}>›</Text>
    </Pressable>
  );
}
