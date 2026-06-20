"use client";

import type { ReactElement } from "react";
import { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";

function LoginForm(): ReactElement {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") ?? "/profiles";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
        callbackUrl,
      });
      if (result?.error) {
        toast.error("Could not sign you in", {
          description: "Double-check your email and password, then try again.",
        });
        return;
      }
      toast.success("Welcome back", { description: "Loading your workspace…" });
      if (result?.ok && result.url) {
        router.push(result.url);
        router.refresh();
        return;
      }
      router.push(callbackUrl);
      router.refresh();
    } catch {
      toast.error("Network error", { description: "Check your connection and try again." });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <div className="mb-6 flex items-center gap-3">
          <Image src="/fittrack-mark.svg" alt="" width={40} height={40} />
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-white">Sign in</h1>
            <p className="text-sm text-zinc-500">Use the email and password for your FitTrack account.</p>
          </div>
        </div>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <Input
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(ev) => setEmail(ev.target.value)}
            required
          />
          <Input
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(ev) => setPassword(ev.target.value)}
            required
          />
          <Button type="submit" label="Sign in" isLoading={isSubmitting} className="w-full" />
        </form>
        <p className="mt-6 text-center text-sm text-zinc-500">
          New here?{" "}
          <Link className="font-medium text-accent hover:underline" href="/register">
            Create an account
          </Link>
        </p>
      </Card>
    </main>
  );
}

function LoginFallback(): ReactElement {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <Card className="w-full max-w-md space-y-4">
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-10 rounded-xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-3 w-full" />
          </div>
        </div>
        <Skeleton className="h-11 w-full rounded-xl" />
        <Skeleton className="h-11 w-full rounded-xl" />
        <Skeleton className="h-12 w-full rounded-xl" />
        <div className="flex justify-center pt-2">
          <Loader2 className="h-5 w-5 animate-spin text-zinc-500" aria-label="Loading" />
        </div>
      </Card>
    </main>
  );
}

export default function LoginPage(): ReactElement {
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginForm />
    </Suspense>
  );
}
