import { z } from "zod";
import { apiClient } from "@/services/api-client";
import type { components, paths } from "@/types/api";

export type Note = components["schemas"]["Note"];
export type NoteInput =
  NonNullable<NonNullable<paths["/api/notes"]["post"]["requestBody"]>["content"]>["application/json"];

export const noteFormSchema = z.object({
  title: z.string().min(1),
  content: z.string().optional(),
});

export async function listNotes() {
  const { data, error, response } = await apiClient.GET("/api/notes");
  if (error || !response.ok || !data) throw new Error("Unable to load notes");
  return data;
}

export async function createNote(input: NoteInput) {
  const { error, response } = await apiClient.POST("/api/notes", {
    body: input,
  });
  if (error || !response.ok) throw new Error("Unable to create note");
}

export async function updateNote(id: string, input: NoteInput) {
  const { error, response } = await apiClient.PUT("/api/notes/{id}", {
    params: { path: { id } },
    body: input,
  });
  if (error || !response.ok) throw new Error("Unable to update note");
}

export async function deleteNote(id: string) {
  const { error, response } = await apiClient.DELETE("/api/notes/{id}", {
    params: { path: { id } },
  });
  if (error || !response.ok) throw new Error("Unable to delete note");
}
