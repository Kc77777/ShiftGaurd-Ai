import { theme } from "@/constants/theme";
import { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export function AppScreen({ children, scroll = true, bottomInset = 0 }: { children: ReactNode; scroll?: boolean; bottomInset?: number }) {
  if (!scroll) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
        <View style={{ flex: 1, padding: 16, paddingBottom: 16 + bottomInset }}>{children}</View>
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 16 + bottomInset }}>{children}</ScrollView>
    </SafeAreaView>
  );
}
