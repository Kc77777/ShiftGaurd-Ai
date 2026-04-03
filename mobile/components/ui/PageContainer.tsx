import { theme } from "@/constants/theme";
import { ReactNode } from "react";
import { View } from "react-native";

export function PageContainer({ children }: { children: ReactNode }) {
  return <View style={{ flex: 1, backgroundColor: theme.colors.background }}>{children}</View>;
}
