import axios, { AxiosError, type AxiosProgressEvent } from "axios";
import { z } from "zod";
import { API_BASE_URL } from "@/constants/api";
import {
  apiClient,
  authHeaders,
  handleUnauthorized,
  refreshAccessToken,
  requestJson,
} from "@/services/api-client";
import { presignedUrlSchema } from "@/services/schemas";
import type { components } from "@/types/api";

export type Document = components["schemas"]["Document"];

export const documentUploadSchema = z.object({
  file: z.instanceof(File),
});

export async function listDocuments() {
  const { data, error, response } = await apiClient.GET("/api/documents");
  if (error || !response.ok || !data)
    throw new Error("Unable to load documents");
  return data;
}

export async function uploadDocument(
  input: z.infer<typeof documentUploadSchema>,
  onProgress?: (progress: number) => void,
) {
  const formData = new FormData();
  formData.append("file", input.file);

  try {
    await axios.post(`${API_BASE_URL}/api/documents/upload`, formData, {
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
      await axios.post(`${API_BASE_URL}/api/documents/upload`, formData, {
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

export async function getDocumentUrl(id: string) {
  const value = await requestJson<unknown>(`/api/documents/${id}/url`, {
    method: "GET",
  });
  return presignedUrlSchema.parse(value);
}

export async function deleteDocument(id: string) {
  const { error, response } = await apiClient.DELETE("/api/documents/{id}", {
    params: { path: { id } },
  });
  if (error || !response.ok) throw new Error("Unable to delete document");
}
