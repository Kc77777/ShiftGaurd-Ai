import { listWorkerShifts, type WorkerShiftListItem } from "@/lib/services/worker-backend";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";

/** `today` = from local midnight forward; `extended` = last 7 days through 60 days ahead. */
export function useWorkerShiftsData(range: "today" | "extended" = "today") {
  const [shifts, setShifts] = useState<WorkerShiftListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      if (range === "extended") {
        const from = new Date();
        from.setDate(from.getDate() - 7);
        from.setHours(0, 0, 0, 0);
        const to = new Date();
        to.setDate(to.getDate() + 60);
        to.setHours(23, 59, 59, 999);
        const data = await listWorkerShifts({ from, to });
        setShifts(data);
      } else {
        const from = new Date();
        from.setHours(0, 0, 0, 0);
        const data = await listWorkerShifts({ from });
        setShifts(data);
      }
    } catch (e) {
      setShifts([]);
      setError(e instanceof Error ? e.message : "Failed to load shifts.");
    } finally {
      setLoading(false);
    }
  }, [range]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load();
    }, [load])
  );

  return { shifts, loading, error, refresh: load };
}
