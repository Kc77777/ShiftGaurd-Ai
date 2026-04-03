import { resolveSessionRole } from "@/lib/session";
import { getSupabaseClient } from "@/lib/supabase";
import { Redirect, Tabs } from "expo-router";
import type { LucideIcon } from "lucide-react-native";
import { Building2, CalendarDays, CalendarPlus, LayoutDashboard } from "lucide-react-native";
import { useEffect, useState } from "react";
import type { ComponentType } from "react";
import { ActivityIndicator, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const TAB_ICON = 20;

function CoordinatorTabIcon({ Icon, color }: { Icon: LucideIcon; color: string }) {
  const I = Icon as ComponentType<{ size?: number; stroke?: string }>;
  return <I size={TAB_ICON} stroke={color} />;
}

export default function CoordinatorLayout() {
  const insets = useSafeAreaInsets();
  const [ready, setReady] = useState(false);
  const [allowed, setAllowed] = useState(false);

  const bottomPad = Math.max(insets.bottom, Platform.OS === "ios" ? 12 : 10);
  const tabBarHeight = 58 + bottomPad;

  useEffect(() => {
    let cancelled = false;

    async function run() {
      await resolveSessionRole();
      if (!cancelled) {
        // Coordinator workflows are handled in the web portal; keep mobile entry closed.
        setAllowed(false);
        setReady(true);
      }
    }

    void run();

    const supabase = getSupabaseClient();
    if (supabase) {
      const { data } = supabase.auth.onAuthStateChange(() => {
        void resolveSessionRole().then(() => {
          if (!cancelled) setAllowed(false);
        });
      });
      return () => {
        cancelled = true;
        data.subscription.unsubscribe();
      };
    }

    return () => {
      cancelled = true;
    };
  }, []);

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator size="large" color="#0E7490" />
      </View>
    );
  }

  if (!allowed) return <Redirect href="/" />;

  return (
    <Tabs
      initialRouteName="dashboard"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#0E7490",
        tabBarInactiveTintColor: "#94A3B8",
        tabBarShowLabel: true,
        tabBarAllowFontScaling: false,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "600",
          marginTop: 2,
        },
        tabBarIconStyle: { marginTop: 4 },
        tabBarItemStyle: {
          paddingVertical: 4,
          paddingHorizontal: 0,
          flex: 1,
          minWidth: 0,
          justifyContent: "center",
        },
        tabBarStyle: {
          backgroundColor: "#FFFFFF",
          borderTopColor: "#E8ECF0",
          borderTopWidth: 1,
          height: tabBarHeight,
          minHeight: tabBarHeight,
          paddingTop: 4,
          paddingBottom: bottomPad,
          paddingHorizontal: 2,
        },
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: "Home",
          tabBarAccessibilityLabel: "Coordinator home",
          tabBarIcon: ({ color }) => <CoordinatorTabIcon Icon={LayoutDashboard} color={color} />,
        }}
      />
      <Tabs.Screen
        name="roster"
        options={{
          title: "Roster",
          tabBarAccessibilityLabel: "Upcoming roster",
          tabBarIcon: ({ color }) => <CoordinatorTabIcon Icon={CalendarDays} color={color} />,
        }}
      />
      <Tabs.Screen
        name="create-shift"
        options={{
          title: "New shift",
          tabBarAccessibilityLabel: "Create shift or open slot",
          tabBarIcon: ({ color }) => <CoordinatorTabIcon Icon={CalendarPlus} color={color} />,
        }}
      />
      <Tabs.Screen
        name="clients"
        options={{
          title: "Clients",
          tabBarAccessibilityLabel: "Client list",
          tabBarIcon: ({ color }) => <CoordinatorTabIcon Icon={Building2} color={color} />,
        }}
      />
      <Tabs.Screen name="shift-detail" options={{ href: null }} />
      <Tabs.Screen name="send-offer" options={{ href: null }} />
      <Tabs.Screen name="performance" options={{ href: null }} />
      <Tabs.Screen name="workers" options={{ href: null }} />
      <Tabs.Screen name="worker-detail" options={{ href: null }} />
      <Tabs.Screen name="client-detail" options={{ href: null }} />
      <Tabs.Screen name="care-plan-editor" options={{ href: null }} />
    </Tabs>
  );
}
