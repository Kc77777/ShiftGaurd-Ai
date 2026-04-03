import { resolveAuthRoutingState, signOut } from "@/lib/session";
import { getSupabaseClient } from "@/lib/supabase";
import type { UserRole } from "@/types/domain";
import { Redirect, router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, View } from "react-native";

export default function Index() {
  const [ready, setReady] = useState(false);
  const [role, setRole] = useState<UserRole | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const purgedWebOnlySession = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      const { role: r, signedIn: s } = await resolveAuthRoutingState();
      if (!cancelled) {
        setRole(r);
        setSignedIn(s);
        setReady(true);
      }
    }

    void init();

    const supabase = getSupabaseClient();
    if (supabase) {
      const { data } = supabase.auth.onAuthStateChange(() => {
        void resolveAuthRoutingState().then(({ role: r, signedIn: s }) => {
          if (!cancelled) {
            setRole(r);
            setSignedIn(s);
          }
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

  useEffect(() => {
    if (!ready || !signedIn) return;
    if (role !== "coordinator" && role !== "manager") return;
    if (purgedWebOnlySession.current) return;
    purgedWebOnlySession.current = true;
    void signOut().then(() => router.replace("/login"));
  }, [ready, signedIn, role]);

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator size="large" color="#0E7490" />
      </View>
    );
  }

  if (signedIn && (role === "coordinator" || role === "manager")) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator size="large" color="#0E7490" />
      </View>
    );
  }

  if (!role) {
    if (signedIn) return <Redirect href="/missing-profile" />;
    return <Redirect href="/login" />;
  }
  if (role === "admin") return <Redirect href="/(manager)/dashboard" />;
  return <Redirect href="/(worker-tabs)/home" />;
}
