"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { components } from "@/types/api";

export type User = components["schemas"]["User"];
export type UserProfile = components["schemas"]["UserProfile"];
export type AuthTokens = components["schemas"]["AuthTokens"];

type AuthState = {
  accessToken: string | null;
  refreshToken: string | null;
  user: User | UserProfile | null;
  authType: "legacy" | "better-auth" | null;
  isHydrated: boolean;
  setSession: (session: AuthTokens & { user?: User | UserProfile }, authType: "legacy" | "better-auth") => void;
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
      authType: null,
      isHydrated: false,
      setSession: (session, authType) =>
        set((state) => ({
          accessToken: session.accessToken,
          refreshToken: session.refreshToken,
          user: session.user ?? state.user,
          authType,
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
          authType: null,
        }),
      setHydrated: (value) => set({ isHydrated: value }),
    }),
    {
      name: "hono-frontend-auth",
      storage: createJSONStorage(() => localStorage),
      partialize: ({ accessToken, refreshToken, user, authType }) => ({
        accessToken,
        refreshToken,
        user,
        authType,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);
