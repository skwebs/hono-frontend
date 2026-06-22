import axios, { AxiosError, type AxiosProgressEvent } from "axios";
import { API_BASE_URL } from "@/constants/api";
import {
  apiClient,
  authHeaders,
  handleUnauthorized,
  refreshAccessToken,
} from "@/services/api-client";
import type { components } from "@/types/api";

export type UserProfile = components["schemas"]["UserProfile"];
export type ProfileUpdate = components["schemas"]["ProfileUpdate"];

export async function getProfile(): Promise<UserProfile> {
  const { data, error, response } = await apiClient.GET("/api/v1/users/me");
  if (error || !response.ok || !data) {
    throw new Error(error?.message || "Unable to load user profile");
  }
  return data;
}

export async function updateProfile(input: ProfileUpdate): Promise<UserProfile> {
  const { data, error, response } = await apiClient.PATCH("/api/v1/users/me", {
    body: input,
  });
  if (error || !response.ok || !data) {
    throw new Error(error?.message || "Unable to update user profile");
  }
  return data;
}

export async function uploadAvatar(
  file: File,
  onProgress?: (progress: number) => void,
): Promise<UserProfile> {
  const formData = new FormData();
  formData.append("file", file);

  try {
    const response = await axios.post<UserProfile>(
      `${API_BASE_URL}/api/v1/users/me/avatar`,
      formData,
      {
        headers: {
          ...authHeaders(),
          "Content-Type": "multipart/form-data",
        },
        onUploadProgress: (event: AxiosProgressEvent) => {
          if (event.total)
            onProgress?.(Math.round((event.loaded / event.total) * 100));
        },
      },
    );
    return response.data;
  } catch (error) {
    if (error instanceof AxiosError && error.response?.status === 401) {
      const tokens = await refreshAccessToken();
      if (!tokens) {
        handleUnauthorized();
        throw error;
      }
      const response = await axios.post<UserProfile>(
        `${API_BASE_URL}/api/v1/users/me/avatar`,
        formData,
        {
          headers: {
            ...authHeaders(),
            "Content-Type": "multipart/form-data",
          },
          onUploadProgress: (event: AxiosProgressEvent) => {
            if (event.total) {
              onProgress?.(Math.round((event.loaded / event.total) * 100));
            }
          },
        },
      );
      return response.data;
    }
    throw error;
  }
}

export async function deleteAvatar(): Promise<UserProfile> {
  const { data, error, response } = await apiClient.DELETE("/api/v1/users/me/avatar");
  if (error || !response.ok || !data) {
    throw new Error(error?.message || "Unable to remove avatar");
  }
  return data;
}
