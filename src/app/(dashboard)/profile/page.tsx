"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useRef } from "react";
import { toast } from "sonner";
import { Camera, Loader2, Trash2, User as UserIcon, ShieldAlert } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  getProfile,
  updateProfile,
  uploadAvatar,
  deleteAvatar,
  type ProfileUpdate,
} from "@/services/users-service";

export default function ProfilePage() {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user, authType } = useAuthStore();

  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [isUploading, setIsUploading] = useState<boolean>(false);

  // Form states for updates
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");

  const isBetterAuth = authType === "better-auth";

  // Query profile from v1/users/me (only for Better Auth users)
  const { data: profile, isLoading, isError } = useQuery({
    queryKey: ["profile"],
    queryFn: getProfile,
    enabled: isBetterAuth,
    retry: 1,
    meta: {
      onSuccess: (data: any) => {
        setName(data.name || "");
        setPhone(data.phone || "");
        setBio(data.bio || "");
      },
    },
  });

  // Keep form states in sync once profile is loaded
  const syncFormFields = () => {
    if (profile) {
      setName(profile.name || "");
      setPhone(profile.phone || "");
      setBio(profile.bio || "");
    }
  };

  // Run synchronization on first load
  useState(() => {
    if (profile) {
      setName(profile.name || "");
      setPhone(profile.phone || "");
      setBio(profile.bio || "");
    }
  });

  // Update profile mutation
  const updateMutation = useMutation({
    mutationFn: (variables: ProfileUpdate) => updateProfile(variables),
    onSuccess: (updatedProfile) => {
      toast.success("Profile updated successfully");
      queryClient.setQueryData(["profile"], updatedProfile);
      // Sync the user state in local auth store if needed
      useAuthStore.setState((state) => ({
        user: {
          ...state.user!,
          name: updatedProfile.name,
        },
      }));
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to update profile");
    },
  });

  // Avatar deletion mutation
  const deleteAvatarMutation = useMutation({
    mutationFn: deleteAvatar,
    onSuccess: (updatedProfile) => {
      toast.success("Avatar removed successfully");
      queryClient.setQueryData(["profile"], updatedProfile);
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to remove avatar");
    },
  });

  // Handle profile form submit
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Name is required");
      return;
    }
    updateMutation.mutate({
      name,
      phone: phone || null,
      bio: bio || null,
    });
  };

  // Handle avatar upload change
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate size and file type locally
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      toast.error("Only JPEG, PNG and WebP images are allowed.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File size cannot exceed 5MB.");
      return;
    }

    try {
      setIsUploading(true);
      setUploadProgress(0);
      const updatedProfile = await uploadAvatar(file, (progress) => {
        setUploadProgress(progress);
      });
      toast.success("Avatar uploaded successfully");
      queryClient.setQueryData(["profile"], updatedProfile);
    } catch (err: any) {
      toast.error(err.message || "Failed to upload avatar");
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  // 1. Legacy View (Read-Only fallback)
  if (!isBetterAuth) {
    return (
      <div className="space-y-6">
        <Card className="border shadow-md">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-2xl font-bold">Profile</CardTitle>
                <CardDescription>View your account credentials and details.</CardDescription>
              </div>
              <Badge className="px-3 py-1 font-semibold text-xs border-amber-500 text-amber-500 bg-amber-500/10 flex items-center gap-1.5">
                <ShieldAlert className="size-3.5" /> Legacy JWT Session
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-muted-foreground">Name</Label>
                <p className="p-2 border rounded bg-muted/30 text-sm font-medium">{user?.name ?? "Unavailable"}</p>
              </div>
              <div className="space-y-1.5">
                <Label className="text-muted-foreground">Email</Label>
                <p className="p-2 border rounded bg-muted/30 text-sm font-medium">{user?.email ?? "Unavailable"}</p>
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <Label className="text-muted-foreground">User ID</Label>
                <p className="p-2 border rounded bg-muted/30 text-xs font-mono select-all">{user?.id ?? "Unavailable"}</p>
              </div>
            </div>
            <div className="p-3.5 border border-dashed rounded-lg bg-amber-500/5 text-xs text-amber-600 dark:text-amber-400 mt-2">
              <strong>Profile Enhancement Note:</strong> Dynamic profile updates (such as phone, bio, and custom avatar upload) are only supported for accounts signed in using the new <strong>Better Auth v1</strong> option. Log out and register/login with Better Auth to access these features.
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // 2. Loading state for Better Auth profile
  if (isLoading) {
    return (
      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-1 border shadow-md flex flex-col items-center justify-center p-6 h-[300px]">
          <Skeleton className="size-28 rounded-full mb-4" />
          <Skeleton className="h-4 w-28 mb-2" />
          <Skeleton className="h-3 w-36" />
        </Card>
        <Card className="md:col-span-2 border shadow-md">
          <CardHeader>
            <Skeleton className="h-6 w-32 mb-2" />
            <Skeleton className="h-4 w-48" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-20 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  // 3. Error state for Better Auth profile
  if (isError) {
    return (
      <Card className="border shadow-md border-destructive/20 bg-destructive/5">
        <CardContent className="flex flex-col items-center justify-center p-8 space-y-4">
          <ShieldAlert className="size-12 text-destructive" />
          <h2 className="text-lg font-semibold text-destructive">Error Loading Profile</h2>
          <p className="text-sm text-muted-foreground text-center max-w-md">
            There was a problem communicating with the user profile endpoint. Please try refreshing or logging back in.
          </p>
          <Button onClick={() => queryClient.invalidateQueries({ queryKey: ["profile"] })}>
            Retry Loading
          </Button>
        </CardContent>
      </Card>
    );
  }

  // Local sync on loaded state to prevent blank forms on direct navigation
  const currentName = name || profile?.name || "";
  const currentPhone = phone || profile?.phone || "";
  const currentBio = bio || profile?.bio || "";

  return (
    <div className="grid gap-6 md:grid-cols-3">
      {/* Avatar Section */}
      <Card className="md:col-span-1 border shadow-md">
        <CardHeader className="text-center">
          <CardTitle>Profile Photo</CardTitle>
          <CardDescription>Update your public photo.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center pb-6">
          <div className="relative group size-32 rounded-full overflow-hidden border-2 border-border mb-4 flex items-center justify-center bg-muted">
            {profile?.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={`${profile.name}'s avatar`}
                className="size-full object-cover"
              />
            ) : (
              <UserIcon className="size-16 text-muted-foreground" />
            )}

            {/* Hover overlay for Upload */}
            <button
              onClick={triggerFileSelect}
              disabled={isUploading}
              className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white transition-opacity duration-200 outline-none disabled:opacity-80"
              aria-label="Upload new avatar"
            >
              {isUploading ? (
                <Loader2 className="size-6 animate-spin mb-1" />
              ) : (
                <Camera className="size-6 mb-1" />
              )}
              <span className="text-[10px] font-medium">Change Photo</span>
            </button>
          </div>

          {/* Hidden Input file */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
          />

          {/* Uploading progress bar */}
          {isUploading && (
            <div className="w-full max-w-[180px] bg-muted rounded-full h-1.5 mb-3 overflow-hidden">
              <div
                className="bg-primary h-full transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              />
              <span className="text-[10px] text-muted-foreground mt-1 text-center block">
                Uploading... {uploadProgress}%
              </span>
            </div>
          )}

          {profile?.avatarUrl && (
            <Button
              variant="outline"
              size="sm"
              disabled={deleteAvatarMutation.isPending}
              onClick={() => {
                if (window.confirm("Are you sure you want to remove your avatar?")) {
                  deleteAvatarMutation.mutate();
                }
              }}
              className="text-destructive hover:text-destructive border-destructive/20 hover:bg-destructive/10"
            >
              <Trash2 className="size-4 mr-1.5" /> Remove Avatar
            </Button>
          )}

          <p className="text-[10px] text-muted-foreground text-center mt-3 leading-relaxed px-4">
            Supports JPG, PNG or WebP. Max size 5MB.
          </p>
        </CardContent>
      </Card>

      {/* Main Profile Info Form */}
      <Card className="md:col-span-2 border shadow-md">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Profile Details</CardTitle>
              <CardDescription>Edit your details and about section.</CardDescription>
            </div>
            <Badge className="px-3 py-1 font-semibold text-xs border-primary text-primary bg-primary/5">
              Better Auth Active
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="profile-name">Full Name</Label>
                <Input
                  id="profile-name"
                  value={currentName}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ada Lovelace"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-email">Email Address</Label>
                <Input
                  id="profile-email"
                  value={profile?.email}
                  disabled
                  title="Email cannot be changed"
                  className="bg-muted/50 cursor-not-allowed"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-phone">Phone Number</Label>
                <Input
                  id="profile-phone"
                  value={currentPhone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 (234) 567-890"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-verified">Verification Status</Label>
                <div className="flex items-center h-10 px-3 border rounded bg-muted/20 text-sm">
                  {profile?.emailVerified ? (
                    <span className="text-green-600 font-semibold flex items-center gap-1.5">
                      ✓ Email Verified
                    </span>
                  ) : (
                    <span className="text-amber-500 font-semibold flex items-center gap-1.5">
                      ⚠ Unverified
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-bio">Bio</Label>
              <Textarea
                id="profile-bio"
                value={currentBio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell us about yourself..."
                rows={4}
                className="resize-none"
              />
            </div>

            <div className="flex justify-between items-center pt-2 border-t">
              <div className="text-[10px] text-muted-foreground">
                Joined: {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : ""}
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={syncFormFields}
                  disabled={updateMutation.isPending}
                >
                  Reset
                </Button>
                <Button type="submit" disabled={updateMutation.isPending}>
                  {updateMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Changes"
                  )}
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
