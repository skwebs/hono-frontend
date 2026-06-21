"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  login,
  loginFormSchema,
  register,
  registerFormSchema,
} from "@/services/auth-service";
import { useAuthStore } from "@/stores/auth-store";

type Mode = "login" | "register";
type AuthFormValues = {
  name?: string;
  email: string;
  password: string;
};

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const setSession = useAuthStore((state) => state.setSession);
  const schema = mode === "login" ? loginFormSchema : registerFormSchema;

  const {
    register: registerField,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AuthFormValues>({
    resolver: zodResolver(schema),
  });

  async function onSubmit(values: AuthFormValues) {
    try {
      const session =
        mode === "login"
          ? await login(values)
          : await register({
              name: values.name ?? "",
              email: values.email,
              password: values.password,
            });
      setSession(session);
      toast.success(mode === "login" ? "Signed in" : "Account created");
      router.replace("/dashboard");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Authentication failed",
      );
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>
            {mode === "login" ? "Log in" : "Create account"}
          </CardTitle>
          <CardDescription>
            {mode === "login"
              ? "Use your API account credentials."
              : "Register against the Hono API."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
            {mode === "register" ? (
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input id="name" {...registerField("name")} />
                {errors.name ? (
                  <p className="text-xs text-destructive">
                    {errors.name?.message?.toString()}
                  </p>
                ) : null}
              </div>
            ) : null}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                {...registerField("email")}
              />
              {errors.email ? (
                <p className="text-xs text-destructive">
                  {errors.email?.message?.toString()}
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                {...registerField("password")}
              />
              {errors.password ? (
                <p className="text-xs text-destructive">
                  {errors.password?.message?.toString()}
                </p>
              ) : null}
            </div>
            <Button className="w-full" disabled={isSubmitting}>
              {isSubmitting
                ? "Please wait"
                : mode === "login"
                  ? "Log in"
                  : "Register"}
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            {mode === "login" ? "No account?" : "Already registered?"}{" "}
            <Link
              className="font-medium text-foreground underline"
              href={mode === "login" ? "/register" : "/login"}
            >
              {mode === "login" ? "Register" : "Log in"}
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
