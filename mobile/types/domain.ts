export type UserRole = "worker" | "coordinator" | "manager" | "admin";

export type AppUser = {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  teamName?: string;
};

export type ShiftStatus = "scheduled" | "active" | "completed";

export type Shift = {
  id: string;
  clientName: string;
  ndisId: string;
  address: string;
  startTime: string;
  endTime: string;
  status: ShiftStatus;
  progress: number;
  distanceM: number;
};
