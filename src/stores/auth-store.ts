"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { components } from "@/types/api";

export type User = components["schemas"]["User"];
export type AuthTokens = components["schemas"]["AuthTokens"];

type AuthState = {
  accessToken: string | null;
  refreshToken: string | null;
  user: User | null;
  isHydrated: boolean;
  setSession: (session: AuthTokens & { user?: User }) => void;
  setTokens: (tokens: AuthTokens) => void;
  clearSession: () => void;
  setHydrated: (value: boolean) => void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      isHydrated: false,
      setSession: (session) =>
        set((state) => ({
          accessToken: session.accessToken,
          refreshToken: session.refreshToken,
          user: session.user ?? state.user,
        })),
      setTokens: (tokens) =>
        set({
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
        }),
      clearSession: () =>
        set({
          accessToken: null,
          refreshToken: null,
          user: null,
        }),
      setHydrated: (value) => set({ isHydrated: value }),
    }),
    {
      name: "hono-frontend-auth",
      storage: createJSONStorage(() => localStorage),
      partialize: ({ accessToken, refreshToken, user }) => ({
        accessToken,
        refreshToken,
        user,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);
