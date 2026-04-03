import { create } from "zustand";
import type { Shift } from "@/types/domain";

type ShiftState = {
  shifts: Shift[];
  currentShiftId: string | null;
  setCurrentShiftId: (id: string | null) => void;
};

/** Legacy store; roster data comes from Supabase via hooks. */
export const useShiftStore = create<ShiftState>((set) => ({
  shifts: [],
  currentShiftId: null,
  setCurrentShiftId: (currentShiftId) => set({ currentShiftId }),
}));
