import { create } from "zustand";

export type Message = {
  id: string;
  sender: "worker" | "coordinator";
  text: string;
  createdAt: string;
};

type MessageState = {
  thread: Message[];
  draft: string;
  setDraft: (v: string) => void;
  sendFromWorker: () => void;
  sendFromCoordinator: (text: string) => void;
};

export const useMessageStore = create<MessageState>((set, get) => ({
  thread: [
    { id: "m1", sender: "coordinator", text: "Please confirm medication support is completed before 12:00.", createdAt: new Date().toISOString() },
    { id: "m2", sender: "worker", text: "Confirmed. Medication support completed and logged.", createdAt: new Date().toISOString() },
  ],
  draft: "",
  setDraft: (draft) => set({ draft }),
  sendFromWorker: () =>
    set((s) => {
      const text = s.draft.trim();
      if (!text) return s;
      return {
        draft: "",
        thread: [...s.thread, { id: `m-${Date.now()}`, sender: "worker", text, createdAt: new Date().toISOString() }],
      };
    }),
  sendFromCoordinator: (text) =>
    set((s) => ({
      thread: [...s.thread, { id: `m-${Date.now()}`, sender: "coordinator", text, createdAt: new Date().toISOString() }],
    })),
}));
