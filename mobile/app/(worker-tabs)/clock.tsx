import { AppButton } from "@/components/ui/AppButton";
import { AppCard } from "@/components/ui/AppCard";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { EmptyState } from "@/components/ui/EmptyState";
import { theme } from "@/constants/theme";
import { haversineMeters } from "@/lib/geo";
import { getWorkerShiftById, insertClockEvent } from "@/lib/services/worker-backend";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { router } from "expo-router";
import * as Location from "expo-location";
import { useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useWorkerFlowStore } from "@/state/worker-flow-store";
import { useQueueStore } from "@/state/queue-store";

export default function ClockScreen() {
  const tabBarHeight = useBottomTabBarHeight();
  const { shiftStarted, startShift, endShift, currentShiftId } = useWorkerFlowStore();
  const { pending, enqueue } = useQueueStore();
  const [clockedIn, setClockedIn] = useState(shiftStarted);
  const [seconds, setSeconds] = useState(0);
  const [clientLabel, setClientLabel] = useState<string>("");
  const [shiftWindow, setShiftWindow] = useState<string>("");
  const [clockError, setClockError] = useState<string | null>(null);

  useEffect(() => {
    setClockedIn(shiftStarted);
  }, [shiftStarted]);

  useEffect(() => {
    void (async () => {
      if (!currentShiftId) {
        setClientLabel("");
        setShiftWindow("");
        return;
      }
      const s = await getWorkerShiftById(currentShiftId);
      if (!s) {
        setClientLabel("");
        setShiftWindow("");
        return;
      }
      setClientLabel(s.clients?.full_name ?? "Client");
      setShiftWindow(
        `${new Date(s.start_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} - ${new Date(s.end_at).toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit",
        })}`
      );
    })();
  }, [currentShiftId]);

  useEffect(() => {
    if (!clockedIn) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [clockedIn]);

  const timer = useMemo(() => {
    const h = String(Math.floor(seconds / 3600)).padStart(2, "0");
    const m = String(Math.floor((seconds % 3600) / 60)).padStart(2, "0");
    const s = String(seconds % 60).padStart(2, "0");
    return `${h}:${m}:${s}`;
  }, [seconds]);

  async function handleClockToggle() {
    setClockError(null);
    if (!currentShiftId) {
      setClockError("No shift selected. Start from Home after a shift is assigned.");
      return;
    }

    let latitude: number | undefined;
    let longitude: number | undefined;
    let distanceMetres: number | undefined;
    let withinRadius: boolean | undefined;

    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status === "granted") {
      try {
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        latitude = pos.coords.latitude;
        longitude = pos.coords.longitude;
        const s = await getWorkerShiftById(currentShiftId);
        const clat = s?.clients?.latitude;
        const clng = s?.clients?.longitude;
        const radius = s?.clients?.gps_radius_metres ?? 200;
        if (clat != null && clng != null) {
          distanceMetres = haversineMeters(latitude, longitude, clat, clng);
          withinRadius = distanceMetres <= radius;
        }
      } catch {
        /* optional GPS */
      }
    }

    if (clockedIn) {
      endShift();
      setSeconds(0);
      enqueue({ id: `clockout-${Date.now()}`, op: "clock_out", payload: { shiftId: currentShiftId, at: new Date().toISOString() } });
      try {
        await insertClockEvent({
          shiftId: currentShiftId,
          eventType: "clock_out",
          latitude,
          longitude,
          distanceMetres,
          withinRadius,
        });
      } catch (e) {
        setClockError(e instanceof Error ? e.message : "Clock-out saved locally; sync may have failed.");
      }
      setClockedIn(false);
    } else {
      startShift();
      enqueue({ id: `clockin-${Date.now()}`, op: "clock_in", payload: { shiftId: currentShiftId, at: new Date().toISOString() } });
      try {
        await insertClockEvent({
          shiftId: currentShiftId,
          eventType: "clock_in",
          latitude,
          longitude,
          distanceMetres,
          withinRadius,
        });
      } catch (e) {
        setClockError(e instanceof Error ? e.message : "Clock-in saved locally; sync may have failed.");
      }
      setClockedIn(true);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={["top"]}>
      <View style={{ flex: 1, padding: 16, paddingBottom: tabBarHeight + 16 }}>
        <SectionTitle>Clock</SectionTitle>
        {!currentShiftId ? (
          <View style={{ marginTop: 24 }}>
            <EmptyState icon="⏱️" title="No active shift" subtitle="Open Home and tap Start Shift on an assigned shift to clock in here." />
          </View>
        ) : (
          <AppCard style={{ flex: 1, justifyContent: "center", marginTop: 16, gap: 12 }}>
            <Text style={{ textAlign: "center", color: theme.colors.textSecondary }}>{`Client: ${clientLabel || "…"}`}</Text>
            <Text style={{ textAlign: "center", color: theme.colors.textSecondary, marginBottom: 8 }}>{shiftWindow || "…"}</Text>
            <Pressable onPress={() => router.push("/(worker-tabs)/ai-assistant")} style={{ paddingVertical: 6 }}>
              <Text style={{ textAlign: "center", color: theme.colors.link, fontWeight: "600" }}>AI assistant (OpenAI)</Text>
            </Pressable>
            {clockError ? <Text style={{ textAlign: "center", color: theme.colors.danger, fontSize: 12 }}>{clockError}</Text> : null}
            <Text style={{ textAlign: "center", marginBottom: 6, color: clockedIn ? theme.colors.success : theme.colors.textSecondary, fontWeight: "700" }}>
              {clockedIn ? "Shift in progress" : "Ready to begin?"}
            </Text>
            {clockedIn ? (
              <>
                <Text style={{ textAlign: "center", color: theme.colors.success, fontSize: 12, fontWeight: "700" }}>LIVE TIMER</Text>
                <Text style={{ textAlign: "center", fontSize: 42, fontWeight: "800", color: theme.colors.textPrimary }}>{timer}</Text>
              </>
            ) : null}
            <AppButton label={clockedIn ? "End Shift" : "Start Shift"} variant={clockedIn ? "danger" : "primary"} onPress={() => void handleClockToggle()} />
          </AppCard>
        )}
      </View>
    </SafeAreaView>
  );
}
