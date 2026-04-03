import { Tabs } from "expo-router";
import { Bell, CalendarDays, Clock3, Home, Inbox, MoreHorizontal } from "lucide-react-native";

export default function WorkerTabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#0E7490",
        tabBarInactiveTintColor: "#94A3B8",
        tabBarStyle: {
          backgroundColor: "#FFFFFF",
          borderTopColor: "#E8ECF0",
          borderTopWidth: 1,
          minHeight: 74,
          height: 74,
          paddingTop: 8,
          paddingBottom: 12,
          zIndex: 10,
          elevation: 10,
        },
        tabBarItemStyle: { paddingVertical: 4 },
        tabBarLabelStyle: { fontSize: 10, fontWeight: "600", marginTop: 2 },
      }}
    >
      <Tabs.Screen name="home" options={{ title: "Home", tabBarIcon: () => <Home size={20} /> }} />
      <Tabs.Screen name="shifts" options={{ title: "Shifts", tabBarIcon: () => <CalendarDays size={20} /> }} />
      <Tabs.Screen name="offers" options={{ title: "Offers", tabBarIcon: () => <Inbox size={20} /> }} />
      <Tabs.Screen name="clock" options={{ title: "Clock", tabBarIcon: () => <Clock3 size={20} /> }} />
      <Tabs.Screen name="alerts" options={{ title: "Alerts", tabBarIcon: () => <Bell size={20} /> }} />
      <Tabs.Screen name="more" options={{ title: "More", tabBarIcon: () => <MoreHorizontal size={20} /> }} />
      <Tabs.Screen name="ai-assistant" options={{ href: null }} />
    </Tabs>
  );
}
