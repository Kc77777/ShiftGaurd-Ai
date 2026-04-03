import { theme } from "@/constants/theme";
import { View, type ViewProps } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export function ScreenContainer({ children, style }: ViewProps) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <View style={[{ flex: 1, padding: 16 }, style]}>{children}</View>
    </SafeAreaView>
  );
}
