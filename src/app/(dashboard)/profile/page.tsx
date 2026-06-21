"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuthStore } from "@/stores/auth-store";

export default function ProfilePage() {
  const user = useAuthStore((state) => state.user);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <p>Name: {user?.name ?? "Unavailable"}</p>
        <p>Email: {user?.email ?? "Unavailable"}</p>
        <p>User ID: {user?.id ?? "Unavailable"}</p>
      </CardContent>
    </Card>
  );
}
