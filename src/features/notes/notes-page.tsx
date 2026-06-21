"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Pagination } from "@/components/shared/pagination";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PAGE_SIZE } from "@/constants/api";
import { formatDate } from "@/lib/utils";
import {
  createNote,
  deleteNote,
  listNotes,
  noteFormSchema,
  type Note,
  updateNote,
} from "@/services/notes-service";

type NoteFormValues = z.infer<typeof noteFormSchema>;

export function NotesPage() {
  const queryClient = useQueryClient();
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Note | null>(null);

  const notes = useQuery({ queryKey: ["notes"], queryFn: listNotes });
  const form = useForm<NoteFormValues>({
    resolver: zodResolver(noteFormSchema),
    defaultValues: { title: "", content: "" },
  });

  const createMutation = useMutation({
    mutationFn: createNote,
    onSuccess: async () => {
      toast.success("Note saved");
      form.reset({ title: "", content: "" });
      setEditing(null);
      await queryClient.invalidateQueries({ queryKey: ["notes"] });
    },
    onError: () => toast.error("Unable to save note"),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteNote,
    onSuccess: async () => {
      toast.success("Note deleted");
      await queryClient.invalidateQueries({ queryKey: ["notes"] });
    },
    onError: () => toast.error("Unable to delete note"),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, values }: { id: string; values: NoteFormValues }) =>
      updateNote(id, values),
    onSuccess: async () => {
      toast.success("Note updated");
      form.reset({ title: "", content: "" });
      setEditing(null);
      await queryClient.invalidateQueries({ queryKey: ["notes"] });
    },
    onError: () => toast.error("Unable to update note"),
  });

  const filtered = useMemo(() => {
    const term = query.toLowerCase().trim();
    return (notes.data ?? []).filter((note) => {
      if (!term) return true;
      return (
        note.title.toLowerCase().includes(term) ||
        note.content?.toLowerCase().includes(term)
      );
    });
  }, [notes.data, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function onSubmit(values: NoteFormValues) {
    if (editing) {
      updateMutation.mutate({ id: editing.id, values });
      return;
    }
    createMutation.mutate(values);
  }

  if (notes.isLoading) return <PageSkeleton />;
  if (notes.isError) {
    return (
      <ErrorState
        message="Unable to load notes."
        onRetry={() => notes.refetch()}
      />
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <Card>
        <CardHeader>
          <CardTitle>{editing ? "Edit note" : "Create note"}</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input id="title" {...form.register("title")} />
              <p className="text-xs text-destructive">
                {form.formState.errors.title?.message}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="content">Content</Label>
              <Textarea id="content" {...form.register("content")} />
            </div>
            <Button
              className="w-full"
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              {createMutation.isPending || updateMutation.isPending
                ? "Saving"
                : "Save note"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search notes"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
          />
        </div>
        {visible.length === 0 ? (
          <EmptyState
            title="No notes"
            description="Create a note or adjust the current search."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visible.map((note) => (
              <Card key={note.id}>
                <CardHeader>
                  <CardTitle className="truncate text-base">
                    {note.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="line-clamp-4 min-h-20 text-sm text-muted-foreground">
                    {note.content ?? "No content"}
                  </p>
                  <p className="mt-4 text-xs text-muted-foreground">
                    Updated {formatDate(note.updatedAt)}
                  </p>
                </CardContent>
                <CardFooter className="gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => {
                      setEditing(note);
                      form.reset({
                        title: note.title,
                        content: note.content ?? "",
                      });
                    }}
                    aria-label="Edit note"
                  >
                    <Pencil />
                  </Button>
                  <Button
                    variant="destructive"
                    size="icon"
                    onClick={() => deleteMutation.mutate(note.id)}
                    aria-label="Delete note"
                  >
                    <Trash2 />
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
        <Pagination
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      </div>
    </div>
  );
}
