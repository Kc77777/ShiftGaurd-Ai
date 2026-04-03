import type { WorkerShiftListItem } from "@/lib/services/worker-backend";

export function pickFocusShiftForWorker(shifts: WorkerShiftListItem[]): WorkerShiftListItem | null {
  const active = shifts.find((s) => s.status === "active");
  if (active) return active;
  return shifts[0] ?? null;
}
