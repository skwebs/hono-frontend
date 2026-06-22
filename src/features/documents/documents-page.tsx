"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Trash2, Upload } from "lucide-react";
import { useMemo, useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Pagination } from "@/components/shared/pagination";
import { PAGE_SIZE } from "@/constants/api";
import { formatBytes, formatDate } from "@/lib/utils";
import {
  deleteDocument,
  documentUploadSchema,
  getDocumentUrl,
  listDocuments,
  uploadDocument,
} from "@/services/documents-service";

type DocumentFormValues = z.infer<typeof documentUploadSchema>;

export function DocumentsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const documents = useQuery({
    queryKey: ["documents"],
    queryFn: listDocuments,
  });

  const form = useForm<DocumentFormValues>({
    resolver: zodResolver(documentUploadSchema),
  });

  const uploadMutation = useMutation({
    mutationFn: (values: DocumentFormValues) =>
      uploadDocument(values, setProgress),
    onSuccess: async () => {
      toast.success("Document uploaded successfully");
      setProgress(0);
      form.reset();
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      await queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
    onError: () => toast.error("Unable to upload document"),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteDocument,
    onSuccess: async () => {
      toast.success("Document deleted successfully");
      await queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
    onError: () => toast.error("Unable to delete document"),
  });

  const downloadMutation = useMutation({
    mutationFn: getDocumentUrl,
    onSuccess: (url) => window.open(url, "_blank", "noopener,noreferrer"),
    onError: () => toast.error("Unable to get document URL"),
  });

  const visible = useMemo(
    () =>
      (documents.data ?? []).slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [documents.data, page],
  );
  const totalPages = Math.max(
    1,
    Math.ceil((documents.data?.length ?? 0) / PAGE_SIZE),
  );

  if (documents.isLoading) return <PageSkeleton />;
  if (documents.isError) {
    return (
      <ErrorState
        message="Unable to load documents."
        onRetry={() => documents.refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="pt-5">
          <form
            className="grid gap-4 md:grid-cols-[1fr_auto]"
            onSubmit={form.handleSubmit((values) =>
              uploadMutation.mutate(values),
            )}
          >
            <div className="space-y-2">
              <Label htmlFor="document-file">Document</Label>
              <Input
                id="document-file"
                type="file"
                ref={fileInputRef}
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
        <EmptyState title="No documents" description="Upload a document." />
      ) : (
        <div className="overflow-hidden rounded-lg border">
          <div className="grid grid-cols-[1fr_110px_120px_150px_110px] gap-3 border-b bg-muted px-4 py-2 text-xs font-medium text-muted-foreground max-lg:hidden">
            <span>Filename</span>
            <span>Type</span>
            <span>Size</span>
            <span>Created</span>
            <span>Actions</span>
          </div>
          {visible.map((item) => (
            <div
              key={item.id}
              className="grid gap-3 border-b px-4 py-3 last:border-b-0 lg:grid-cols-[1fr_110px_120px_150px_110px]"
            >
              <p className="truncate text-sm font-medium">{item.fileName}</p>
              <p className="text-sm text-muted-foreground">{item.type}</p>
              <p className="text-sm text-muted-foreground">
                {formatBytes(item.size)}
              </p>
              <p className="text-sm text-muted-foreground">
                {formatDate(item.createdAt)}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => downloadMutation.mutate(item.id)}
                  aria-label="Download document"
                >
                  <Download />
                </Button>
                <Button
                  variant="destructive"
                  size="icon"
                  onClick={() => {
                    if (window.confirm("Are you sure you want to delete this document?")) {
                      deleteMutation.mutate(item.id);
                    }
                  }}
                  aria-label="Delete document"
                >
                  <Trash2 />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}
