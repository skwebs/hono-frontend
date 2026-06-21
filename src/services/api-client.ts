import createClient from "openapi-fetch";
import { API_BASE_URL } from "@/constants/api";
import { useAuthStore } from "@/stores/auth-store";
import type { paths, components } from "@/types/api";

type AuthTokens = components["schemas"]["AuthTokens"];

let refreshPromise: Promise<AuthTokens | null> | null = null;

function isAuthRefreshUrl(url: string) {
  return url.includes("/api/auth/refresh");
}

function redirectToLogin() {
  if (typeof window !== "undefined") {
    window.location.assign("/login");
  }
}

async function parseJson<T>(response: Response): Promise<T> {
  const text = await response.text();
  if (!text) {
    return undefined as T;
  }
  return JSON.parse(text) as T;
}

export async function refreshAccessToken() {
  const refreshToken = useAuthStore.getState().refreshToken;
  if (!refreshToken) return null;

  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE_URL}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    })
      .then(async (response) => {
        if (!response.ok) return null;
        return parseJson<AuthTokens>(response);
      })
      .then((tokens) => {
        if (tokens) {
          useAuthStore.getState().setTokens(tokens);
        } else {
          useAuthStore.getState().clearSession();
          redirectToLogin();
        }
        return tokens;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

async function authFetch(input: RequestInfo | URL, init?: RequestInit) {
  const state = useAuthStore.getState();
  const headers = new Headers(init?.headers);
  const requestUrl = typeof input === "string" ? input : input.toString();

  if (state.accessToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${state.accessToken}`);
  }

  const firstResponse = await fetch(input, { ...init, headers });
  if (
    firstResponse.status !== 401 ||
    isAuthRefreshUrl(requestUrl) ||
    !state.refreshToken
  ) {
    return firstResponse;
  }

  const tokens = await refreshAccessToken();
  if (!tokens) return firstResponse;

  const retryHeaders = new Headers(init?.headers);
  retryHeaders.set("Authorization", `Bearer ${tokens.accessToken}`);
  return fetch(input, { ...init, headers: retryHeaders });
}

export const apiClient = createClient<paths>({
  baseUrl: API_BASE_URL,
  fetch: authFetch,
});

export async function requestJson<T>(
  path: string,
  init: RequestInit,
): Promise<T> {
  const response = await authFetch(`${API_BASE_URL}${path}`, init);
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }
  return parseJson<T>(response);
}

export function authHeaders() {
  const token = useAuthStore.getState().accessToken;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function handleUnauthorized() {
  useAuthStore.getState().clearSession();
  redirectToLogin();
}
