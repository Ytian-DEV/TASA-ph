"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Loader2, Mail, Lock, User, Github } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";

interface AuthFormProps {
  mode: "login" | "signup";
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/dashboard";
  const urlError = searchParams.get("error");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<"google" | "github" | null>(
    null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(
    urlError ? "Authentication could not be completed. Please try again." : null
  );
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const configured = isSupabaseConfigured();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    if (!configured) {
      setErrorMessage(
        "Supabase environment variables are missing. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local."
      );
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();

      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setErrorMessage(error.message);
          return;
        }
        const safeNext = nextPath.startsWith("/") ? nextPath : "/dashboard";
        router.push(safeNext);
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim() || undefined,
            },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
          },
        });
        if (error) {
          setErrorMessage(error.message);
          return;
        }

        if (data.session) {
          router.push("/dashboard");
          router.refresh();
        } else {
          setInfoMessage(
            "Account created. Check your email inbox to confirm your address before signing in."
          );
        }
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleOAuth(provider: "google" | "github") {
    setErrorMessage(null);
    setInfoMessage(null);

    if (!configured) {
      setErrorMessage(
        "Supabase environment variables are missing. Configure .env.local before using OAuth."
      );
      return;
    }

    setOauthLoading(provider);
    try {
      const supabase = createClient();
      const safeNext = nextPath.startsWith("/") ? nextPath : "/dashboard";
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo,
        },
      });
      if (error) {
        setErrorMessage(error.message);
        setOauthLoading(null);
      }
    } catch {
      setErrorMessage("Unable to initiate OAuth sign-in.");
      setOauthLoading(null);
    }
  }

  return (
    <Card className="w-full max-w-md border-white/10 bg-[#13161F]">
      <CardHeader className="space-y-2">
        <CardTitle className="text-xl font-semibold tracking-tight">
          {mode === "login"
            ? "Sign in to Tasa"
            : "Create your examinee account"}
        </CardTitle>
        <CardDescription>
          {mode === "login"
            ? "Access your AgLE (RA 12215) simulation schedule, practice sets, and progress."
            : "Start practicing under realistic PRC board timing and GWA grading rules."}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {!configured ? (
          <Alert variant="warning">
            <AlertTitle>Supabase Not Configured</AlertTitle>
            <AlertDescription>
              Copy <code>.env.local.example</code> to <code>.env.local</code>{" "}
              with your Supabase URL and anon key to enable live authentication.
            </AlertDescription>
          </Alert>
        ) : null}

        {errorMessage ? (
          <Alert variant="destructive">
            <AlertTitle>Authentication Error</AlertTitle>
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        ) : null}

        {infoMessage ? (
          <Alert variant="success">
            <AlertTitle>Confirmation Sent</AlertTitle>
            <AlertDescription>{infoMessage}</AlertDescription>
          </Alert>
        ) : null}

        <div className="grid grid-cols-2 gap-3">
          <Button
            type="button"
            variant="secondary"
            disabled={loading || oauthLoading !== null}
            onClick={() => handleOAuth("google")}
          >
            {oauthLoading === "google" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <span className="font-semibold text-xs">G</span>
            )}
            Google
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={loading || oauthLoading !== null}
            onClick={() => handleOAuth("github")}
          >
            {oauthLoading === "github" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Github className="h-4 w-4" />
            )}
            GitHub
          </Button>
        </div>

        <div className="relative flex items-center py-1">
          <Separator className="flex-1" />
          <span className="px-3 text-[11px] uppercase tracking-wider text-[#646E80]">
            or continue with email
          </span>
          <Separator className="flex-1" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" ? (
            <div className="space-y-2">
              <Label htmlFor="full-name">Full Name</Label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#646E80]" />
                <Input
                  id="full-name"
                  type="text"
                  placeholder="Juan Dela Cruz"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="pl-9"
                  required
                />
              </div>
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#646E80]" />
              <Input
                id="email"
                type="email"
                placeholder="examinee@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-9"
                autoComplete="email"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#646E80]" />
              <Input
                id="password"
                type="password"
                placeholder="Minimum 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-9"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                minLength={8}
                required
              />
            </div>
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={loading || oauthLoading !== null}
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {mode === "login" ? "Sign In" : "Create Account"}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="justify-center border-t border-white/[0.06] pt-4 text-xs text-[#9AA3B2]">
        {mode === "login" ? (
          <span>
            New to Tasa?{" "}
            <Link
              href="/signup"
              className="font-medium text-[#A8C6E8] hover:underline"
            >
              Create an examinee account
            </Link>
          </span>
        ) : (
          <span>
            Already registered?{" "}
            <Link
              href="/login"
              className="font-medium text-[#A8C6E8] hover:underline"
            >
              Sign in instead
            </Link>
          </span>
        )}
      </CardFooter>
    </Card>
  );
}
