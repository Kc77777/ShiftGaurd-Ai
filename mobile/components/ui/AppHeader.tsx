import { theme } from "@/constants/theme";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export function AppHeader({ title, showBack = true }: { title: string; showBack?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: theme.colors.headerNavy, paddingTop: insets.top }}>
      <View style={{ height: 56, flexDirection: "row", alignItems: "center", paddingHorizontal: 16 }}>
        {showBack ? (
          <Pressable onPress={() => router.back()} style={{ width: 32 }}>
            <Text style={{ color: "#fff", fontSize: 24 }}>{"‹"}</Text>
          </Pressable>
        ) : (
          <View style={{ width: 32 }} />
        )}
        <Text style={{ flex: 1, textAlign: "center", color: "#fff", fontSize: 17, fontWeight: "600" }}>{title}</Text>
        <View style={{ width: 32 }} />
      </View>
    </View>
  );
}
