import type { UserRole } from "@/types/domain";

export type Session = {
  email: string;
  role: UserRole;
};
