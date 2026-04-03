import { resolveSessionRole } from "@/lib/session";
import { getSupabaseClient } from "@/lib/supabase";
import { Redirect, Tabs } from "expo-router";
import type { LucideIcon } from "lucide-react-native";
import { AlertTriangle, CalendarPlus, LayoutDashboard, MoreHorizontal, Users, Workflow } from "lucide-react-native";
import { useEffect, useState } from "react";
import type { ComponentType } from "react";
import { ActivityIndicator, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const MANAGER_ICON_SIZE = 20;

function ManagerTabIcon({ Icon, color }: { Icon: LucideIcon; color: string }) {
  const I = Icon as ComponentType<{ size?: number; stroke?: string }>;
  return <I size={MANAGER_ICON_SIZE} stroke={color} />;
}

export default function ManagerLayout() {
  const insets = useSafeAreaInsets();
  const [ready, setReady] = useState(false);
  const [allowed, setAllowed] = useState(false);

  const bottomPad = Math.max(insets.bottom, Platform.OS === "ios" ? 12 : 10);
  const tabBarHeight = 62 + bottomPad;

  useEffect(() => {
    let cancelled = false;

    async function run() {
      const r = await resolveSessionRole();
      if (!cancelled) {
        // Supervisors (manager) use the web portal; org admins may use mobile operations.
        setAllowed(r === "admin");
        setReady(true);
      }
    }

    void run();

    const supabase = getSupabaseClient();
    if (supabase) {
      const { data } = supabase.auth.onAuthStateChange(() => {
        void resolveSessionRole().then((r) => {
          if (!cancelled) setAllowed(r === "admin");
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

  if (!allowed) return <Redirect href="/login" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#0E7490",
        tabBarInactiveTintColor: "#94A3B8",
        tabBarShowLabel: true,
        tabBarAllowFontScaling: false,
        tabBarLabelStyle: {
          fontSize: 9,
          fontWeight: "600",
          marginTop: 2,
          marginBottom: 0,
          letterSpacing: -0.2,
        },
        tabBarIconStyle: {
          marginTop: 6,
          marginBottom: 0,
        },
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
          paddingHorizontal: 4,
          zIndex: 10,
          elevation: 12,
        },
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: "Home",
          tabBarAccessibilityLabel: "Operations dashboard",
          tabBarIcon: ({ color }) => <ManagerTabIcon Icon={LayoutDashboard} color={color} />,
        }}
      />
      <Tabs.Screen
        name="create-shift"
        options={{
          title: "Add",
          tabBarAccessibilityLabel: "Add shift to roster",
          tabBarIcon: ({ color }) => <ManagerTabIcon Icon={CalendarPlus} color={color} />,
        }}
      />
      <Tabs.Screen
        name="coverage-board"
        options={{
          title: "Coverage",
          tabBarAccessibilityLabel: "Live coverage board",
          tabBarIcon: ({ color }) => <ManagerTabIcon Icon={Workflow} color={color} />,
        }}
      />
      <Tabs.Screen
        name="workers"
        options={{
          title: "Staff",
          tabBarAccessibilityLabel: "Registered staff directory",
          tabBarIcon: ({ color }) => <ManagerTabIcon Icon={Users} color={color} />,
        }}
      />
      <Tabs.Screen
        name="incidents"
        options={{
          title: "Issues",
          tabBarAccessibilityLabel: "Incidents and escalations",
          tabBarIcon: ({ color }) => <ManagerTabIcon Icon={AlertTriangle} color={color} />,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: "Account",
          tabBarAccessibilityLabel: "Account settings and sign out",
          tabBarIcon: ({ color }) => <ManagerTabIcon Icon={MoreHorizontal} color={color} />,
        }}
      />
      <Tabs.Screen
        name="ai-assistant"
        options={{
          href: null,
          title: "AI Assistant",
          tabBarAccessibilityLabel: "AI manager assistant",
        }}
      />
      <Tabs.Screen name="sick-cover" options={{ href: null }} />
      <Tabs.Screen name="send-offer" options={{ href: null }} />
      <Tabs.Screen name="edit-shift" options={{ href: null }} />
      <Tabs.Screen name="worker-detail" options={{ href: null }} />
      <Tabs.Screen name="clients" options={{ href: null }} />
      <Tabs.Screen name="client-detail" options={{ href: null }} />
      <Tabs.Screen name="incident-detail" options={{ href: null }} />
      <Tabs.Screen name="messages" options={{ href: null }} />
    </Tabs>
  );
}
