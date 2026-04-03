import { create } from "zustand";
import type { Session } from "@/types/auth";

type AuthState = {
  session: Session | null;
  loading: boolean;
  setSession: (session: Session | null) => void;
  setLoading: (loading: boolean) => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  loading: false,
  setSession: (session) => set({ session }),
  setLoading: (loading) => set({ loading }),
}));
