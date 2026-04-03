import { Stack } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "#F8FAFC" } }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="signup" />
        <Stack.Screen name="manager-login" />
        <Stack.Screen name="missing-profile" />
        <Stack.Screen name="(worker-tabs)" />
        <Stack.Screen name="(coordinator)" />
        <Stack.Screen name="(manager)" />
        <Stack.Screen name="shifts/[id]" />
        <Stack.Screen name="incidents/new" />
        <Stack.Screen name="quick-log/[id]" />
        <Stack.Screen name="compliance/[id]" />
        <Stack.Screen name="client/[id]" />
        <Stack.Screen name="messages" />
        <Stack.Screen name="settings/index" />
        <Stack.Screen name="settings/profile" />
        <Stack.Screen name="settings/notifications" />
        <Stack.Screen name="settings/security" />
      </Stack>
    </SafeAreaProvider>
  );
}
