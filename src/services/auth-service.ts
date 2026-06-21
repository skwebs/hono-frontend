import { z } from "zod";
import { apiClient, requestJson } from "@/services/api-client";
import { authSessionSchema } from "@/services/schemas";
import type { paths } from "@/types/api";

export const loginFormSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const registerFormSchema = loginFormSchema.extend({
  name: z.string().min(1),
});

export type LoginInput =
  paths["/api/auth/login"]["post"]["requestBody"]["content"]["application/json"];
export type RegisterInput =
  paths["/api/auth/register"]["post"]["requestBody"]["content"]["application/json"];
export type LogoutInput =
  paths["/api/auth/logout"]["post"]["requestBody"]["content"]["application/json"];

export async function login(input: LoginInput) {
  return authSessionSchema.parse(
    await requestJson("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }),
  );
}

export async function register(input: RegisterInput) {
  const { data, error, response } = await apiClient.POST("/api/auth/register", {
    body: input,
  });
  if (error || !response.ok || !data) {
    throw new Error("Registration failed");
  }
  return data;
}

export async function logout(input: LogoutInput) {
  const { error, response } = await apiClient.POST("/api/auth/logout", {
    body: input,
  });
  if (error || !response.ok) {
    throw new Error("Logout failed");
  }
}
