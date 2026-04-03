import { AppButton } from "@/components/ui/AppButton";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { theme } from "@/constants/theme";
import { acceptSickCoverInvite, declineSickCoverInvite } from "@/lib/services/sick-cover-agent";
import { listWorkerAlerts } from "@/lib/services/worker-backend";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQueueStore } from "@/state/queue-store";

type AlertRow = {
  id: string;
  title: string;
  body: string | null;
  severity: string;
  created_at: string;
  metadata?: unknown;
};

function sickMeta(m: unknown): { inviteId?: string } {
  if (!m || typeof m !== "object" || Array.isArray(m)) return {};
  const o = m as Record<string, unknown>;
  if (o.kind !== "sick_cover_invite") return {};
  const inviteId = typeof o.invite_id === "string" ? o.invite_id : undefined;
  return { inviteId };
}

export default function AlertsTab() {
  const tabBarHeight = useBottomTabBarHeight();
  const { pending } = useQueueStore();
  const [rows, setRows] = useState<AlertRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [acting, setActing] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await listWorkerAlerts();
      setRows(data as AlertRow[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load alerts.");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load();
    }, [load])
  );

  const onAccept = (inviteId: string) => {
    Alert.alert("Accept this shift?", "If you confirm, you will be assigned and other responders will be notified automatically.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Accept",
        onPress: () => {
          void (async () => {
            setActing(inviteId);
            const r = await acceptSickCoverInvite(inviteId);
            setActing(null);
            if (!r.ok) Alert.alert("Unable to accept", r.error);
            else {
              Alert.alert("You are assigned", "Check My shifts for the updated roster.");
              void load();
            }
          })();
        },
      },
    ]);
  };

  const onDecline = (inviteId: string) => {
    Alert.alert("Decline?", "The team will keep looking for cover.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Decline",
        style: "destructive",
        onPress: () => {
          void (async () => {
            setActing(inviteId);
            const r = await declineSickCoverInvite(inviteId);
            setActing(null);
            if (!r.ok) Alert.alert("Could not update", r.error);
            else void load();
          })();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={["top"]}>
      <View style={{ flex: 1, padding: 16, paddingBottom: tabBarHeight + 16 }}>
        <SectionTitle>Alerts</SectionTitle>
        <Text style={{ color: theme.colors.textSecondary, marginTop: 6, marginBottom: 8 }}>
          Sick cover requests appear here with Accept / Decline — first Accept wins the shift.
        </Text>
        <View style={{ marginTop: 8 }}>
          {loading ? (
            <ActivityIndicator color={theme.colors.primary} style={{ marginTop: 24 }} />
          ) : error ? (
            <Text style={{ color: theme.colors.danger }}>{error}</Text>
          ) : rows.length === 0 && pending.length === 0 ? (
            <EmptyState icon="🔔" title="No alerts yet" subtitle="Operational alerts from your organisation will show here." />
          ) : (
            <>
              {pending.length > 0 ? (
                <View style={{ backgroundColor: "#FFF7ED", borderRadius: 16, padding: 14, borderWidth: 1, borderColor: "#FDBA74", marginBottom: 8 }}>
                  <Text style={{ color: theme.colors.textPrimary, fontWeight: "600" }}>{`Offline queue: ${pending.length} action(s) pending sync`}</Text>
                </View>
              ) : null}
              {rows.map((rowItem) => {
                const { inviteId } = sickMeta(rowItem.metadata);
                const busy = inviteId != null && acting === inviteId;
                return (
                  <View
                    key={rowItem.id}
                    style={{ backgroundColor: "#fff", borderRadius: 16, padding: 14, borderWidth: 1, borderColor: theme.colors.border, marginBottom: 8 }}
                  >
                    <Text style={{ color: theme.colors.textPrimary, fontWeight: "600" }}>{rowItem.title}</Text>
                    {rowItem.body ? <Text style={{ color: theme.colors.textSecondary, marginTop: 4 }}>{rowItem.body}</Text> : null}
                    <Text style={{ color: theme.colors.textSecondary, marginTop: 4, fontSize: 12 }}>{new Date(rowItem.created_at).toLocaleString()}</Text>
                    {inviteId ? (
                      <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
                        <View style={{ flex: 1 }}>
                          <AppButton label={busy ? "…" : "Accept shift"} onPress={() => onAccept(inviteId)} disabled={busy} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <AppButton label="Decline" variant="secondary" onPress={() => onDecline(inviteId)} disabled={busy} />
                        </View>
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}
