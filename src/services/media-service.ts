import axios, { AxiosError, type AxiosProgressEvent } from "axios";
import { z } from "zod";
import { API_BASE_URL } from "@/constants/api";
import {
  apiClient,
  authHeaders,
  handleUnauthorized,
  refreshAccessToken,
} from "@/services/api-client";
import type { components } from "@/types/api";

export type Media = components["schemas"]["Media"];

export const mediaUploadSchema = z.object({
  type: z.enum(["image", "video"]),
  file: z.instanceof(File),
});

export async function listMedia() {
  const { data, error, response } = await apiClient.GET("/api/media");
  if (error || !response.ok || !data) throw new Error("Unable to load media");
  return data;
}

export async function uploadMedia(
  input: z.infer<typeof mediaUploadSchema>,
  onProgress?: (progress: number) => void,
) {
  const formData = new FormData();
  formData.append("type", input.type);
  formData.append("file", input.file);

  try {
    await axios.post(`${API_BASE_URL}/api/media/upload`, formData, {
      headers: authHeaders(),
      onUploadProgress: (event: AxiosProgressEvent) => {
        if (event.total)
          onProgress?.(Math.round((event.loaded / event.total) * 100));
      },
    });
  } catch (error) {
    if (error instanceof AxiosError && error.response?.status === 401) {
      const tokens = await refreshAccessToken();
      if (!tokens) {
        handleUnauthorized();
        throw error;
      }
      await axios.post(`${API_BASE_URL}/api/media/upload`, formData, {
        headers: authHeaders(),
        onUploadProgress: (event: AxiosProgressEvent) => {
          if (event.total) {
            onProgress?.(Math.round((event.loaded / event.total) * 100));
          }
        },
      });
      return;
    }
    throw error;
  }
}

export async function deleteMedia(id: string) {
  const { error, response } = await apiClient.DELETE("/api/media/{id}", {
    params: { path: { id } },
  });
  if (error || !response.ok) throw new Error("Unable to delete media");
}
