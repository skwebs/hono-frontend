"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import {
  login,
  loginFormSchema,
  register,
  registerFormSchema,
  betterAuthLogin,
  betterAuthRegister,
} from "@/services/auth-service";
import { useAuthStore } from "@/stores/auth-store";
import { Loader2 } from "lucide-react";

type Mode = "login" | "register";
type AuthFormValues = {
  name?: string;
  email: string;
  password: string;
};

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const setSession = useAuthStore((state) => state.setSession);
  const [authMethod, setAuthMethod] = useState<"better-auth" | "legacy">("better-auth");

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
      if (mode === "login") {
        const session =
          authMethod === "better-auth"
            ? await betterAuthLogin(values)
            : await login(values);

        setSession(session, authMethod);
        toast.success(authMethod === "better-auth" ? "Signed in with Better Auth" : "Signed in with JWT");
        router.replace("/dashboard");
      } else {
        if (authMethod === "better-auth") {
          await betterAuthRegister({
            name: values.name ?? "",
            email: values.email,
            password: values.password,
          });
          toast.success("Account created successfully! Please check your email to verify your account.");
          router.replace("/login");
        } else {
          const session = await register({
            name: values.name ?? "",
            email: values.email,
            password: values.password,
          });
          setSession(session, "legacy");
          toast.success("Account created and signed in with JWT");
          router.replace("/dashboard");
        }
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Authentication failed",
      );
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-4">
      <Card className="w-full max-w-sm border shadow-md">
        <CardHeader className="pb-4">
          <CardTitle className="text-2xl font-bold tracking-tight">
            {mode === "login" ? "Log in" : "Create account"}
          </CardTitle>
          <CardDescription>
            {mode === "login"
              ? "Choose your authentication method to sign in."
              : "Choose your authentication method to sign up."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Tab selector for Better Auth vs Legacy JWT */}
          <div className="flex border-b border-border mb-6">
            <button
              type="button"
              onClick={() => setAuthMethod("better-auth")}
              className={`flex-1 pb-3 text-center text-sm font-semibold border-b-2 transition-all duration-200 outline-none ${
                authMethod === "better-auth"
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              Better Auth v1
            </button>
            <button
              type="button"
              onClick={() => setAuthMethod("legacy")}
              className={`flex-1 pb-3 text-center text-sm font-semibold border-b-2 transition-all duration-200 outline-none ${
                authMethod === "legacy"
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              Legacy JWT
            </button>
          </div>

          <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
            {mode === "register" ? (
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input id="name" {...registerField("name")} placeholder="John Doe" />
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
                placeholder="name@example.com"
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
              <PasswordInput
                id="password"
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
            <Button className="w-full mt-2" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Please wait
                </>
              ) : mode === "login" ? (
                "Log in"
              ) : (
                "Register"
              )}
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
