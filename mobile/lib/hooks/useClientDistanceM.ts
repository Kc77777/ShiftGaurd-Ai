import { haversineMeters } from "@/lib/geo";
import * as Location from "expo-location";
import { useEffect, useState } from "react";

/** Live distance (metres) to client site; null if unavailable. */
export function useClientDistanceM(clientLat: number | null | undefined, clientLng: number | null | undefined) {
  const [metres, setMetres] = useState<number | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);

  useEffect(() => {
    if (clientLat == null || clientLng == null || Number.isNaN(clientLat) || Number.isNaN(clientLng)) {
      setMetres(null);
      return;
    }

    let cancelled = false;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        if (!cancelled) {
          setPermissionDenied(true);
          setMetres(null);
        }
        return;
      }
      if (!cancelled) setPermissionDenied(false);

      try {
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        if (cancelled) return;
        const d = haversineMeters(pos.coords.latitude, pos.coords.longitude, clientLat, clientLng);
        setMetres(Math.round(d));
      } catch {
        if (!cancelled) setMetres(null);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [clientLat, clientLng]);

  return { metres, permissionDenied };
}
