import { create } from "zustand";

type WorkerFlowState = {
  shiftStarted: boolean;
  startedAt: string | null;
  /** Shift UUID for clock / quick log when using live roster. */
  currentShiftId: string | null;
  completedActivities: string[];
  stressSignals: number;
  voiceDraft: string;
  setCurrentShiftId: (id: string | null) => void;
  startShift: () => void;
  endShift: () => void;
  toggleActivity: (activity: string) => void;
  addStressSignal: () => void;
  setVoiceDraft: (text: string) => void;
};

export const useWorkerFlowStore = create<WorkerFlowState>((set) => ({
  shiftStarted: false,
  startedAt: null,
  currentShiftId: null,
  completedActivities: [],
  stressSignals: 0,
  voiceDraft: "",
  setCurrentShiftId: (id) => set({ currentShiftId: id }),
  startShift: () => set({ shiftStarted: true, startedAt: new Date().toISOString() }),
  endShift: () => set({ shiftStarted: false, startedAt: null, currentShiftId: null }),
  toggleActivity: (activity) =>
    set((s) => ({
      completedActivities: s.completedActivities.includes(activity)
        ? s.completedActivities.filter((a) => a !== activity)
        : [...s.completedActivities, activity],
    })),
  addStressSignal: () => set((s) => ({ stressSignals: s.stressSignals + 1 })),
  setVoiceDraft: (text) => set({ voiceDraft: text }),
}));
