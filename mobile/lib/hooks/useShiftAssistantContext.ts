import type { ShiftAssistantContext } from "@/lib/services/ai-assistant";
import type { WorkerShiftListItem } from "@/lib/services/worker-backend";
import { useCallback } from "react";

/**
 * Builds a fresh {@link ShiftAssistantContext} (`now` updated each call).
 * Parent supplies roster-derived fields so we don’t double-subscribe to `useWorkerShiftsData`.
 */
export function useBuildShiftAssistantContext(params: {
  nextShift: WorkerShiftListItem | null;
  isActive: boolean;
  stressSignals: number;
  distanceMetres: number | null;
  offerCount: number;
}) {
  const { nextShift, isActive, stressSignals, distanceMetres, offerCount } = params;

  return useCallback((): ShiftAssistantContext => {
    return {
      now: new Date(),
      shiftActive: isActive,
      stressCount: stressSignals,
      clientName: nextShift?.clients?.full_name,
      shiftStartsAt: nextShift ? new Date(nextShift.start_at) : undefined,
      shiftEndsAt: nextShift ? new Date(nextShift.end_at) : undefined,
      distanceMetres,
      pendingOfferCount: offerCount,
    };
  }, [nextShift, isActive, stressSignals, distanceMetres, offerCount]);
}
