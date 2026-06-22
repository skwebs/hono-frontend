"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2, Upload } from "lucide-react";
import { useMemo, useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Pagination } from "@/components/shared/pagination";
import { PAGE_SIZE } from "@/constants/api";
import { formatDate } from "@/lib/utils";
import {
  deleteMedia,
  listMedia,
  mediaUploadSchema,
  uploadMedia,
} from "@/services/media-service";

type MediaFormValues = z.infer<typeof mediaUploadSchema>;

export function MediaPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const media = useQuery({ queryKey: ["media"], queryFn: listMedia });

  const form = useForm<MediaFormValues>({
    resolver: zodResolver(mediaUploadSchema),
    defaultValues: { type: "image" },
  });

  const uploadMutation = useMutation({
    mutationFn: (values: MediaFormValues) => uploadMedia(values, setProgress),
    onSuccess: async () => {
      toast.success("Media uploaded successfully");
      setProgress(0);
      form.reset({ type: "image" });
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      await queryClient.invalidateQueries({ queryKey: ["media"] });
    },
    onError: () => toast.error("Unable to upload media"),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteMedia,
    onSuccess: async () => {
      toast.success("Media deleted successfully");
      await queryClient.invalidateQueries({ queryKey: ["media"] });
    },
    onError: () => toast.error("Unable to delete media"),
  });

  const visible = useMemo(
    () => (media.data ?? []).slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [media.data, page],
  );
  const totalPages = Math.max(
    1,
    Math.ceil((media.data?.length ?? 0) / PAGE_SIZE),
  );

  if (media.isLoading) return <PageSkeleton />;
  if (media.isError) {
    return (
      <ErrorState
        message="Unable to load media."
        onRetry={() => media.refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="pt-5">
          <form
            className="grid gap-4 md:grid-cols-[180px_1fr_auto]"
            onSubmit={form.handleSubmit((values) =>
              uploadMutation.mutate(values),
            )}
          >
            <div className="space-y-2">
              <Label htmlFor="media-type">Type</Label>
              <select
                id="media-type"
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                {...form.register("type")}
              >
                <option value="image">Image</option>
                <option value="video">Video</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="media-file">File</Label>
              <Input
                id="media-file"
                type="file"
                ref={fileInputRef}
                accept="image/*,video/*"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file)
                    form.setValue("file", file, { shouldValidate: true });
                }}
              />
              <p className="text-xs text-destructive">
                {form.formState.errors.file?.message}
              </p>
            </div>
            <div className="flex items-end">
              <Button disabled={uploadMutation.isPending}>
                <Upload />
                {uploadMutation.isPending ? `${progress}%` : "Upload"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {visible.length === 0 ? (
        <EmptyState title="No media" description="Upload an image or video." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((item) => (
            <Card key={item.id}>
              <CardContent className="pt-5">
                <div className="overflow-hidden rounded-md border bg-muted">
                  {item.type === "image" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.url}
                      alt={item.originalName ?? "Uploaded image"}
                      className="aspect-video w-full object-cover"
                    />
                  ) : (
                    <video
                      src={item.url}
                      controls
                      className="aspect-video w-full bg-black"
                    />
                  )}
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-medium">
                    {item.originalName ?? item.publicId ?? item.id}
                  </p>
                  <Badge>{item.type}</Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatDate(item.createdAt)}
                </p>
              </CardContent>
              <CardFooter>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    if (window.confirm("Are you sure you want to delete this media item?")) {
                      deleteMutation.mutate(item.id);
                    }
                  }}
                >
                  <Trash2 />
                  Delete
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}
