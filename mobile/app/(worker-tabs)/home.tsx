import { AppCard } from "@/components/ui/AppCard";
import { AppButton } from "@/components/ui/AppButton";
import { StatusPill } from "@/components/ui/StatusPill";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { EmptyState } from "@/components/ui/EmptyState";
import { AssistantHomeEntry } from "@/components/feedback/AssistantHomeEntry";
import { ClientLocationMap, MapUnavailable } from "@/components/maps/ClientLocationMap";
import { theme } from "@/constants/theme";
import { useClientDistanceM } from "@/lib/hooks/useClientDistanceM";
import { useWorkerShiftsData } from "@/lib/hooks/useWorkerShiftsData";
import { countPendingOffersForWorker } from "@/lib/services/shift-offers";
import { pickFocusShiftForWorker } from "@/lib/worker-shift-helpers";
import { getWorkerProfile } from "@/lib/services/worker-backend";
import { shouldSuggestIncident } from "@/lib/services/ai-assistant";
import { dbShiftStatusToPill } from "@/lib/shift-utils";
import { router } from "expo-router";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useWorkerFlowStore } from "@/state/worker-flow-store";
import { useQueueStore } from "@/state/queue-store";
export default function HomeScreen() {
  const tabBarHeight = useBottomTabBarHeight();
  const { shiftStarted, endShift, stressSignals, setCurrentShiftId } = useWorkerFlowStore();
  const { pending } = useQueueStore();
  const { shifts, loading, error, refresh } = useWorkerShiftsData("today");
  const [greetingName, setGreetingName] = useState<string>("");
  const [offerCount, setOfferCount] = useState(0);
  useFocusEffect(
    useCallback(() => {
      void countPendingOffersForWorker().then(setOfferCount);
    }, [])
  );

  useEffect(() => {
    void (async () => {
      try {
        const p = await getWorkerProfile();
        const first = (p.full_name ?? "there").trim().split(/\s+/)[0];
        setGreetingName(first);
      } catch {
        setGreetingName("there");
      }
    })();
  }, []);

  const nextShift = useMemo(() => pickFocusShiftForWorker(shifts), [shifts]);
  const lat = nextShift?.clients?.latitude ?? null;
  const lng = nextShift?.clients?.longitude ?? null;
  const { metres: distanceM, permissionDenied } = useClientDistanceM(lat ?? undefined, lng ?? undefined);

  const isActive = shiftStarted || nextShift?.status === "active";
  const dateLabel = new Date().toLocaleDateString("en-AU", { weekday: "long", day: "numeric", month: "long" });

  const timeLabel = nextShift
    ? `${new Date(nextShift.start_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} - ${new Date(nextShift.end_at).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      })}`
    : "";

  const durationHrs = nextShift
    ? (new Date(nextShift.end_at).getTime() - new Date(nextShift.start_at).getTime()) / (1000 * 60 * 60)
    : 0;

  const quickActions = useMemo(() => {
    const linked = nextShift
      ? [
          { label: "Timesheet", subtitle: "View shift details", onPress: () => router.push({ pathname: "/shifts/[id]", params: { id: nextShift.id } }) },
          { label: "Notes", subtitle: "Add quick log", onPress: () => router.push({ pathname: "/quick-log/[id]", params: { id: nextShift.id } }) },
          {
            label: "Client info",
            subtitle: "Profile & site",
            onPress: () => router.push({ pathname: "/client/[id]", params: { id: nextShift.client_id } }),
          },
          {
            label: "Report issue",
            subtitle: "Linked to this shift",
            onPress: () =>
              router.push({
                pathname: "/incidents/new",
                params: { shiftId: nextShift.id, clientId: nextShift.client_id },
              }),
          },
        ]
      : [];

    const base: { label: string; subtitle: string; onPress: () => void }[] = [
      { label: "My shifts", subtitle: "This week’s roster", onPress: () => router.push("/(worker-tabs)/shifts") },
      {
        label: "Shift offers",
        subtitle: offerCount > 0 ? `${offerCount} waiting` : "No pending invites",
        onPress: () => router.push("/(worker-tabs)/offers"),
      },
      { label: "Alerts", subtitle: "Sick cover & notices", onPress: () => router.push("/(worker-tabs)/alerts") },
      { label: "Clock", subtitle: "GPS check-in / out", onPress: () => router.push("/(worker-tabs)/clock") },
      { label: "Messages", subtitle: "Team inbox", onPress: () => router.push("/messages") },
    ];

    if (!nextShift) {
      base.push({
        label: "Report issue",
        subtitle: "General incident form",
        onPress: () => router.push({ pathname: "/incidents/new", params: {} }),
      });
    }

    return [...linked, ...base];
  }, [nextShift, offerCount]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: tabBarHeight + 16 }}>
        <View style={{ gap: 6 }}>
          <Text style={{ color: theme.colors.textSecondary, fontSize: 14 }}>{dateLabel}</Text>
          <SectionTitle>{`Hi ${greetingName}`}</SectionTitle>
          <Text style={{ color: theme.colors.muted, fontWeight: "600" }}>Worker home</Text>
        </View>

        {offerCount > 0 ? (
          <Pressable onPress={() => router.push("/(worker-tabs)/offers")}>
            <AppCard style={{ borderColor: theme.colors.primary, backgroundColor: "#ECFEFF", gap: 6 }}>
              <Text style={{ color: theme.colors.textPrimary, fontWeight: "700" }}>
                {offerCount === 1 ? "You have a new shift offer" : `You have ${offerCount} shift offers`}
              </Text>
              <Text style={{ color: theme.colors.textSecondary }}>Tap to review — accept or decline in your own time.</Text>
            </AppCard>
          </Pressable>
        ) : null}

        {loading ? (
          <AppCard>
            <Text style={{ color: theme.colors.textSecondary }}>Loading your shifts…</Text>
          </AppCard>
        ) : error ? (
          <AppCard style={{ borderColor: "#FECACA" }}>
            <Text style={{ color: theme.colors.danger, fontWeight: "600" }}>{error}</Text>
            <AppButton label="Retry" variant="secondary" onPress={() => void refresh()} />
          </AppCard>
        ) : !nextShift ? (
          <EmptyState
            icon="📅"
            title="No shifts today"
            subtitle="When your organisation assigns shifts to you, they appear here. Open My shifts for your full roster."
          />
        ) : (
          <>
            <AppCard style={{ gap: 12 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ color: theme.colors.textPrimary, fontWeight: "700", fontSize: 19 }}>{nextShift.clients?.full_name ?? "Client"}</Text>
                  <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>{nextShift.clients?.ndis_number ?? "—"}</Text>
                </View>
                <StatusPill status={dbShiftStatusToPill(nextShift.status)} />
              </View>
              <View style={{ backgroundColor: "#F1F5F9", borderRadius: 12, padding: 12, gap: 4 }}>
                <Text style={{ color: theme.colors.textPrimary, fontWeight: "700", fontSize: 16 }}>{timeLabel}</Text>
                <Text style={{ color: theme.colors.textSecondary }}>{`Duration: ${durationHrs.toFixed(1)}h`}</Text>
              </View>
              <Text style={{ color: theme.colors.textSecondary }}>{[nextShift.clients?.address, nextShift.clients?.suburb].filter(Boolean).join(", ") || "Address on file"}</Text>
            </AppCard>

            {lat != null && lng != null ? (
              <ClientLocationMap latitude={lat} longitude={lng} radiusMetres={nextShift.clients?.gps_radius_metres ?? 200} title={nextShift.clients?.full_name ?? "Shift"} />
            ) : (
              <MapUnavailable message="Map preview needs site coordinates on the client record." />
            )}
          </>
        )}

        <AssistantHomeEntry
          onOpenAssistant={() => router.push("/(worker-tabs)/ai-assistant")}
          showIncidentHint={shouldSuggestIncident(stressSignals)}
          syncPendingCount={pending.length}
        />

        <AppButton
          label={isActive ? "End Shift" : "Start Shift"}
          onPress={() => {
            if (!nextShift) return;
            if (isActive) {
              endShift();
            } else {
              setCurrentShiftId(nextShift.id);
            }
            router.push("/(worker-tabs)/clock");
          }}
          disabled={!nextShift}
        />
        {nextShift ? (
          <Text style={{ textAlign: "center", color: theme.colors.textSecondary }}>
            {permissionDenied
              ? "Location permission off — enable it to see distance to site."
              : distanceM != null
                ? `About ${distanceM}m from shift coordinates`
                : lat != null && lng != null
                  ? "Calculating distance…"
                  : "Set client coordinates to enable distance check."}
          </Text>
        ) : null}

        <View style={{ gap: 4 }}>
          <Text style={{ color: theme.colors.textPrimary, fontWeight: "700", fontSize: 18 }}>Quick actions</Text>
          {!nextShift ? (
            <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>
              Client shortcuts (notes, profile) appear when you have a shift today — use My shifts anytime.
            </Text>
          ) : null}
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
          {quickActions.map((item) => (
            <Pressable
              key={item.label}
              onPress={item.onPress}
              style={({ pressed }) => ({ width: "48%", opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.99 : 1 }] })}
            >
              <AppCard style={{ minHeight: 96, justifyContent: "center", gap: 4 }}>
                <Text style={{ color: theme.colors.textPrimary, fontWeight: "600" }}>{item.label}</Text>
                <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>{item.subtitle}</Text>
              </AppCard>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
