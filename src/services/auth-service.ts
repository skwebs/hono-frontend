import { z } from "zod";
import { apiClient, requestJson, authHeaders } from "@/services/api-client";
import { authSessionSchema } from "@/services/schemas";
import { API_BASE_URL } from "@/constants/api";
import type { paths } from "@/types/api";

export const loginFormSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const registerFormSchema = loginFormSchema.extend({
  name: z.string().min(1),
});

export type LoginInput = z.infer<typeof loginFormSchema>;
export type RegisterInput = z.infer<typeof registerFormSchema>;

export type LegacyLoginInput =
  NonNullable<NonNullable<paths["/api/auth/login"]["post"]["requestBody"]>["content"]>["application/json"];
export type LegacyRegisterInput =
  NonNullable<NonNullable<paths["/api/auth/register"]["post"]["requestBody"]>["content"]>["application/json"];
export type LegacyLogoutInput =
  NonNullable<NonNullable<paths["/api/auth/logout"]["post"]["requestBody"]>["content"]>["application/json"];

// --- Legacy JWT Auth Operations ---

export async function login(input: LegacyLoginInput) {
  return authSessionSchema.parse(
    await requestJson("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }),
  );
}

export async function register(input: LegacyRegisterInput) {
  const { data, error, response } = await apiClient.POST("/api/auth/register", {
    body: input,
  });
  if (error || !response.ok || !data) {
    throw new Error("Registration failed");
  }
  return data;
}

export async function logout(input: LegacyLogoutInput) {
  const { error, response } = await apiClient.POST("/api/auth/logout", {
    body: input,
  });
  if (error || !response.ok) {
    throw new Error("Logout failed");
  }
}

// --- Better Auth V1 Operations ---

export async function betterAuthLogin(input: LoginInput) {
  const response = await fetch(`${API_BASE_URL}/api/v1/auth/sign-in/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: input.email,
      password: input.password,
    }),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || "Invalid credentials or email not verified.");
  }

  const data = await response.json();
  
  // Maps Better Auth user and session format to Zustand persist store format
  return {
    accessToken: data.session.token,
    refreshToken: data.session.token, // Re-use session token
    user: {
      id: data.user.id,
      name: data.user.name,
      email: data.user.email,
      emailVerified: data.user.emailVerified,
      avatarUrl: data.user.image || null,
      phone: data.user.phone || null,
      bio: data.user.bio || null,
      createdAt: data.user.createdAt,
      updatedAt: data.user.updatedAt,
    },
  };
}

export async function betterAuthRegister(input: RegisterInput) {
  const response = await fetch(`${API_BASE_URL}/api/v1/auth/sign-up/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: input.email,
      password: input.password,
      name: input.name,
    }),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || "Registration failed");
  }

  const data = await response.json();
  return data.user;
}

export async function betterAuthLogout() {
  const response = await fetch(`${API_BASE_URL}/api/v1/auth/sign-out`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
    } as HeadersInit,
  });
  if (!response.ok) {
    throw new Error("Logout failed");
  }
}
