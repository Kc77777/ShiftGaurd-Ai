import { create } from "zustand";

type QueueItem = { id: string; op: string; payload: unknown };

type QueueState = {
  pending: QueueItem[];
  enqueue: (item: QueueItem) => void;
  clear: () => void;
};

export const useQueueStore = create<QueueState>((set) => ({
  pending: [],
  enqueue: (item) => set((s) => ({ pending: [...s.pending, item] })),
  clear: () => set({ pending: [] }),
}));
