import { AppHeader } from "@/components/ui/AppHeader";
import { AppCard } from "@/components/ui/AppCard";
import { AppButton } from "@/components/ui/AppButton";
import { StatusPill } from "@/components/ui/StatusPill";
import { ClientLocationMap, MapUnavailable } from "@/components/maps/ClientLocationMap";
import { theme } from "@/constants/theme";
import { useClientDistanceM } from "@/lib/hooks/useClientDistanceM";
import { getWorkerShiftById } from "@/lib/services/worker-backend";
import { dbShiftStatusToPill } from "@/lib/shift-utils";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, Pressable, ScrollView, Text, View } from "react-native";
import type { WorkerShiftListItem } from "@/lib/services/worker-backend";

export default function ShiftDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [shift, setShift] = useState<WorkerShiftListItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      setErr("Missing shift id.");
      return;
    }
    void (async () => {
      try {
        setErr(null);
        const row = await getWorkerShiftById(String(id));
        setShift(row);
        if (!row) setErr("Shift not found or not assigned to you.");
      } catch (e) {
        setErr(e instanceof Error ? e.message : "Failed to load shift.");
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const lat = shift?.clients?.latitude ?? null;
  const lng = shift?.clients?.longitude ?? null;
  const { metres: distanceM, permissionDenied } = useClientDistanceM(lat ?? undefined, lng ?? undefined);

  const timeLabel = shift
    ? `${new Date(shift.start_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} - ${new Date(shift.end_at).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      })}`
    : "";

  const mapsUrl =
    lat != null && lng != null ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}` : "https://maps.google.com";

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Shift details" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        {loading ? (
          <Text style={{ color: theme.colors.textSecondary }}>Loading…</Text>
        ) : err || !shift ? (
          <AppCard>
            <Text style={{ color: theme.colors.danger }}>{err ?? "Not found"}</Text>
            <AppButton label="Back" variant="secondary" onPress={() => router.back()} />
          </AppCard>
        ) : (
          <>
            <AppCard style={{ gap: 10 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <View>
                  <Text style={{ color: theme.colors.textPrimary, fontWeight: "700", fontSize: 22 }}>{shift.clients?.full_name ?? "Client"}</Text>
                  <Text style={{ color: theme.colors.textSecondary, marginTop: 2 }}>{shift.clients?.ndis_number ?? "—"}</Text>
                </View>
                <StatusPill status={dbShiftStatusToPill(shift.status)} />
              </View>
              <View style={{ backgroundColor: "#F1F5F9", borderRadius: 12, padding: 12 }}>
                <Text style={{ color: theme.colors.textPrimary, fontWeight: "700", fontSize: 18 }}>{timeLabel}</Text>
              </View>
              <Text style={{ color: theme.colors.textSecondary }}>{[shift.clients?.address, shift.clients?.suburb].filter(Boolean).join(", ") || "—"}</Text>
              <Pressable onPress={() => Linking.openURL(mapsUrl)}>
                <Text style={{ color: theme.colors.link, fontWeight: "600" }}>Open in Maps</Text>
              </Pressable>
            </AppCard>

            {lat != null && lng != null ? (
              <ClientLocationMap latitude={lat} longitude={lng} radiusMetres={shift.clients?.gps_radius_metres ?? 200} title={shift.clients?.full_name ?? ""} />
            ) : (
              <MapUnavailable message="Add latitude/longitude on the client record to see a map." />
            )}

            <AppButton
              label="Client profile"
              variant="secondary"
              onPress={() => router.push({ pathname: "/client/[id]", params: { id: shift.client_id } })}
            />
            <AppButton label="Clock in / out" onPress={() => router.push("/(worker-tabs)/clock")} />
            <Text style={{ color: theme.colors.textSecondary, textAlign: "center" }}>
              {permissionDenied
                ? "Enable location to see distance to site."
                : distanceM != null
                  ? `About ${distanceM}m from shift coordinates`
                  : lat != null
                    ? "Calculating distance…"
                    : ""}
            </Text>
            <AppButton label="Add Notes" variant="secondary" onPress={() => router.push({ pathname: "/quick-log/[id]", params: { id: shift.id } })} />
            <AppButton
              label="Report Incident"
              variant="danger"
              onPress={() =>
                router.push({
                  pathname: "/incidents/new",
                  params: { shiftId: shift.id, clientId: shift.client_id },
                })
              }
            />
          </>
        )}
      </ScrollView>
    </View>
  );
}
