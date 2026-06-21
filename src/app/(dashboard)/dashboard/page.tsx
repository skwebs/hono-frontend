"use client";

import { useQuery } from "@tanstack/react-query";
import { FileText, Image, NotebookText } from "lucide-react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { listDocuments } from "@/services/documents-service";
import { listMedia } from "@/services/media-service";
import { listNotes } from "@/services/notes-service";

export default function DashboardPage() {
  const notes = useQuery({ queryKey: ["notes"], queryFn: listNotes });
  const media = useQuery({ queryKey: ["media"], queryFn: listMedia });
  const documents = useQuery({
    queryKey: ["documents"],
    queryFn: listDocuments,
  });

  const stats = [
    {
      href: "/notes",
      label: "Notes",
      value: notes.data?.length ?? 0,
      icon: NotebookText,
    },
    {
      href: "/media",
      label: "Media",
      value: media.data?.length ?? 0,
      icon: Image,
    },
    {
      href: "/documents",
      label: "Documents",
      value: documents.data?.length ?? 0,
      icon: FileText,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Dashboard</h2>
        <p className="text-sm text-muted-foreground">
          API-backed workspace summary.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link key={stat.href} href={stat.href}>
              <Card className="transition-colors hover:bg-accent">
                <CardHeader className="flex-row items-center justify-between">
                  <CardTitle className="text-sm">{stat.label}</CardTitle>
                  <Icon className="size-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-semibold">{stat.value}</p>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
