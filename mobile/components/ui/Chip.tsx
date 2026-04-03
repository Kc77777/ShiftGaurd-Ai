import { theme } from "@/constants/theme";
import { Pressable, Text } from "react-native";

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        minHeight: 40,
        borderRadius: 999,
        borderWidth: 1.5,
        borderColor: theme.colors.primary,
        paddingHorizontal: 12,
        justifyContent: "center",
        backgroundColor: active ? theme.colors.primary : "#fff",
      }}
    >
      <Text style={{ color: active ? "#fff" : theme.colors.primary, fontWeight: "500" }}>{label}</Text>
    </Pressable>
  );
}
