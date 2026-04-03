import { theme } from "@/constants/theme";
import { Pressable, Text, View } from "react-native";

export type ClientRosterSummaryData = {
  full_name: string;
  suburb?: string | null;
  address?: string | null;
  ndis_number?: string | null;
  gps_radius_metres?: number | null;
  latitude?: number | null;
  longitude?: number | null;
};

/** Normalise Supabase embed (object or single-element array). */
export function normalizeShiftClientEmbed(raw: unknown): ClientRosterSummaryData | null {
  if (raw == null) return null;
  const o = Array.isArray(raw) ? raw[0] : raw;
  if (!o || typeof o !== "object") return null;
  const x = o as Record<string, unknown>;
  const name = x.full_name != null ? String(x.full_name) : "Client";
  return {
    full_name: name,
    suburb: x.suburb == null ? null : String(x.suburb),
    address: x.address == null ? null : String(x.address),
    ndis_number: x.ndis_number == null ? null : String(x.ndis_number),
    gps_radius_metres: typeof x.gps_radius_metres === "number" ? x.gps_radius_metres : x.gps_radius_metres != null ? Number(x.gps_radius_metres) : null,
    latitude: typeof x.latitude === "number" ? x.latitude : x.latitude != null ? Number(x.latitude) : null,
    longitude: typeof x.longitude === "number" ? x.longitude : x.longitude != null ? Number(x.longitude) : null,
  };
}

type Props = {
  client: ClientRosterSummaryData | null | undefined;
  /** Compact row for roster list cards. */
  variant?: "compact" | "full";
  onPressOpenProfile?: () => void;
  openProfileLabel?: string;
};

export function ClientRosterSummary({
  client,
  variant = "full",
  onPressOpenProfile,
  openProfileLabel = "Open full client profile →",
}: Props) {
  const c = client == null ? null : normalizeShiftClientEmbed(client) ?? client;
  if (!c) {
    return <Text style={{ color: theme.colors.textSecondary }}>No client on this shift.</Text>;
  }

  const addressLine = [c.address?.trim(), c.suburb?.trim()].filter(Boolean).join(", ");
  const hasGeo = c.latitude != null && c.longitude != null && !Number.isNaN(c.latitude) && !Number.isNaN(c.longitude);

  if (variant === "compact") {
    return (
      <View style={{ gap: 4, marginTop: 2 }}>
        {c.ndis_number ? (
          <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
            <Text style={{ fontWeight: "600", color: theme.colors.textPrimary }}>NDIS </Text>
            {c.ndis_number}
          </Text>
        ) : null}
        {addressLine ? (
          <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }} numberOfLines={2}>
            {addressLine}
          </Text>
        ) : null}
        {c.gps_radius_metres != null ? (
          <Text style={{ color: theme.colors.muted, fontSize: 11 }}>
            Geo check: {c.gps_radius_metres}m{hasGeo ? "" : " (add coordinates in Supabase for maps)"}
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <View style={{ gap: 8 }}>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 17, fontWeight: "700", color: theme.colors.textPrimary }}>{c.full_name}</Text>
        {c.ndis_number ? (
          <Text style={{ color: theme.colors.textSecondary }}>
            <Text style={{ fontWeight: "600", color: theme.colors.textPrimary }}>NDIS number </Text>
            {c.ndis_number}
          </Text>
        ) : null}
        {addressLine ? <Text style={{ color: theme.colors.textSecondary }}>{addressLine}</Text> : c.suburb ? <Text style={{ color: theme.colors.textSecondary }}>{c.suburb}</Text> : null}
        {c.gps_radius_metres != null ? (
          <Text style={{ color: theme.colors.muted, fontSize: 12 }}>
            Clock-in radius: {c.gps_radius_metres} metres
            {hasGeo ? " · Latitude/longitude on file" : " · Set client latitude/longitude in Supabase for map tools"}
          </Text>
        ) : null}
      </View>
      {onPressOpenProfile ? (
        <Pressable onPress={onPressOpenProfile} accessibilityRole="button">
          <Text style={{ color: theme.colors.link, fontWeight: "600" }}>{openProfileLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
