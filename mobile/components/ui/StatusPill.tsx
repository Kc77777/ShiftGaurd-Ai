import { theme } from "@/constants/theme";
import { Text, View } from "react-native";

export function StatusPill({ status }: { status: keyof typeof theme.statusPills }) {
  const s = theme.statusPills[status];
  return (
    <View
      style={{
        backgroundColor: s.bg,
        borderColor: s.border,
        borderWidth: 1,
        borderRadius: theme.radius.pill,
        paddingHorizontal: theme.spacing.sm - 2,
        paddingVertical: theme.spacing.xs - 3,
      }}
    >
      <Text style={{ color: s.text, fontSize: theme.type.caption - 1, fontWeight: "700", textTransform: "uppercase" }}>
        {status.replace("_", " ")}
      </Text>
    </View>
  );
}
