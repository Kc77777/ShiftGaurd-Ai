import { theme } from "@/constants/theme";
import { ReactNode } from "react";
import { View } from "react-native";

export function PrimaryActionBar({ children }: { children: ReactNode }) {
  return <View style={{ borderTopWidth: 1, borderTopColor: theme.colors.border, padding: 16, paddingBottom: 20 }}>{children}</View>;
}
