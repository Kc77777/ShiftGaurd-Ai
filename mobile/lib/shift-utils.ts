import { theme } from "@/constants/theme";

export type StatusPillKey = keyof typeof theme.statusPills;

/** Map DB `shifts.status` to StatusPill variant. */
export function dbShiftStatusToPill(status: string): StatusPillKey {
  switch (status) {
    case "active":
      return "in_progress";
    case "completed":
      return "completed";
    case "unfilled":
      return "unfilled";
    case "cancelled":
      return "cancelled";
    default:
      return "scheduled";
  }
}

export function shiftProgressFromStatus(status: string): number {
  if (status === "completed") return 1;
  if (status === "active") return 0.55;
  if (status === "cancelled") return 0;
  return 0.12;
}
